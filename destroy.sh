#!/usr/bin/env bash
# Takes keyboardbilingual.com and its backend off the internet. ./deploy.sh brings them back.
#
#     ./destroy.sh         shows what will be deleted and asks before doing it
#
# Deletes from Google Cloud: both services, the job that updates the database, the connections of
# the domains, and the images.
# Keeps what ./deploy.sh needs and what can't be made again: the database at Supabase with all
# accounts and results, the logins at Amazon Cognito, and the secrets.
# It is safe to run again, also after it stopped halfway. It doesn't need Docker.
set -euo pipefail

root=$(cd "$(dirname "$0")" && pwd)
source "$root/terraform/gcp-cloud-run/common.sh"
[[ $# == 0 ]] || { sed -n '2,11s/^# \{0,1\}//p' "$0"; exit 1; }
cd "$root/terraform/gcp-cloud-run"

trap 'printf "\nStopped: line %s of destroy.sh failed. The message above, if any, says why.\n" "$LINENO" >&2' ERR

step 'Checking tools and login'
for tool in gcloud terraform curl; do
  command -v $tool >/dev/null || stop "$tool isn't installed. Google Cloud Shell has it: https://shell.cloud.google.com"
done
problem=$(old_terraform)
[[ -z $problem ]] || stop "$problem"
start_gcloud || stop "$GCLOUD_BROKEN"
GOOGLE_OAUTH_ACCESS_TOKEN=$(gcloud auth print-access-token) || stop "You aren't logged in. Log in with: gcloud auth login"
export GOOGLE_OAUTH_ACCESS_TOKEN
gcloud storage buckets describe gs://$STATE_BUCKET --project=$PROJECT >/dev/null ||
  stop "Terraform's records can't be read, so nothing was deleted. The message above says why."

step 'Working out what will be deleted'
echo 'This can take a minute or two.'
plan=$(mktemp)
unlock=allow_destroy_override.tf
trap 'rm -f "$plan" "$unlock"' EXIT
# Everywhere else, Terraform refuses to delete the two services. This file allows it, and only
# exists while this script runs.
for service in backend_service frontend_service; do
  printf 'resource "google_cloud_run_service" "%s" {\n  lifecycle {\n    prevent_destroy = false\n  }\n}\n' $service
done > $unlock
terraform init -input=false -upgrade=false >/dev/null
# Deleting doesn't use the settings, but Terraform wants to have them. Not shown: what is only in
# Terraform's records, such as the APIs, which stay switched on.
changes=0
terraform plan -destroy -input=false -no-color -detailed-exitcode -out="$plan" -var=secret_name=unused \
  -var=secret_version=1 -var=database_secret_version=1 |
  grep -E '^  # ' | grep -vE '# (google_project_service|terraform_data)\.' || changes=${PIPESTATUS[0]}
[[ $changes == [02] ]] || stop "Terraform couldn't work out what to delete. Nothing was deleted."

connected=
for domain in $DOMAINS; do
  case $(google GET "$(domain_path $domain)") in
    200) connected+=" $domain" ;;
    404) ;;
    *) stop "Google Cloud didn't say whether $domain is connected. Nothing was deleted. Try again." ;;
  esac
done
images=$(gcloud artifacts packages list --repository=$REPOSITORY --location=$REGION --project=$PROJECT --format='value(name.basename())' |
  grep -xE '(backend|frontend)_image' | tr '\n' ' ' || true)

if [[ $changes == 0 && -z $connected && -z $images ]]; then
  printf '\nThere is nothing to delete: the deployment is already gone.\n'
  exit 0
fi
cat <<EOF

This deletes:
  - what is listed above
  - the connections of the domains:${connected:- none left}
  - all versions of the images: ${images:-none left}

After that:
  - keyboardbilingual.com is offline.
  - learn-colemak.vercel.app still opens, but nobody can log in or sign up, because it uses the same backend.

This stays: the database at Supabase with all accounts and results, the logins at Amazon Cognito,
the secrets, and the DNS records. ./deploy.sh puts the website back online with them. The domains can
then take from 15 minutes to 24 hours, because Google makes new certificates for them.
EOF
answer=
read -rp $'\nTo delete the deployment, type keyboardbilingual.com: ' answer || true
[[ $answer == keyboardbilingual.com ]] || stop 'Nothing was deleted.'

if [[ $changes == 2 ]]; then
  step 'Deleting the services'
  terraform apply -input=false "$plan" || stop "Not everything was deleted. The message above says why. Run ./destroy.sh again."
fi

left=
step 'Disconnecting the domains'
for domain in $connected; do
  result=$(google DELETE "$(domain_path $domain)")
  case $result in
    2??|404) echo "$domain: disconnected" ;;
    *) echo "$domain: PROBLEM (Google answered $result)"; left+=" $domain" ;;
  esac
done

step 'Deleting the images'
for image in $images; do
  if gcloud artifacts packages delete "$image" --repository=$REPOSITORY --location=$REGION --project=$PROJECT --quiet; then
    echo "$image: deleted"
  else
    left+=" $image"
  fi
done

step 'Checking that it is gone'
for service in frontend-service backend-service; do
  result=$(google GET "$(service_path $service)")
  if [[ $result == 404 ]]; then echo "$service: gone"; else echo "$service: PROBLEM (Google answered $result)"; left+=" $service"; fi
done
[[ -z $left ]] || stop "These may still be there:$left. Run ./destroy.sh again."
printf '\nThe deployment is gone. To bring it back: ./deploy.sh\n'
