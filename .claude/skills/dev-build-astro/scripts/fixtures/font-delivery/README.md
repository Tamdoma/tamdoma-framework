# Font delivery check fixtures

One dir per `--self-test-font-delivery` case. Each dir is an Astro-like project:
`font-delivery.json` at the root, `dist/` shaped like build output
(`_astro/*.css`, `*.html`, font files where presence must pass).

| dir | expected | asserted message substring |
| --- | --- | --- |
| google | pass | (Fontsource google: variable `font-weight: 100 900` @font-face, src file in dist) |
| licensed-local | pass | (local: single weight 400, normal + italic faces) |
| hosted-kit | pass | (provider-embed: `<link href>` exactly equals embed_url) |
| system | pass | (system source needs no evidence) |
| nested-local | pass | (local: nested `files[].path` `fonts/brand/x.woff2`) |
| wrong-kit-same-host | fail | `wrong kit` (same host, different kit id) |
| missing-weight | fail | `weight` (declared 700 face has no covering @font-face) |
| missing-file | fail | `file` (@font-face covers the face but src file absent from dist) |
| undeclared-family | fail | `undeclared` (dist @font-face family not in the note) |
| missing-note | fail | `missing note` (no font-delivery.json) |
