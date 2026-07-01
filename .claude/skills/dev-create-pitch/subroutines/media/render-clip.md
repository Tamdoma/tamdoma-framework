# media/render-clip

Render each approved Hyperframes clip composition.

Use the pinned package: read `cli.package` and `cli.pinned_version` from `integrations/hyperframes/config.yaml` and invoke:

```bash
npx <cli.package>@<cli.pinned_version> render <composition-root> --output <clip-output>
```

Render failures halt the run and preserve forensic output for quarantine by `finalize/atomic-publish`.
