# Hyperframes Integration

Hyperframes is a config-only integration declaring the `cli` capability. The framework does not import an `index.ts` module for it and does not expose runner commands through `integrations/_runner.ts`.

The pitch workflow invokes the pinned npm package directly, reading the pin from [config.yaml](config.yaml):

```bash
npx <cli.package>@<cli.pinned_version> render <project-dir> --output <clip-output>
```

Runtime ownership stays with the upstream `hyperframes` CLI. Tamdoma owns only the pinned invocation, setup instructions, secret-env contract, and the pitch skill handoff that calls the binary.

## Contract

- `config.yaml` declares the `cli` capability block.
- `cli.package` is `hyperframes`.
- `cli.binary` is `hyperframes`.
- `cli.pinned_version` is the single source of the version pin.
- `settings` carries `default_fallback_voice` and `render_env_mode` (currently zero-consumer fields).
- `SETUP.md` documents local prerequisites.
- `secret-env.md` documents narration credentials consumed by the pitch workflow.
