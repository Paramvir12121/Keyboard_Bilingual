# Both services were created before Terraform kept its records in the bucket. These blocks
# connect Terraform to them the first time and do nothing after that.
# For a new Google Cloud project, delete this file.

import {
  to = google_cloud_run_service.backend_service
  id = "us-east1/apis-419919/backend-service"
}

import {
  to = google_cloud_run_service.frontend_service
  id = "us-east1/apis-419919/frontend-service"
}
