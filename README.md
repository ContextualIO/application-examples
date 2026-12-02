# Contextual application examples

This repository contains Contextual applications you can run or deploy independently. Each regular `contextual.yaml` defines one application. Shipping Quote and Maintenance Desk show how multiple components can ship together. Rates and Equipment Catalog can also be deployed separately and referenced by their consumers.

## Run the Rates API locally

Use Node.js 24 to start the service. This path needs no package install, Docker, Contextual CLI, or
tenant credentials.

```sh
cd examples/rates
PORT=18080 BASE_CENTS=400 DEPLOY_STAGE=dev node src/server.mjs
```

In a second terminal, request a rate.

```sh
curl -fsS 'http://127.0.0.1:18080/v1/rates?postalCode=55401'
```

```json
{"zone":"local","perParcelCents":400,"currency":"USD","stage":"dev"}
```

Press Ctrl-C in the first terminal to stop the service.

## Choose an example

| If you want to… | Start here |
| --- | --- |
| Run one HTTP Worker with no tenant setup | [Rates](examples/rates/README.md) |
| Ship two containers in one Worker, or connect to an independently deployed API | [Shipping Quote](examples/shipping-quote/README.md) |
| Run two Workers in one Application, with one calling the other | [Catalog Workers](examples/catalog-workers/README.md) |
| Combine an Agent, Flow, Worker, and related records | [Maintenance Desk](examples/maintenance/README.md) |
| Reference a separately owned Object Type and record | [Equipment Catalog](examples/equipment-catalog/README.md) and the [shared-catalog option](examples/maintenance/README.md#option-use-an-existing-equipment-catalog) |
| Update existing Flow and Agent records without changing their IDs | [Service Handoff](examples/service-handoff/README.md) |

For a specific Worker feature, see [environment values and secrets](examples/environment/README.md),
[stage sizing](examples/batch-estimates/README.md), [a private sidecar](examples/inspection-intake/README.md),
or [a Rust HTTP Worker](examples/rust-hello/README.md). [Managed Rust Inspections](examples/managed-rust-inspections/README.md)
shows an HTTP Worker publishing to a scale-to-zero event Worker with a compatible CLI.

## Clone, update, or copy an example

Clone this Git repository once and enter the example directory. The folders
aren't separate Git repositories. To update an unmodified checkout, run
`git pull --ff-only` from the repository. Read the example's README for its local
command, required inputs, and expected result.

To start your own project, copy the whole example directory. Its manifest and
local commands don't depend on the parent repo. Your copy won't receive updates
when this repo changes. GitHub Actions stays at the repository root; use the
deployment guide to set it up for a copy.

## GitHub Actions

**Check examples** builds the public Compose examples on pushes and pull requests. The GitHub-hosted runner needs no Contextual CLI or tenant credentials.

**Deploy an example** is a manual workflow. The npm package
`@contextual-io/cli@0.17.0` has no Applications commands. To enable deployment,
provide a CLI build that can print the selected manifest and run
`ctxl app deploy --dry-run` against a named nonproduction config. The workflow
uses `contextual.yaml`. Managed Rust Inspections has a separate manual
deployment path. Verify a deployed example in Dev before promoting its commit
to QA. The deploy guide covers runner access, environment setup, and copying
the workflows into a standalone repository. [Deploying to Dev and QA](.github/DEPLOY.md)
