# Environment demo

This Worker reads a title and a demo key from its process environment. Its page
returns the title only when the request includes the key. Use a disposable
value for local requests and a separate value for each deployment.

## Run locally

Use Node 24. From this directory, create your local settings.

```sh
cp .env.example .env
```

Edit `.env` and set `DEMO_ACCESS_KEY` to a throwaway value, then start the server.
Git ignores `.env`, and the Docker build context contains only `src/`.

```sh
node --env-file=.env src/server.mjs
```

`/healthz` needs no key. A request to `/` without the key returns 401. For local
testing, substitute the disposable value you entered:

```sh
curl -i http://127.0.0.1:8080/healthz
curl -i http://127.0.0.1:8080/
curl -i -H 'Authorization: Bearer YOUR_DISPOSABLE_VALUE' http://127.0.0.1:8080/
```

To verify the container build locally with Docker Compose, run `docker compose build`.

## Preview and deploy

Use a CLI build with the Applications commands. CLI 0.17.0 lacks them. Set
`DEV_CONFIG_ID` and `QA_CONFIG_ID` to your CLI config names. Set `DEMO_ACCESS_KEY` in the shell before running either preview.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
ctxl app print --stage qa --config-id "$QA_CONFIG_ID" --compose-reader subset
```

Supply the Dev value of `DEMO_ACCESS_KEY` in the target environment, then run the dry run.

```sh
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --dry-run
```

The manifest sets a different `DEMO_TITLE` for each stage. It reads
`DEMO_ACCESS_KEY` from your environment and maps it into the Worker under
`secrets`. The CLI masks secret values in normal plan output. Review the
dry-run plan before removing `--dry-run`.

## Set the same values in Contextual Console

For a Worker configured directly in the Console, add `DEMO_TITLE` as an
environment variable and `DEMO_ACCESS_KEY` as a secret. Use the same runtime
names as the manifest. For an application-managed Worker, change its manifest
and the deployment credential source instead of maintaining a second copy by
hand. Redeploy or restart the Worker so the process picks up changed values.

## Deploy from GitHub Actions

In the examples repository, use **Deploy an example** with example `environment`.
Add `DEMO_ACCESS_KEY` as a GitHub Environment secret for each target. Never
commit the key or put it in a workflow dispatch input. See the [deployment guide](../../.github/DEPLOY.md) for target setup and promotion.
