# External Integrations

`integrations/` is the root-owned bridge layer for external Tamdoma apps and tools.

## Shapes

Every product keeps a flat root at `integrations/<slug>/` and declares its execution shape through `config.yaml`:

- `kind: http-runner` for integrations with an app-side agent API, `index.ts`, and runner commands.
- `kind: cli-shellout` for integrations that Tamdoma invokes through a pinned local CLI.

The discriminator is mandatory. Missing `kind` is a validation error in `integrations/_internal/config.ts`.

## Canonical Docs

- [HTTP Runner Contract](http-runner.md)
- [CLI Shellout Contract](cli-shellout.md)
- [Add Integration Checklist](add-integration.md)
