locals {
  service_account = "${var.project_number}-compute@developer.gserviceaccount.com"

  # The settings secret is mounted as a file, which ENV_FILE tells the app to read
  settings_dir  = "/secrets/my-secret"
  settings_file = "secret_key"

  # These win over the same names in the settings secret, which may be a copy of a local .env
  backend_env = merge(
    {
      ENV_FILE = "${local.settings_dir}/${local.settings_file}"
      # Debug mode shows the API docs, and echo writes every query to the logs
      DEBUG           = "False"
      SQLALCHEMY_ECHO = "False"
    },
    var.frontend_url == "" ? {} : { ALLOWED_ORIGIN_PROD = var.frontend_url },
  )
}

resource "google_secret_manager_secret_iam_member" "secret_accessor" {
  for_each  = toset([var.secret_name, var.database_secret_name])
  project   = var.project_id
  secret_id = each.value
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${local.service_account}"
}

resource "google_cloud_run_service" "backend_service" {
  depends_on = [
    google_project_service.run_api,
    google_secret_manager_secret_iam_member.secret_accessor,
    terraform_data.image,
    terraform_data.database,
  ]

  name     = "backend-service"
  location = var.region

  # Otherwise Terraform would reuse the name of the running revision, which Cloud Run refuses
  autogenerate_revision_name = true

  template {
    spec {
      service_account_name = local.service_account

      containers {
        image = local.images["backend"]

        env {
          name = "SUPABASE_URI_SECONDARY"
          value_from {
            secret_key_ref {
              name = var.database_secret_name
              key  = var.database_secret_version
            }
          }
        }

        dynamic "env" {
          for_each = local.backend_env
          content {
            name  = env.key
            value = env.value
          }
        }

        ports {
          container_port = 5000
        }

        resources {
          limits = {
            cpu    = "1"
            memory = "256Mi"
          }
        }

        volume_mounts {
          name       = "settings"
          mount_path = local.settings_dir
        }
      }

      volumes {
        name = "settings"
        secret {
          secret_name = var.secret_name
          items {
            key  = var.secret_version
            path = local.settings_file
            mode = 292 # 0444: the app doesn't run as root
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

# The API is public
resource "google_cloud_run_service_iam_member" "backend_service_invoker" {
  service  = google_cloud_run_service.backend_service.name
  location = google_cloud_run_service.backend_service.location
  role     = "roles/run.invoker"
  member   = "allUsers"
}
