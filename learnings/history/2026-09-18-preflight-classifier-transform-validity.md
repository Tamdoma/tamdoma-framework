# Preflight classifiers must verify transform applicability, not marker removal

## Case

astro-baseline-migration (2026-09-18): `migrate-to-baseline.js` preflight classifies project shapes as `legacy` (migratable) or `unrecognized` (halt before any edit). Three classifiers accepted shapes the corresponding transform could not handle:

- `classifyLayoutShape` verified only that `transformLayout` output no longer contains router markers — it never checked the output is valid JS. The `astro:page-load` regex `([\s\S]*?)\)\s*;` truncates inline handlers at the first `)` inside the body, emitting `const __mpaInit = () => { init(;` — markers gone, syntax broken.
- `classifyCspShape` accepted `experimental:` appearing mid-line; `stepCsp` slices from line start and deletes the preceding code (`defineConfig({ site: …` destroyed).
- `classifySitemapShape` substring-matched the legacy integration name; `stepSitemapFinalizer` then used `lastIndexOf('{')` and spliced into the wrong object when `hooks:` preceded `name:`.

## Evidence

Direct probes of the exported functions: each input classified `legacy`, each transform emitted unparseable output, and the run then halted `MIGRATION_CANDIDATE_UNBUILDABLE` — a late halt with the wrong code instead of `PREFLIGHT_UNRECOGNIZED_SHAPE` naming the file. Byte-safety held (temp copy only), but the preflight contract — halt on unrecognized shapes before any edit — was bypassed.

## Learning

A preflight classifier that proves "the transform removes the markers" does not prove "the transform handles this shape". When the transform is the only arbiter, classify on the transform's own applicability conditions (parse the region the transform will touch, or run the transform and validate the result parses), not on marker absence after the fact. Otherwise every unrecognized-but-accepted shape becomes a late halt with a misleading code — or worse, silently wrong output when the mangled text still parses.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/966
