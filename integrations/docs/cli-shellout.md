# CLI Shellout Integrations

CLI-shellout integrations are external tools that Tamdoma invokes through a pinned local command instead of the HTTP runner.

## Config

`integrations/_internal/config.ts` validates this shape when `kind: cli-shellout`:

```yaml
integration: <slug>
kind: cli-shellout
status: active

cli:
  package: <npm-package>
  binary: <binary>
  pinned_version: "<version>"
  setup_doc: SETUP.md
```

The `kind` discriminator is mandatory. `profiles`, `agent_api`, and `app` are not part of the CLI-shellout contract.

## Runtime

`integrations/_internal/registry.ts` does not import `index.ts` for CLI-shellout integrations. It registers a commandless entry so registry discovery and verification can see the product without exposing runner commands.

`integrations/verify.ts` checks only:

- `README.md`
- `SETUP.md`
- `config.yaml`
- `secret-env.md`

The owning skill or subroutine shells out to the verified binary directly.
