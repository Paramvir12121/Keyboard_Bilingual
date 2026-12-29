#!/usr/bin/env bash
# Deploys the code in this folder to keyboardbilingual.com (Google Cloud Run).
#
#     ./deploy.sh          shows what will change and asks before doing it
#     ./deploy.sh --yes    doesn't ask
#     ./deploy.sh --no-gcp only updates the database, without Google Cloud
#
# Without the tools or the login for Google Cloud, it says what is missing and offers to update only
# the database. It then ends with code 3, because the website and the backend were not deployed.
#
# Terraform does the work (terraform/gcp-cloud-run). This script takes care of what has to exist
# before Terraform can start. It is safe to run again, also after it stopped halfway.
# The easiest place to run it is Google Cloud Shell, which has all the tools and your login.
# On Windows, run it in Git Bash, with Docker Desktop started.
# ./destroy.sh takes the deployment off the internet again.
set -euo pipefail

root=$(cd "$(dirname "$0")" && pwd)
source "$root/terraform/gcp-cloud-run/common.sh"

# Removes the password from anything that looks like a database address
hide_passwords() { sed -E 's#(postgres(ql)?://[^:/@"]*:)[^"]*@#\1***@#g'; }
# "python3" can be a shortcut to the Microsoft Store there, so try whether it runs
PYTHON=
for name in python3 python; do
  if [[ $("$name" -c 'print(3)' 2>/dev/null | tr -d '\r') == 3 ]]; then PYTHON=$name; break; fi
done
newest_version() {
  local version
  version=$(gcloud secrets versions describe latest --secret="$1" --project=$PROJECT --format='value(name.basename())')
  [[ $version =~ ^[0-9]+$ ]] || stop "The secret $1 has no version. Look at it in Secret Manager."
  echo "$version"
}

# Asks before doing something, except with --yes
confirm() {
  [[ $ask == no ]] && return
  local answer=
  read -rp $'\n'"$1 Type yes: " answer || true
  [[ $answer == yes ]] || stop "$2"
}

