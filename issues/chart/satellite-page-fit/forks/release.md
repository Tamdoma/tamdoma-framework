# Release

## Question

- Q1: Who freezes the fixed renderer, and what version number does it get?
- Q2: What happens to shipped versions, their expectations and the fixture network?

### Carries

- [fit-rules.md](fit-rules.md). Merged map item 5 and B's rebuttal item 2, C's rebuttal R3.

## Findings

- `scripts/freeze-renderer.ts::main` bundles current TypeScript into `renderers/<v>/render.js`, copies JSON, writes closure/runtime metadata and records `test/fixtures/renderer-expectations/<v>.json` when absent; it refuses only when `renderers/<v>/render.js` exists (A,B,C; read 2026-10-21).
- `test/record-expectations.ts::verifySourceDrift` fails when current source differs from the current frozen version, so a renderer source change must freeze in the same leaf (A,B). Leaf commit 5b0eb2fd2 (persona-text-bounds) froze 1.8.4 in-leaf (A,B).
- `RENDERER_VERSION` in `scripts/render-sites.ts` and `renderer_version` in `modules.json` both read 1.8.4 (C).
- `scripts/render-sites.ts::resolveRendererVersion`: a site with a build record keeps its version; only an explicit `renderer_upgrade` moves it, so merging does not fix already-built consumer sites (A,B,C).
- Consumer repos froze local 1.8.5 (#334, #335, #340) and 1.8.6 (#343); a framework 1.8.5 would share a number with different bytes (C). Choosing above 1.8.6 cannot bound future unknown local numbers (C rebuttal R3).
- Changing the fixture network changes every shipped version's expected hashes and forces re-recording (C; LESSONS.md 2026-09-29 frozen-mirror line).

## Taken

A's pick under autopilot, 2026-10-21:

- Q1: 1a. The leaf runs `freeze-renderer.ts` after the fixes; generated files (`renderers/<v>/` bundle, copied JSON, closure/runtime metadata, `renderer-expectations/<v>.json`) are in leaf scope and are never hand-edited. The version is the next patch number strictly above both the highest `renderers/` folder on the leaf's base and 1.8.6 (1.8.7 when the base is still at 1.8.4), bumped in `render-sites.ts` `RENDERER_VERSION` and `modules.json` `renderer_version` together. Reason: avoids sharing a number with known consumer-local freezes at no cost. Rejected: 1.8.5 (known collision). Standing note (C): future consumer-local numbers stay a consumer-side risk outside framework.
- Q2: shipped versions and their expectation files stay byte-identical; new proof cases live in the renderer's own browser test, not the fixture network. Already-built consumer sites need their own `renderer_upgrade`; that is recorded in the close text, not leaf work.
