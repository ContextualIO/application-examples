# Managed Rust inspections

This example requires support for `workers.*.managed.package` and `imageFrom` in the Applications CLI. Use the `contextual.managed.yaml` manifest with a CLI that supports managed Worker packaging.

The intake Worker accepts `POST /inspections/<id>` and publishes a synthetic forklift inspection through the Rust `contextual-worker` SDK. It uses the inspection ID as the message key and returns `202` after the publish succeeds. The event Worker uses the ID in the payload as the primary key in `example-managed-inspection-receipt`, including after redelivery.

Both Workers use one packaged Rust binary and select different handlers. The event Worker uses the managed event template with zero minimum replicas, one maximum replica, and a backlog target of two messages per replica. Two is the minimum backlog target accepted by the managed event Worker API. That target does not set the wake-up threshold.

## Build the Worker

Building the Rust executable requires Docker with `linux/amd64` support. The pinned `worker-adapter-rust` 0.8.0 image supplies the `contextual-worker` crate. A fresh builder needs registry access and the Cargo dependencies in `Cargo.lock`. On ARM it also downloads the AMD64 cross-toolchain. Build the executable into `build/`.

```sh
docker buildx build --platform linux/amd64 --output type=local,dest=build .
```

## Preview with a managed Applications build

With a CLI build that supports the managed manifest, set `DEV_CONFIG_ID` to the name of your test config and print the plan from this directory after building `./build/worker-bin`.

```sh
ctxl app print --file contextual.managed.yaml --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
```

Use `--stage qa` and the QA config for the other target. Look for one image build and two image slots pointing to the intake Worker. Deploy uses the adapter's packager to turn the executable and `worker.json` into the shared image.

## Verify on an authorized test tenant

Use a test tenant with both managed templates (`managed-http-worker` and `managed-event-worker`) at version `0.11.0`, messaging, and the `native-object-api` managed connection. Pass `--file contextual.managed.yaml` to the managed build's deploy command. Pass `--ignore-instances` so the CLI can finish while the event Worker is idle at zero replicas. Verify both Workers by submitting an inspection and reading its receipt.

The intake accepts lowercase letters, digits, and hyphens in IDs of up to 48 characters, starting with a letter or digit.

```sh
curl -fsS -X POST "$INTAKE_ORIGIN/inspections/demo-001"
curl -fsS -X POST "$INTAKE_ORIGIN/inspections/demo-002"
```

Each request returns its inspection ID. This smoke test uses two distinct IDs so you can check that both events are delivered. Read both IDs from `example-managed-inspection-receipt` and check that `equipment` is `forklift`. The receipts may take time to appear as the event Worker starts from zero. While it is running, post the same ID again and check that the receipt is unchanged after the event is processed. This endpoint is for synthetic fixtures in a test tenant.

The managed templates at version `0.11.0` use `managed-host-rust` `0.17.0`. Broker delivery, scale-from-zero, and receipt creation require a running tenant.