# Updates what can be updated without Google Cloud: the database. $1 says why.
without_gcp() {
  cd "$root/backend"
  printf '\n!! NOT deploying to Google Cloud: %s\n' "$1" >&2
  echo '   keyboardbilingual.com and the backend stay on the version they have now.'
  echo '   Only the database can be updated from here: missing tables, and the lessons.'

  step 'Looking for the database address'
  local address=${SUPABASE_URI_SECONDARY:-} python=$PYTHON host
  if [[ $address ]]; then
    echo 'Using SUPABASE_URI_SECONDARY from your terminal.'
  elif [[ -f .env ]] && address=$(sed -nE "s/^SUPABASE_URI_SECONDARY *= *[\"']?([^\"' ]+).*/\1/p" .env | tail -1) && [[ $address ]]; then
    echo 'Using SUPABASE_URI_SECONDARY from backend/.env.'
  else
    echo 'Paste the database address from Supabase (Connect > Session pooler), with the password in it.'
    read -rsp 'It stays invisible: ' address || true
    echo
  fi
  [[ $address =~ ^postgres(ql)?://[^@]+@[^@]+$ && $address != *YOUR-PASSWORD* ]] ||
    stop 'That is not a complete database address. Nothing was updated.'
  host=${address##*@}
  # Supabase's direct address only works on networks with IPv6, which few homes have
  [[ $host != db.*.supabase.co[:/]* ]] ||
    stop "That is the direct address, which most networks can't reach. Copy the one under Session pooler, with pooler.supabase.com in it. Nothing was updated."
  confirm "Update the database at ${host%%[/?]*}?" 'Nothing was updated.'

  step 'Updating the database'
  [[ $PYTHON ]] || stop "Python 3 isn't installed. Nothing was updated."
  if ! $PYTHON -c 'import decouple, dotenv, flask_cors, flask_jwt_extended, flask_limiter, flask_migrate, flask_restx, flask_session, psycopg2, rollbar, stripe, boto3' 2>/dev/null; then
    echo 'Installing the Python packages it needs in the folder venv-deploy (once)'
    python=$root/venv-deploy/bin/python
    { $PYTHON -m venv "$root/venv-deploy" && { [[ -e $python ]] || python=$root/venv-deploy/Scripts/python.exe; } &&
      "$python" -m pip install -q --disable-pip-version-check -r requirements.txt; } ||
      stop "The Python packages couldn't be installed. Nothing was updated."
  fi
  # The settings of the login service have to exist for the app to start, but nothing uses them here
  env ENV_FILE= SUPABASE_URI_SECONDARY="$address" SECRET_KEY=unused ROLLBAR_TOKEN=unused COGNITO_CLIENT_SECRET=unused \
    COGNITO_REGION=us-east-1 USER_POOL_ID=unused COGNITO_CLIENT_ID=unused COGNITO_DOMAIN=unused \
    DEBUG=False SQLALCHEMY_ECHO=False "$python" setup_database.py 2>&1 | hide_passwords | tail -n 6 ||
    stop "The database couldn't be updated completely. The message above says why. It is safe to run this again."

  step 'What was updated'
  echo 'Database:                 updated'
  echo 'keyboardbilingual.com:    NOT updated'
  echo 'Backend (both websites):  NOT updated. New pages can show an error until it is.'
  echo 'learn-colemak.vercel.app: not part of this. Vercel publishes it when main changes on GitHub.'
  echo
  echo 'To deploy the rest, run ./deploy.sh in Google Cloud Shell: https://shell.cloud.google.com'
  [[ $gcp == no ]] || exit 3
  exit 0
}

ask=yes gcp=yes
for option in "$@"; do
  case $option in
    --yes) ask=no ;;
    --no-gcp) gcp=no ;;
    *) sed -n '2,15s/^# \{0,1\}//p' "$0"; exit 1 ;;
  esac
done
[[ $gcp == yes ]] || without_gcp 'you chose --no-gcp.'
cd "$root/terraform/gcp-cloud-run"

# Never end without a word
trap 'printf "\nStopped: line %s of deploy.sh failed. The message above, if any, says why.\n" "$LINENO" >&2' ERR

step 'Checking tools and login'
[[ $PYTHON ]] || without_gcp "Python 3 isn't installed. Google Cloud Shell has it."
for tool in gcloud docker terraform curl; do
  command -v $tool >/dev/null || without_gcp "$tool isn't installed. Google Cloud Shell has it."
done
problem=$(old_terraform)
[[ -z $problem ]] || without_gcp "$problem"
echo 'Asking Docker (up to 30 seconds)'
limit=; command -v timeout >/dev/null && limit='timeout 30' # Docker can hang while it starts
$limit docker info >/dev/null 2>&1 || without_gcp "Docker isn't running. Start it to deploy."
# Terraform uses the same login as gcloud
echo 'Asking Google Cloud for your login and the project'
start_gcloud || without_gcp "$GCLOUD_BROKEN"
GOOGLE_OAUTH_ACCESS_TOKEN=$(gcloud auth print-access-token) || without_gcp "you aren't logged in. Log in with: gcloud auth login"
export GOOGLE_OAUTH_ACCESS_TOKEN
gcloud services enable cloudresourcemanager.googleapis.com serviceusage.googleapis.com \
  secretmanager.googleapis.com storage.googleapis.com --project=$PROJECT ||
  without_gcp "your Google account can't use the project $PROJECT. The message above says why."
output=$(gcloud auth configure-docker $REGION-docker.pkg.dev --quiet 2>&1) ||
  stop "Docker couldn't be connected to Google Cloud: $output"

# Files from before this script. The settings are in variables.tf now, the database address is in
# Secret Manager, and the services are found again below.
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
    $PYTHON -c '
