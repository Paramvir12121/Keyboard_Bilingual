# What deploy.sh and destroy.sh share. They load this file; it does nothing by itself.
# shellcheck shell=bash disable=SC2034

PROJECT=apis-419919
REGION=us-east1
REPOSITORY=keyboard-bilingul                 # also in variables.tf
STATE_BUCKET=$PROJECT-terraform-state        # also in provider.tf
DATABASE_SECRET=database-uri                 # also in variables.tf
API=https://api.keyboardbilingual.com
SITE=https://keyboardbilingual.com

# The DNS records of these domains point to Google and never have to change
DOMAINS='keyboardbilingual.com www.keyboardbilingual.com api.keyboardbilingual.com'
service_of() { [[ $1 == api.* ]] && echo backend-service || echo frontend-service; }

step() { printf '\n==> %s\n' "$*"; }
stop() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }

# On Windows, these answer with line endings that would end up in names and addresses
gcloud() { command gcloud "$@" | tr -d '\r'; }

# On Windows, gcloud can pick up a Python that is too new for it ("No module named 'imp'"). Google
# installs a matching one next to gcloud, so look for that. Fails if gcloud can't start at all.
start_gcloud() {
  command gcloud --version >/dev/null 2>&1 && return
  local sdk python folders=("$(dirname "$(dirname "$(type -P gcloud)")")")
  if command -v cygpath >/dev/null; then
    folders+=("$(cygpath -u "${LOCALAPPDATA:-}")/Google/Cloud SDK/google-cloud-sdk"
      '/c/Program Files (x86)/Google/Cloud SDK/google-cloud-sdk')
  fi
  for sdk in "${folders[@]}"; do
    python=$sdk/platform/bundledpython/python.exe
    if [[ -x $python ]] && CLOUDSDK_PYTHON=$python "$sdk/bin/gcloud" --version >/dev/null 2>&1; then
      export CLOUDSDK_PYTHON=$python PATH="$sdk/bin:$PATH"
      hash -r
      return
    fi
  done
  return 1
}
GCLOUD_BROKEN='the gcloud tool on this computer is too old to start. Install the current one with "winget install --id Google.CloudSDK -e" (Windows) or from https://cloud.google.com/sdk/docs/install, then open a new terminal.'

old_terraform() {
  local version
  version=$(terraform version | sed -nE '1s/^Terraform v([0-9]+\.[0-9]+).*/\1/p')
  if [[ $version =~ ^(0\..*|1\.[0-4])$ ]]; then
    echo "your Terraform is version $version, but 1.5 or newer is needed. It is at $(command -v terraform)."
  fi
}

# Google's API for Cloud Run: google GET|POST|DELETE path [json]. Prints the status code, such as
# 200, 404 for something that doesn't exist, or 000 without a connection. The login goes in
# through the standard input, where other programs can't see it.
google() {
  printf 'header = "Authorization: Bearer %s"\n' "$GOOGLE_OAUTH_ACCESS_TOKEN" |
    curl -s -o /dev/null -m 60 -w '%{http_code}' -K - -X "$1" -H 'Content-Type: application/json' \
      ${3:+-d "$3"} "https://$REGION-run.googleapis.com/$2" || true
}
service_path() { echo "v2/projects/$PROJECT/locations/$REGION/services/$1"; }
domain_path() { echo "apis/domains.cloudrun.com/v1/namespaces/$PROJECT/domainmappings${1:+/$1}"; }
