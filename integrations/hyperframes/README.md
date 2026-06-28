# Hyperframes Integration

Hyperframes is a CLI-shellout integration. The framework does not import an `index.ts` module for it and does not expose runner commands through `integrations/_runner.ts`.

The pitch workflow invokes the verified npm package directly:

```bash
npx hyperframes@0.7.17 render <project-dir> --output <clip-output>
```

Runtime ownership stays with the upstream `hyperframes` CLI. Tamdoma owns only the pinned dependency, setup instructions, secret-env contract, and the pitch skill handoff that calls the binary.

## Contract

- `config.yaml` declares `kind: cli-shellout`.
- `cli.package` is `hyperframes`.
- `cli.binary` is `hyperframes`.
- `cli.pinned_version` is `0.7.17`.
- `SETUP.md` documents local prerequisites.
- `secret-env.md` documents narration credentials consumed by the pitch workflow.
