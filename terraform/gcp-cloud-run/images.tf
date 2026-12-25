# Each image is named after its contents, so Terraform notices when the code has changed,
# builds only what did, and Cloud Run gets a new image name to deploy.
locals {
  repo_root = abspath("${path.module}/../..")

  # The files that end up in the images (compare with backend/ and frontend/.dockerignore)
  source_files = {
    backend = [
      for file in fileset("${local.repo_root}/backend", "**") : file
      if length(regexall("(^|/)(\\.env[^/]*|\\.git|__pycache__|\\.pytest_cache|venv[^/]*|instance|tests)(/|$)|\\.db$", file)) == 0
    ]
    frontend = [
      for file in setunion(
        # Not "**", which would also go through node_modules
        fileset("${local.repo_root}/frontend", "*"),
        fileset("${local.repo_root}/frontend", "{public,src}/**"),
      ) : file
      if length(regexall("(^|/)\\.env[^/]*$", file)) == 0
    ]
  }

  images = {
    for name, files in local.source_files : name => format(
      "%s-docker.pkg.dev/%s/%s/%s_image:%s", var.region, var.project_id, var.artifact_repo, name,
      substr(sha256(join("\n", [for file in files : "${file} ${filesha256("${local.repo_root}/${name}/${file}")}"])), 0, 16)
    )
  }
}

resource "terraform_data" "image" {
  for_each         = local.images
  triggers_replace = each.value

  provisioner "local-exec" {
    working_dir = local.repo_root
    command     = "docker build --platform linux/amd64 -t ${each.value} ${each.key} && docker push ${each.value}"
  }
}
