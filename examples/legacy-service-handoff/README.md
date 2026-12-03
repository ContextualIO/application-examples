# Legacy Service Handoff

> [!NOTE]
> Use this example to bring an existing Flow and Agent under an Application without renaming them. For new work, start with [Work Orders](https://github.com/ContextualIO/application-examples/blob/main/examples/work-orders/README.md).

The Application keeps two things straight: `flows/status.json` is a Flow you can open in the Flow Editor, and every deploy pins the Agent to the exact Flow revision that deploy saved. A public Connection with a protected `Authorization` header rides along to show secret composition.

| Resource | ID | Source |
| --- | --- | --- |
| Connection | `example-handoff-status-api` | `connections/status.json` |
| Flow | `example-handoff-status-flow` | `flows/status.json` |
| Agent | `example-handoff-status-agent` | `agents/status.json` |

The Agent serves `GET /status` with `{"message":"application-managed"}`. The Connection targets a reserved `.invalid` hostname and the Flow never calls it, so the example needs no external service. Deploying updates existing records with these IDs; it does not transfer ownership from an installed Service or change an existing Service Release.

## Open the Flow

`flows/status.json` is the only copy of the Flow. Its `node_red_data.flows` array holds the Node-RED nodes; the rest of the file is the Flow record.

- **Open the deployed Flow:** in the Console, go to **Flows** and choose **Open Flow Editor** on `example-handoff-status-flow`.
- **Import the file's nodes:** the editor's Import dialog takes the node array, not the Flow record. Print it, then paste it under ☰ → **Import** → **Clipboard**.

  ```sh
  jq '.node_red_data.flows' flows/status.json
  ```

To keep a change made in the editor, use ☰ → **Export** → **current flow** → **Copy to clipboard**, replace `node_red_data.flows` in `flows/status.json` with the copied array, and redeploy. The next deploy otherwise replaces the editor's nodes with the file's.

## How the Agent stays pinned

`agents.status.flow` is `!ref flows.status.id`. Deploy saves the Flow first, then saves the Agent with `flow` set to `example-handoff-status-flow#<revision>`, the revision that save returned. A later Flow Editor save creates a newer revision but leaves the Agent on the pinned one until the next deploy.

## Protected header and Agent environment

`statusApiToken` is declared with `secret: true` and read through `fromEnv` (`DEV_STATUS_API_TOKEN` in Dev, `QA_STATUS_API_TOKEN` in QA). The manifest composes `Bearer ${var.statusApiToken}` into the Connection's `Authorization` header and the Agent's `STATUS_API_AUTH` environment value. At deploy time, the CLI checks that the target encrypts both fields and redacts the token from output and `.contextual/state.json`.

## Preview

Use a `ctxl` that has the `app print` and `app deploy` commands, and run them from this directory, where `contextual.yaml` lives. `--stage` selects the manifest's Dev or QA values; `--config-id` selects the tenant and silo, so check both before you deploy. Set `DEV_CONFIG_ID` and `QA_CONFIG_ID` to existing CLI configs and export a disposable token per stage:

```sh
export DEV_STATUS_API_TOKEN=YOUR_DEV_DISPOSABLE_VALUE
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
```

In the plan, check that:

- `order` saves the Connection, then the Flow, then the Agent.
- `slots` lists `agents.status.flow` as `deploy-time`, filled by the Flow save.
- `secrets.statusApiToken` has `state: "set"`, lists `agents.status` and `connections.status` under `requiredBy`, and never prints the token.

Repeat with `QA_STATUS_API_TOKEN`, `--stage qa`, and `$QA_CONFIG_ID`.

## Hand off existing records in a test tenant

Use a nonproduction target with versioned Connection, Flow, and Agent records and Flow Agent image `5.20.6`. `agents/status.json` uses the Small Agent preset ID from the Console; check it against your target. To prepare a disposable target, create Flow `example-handoff-status-flow` in the Console, import the file's nodes, change the response message to `legacy`, and save. Then create the Agent from `agents/status.json` with `flow` set to that saved Flow ID and revision. If an installed Service or another deployment still manages any of the three records, resolve that with its owner first.

1. Inventory the existing records. Deploy saves the Connection first and replaces an existing Connection's endpoint and headers, so record it too. The first command prints only header names, never their values:

   ```sh
   ctxl records get native-object:api-configuration/example-handoff-status-api \
     --config-id "$DEV_CONFIG_ID" | jq '{apiId, version: ._metaData.version, endpoint, headers: [.headers[]?.key]}'
   ctxl records get native-object:flow/example-handoff-status-flow \
     --config-id "$DEV_CONFIG_ID" | jq '{id, version: ._metaData.version}'
   ctxl records get native-object:agent/example-handoff-status-agent \
     --config-id "$DEV_CONFIG_ID" | jq '{id, version: ._metaData.version, flow}'
   ```

2. Confirm the tenant and silo with `ctxl config get "$DEV_CONFIG_ID" --json`, then run `ctxl app deploy --config-id "$DEV_CONFIG_ID" --stage dev --dry-run`. The dry-run field diff covers Object Types and Workers, so compare the Connection, Flow, and Agent against the inventory from step 1.

3. Deploy and check the pin against this deploy's Flow revision. Set `AGENT_ORIGIN` to the running Agent's origin first.

   ```sh
   receipt=$(ctxl app deploy --config-id "$DEV_CONFIG_ID" --stage dev --json) &&
     revision=$(printf '%s' "$receipt" | jq -er 'select(.ok) | .bindings["flows.status"].version | numbers') &&
     pin=$(ctxl records get native-object:agent/example-handoff-status-agent \
       --config-id "$DEV_CONFIG_ID" | jq -er '.flow') &&
     test "$pin" = "example-handoff-status-flow#$revision" &&
     curl -fsS "$AGENT_ORIGIN/status"
   ```

   Expect `{"message":"application-managed"}`. Keep the target's `.contextual` deploy state and make later changes in these files.

## Legacy Service Releases

If a legacy consumer still needs a Service Release, publish one separately from a Service that lists the three records as version-pinned peers. Pin the Flow peer to the revision in the Agent's `flow` field, not the latest revision. An existing release keeps its snapshot, so after a redeploy advances revisions, update the peer pins and create a new release. Use only disposable tokens, because a legacy release can include complete dependency data.

## Deploy through GitHub Actions

In the [examples repository](https://github.com/ContextualIO/application-examples), add `STATUS_API_TOKEN` as a GitHub Environment secret in `dev` and `qa`. **Deploy an example** with `legacy-service-handoff` exports it as `DEV_STATUS_API_TOKEN` or `QA_STATUS_API_TOKEN`. Inventory existing records before dispatch, check the Flow pin and `/status` in Dev, then repeat in QA with the same commit. Each target assigns its own revisions. See the [deployment guide](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md).

If you copied this directory into its own repository, that workflow's `examples/<name>/` paths don't apply. Adapt it as described in [If you move an example into its own repository](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
