# Equipment Downtime

> [!NOTE]
> Use this example with [Equipment Catalog](https://github.com/ContextualIO/application-examples/blob/main/examples/catalog-workers/README.md) when an Application adds its own Object Type next to one another Application already owns. Deploy it after Equipment Catalog on the same tenant.

The Application owns one Object Type, `example-equipment-downtime`, and references Catalog's `example-equipment` without defining it. It deploys no Workers, Agents, or seed rows; every downtime entry is a live record entered on the tenant.

| Manifest entry | Type ID location | What it does |
| --- | --- | --- |
| `objectTypes.equipment` | `id: example-equipment` in `contextual.yaml` | References the type by ID only. Deployment checks that it exists on the target and never writes it. |
| `objectTypes.downtime` | `"id"` in `types/downtime.json` | Defines downtime entries. Its `equipment` relation (`typeRef: native-object:example-equipment/id`) links each entry to an equipment record by `equipmentId`. |

Equipment Catalog sets the same `example-equipment` ID in its own `types/equipment.json`. See [where each type ID lives](https://github.com/ContextualIO/application-examples/blob/main/examples/catalog-workers/README.md#object-types). If you rename that type, change it in both places in this example: the `id` in `contextual.yaml` and the relation's `typeRef` in `types/downtime.json`.

## Preview and deploy

Use a `ctxl` that has the `app print` and `app deploy` commands. `--stage` selects the manifest's Dev or QA values; `--config-id` selects the tenant and silo, so check both before you deploy. Deploy Equipment Catalog to the tenant first. Then, with the same config, run from this directory:

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run
```

The plan marks `example-equipment` with `reference: true`, has no seed data, and orders one save, for `example-equipment-downtime`. If `example-equipment` is missing on the tenant, the dry run stops with `type-missing`. After reviewing the dry run, remove `--dry-run` to deploy.

In the Console, add an equipment record, then add a downtime entry for it. The relation shows the equipment's name. Use the QA config and the same source revision for QA.

In the [examples repository](https://github.com/ContextualIO/application-examples), run **Deploy an example** with `catalog-workers` and then `equipment-downtime`, each to Dev before QA. See the [deployment guide](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md). If you copied this directory into its own repository, that workflow's `examples/<name>/` paths don't apply. Adapt it as described in [If you move an example into its own repository](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
