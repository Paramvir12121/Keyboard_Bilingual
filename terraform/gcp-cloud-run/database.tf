# Runs setup_database.py in the new backend image before the backend itself is updated.
# If it fails, Terraform stops and the version that is running stays.
resource "google_cloud_run_v2_job" "setup_database" {
  depends_on = [
    google_project_service.run_api,
    google_secret_manager_secret_iam_member.secret_accessor,
    terraform_data.image,
  ]

  name     = "setup-database"
  location = var.region

  template {
    template {
      service_account = local.service_account
      max_retries     = 0
      timeout         = "600s"

      containers {
        image   = local.images["backend"]
        command = ["python", "setup_database.py"]

        env {
          name = "SUPABASE_URI_SECONDARY"
          value_source {
            secret_key_ref {
              secret  = var.database_secret_name
              version = var.database_secret_version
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

        resources {
          limits = {
            cpu    = "1"
            memory = "512Mi"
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
          secret = var.secret_name
          items {
            version = var.secret_version
            path    = local.settings_file
            mode    = 292 # 0444: the app doesn't run as root
          }
        }
      }
    }
  }
}

resource "terraform_data" "database" {
  # Also for a new database address, so that a wrong one stops here
  triggers_replace = [local.images["backend"], var.database_secret_version]

  provisioner "local-exec" {
    command = "gcloud run jobs execute ${google_cloud_run_v2_job.setup_database.name} --project=${var.project_id} --region=${var.region} --wait"
  }
}
