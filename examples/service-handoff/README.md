# Service handoff

Use an Application to update an existing status Flow and HTTP Agent without changing either ID. This does not transfer ownership or change an existing Service Release. The Agent serves `GET /status` with `{"message":"application-managed"}` and runs the exact Flow revision saved by the deploy. The Application also creates a public Connection with a reserved `.invalid` hostname. The Flow does not call it.

| Resource | ID |
| --- | --- |
| Connection | `example-handoff-status-api` |
| Flow | `example-handoff-status-flow` |
| Agent | `example-handoff-status-agent` |

## Preview changes

To inspect the deployment plan, use a CLI build with the Applications commands. CLI 0.17.0 lacks them. Set `DEV_CONFIG_ID` and `QA_CONFIG_ID` to the names of existing CLI configs.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
ctxl app print --stage qa --config-id "$QA_CONFIG_ID" --compose-reader subset
```

In both plans the Flow precedes the Agent. The `agents.status.flow` slot takes its version at deploy time. Checking the saved pin and the running endpoint requires a test tenant.

## Hand off existing records in a test tenant

Use an authorized nonproduction CLI config, a `ctxl` build that supports `ctxl app print` and `ctxl app deploy`, and a target with versioned Connection, Flow, and Agent records plus Flow Agent image `5.20.6`. The Agent definition uses the Small Agent preset ID from the Console; check it against your target before copying the definition.

Start with the sample Flow and Agent IDs already present as standalone legacy records. To prepare those records in a disposable target, use copies of the supplied definitions, change the Flow's response message to `legacy`, and set the Agent's `flow` to the saved legacy Flow ID and revision. Start with the Connection ID unused. If an installed Service or another deployment still manages either record, resolve that handoff with its owner before applying the Application.

1. Inventory the existing Flow and Agent records with `ctxl records get` and record their IDs, `_metaData.version`, and the Agent's `flow` field. Compare them against the definitions in `flows/status.json` and `agents/status.json` before deploying.

   ```sh
   ctxl records get native-object:flow/example-handoff-status-flow \
     --config-id "$DEV_CONFIG_ID" | jq '{id, version: ._metaData.version}'
   ctxl records get native-object:agent/example-handoff-status-agent \
     --config-id "$DEV_CONFIG_ID" | jq '{id, name, version: ._metaData.version, flow}'
   ```

2. Confirm the config's tenant and silo with `ctxl config get "$DEV_CONFIG_ID" --json`, then run a dry run from this directory. Deployment updates existing records with matching IDs. The field diff in this CLI build covers Object Types and Workers. Use the inventory from step 1 to review the Flow and Agent changes.

   ```sh
   ctxl app deploy --config-id "$DEV_CONFIG_ID" \
     --stage dev --compose-reader subset --dry-run
   ```

3. After reviewing the handoff plan, remove `--dry-run` to deploy. Read back the same IDs and confirm the Agent's `flow` pin matches the Flow's new `_metaData.version`:

   ```sh
   ctxl records get native-object:flow/example-handoff-status-flow \
     --config-id "$DEV_CONFIG_ID" | jq '{id, version: ._metaData.version}'
   ctxl records get native-object:agent/example-handoff-status-agent \
     --config-id "$DEV_CONFIG_ID" | jq '{id, name, version: ._metaData.version, flow}'
   curl -fsS "$AGENT_ORIGIN/status"
   ```

   Set `AGENT_ORIGIN` to the running Agent's origin. Expect `{"message":"application-managed"}`.

4. Keep `.contextual` deploy state intact for that target, and make subsequent changes in the Application files before redeploying.

## Release a legacy Service version separately

For a legacy consumer that needs a Service Release, use a source Service with the three sample records as **version-pinned peers**. The Application remains the writer of those records. Set the peer pins to the revisions you read back after deploy, including the Flow revision named by the Agent. Through the legacy Services API, validate at `POST /api/v1/services/<service-id>/releases-validate` and create the release at `POST /api/v1/services/<service-id>/releases` with `{"releaseTrack":"development"}`. Limit this exercise to the credential-free sample records. Legacy releases can include complete dependency data.

Read back the version reported by the release operation. Record the member IDs and versions without printing dependency bodies:

```sh
ctxl servicereleases get "$SERVICE_ID" \
  --version "$RELEASE_VERSION" --config-id "$DEV_CONFIG_ID" |
  jq '{id, version, peers: [.dependencies.peer[] | {typeId, instanceId, version}]}'
```

An Application redeploy advances the changed record revisions. An existing Service Release keeps its original snapshot. To publish the changes, update the Service's peer pins and create a new release.

## Deploy through GitHub Actions

In the examples repository, the **Deploy an example** workflow deploys the Application. Inventory any existing records before dispatch. Check the saved IDs, Flow pin, and `/status` in Dev, then repeat those checks in QA using the same source commit and the QA config. Each target assigns its own record revisions. Publish a legacy Service Release separately if a consumer needs one.
