# Deploy an example to Dev or QA

## Preview locally before enabling deployment

With a named Dev config provisioned, set `DEV_CONFIG_ID` to its ID. From the
example directory, check the runner's CLI with the same inputs the manifest
needs at deploy time. For Managed Greeting, package the Node handler first.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
```

The print command resolves the selected stage locally using the named config. Check that the plan is complete and the resources and stage values match the example. The deploy dry run below also needs access to the target.

## Set up GitHub and the deploy runner

1. Enable Actions and protect the repository's `main` branch. Create GitHub Environments named `dev` and `qa`, restrict deployment branches to `main`, and set a required reviewer on `qa`. These settings require repository administration access and support for environment protection rules on your GitHub plan.
2. Assign each environment its own nonproduction tenant, deploy identity, and named CLI config. The stage selects manifest values. The config selects the tenant and silo. Both tenants can use the same nonproduction silo.
3. Register a dedicated Linux x64 self-hosted runner with the label `contextual-deploy`. Restrict access to the trusted deploy workflow on protected `main`, for example with a runner group's selected-workflow rule. Pull request checks run on GitHub-hosted runners. Install Git, Node.js 24 and pnpm 11.4, Docker with Compose and Buildx installed system-wide, and a `ctxl` with the Applications commands (`ctxl app print` and `ctxl app deploy`). The deploy job points `DOCKER_CONFIG` at a fresh directory for each run, so Docker doesn't find plugins installed per user under `~/.docker/cli-plugins`. For Workers, put the matching `docker-credential-ctxl` helper on `PATH` and grant the deploy identity image pull and push access for the target.
4. Provision the named configs with the approved endpoint metadata under the runner account. Supply the credentials through GitHub Environment secrets. The runner needs network access to the target APIs and to the package and image registries used by the selected example.

Set the following values on each GitHub Environment.

| Name | Kind | Value |
| --- | --- | --- |
| `CTX_CONFIG_ID` | Variable | ID of the named CLI config on the runner |
| `CTX_EXPECT_TENANT` | Variable | Exact tenant ID the config must select |
| `CTX_EXPECT_SILO` | Variable | Actual target silo, either `dev` or `qa` |
| `CTX_STATE_ROOT` | Variable | Absolute path to an existing, private, durable directory writable by the runner |
| `CONTEXTUAL_TOKEN` | Secret | Credential authorized to read and deploy the resources in this example on this tenant |
| `RATES_ORIGIN` | Variable | Optional HTTPS origin of an external rates service for Shipping Quote; leave unset to use its bundled `rates` container |
| `SITE_ID` | Variable | Existing Site ID required by Managed Site (exported as `DEV_SITE_ID` or `QA_SITE_ID`) |
| `WORK_ORDERS_SITE_ID` | Variable | Existing Site ID required by Work Orders (exported as `DEV_WORK_ORDERS_SITE_ID` or `QA_WORK_ORDERS_SITE_ID`) |
| `SERVICE_PORTAL_ADMIN_SITE_ID`, `SERVICE_PORTAL_CLIENT_SITE_ID` | Variable | Existing staff and client Site IDs required by Service Portal (exported with a `DEV_` or `QA_` prefix) |
| `WORKER_ADAPTER_IMAGE` | Variable | Optional image that packages Managed Greeting, such as an approved mirror; defaults to `images.contextual.io/worker/base/worker-adapter-node:0.11.0`. The image build still pulls the default. |
| `CATALOG_API_KEY` | Secret | Bearer key shared by Equipment Catalog’s API and scheduled Workers (exported as `DEV_CATALOG_API_KEY` or `QA_CATALOG_API_KEY`) |
| `QUOTE_API_KEY` | Secret | Disposable bearer key required by Shipping Quote's public API (exported as `DEV_QUOTE_API_KEY` or `QA_QUOTE_API_KEY`) |
| `STATUS_API_TOKEN` | Secret | Disposable bearer token required by Legacy Service Handoff (exported as `DEV_STATUS_API_TOKEN` or `QA_STATUS_API_TOKEN`) |
| `WORK_ORDERS_API_KEY` | Secret | Shared server-to-server bearer token required by Work Orders (exported as `DEV_WORK_ORDERS_API_KEY` or `QA_WORK_ORDERS_API_KEY`) |
| `SERVICE_PORTAL_ADMIN_API_KEY`, `SERVICE_PORTAL_CLIENT_API_KEY` | Secret | Separate bearer tokens the staff and client Sites use for Service Portal's API Worker (exported with a `DEV_` or `QA_` prefix) |

Actions selects a regular `contextual.yaml` at the requested revision. For Managed Greeting, the runner needs pull access to the Node adapter image. `ctxl workers configure-docker` sets up the target's own registry, which can differ from `images.contextual.io`. The workflow packages the release into `build/` before running `app print`. The generated `build/Dockerfile` starts from the default adapter even when `WORKER_ADAPTER_IMAGE` selects another packager. A failed print stops the job before dry run or deploy. [Managed Greeting](../examples/managed-http/README.md)

## Deploy to Dev and promote to QA

1. With the intended target config and deploy identity, review the first dry run before enabling the workflow for that target. From the example directory, run `ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run` with the example's required inputs. If the tenant already holds resources with the same IDs, inventory their IDs and versions and review how the CLI will handle them.
2. With repository write access, open **Actions → Deploy an example → Run workflow**. Select `main`, enter the directory name under `examples/` (for example, `catalog-workers`), and choose `dev`. Leave `revision` blank for the dispatch commit or enter a full lowercase commit SHA in its history.
3. Record the selected SHA from the run summary. Follow the example's README to verify the deployed result. For Equipment Catalog, follow its README to read equipment classes through the Dev API Worker. For Equipment Downtime, deploy Equipment Catalog to the same environment first.
4. Dispatch the same example from `main` with stage `qa` and the full 40-character SHA verified in Dev. The workflow checks the SHA and its ancestry. The QA reviewer checks the Dev run, SHA, and live result before approving the QA environment. Verify the example against the QA endpoint or resources after the run.

The workflow checks out the selected application revision, verifies the named
config against the expected tenant and silo, and previews the deploy. A successful dry run proceeds directly to apply. GitHub
environment approval happens before this job starts.

To add an example, keep its manifest and source under `examples/<name>/`,
using lowercase letters and digits separated by single hyphens. Include a
regular `contextual.yaml` with `dev` and `qa` stages. In **Check examples**, add each Node project to the `pnpm` job's matrix, and its Compose or Docker build to the `check` job's matrix if it uses a public image.

## If you move an example into its own repository

The example's README, manifest, and source move together. For Actions, keep
workflows in `.github/workflows/` at the new repository root. The shared
workflows expect `examples/<name>/`. Retain that directory
or replace the matrix, example selector, and source path with
the single new root. Keep the protected-ref check, tenant check, separate
GitHub Environments, and durable deploy state. Run the documented dry run
against the new target before enabling deployment.

## Seed defaults into an Object Type

An Object Type's optional `data` field points to a JSON Lines file. Each row needs an explicit value for the type's primary key. The selected tenant config determines where rows are written; the file applies to every stage that deploys this definition.

On deploy, the CLI looks up each key in the target. It creates a missing row and leaves an existing row unchanged, even if the file has different values. Removing a row from the file does not delete it from the tenant. If you remove a tenant row but leave its key in the file, the next deploy creates it again.

Rows are applied individually, not as an all-or-nothing batch. If a deploy stops partway through, a retry still checks each key, preserves any rows already created, and attempts the ones that are missing. A dry run does not insert records.

Use seed data only to add missing application-owned defaults intended for every environment, such as the equipment classes in [Equipment Catalog](../examples/catalog-workers/README.md). Don't put tenant or user records or environment-specific data there. These examples have no dedicated Application deployment method for per-environment data.

## Compose reader

No flag is needed. The CLI uses Docker Compose if it is available and its built-in reader otherwise. Use `--compose-reader subset` only when you want to parse a supported file without invoking Docker Compose. Keep the reader the same for preview and deploy; Docker can make implicit network settings explicit. Building images still requires Docker.

## Deploy state

The workflow stores `.contextual` under `CTX_STATE_ROOT`, keyed by repository
ID, example, stage, silo, and tenant ID. Use the same durable directory on
subsequent runs, including retries after a failed deploy. The CLI uses this
state to reconcile the resources it previously managed.

## Clean up a disposable deployment

Before applying, note the resource IDs the dry run will create or update.
When you're done, use the target's Console to stop Workers or Agents created
for the example. Remove resources and seed records only if they were created
for this run and aren't referenced by another application. Leave existing
resources and Service Release pins in place, especially for Legacy Service Handoff
and the shared Equipment Catalog.
