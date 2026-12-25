resource "google_cloud_run_service" "frontend_service" {
  # After the backend, because a new website may need something from it
  depends_on = [
    google_cloud_run_service.backend_service,
    terraform_data.image,
  ]

  name     = "frontend-service"
  location = var.region

  autogenerate_revision_name = true

  template {
    spec {
      containers {
        image = local.images["frontend"]

        env {
          name = "VITE_API_URL"
          # Safari only keeps the login cookie if the API is on the website's own domain
          value = var.api_domain_name != "" ? "https://${var.api_domain_name}" : google_cloud_run_service.backend_service.status[0].url
        }

        ports {
          container_port = 80
        }

        resources {
          limits = {
            cpu    = "1"
            memory = "256Mi"
          }
        }
      }
    }
  }

  traffic {
    percent         = 100
    latest_revision = true
  }

  # Deleting it would also drop its domain
  lifecycle {
    prevent_destroy = true
  }
}

resource "google_cloud_run_service_iam_member" "frontend_service_invoker" {
  service  = google_cloud_run_service.frontend_service.name
  location = google_cloud_run_service.frontend_service.location
  role     = "roles/run.invoker"
  member   = "allUsers"
}
