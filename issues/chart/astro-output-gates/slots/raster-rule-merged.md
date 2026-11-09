# raster-rule — merged notes (A, B), 2026-11-08

Sources: raster-rule-A.md, raster-rule-B.md.

## Options

- **O-dist-allow (A, refined after B R5/O2)**: the check reads built HTML. Every `<img src>`, `<img srcset>` and `<picture><source srcset>` URL that resolves to a same-site raster file (png, jpg, jpeg, webp, avif, gif) must be a pipeline output: an Astro-emitted asset (build assets dir, default `/_astro/`) or a `url`/`candidates[].url` entry of the published `site-media-map.json` (offer maps included). SVG and remote URLs are outside it. Owner: verify-astro-architecture.js, new check in scripts/lib/architecture/ run on `--dist-root` inside the existing blocking architecture-compliance gate. Reason: judges what ships whatever the authoring path (component, layout, JSON-driven src, later edit, wrapper string pass-through); the publisher's kept logo is a map entry, so no exemption list. Cost: needs dist; the check learns the assets dir; a raster dropped in public/ and referenced by hand fails even when small.
- **O-source-contract (B)**: the check scans authored `src/**/*.astro`; any raw `<img>` outside the approved wrapper implementation fails unless its src is provably SVG or remote, and permitted raw tags need width and height. Reason: the prohibition is an authoring contract; a dist check cannot prove the author used the component. Cost: kit typed-header logo must migrate; the wrapper's candidate-free string branch still passes `/images/x.png` through unchanged (B R5, Q1), so the reported harm survives behind the wrapper; misses `.svelte` islands and injected HTML.
- **O-dist-format (A, first draft)**: forbid only png/jpg in dist `<img>` with a kept-brand exemption. Superseded by O-dist-allow (B O2: format is not the contract boundary; a raw 2 MB webp passes).
- Rejected by both (A,B): blanket dist `<img>` ban (wrapper emits `<img>`); byte-size threshold; keeping Check 2 as the enforcer; relying on Lighthouse/publisher.

## Dimensions

- (A) not enforced: narrow Prohibition 0 to the enforced rule; the wrapper already throws on remote/candidate forms without dimensions; the kit header logo has none (signpost 2a).
- (B) enforce width/height on every permitted raw tag.

## Evidence

- (A,B) SKILL.md:482 vs prohibitions.md Prohibition 0 disagree in meaning.
- (A,B) structure-checks.js checkInlineHtmlInPages covers `src/pages` only; (B) eight-case probe: component PNG passes with and without dimensions.
- (A,B) wrapper emits `<img>` (kit/pattern-optimized-image-template.astro render); (B) its candidate-free string branch passes src unchanged.
- (A) astro 7.3.3 DEFAULT_OUTPUT_FORMAT webp (node_modules/astro/dist/assets/consts.js:29).
- (A,B) site-media-publisher.ts keeps logo/favicon/og and declared logo as original bytes; these are still map entries.

## Pitfalls

- (A,B) kept logo flagged: removed by reading the map (A) / by requiring the wrapper (B).
- (A,B) data-driven src: seen in dist (A) / fail unknown src (B).
- (B) wrapper filename as bypass; (A) not applicable to dist.
- (A) query strings, `base`, offer-scoped maps: normalize URL against build-origin base; read every bound map.
- (B) green unit test without gate wiring: the proof runs the real verifier CLI.

## Where slots differ

1. Source contract (B) vs built-output pipeline allowlist (A).
2. Dimension obligation (B) vs narrowed claim (A).
