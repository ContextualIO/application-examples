# Equipment Catalog

An application that manages one Object Type and seeds a synthetic equipment record. It intentionally has no Agent or Worker. Use it when a separate solution should own equipment while others read it. The Maintenance Desk also runs without this application using its own copy of the bootstrap definition.

## Deploy to a test tenant

Use a CLI build with the Applications commands. CLI 0.17.0 lacks them. Set `DEV_CONFIG_ID` to the name of your nonproduction config. The preview reads this config to resolve the plan. The dry run checks the target.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --dry-run
```

After reviewing the plan, deploy to a fresh nonproduction tenant and read back `example-equipment` record `10000000-0000-4000-8000-000000000001` (Cooling pump 3). The desk's shared-catalog preflight requires that record in the same tenant. Select a separate config and `--stage qa` for the other stage. Do not reuse a target where the default desk manifest already manages `example-equipment`.

## GitHub Actions

In the examples repository, run **Deploy an example** with example `equipment-catalog` and stage
`dev`. Verify the deployment using the checks above, then use the same
example with stage `qa` and the full Dev-verified commit SHA. See the [deployment guide](../../.github/DEPLOY.md) for runner and target setup.
