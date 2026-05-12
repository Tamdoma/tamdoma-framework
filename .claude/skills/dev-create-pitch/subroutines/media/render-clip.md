# media/render-clip

Render each approved Hyperframes clip composition.

Use the verified binary and pinned package:

```bash
npx hyperframes@0.6.0 render <composition-root> --output <clip-output>
```

Render failures halt the run and preserve forensic output for quarantine by `finalize/atomic-publish`.
