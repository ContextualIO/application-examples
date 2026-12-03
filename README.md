# Contextual application examples

Copyable Contextual application projects defined with `contextual.yaml`, including multi-component applications (Site, API Workers, Object Types) and focused references for specific platform features.

## Start your own project

Start with [Work Orders](examples/work-orders/README.md). Move on to [Service Portal](examples/service-portal/README.md) when clients and staff need separate Sites. The [examples index](examples/README.md) lists the rest.

Clone this repository and copy the example's entire directory into a new Git repository. Each example directory keeps its own `contextual.yaml`, source projects, and local commands together at its own root. Links in its README that point outside the directory go to this repository on GitHub.

The Node.js examples use Node.js 24 and pnpm. Their READMEs show the commands to run from each project directory.

When you are ready to promote the same commit from Dev to QA through GitHub Actions, see the [deployment guide](.github/DEPLOY.md). Its workflows live in this repository's `.github/` and expect `examples/<name>/`, so a copied example doesn't bring them along; the guide explains [how to adapt them](.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
