# keyboardbilingual.com on Google Cloud Run

`./deploy.sh` in the main folder does everything. It prepares what Terraform needs and then runs Terraform here. `./destroy.sh` takes it all off the internet again.

| File | What it does |
|---|---|
| `images.tf` | Builds the two images and pushes them, if the code has changed |
| `database.tf` | Runs `backend/setup_database.py` as a Cloud Run job, before the backend is updated |
| `backend.tf`, `frontend.tf` | The two services |
| `variables.tf` | Addresses and names. Nothing secret |
| `common.sh` | Names and helpers for `deploy.sh` and `destroy.sh` |

## Where things are kept

| What | Where |
|---|---|
| The backend's settings (the lines in `backend/.env.example`) | Secret Manager. `deploy.sh` finds the secret by its contents |
| The database address with its password | Secret Manager, `database-uri` |
| Terraform's records | The private bucket `apis-419919-terraform-state` |

The settings in `backend.tf` win over the same names in the secret.

## Changing the database password

Add the new Session pooler address, with the password in it, as a new version. It stays invisible while you paste it:

```bash
read -rsp "New address: " ADDRESS; printf %s "$ADDRESS" | gcloud secrets versions add database-uri --project=apis-419919 --data-file=-
```

Then run `./deploy.sh`. It tries the new address before the backend gets it. Replace `@ # / ? & %` in the password with `%40 %23 %2F %3F %26 %25`.

## Changing another setting

In [Secret Manager](https://console.cloud.google.com/security/secret-manager?project=apis-419919), open the secret, choose **New version**, and paste all the lines with your change. Then run `./deploy.sh`.

## Going back to an older version

```bash
git checkout COMMIT && ./deploy.sh
```

The commit has to be one that has `deploy.sh`. `git checkout main` brings you back. For older ones, use **Manage traffic** on the service's page in Cloud Run.

## Domains

The domains point to the services through Cloud Run's domain mappings. `deploy.sh` creates the ones that are missing, and `destroy.sh` deletes them. The DNS records are the same every time, so they never have to change.

## Taking it offline and back

```bash
./destroy.sh
```

It shows what it deletes and only goes on after you type `keyboardbilingual.com`. This stays: the database at Supabase, the logins at Amazon Cognito, the secrets, Terraform's records, and the empty image repository. learn-colemak.vercel.app stays online, but nobody can log in there, because it uses the same backend.

`./deploy.sh` brings everything back. The services are online after a few minutes, but the domains can take from 15 minutes to 24 hours, because Google makes new certificates.

Terraform by itself refuses to delete the two services. `destroy.sh` lifts that with a file that only exists while it runs.
