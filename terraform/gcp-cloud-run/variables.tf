# None of these are secret. deploy.sh writes the ones without a default to deploy.auto.tfvars.

variable "project_id" {
  description = "Google Cloud project ID"
  type        = string
  default     = "apis-419919"
}

variable "project_number" {
  description = "Google Cloud project number, which is part of the default service account's name"
  type        = string
  default     = "743073512588"
}

variable "region" {
  type    = string
  default = "us-east1"
}

variable "artifact_repo" {
  description = "Artifact Registry repository for the images"
  type        = string
  default     = "keyboard-bilingul"
}

variable "secret_name" {
  description = "Secret Manager secret with the backend's settings (see backend/.env.example)"
  type        = string
}

variable "secret_version" {
  description = "Version of that secret. A new number makes Cloud Run restart the backend with it."
  type        = string
}

variable "database_secret_name" {
  description = "Secret Manager secret with the database address (SUPABASE_URI_SECONDARY)"
  type        = string
  default     = "database-uri"
}

variable "database_secret_version" {
  type = string
}

variable "api_domain_name" {
  description = "The API's own domain. Leave empty to use the run.app address."
  type        = string
  default     = "api.keyboardbilingual.com"
}

variable "frontend_url" {
  description = "The site's second address. The backend accepts requests from there and from WEBSITE_URL, which is https://keyboardbilingual.com unless the settings secret says otherwise."
  type        = string
  default     = "https://www.keyboardbilingual.com"
}
