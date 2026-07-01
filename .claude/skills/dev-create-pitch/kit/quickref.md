skill: dev-create-pitch

# Pitch Quickref

This skill builds pitch artifacts for `.claude/workspaces/pitch/`. It may local-plan its own subroutines, but it must not spawn sibling skills. The blueprint owns `write-draft-pitch-copy` and `dev-cf-pages-deploy`.

Hyperframes invocation is pinned by `cli.pinned_version` in `integrations/hyperframes/config.yaml`; read the pin from there and invoke:

```bash
npx <cli.package>@<cli.pinned_version> render <composition-root> --output <clip-output>
```

Default checkpoints are outline, per-clip composition, rendered clips, and full assembly.
