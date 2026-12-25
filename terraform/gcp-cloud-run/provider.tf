terraform {
  # Import blocks need 1.5
  required_version = ">= 1.5.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 4.85"
    }
  }

  # Terraform's record of what exists. It lives in a private bucket, which deploy.sh creates,
  # so that deploying works from any computer. Backend settings can't use variables.
  backend "gcs" {
    bucket = "apis-419919-terraform-state"
    prefix = "cloud-run"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}
