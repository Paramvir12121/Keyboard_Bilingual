#!/usr/bin/env bash
# Deploys the code in this folder to keyboardbilingual.com (Google Cloud Run).
#
#     ./deploy.sh          shows what will change and asks before doing it
#     ./deploy.sh --yes    doesn't ask
#
# Terraform does the work (terraform/gcp-cloud-run). This script takes care of what has to exist
# before Terraform can start. It is safe to run again, also after it stopped halfway.
# The easiest place to run it is Google Cloud Shell, which has all the tools and your login.
set -euo pipefail

PROJECT=apis-419919
REGION=us-east1
STATE_BUCKET=$PROJECT-terraform-state   # also in terraform/gcp-cloud-run/provider.tf
DATABASE_SECRET=database-uri            # also in terraform/gcp-cloud-run/variables.tf
API=https://api.keyboardbilingual.com
SITE=https://keyboardbilingual.com

step() { printf '\n==> %s\n' "$*"; }
stop() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }
# Removes the password from anything that looks like a database address
hide_passwords() { sed -E 's#(postgres(ql)?://[^:/@"]*:)[^"]*@#\1***@#g'; }
newest_version() {
  local version
  version=$(gcloud secrets versions describe latest --secret="$1" --project=$PROJECT --format='value(name.basename())')
  [[ $version =~ ^[0-9]+$ ]] || stop "The secret $1 has no version. Look at it in Secret Manager."
  echo "$version"
}

case "${1:-}" in
  '' | --yes) ;;
  *) sed -n '2,9s/^# \{0,1\}//p' "$0"; exit 1 ;;
esac
cd "$(dirname "$0")/terraform/gcp-cloud-run"

step 'Checking tools and login'
for tool in gcloud docker terraform python3 curl; do
  command -v $tool >/dev/null || stop "$tool isn't installed. Google Cloud Shell has it: https://shell.cloud.google.com"
done
docker info >/dev/null 2>&1 || stop "Docker isn't running. Start it and try again."
# Terraform uses the same login as gcloud
GOOGLE_OAUTH_ACCESS_TOKEN=$(gcloud auth print-access-token) || stop 'Log in with: gcloud auth login'
export GOOGLE_OAUTH_ACCESS_TOKEN
gcloud services enable cloudresourcemanager.googleapis.com serviceusage.googleapis.com \
  secretmanager.googleapis.com storage.googleapis.com --project=$PROJECT
gcloud auth configure-docker $REGION-docker.pkg.dev --quiet 2>/dev/null

# Files from before this script. The settings are in variables.tf now, the database address is in
# Secret Manager, and imports.tf finds the services again.
for old in vars.tf terraform.tfvars terraform.tfstate; do
  if [[ -f $old ]] && { [[ $old != terraform.tfvars ]] || grep -q '^database_uri' $old; }; then
    mv $old $old.old
    echo "Renamed your $old to $old.old, because it is no longer used."
  fi
done

step "Checking Terraform's records"
if ! gcloud storage buckets describe gs://$STATE_BUCKET --project=$PROJECT >/dev/null 2>&1; then
  echo "Creating the private bucket $STATE_BUCKET"
  gcloud storage buckets create gs://$STATE_BUCKET --project=$PROJECT --location=$REGION \
    --uniform-bucket-level-access --public-access-prevention
  gcloud storage buckets update gs://$STATE_BUCKET --project=$PROJECT --versioning
fi

step 'Checking the secrets'
if ! gcloud secrets describe $DATABASE_SECRET --project=$PROJECT >/dev/null 2>&1; then
  # The first time, take the address that the running backend uses
  address=$(gcloud run services describe backend-service --project=$PROJECT --region=$REGION --format=json |
    python3 -c '
import json, sys
env = json.load(sys.stdin)["spec"]["template"]["spec"]["containers"][0].get("env", [])
print(next((e.get("value", "") for e in env if e["name"] == "SUPABASE_URI_SECONDARY"), ""))') || address=
  # Cloud Run can't reach Supabase's direct address (db.….supabase.co)
  pooler='postgres*://*:*@*.pooler.supabase.com:*'
  # shellcheck disable=SC2053
  if [[ $address != $pooler ]]; then
    echo 'Paste the database address from Supabase (Connect > Session pooler), with the password in it.'
    read -rsp 'It stays invisible: ' address
    echo
    [[ $address == $pooler ]] || stop 'That is not a Session pooler address. It has pooler.supabase.com in it.'
  fi
  echo "Saving the database address in Secret Manager as $DATABASE_SECRET"
  printf %s "$address" | gcloud secrets create $DATABASE_SECRET --project=$PROJECT --replication-policy=automatic --data-file=-
  unset address
fi

settings=deploy.auto.tfvars
settings_secret=$(sed -nE 's/^secret_name *= *"(.*)"$/\1/p' $settings 2>/dev/null || true)
if [[ -z $settings_secret ]]; then
  # The settings are in the secret that has the login service's settings in it
  for name in $(gcloud secrets list --project=$PROJECT --format='value(name.basename())'); do
    if gcloud secrets versions access latest --secret="$name" --project=$PROJECT 2>/dev/null | grep '^COGNITO_CLIENT_ID' >/dev/null; then
      settings_secret=$name
      break
    fi
  done
  [[ -n $settings_secret ]] || stop "No secret in Secret Manager has the backend's settings. Create one from backend/.env.example."
fi
secret_version=$(newest_version "$settings_secret")
database_version=$(newest_version $DATABASE_SECRET)
cat > $settings <<EOF
# Written by deploy.sh. Names and version numbers only, nothing secret.
secret_name             = "$settings_secret"
secret_version          = "$secret_version"
database_secret_version = "$database_version"
EOF
echo "Settings: $settings_secret, version $secret_version. Database address: $DATABASE_SECRET, version $database_version."

step 'Working out what will change'
terraform init -input=false -upgrade=false >/dev/null
plan=$(mktemp)
trap 'rm -f "$plan"' EXIT
changes=0
terraform plan -input=false -no-color -detailed-exitcode -out="$plan" | hide_passwords || changes=${PIPESTATUS[0]}
case $changes in
  0) echo 'The live version is the same as this folder, so there is nothing to deploy.' ;;
  2)
    if [[ ${1:-} != --yes ]]; then
      read -rp $'\nDeploy this? Type yes: ' answer
      [[ $answer == yes ]] || stop 'Nothing was deployed.'
    fi
    step 'Deploying (a few minutes)'
    terraform apply -input=false "$plan" ||
      stop 'The deployment failed. The message above says where. Whatever was not updated yet is still running as before.'
    ;;
  *) stop "Terraform couldn't work out the changes. Nothing was deployed." ;;
esac

step 'Checking the live site'
status() { curl -s -o /dev/null -m 60 -w '%{http_code}' "$@" || true; }
database=$(status -H 'Cookie: session=check' $API/auth/checklogin)
docs=$(status $API/docs)
site=$(status $SITE/)
echo "Backend and database: $([[ $database == 401 ]] && echo OK || echo "PROBLEM (answered $database)")"
echo "Debug mode off:       $([[ $docs == 404 ]] && echo OK || echo "PROBLEM (/docs answered $docs)")"
echo "Website:              $([[ $site == 200 ]] && echo OK || echo "PROBLEM (answered $site)")"
[[ $database == 401 && $docs == 404 && $site == 200 ]] || stop 'The new version is deployed, but a check failed.'