import json, sys
env = json.load(sys.stdin)["spec"]["template"]["spec"]["containers"][0].get("env", [])
print(next((e.get("value", "") for e in env if e["name"] == "SUPABASE_URI_SECONDARY"), ""))' | tr -d '\r') || address=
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
echo 'This can take a minute or two.'
rm -f allow_destroy_override.tf # if destroy.sh was cut off
terraform init -input=false -upgrade=false >/dev/null
# Services that exist without being in Terraform's records, which would try to create them again
known=$(terraform state list 2>/dev/null | tr -d '\r' || true)
for service in backend-service frontend-service; do
  resource=google_cloud_run_service.${service/-/_}
  if ! grep -qx "$resource" <<< "$known"; then
    case $(google GET "$(service_path $service)") in
      200) terraform import -input=false "$resource" "$REGION/$PROJECT/$service" ;;
      404) ;; # a new deployment
      *) stop "Google Cloud didn't say whether $service exists. Nothing was deployed. Try again." ;;
    esac
  fi
done
plan=$(mktemp)
trap 'rm -f "$plan"' EXIT
changes=0
terraform plan -input=false -no-color -detailed-exitcode -out="$plan" | hide_passwords || changes=${PIPESTATUS[0]}
case $changes in
  0) echo 'The live version is the same as this folder, so there is nothing to deploy.' ;;
  2)
    confirm 'Deploy this?' 'Nothing was deployed.'
    step 'Deploying (a few minutes)'
    terraform apply -input=false "$plan" ||
      stop 'The deployment failed. The message above says where. Whatever was not updated yet is still running as before.'
    ;;
  *) stop "Terraform couldn't work out the changes. Nothing was deployed." ;;
esac

step 'Checking the domains'
new_domains=
for domain in $DOMAINS; do
  result=$(google GET "$(domain_path $domain)")
  if [[ $result == 404 ]]; then # the first time, and after destroy.sh
    result=$(google POST "$(domain_path)" '{"apiVersion": "domains.cloudrun.com/v1", "kind": "DomainMapping",
      "metadata": {"name": "'$domain'", "namespace": "'$PROJECT'"},
      "spec": {"routeName": "'$(service_of $domain)'", "certificateMode": "AUTOMATIC"}}')
    [[ $result != 2?? ]] || new_domains+=" $domain"
  fi
  if [[ $result == 2?? ]]; then echo "$domain: connected"; else echo "$domain: PROBLEM (Google answered $result)"; fi
done

step 'Checking the live site'
backend_url=$(terraform output -raw backend_url | tr -d '\r')
if [[ $new_domains ]]; then
  # The domains don't work yet, so look at the services' own addresses
  API=$backend_url
  SITE=$(terraform output -raw frontend_url | tr -d '\r')
fi
status() { curl -s -o /dev/null -m 60 -w '%{http_code}' "$@" || true; }
database=$(status -H 'Cookie: session=check' $API/auth/checklogin)
docs=$(status $API/docs)
site=$(status $SITE/)
echo "Backend and database: $([[ $database == 401 ]] && echo OK || echo "PROBLEM (answered $database)")"
echo "Debug mode off:       $([[ $docs == 404 ]] && echo OK || echo "PROBLEM (/docs answered $docs)")"
echo "Website:              $([[ $site == 200 ]] && echo OK || echo "PROBLEM (answered $site)")"
[[ $database == 401 && $docs == 404 && $site == 200 ]] || stop 'The new version is deployed, but a check failed.'
grep -q "$backend_url/" "$root/frontend/vercel.json" ||
  echo "The backend has a new address. Change it to $backend_url in frontend/vercel.json, or learn-colemak.vercel.app can't reach it."
if [[ $new_domains ]]; then
  echo
  echo "It is online at $SITE"
  echo "Google is making certificates for:$new_domains"
  echo 'Until they are ready, which takes from 15 minutes to 24 hours, those addresses show an error.'
fi
