# Maintenance Desk

Look up a maintenance ticket and see which crew should handle it. The HTTP Agent runs the lookup Flow. The Flow reads the ticket and its related equipment record with Native Object nodes, then sends just the priority to a separate dispatch Worker. The same urgent ticket goes to `dispatch` during the Dev daytime shift and `on-call` during the QA after-hours shift.

```text
types/ and data/     equipment and ticket schemas, relation, and sample records
flows/lookup/       HTTP route, Native Object nodes, and small function files
agents/desk.json    HTTP Agent; the manifest binds it to the saved Flow
workers/dispatch/   standalone container and stage-specific dispatch rule
```

## Deploy to a test tenant

Use a CLI build with the Applications commands. CLI 0.17.0 lacks them. Set `DEV_CONFIG_ID` to the name of your Dev config.

Use an authorized nonproduction config for a target that supports HTTP Flow Agents, Native Objects, and Workers. The Agent definition pins Flow Agent image `5.20.6`. Check that this image is available in the target's Agent image list. The HTTP Flow Agent uses the Small Agent preset ID from the Console. If your target uses a different preset catalog, use the matching ID in `agents/desk.json`. The dispatch Worker separately uses the Workers preset name `small`. The Agent runtime supplies the Native Object connection. The manifest binds the Agent to the saved Flow version and passes the target-specific Worker origin to the Agent, so `app print` needs the target's config even for an offline preview.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --dry-run
```

After reviewing the plan, remove `--dry-run` or dispatch the repository's **Deploy an example** workflow. When the Agent is running, use its actual Agent URL:

```sh
curl -fsS "$AGENT_ORIGIN/tickets/20000000-0000-4000-8000-000000000001"
```

Expect equipment `Cooling pump 3` and queue `dispatch`. Deploy the same revision to a separate QA target with `--stage qa` and its own config. Expect the same ticket and equipment, with queue `on-call`. Use synthetic data only: the example does not implement application-level access checks.

The SDK example reads a ticket and its equipment record directly. Set
`NATIVE_OBJECT_ORG_ID` and `CONTEXTUAL_SILO` for the target, and supply
`NATIVE_OBJECT_BEARER_TOKEN` with read access to both Object Types.

```sh
npm ci
node lookup-ticket.mjs 20000000-0000-4000-8000-000000000001
```

In each target, confirm that the saved Agent's `flow` field is `example-maintenance-lookup#<version>` and that the version matches the Flow saved by that deployment. Record the running Worker revision and the response from the Agent URL above. Checking the Worker directly doesn't verify the Agent's Flow binding.

## Option: use an existing equipment catalog

The default manifest owns both Object Types and their seed data. The optional `contextual.shared-catalog.yaml` uses the same Flow, Agent, Worker, and ticket definition. The CLI checks that `example-equipment` and the equipment row named by the seeded ticket already exist in the target tenant. Equipment Catalog owns the schema and row. The ticket relation still uses the equipment type's primary key.

Choose one owner for `example-equipment` in each tenant. For the shared option, start with a fresh test target and deploy Equipment Catalog there first. From this directory, preview the desk with the same config.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --file contextual.shared-catalog.yaml --compose-reader subset
```

The plan lists the equipment type and record as references and contains seed data only for tickets. Use the same `--file` for the desk's dry run and deployment. The dry run checks the references against the target. After deployment, run the same ticket lookup and check that the catalog's schema and row are unchanged.

## GitHub Actions

In the examples repository, run **Deploy an example** with example `maintenance` and stage
`dev`. Verify the deployment using the checks above, then use the same
example with stage `qa` and the full Dev-verified commit SHA. See the [deployment guide](../../.github/DEPLOY.md) for runner and target setup.
