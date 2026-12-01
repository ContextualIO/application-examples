# Deploy an example to Dev or QA

## Check the CLI before enabling deployment

The npm release `@contextual-io/cli@0.17.0` has no `ctxl app` commands. Use an
Applications-capable build that supports `manifestVersion: 0`, the features in
your chosen manifest, and `app deploy` with `--dry-run` and `--yes`. If you only have 0.17.0, use
the examples' local commands and **Check examples**.

With a named Dev config provisioned, set `DEV_CONFIG_ID` to its ID. From the
example directory, check the runner's CLI with the same inputs the manifest
needs at deploy time.

```sh
ctxl app deploy --help
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
```

Deploy help must list `--dry-run` and `--yes`. The print command resolves the selected
stage locally using the named config. Check that the plan is complete and the
resources and stage values match the example. The deploy dry run below also
needs access to the target.

## Set up GitHub and the deploy runner

1. Enable Actions and protect the repository's `main` branch. Create GitHub Environments named `dev` and `qa`, restrict deployment branches to `main`, and set a required reviewer on `qa`. These settings require repository administration access and support for environment protection rules on your GitHub plan.
2. Assign each environment its own nonproduction tenant, deploy identity, and named CLI config. The stage selects manifest values. The config selects the tenant and silo. Both tenants can use the same nonproduction silo.
3. Register a dedicated Linux x64 self-hosted runner with the label `contextual-deploy`. Restrict access to the trusted deploy workflow on protected `main`, for example with a runner group's selected-workflow rule. Pull request checks run on GitHub-hosted runners. Install Git, Node.js 24 with npm, Docker with Compose and Buildx, and the CLI you checked above. For Workers, put the matching `docker-credential-ctxl` helper on `PATH` and grant the deploy identity image pull and push access for the target.
4. Provision the named configs with the approved endpoint metadata under the runner account. Supply the credentials through GitHub Environment secrets. The runner needs network access to the target APIs and to the package and image registries used by the selected example.

Set the following values on each GitHub Environment.

| Name | Kind | Value |
| --- | --- | --- |
| `CTX_CONFIG_ID` | Variable | ID of the named CLI config on the runner |
| `CTX_EXPECT_TENANT` | Variable | Exact tenant ID the config must select |
| `CTX_EXPECT_SILO` | Variable | Actual target silo, either `dev` or `qa` |
| `CTX_STATE_ROOT` | Variable | Absolute path to an existing, private, durable directory writable by the runner |
| `CONTEXTUAL_TOKEN` | Secret | Credential authorized to read and deploy the resources in this example on this tenant |
| `RATES_ORIGIN` | Variable | Optional HTTPS origin of a standalone Rates deployment for Shipping Quote |
| `DEMO_ACCESS_KEY` | Secret | Disposable key required by Environment Demo only |

**Managed Rust Inspections is a manual opt-in.** Actions selects a regular
`contextual.yaml` at the requested revision. The managed example uses
`contextual.managed.yaml`. To try it on a tenant, follow its README with a CLI that supports managed Worker packaging
and `imageFrom`, pull access to the pinned adapter, and a target with the
required templates, messaging, and Native Object connection.
[Managed Rust Inspections](../examples/managed-rust-inspections/README.md)

## Deploy to Dev and promote to QA

1. With the intended target config and deploy identity, review the first dry run before enabling the workflow for that target. From the example directory, run `ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --dry-run` with the example's required inputs. If the tenant already holds resources with the same IDs, inventory their IDs and versions and review how the CLI will handle them.
2. With repository write access, open **Actions → Deploy an example → Run workflow**. Select `main`, enter the directory name under `examples/` (for example, `rates`), and choose `dev`. Leave `revision` blank for the dispatch commit or enter a full lowercase commit SHA in its history.
3. Record the selected SHA from the run summary. Follow the example's README to verify the deployed result. For Rates, request a rate from the Dev Worker origin. For Maintenance Desk, start at the Agent URL to exercise the Flow and dispatch Worker.
4. Dispatch the same example from `main` with stage `qa` and the full 40-character SHA verified in Dev. The workflow checks the SHA and its ancestry. The QA reviewer checks the Dev run, SHA, and live result before approving the QA environment. Verify the example against the QA endpoint or resources after the run.

The workflow checks out the selected application revision, verifies the named
config against the expected tenant and silo, and previews the deploy. A successful dry run proceeds directly to apply. GitHub
environment approval happens before this job starts.

To add an example, keep its manifest and source under `examples/<name>/`,
using lowercase letters and digits separated by single hyphens. Include a
regular `contextual.yaml` with `dev` and `qa` stages and add its Compose build to **Check examples** if it uses a public image.

## If you move an example into its own repository

The example's README, manifest, and source move together. For Actions, keep
workflows in `.github/workflows/` at the new repository root. The shared
workflows expect `examples/<name>/`. Retain that directory
or replace the matrix, example selector, and source path with
the single new root. Keep the protected-ref check, tenant check, separate
GitHub Environments, and durable deploy state. Run the documented dry run
against the new target before enabling deployment.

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
resources and Service Release pins in place, especially for Service Handoff
and the shared Equipment Catalog.
