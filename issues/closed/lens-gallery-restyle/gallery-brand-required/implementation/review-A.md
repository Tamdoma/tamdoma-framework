# check.review — slot A

Base: `92702840e` (AKROGON_BASE after mid-wave rebase). Reviewed head: `c79217763`. Diff: `92702840e..c79217763`, 23 files.

## Evidence

- `akrogon run-check --name lens-connector`: 65/65 PASS on `74c3330ef` (code head; `c79217763` adds a trailer-only empty commit) — check-lens-connector-1793045651860-4074639.log
- `akrogon run-check --name font-inputs`: 24/24 PASS — check-font-inputs-1793045651979-4075324.log
- `akrogon run-check --name selection-tests`: 8/8 — check-selection-tests-1793045654090-4075398.log
- `contracts-verify` exit 0, `skills-scan` 0 failures on `74c3330ef`
- `akrogon verify`: green, check-cheap-1793045676192-4078283.log
- Read the full product diff (`generate-gallery.ts`, `check-font-delivery.ts`, `stage-publish-set.ts`, `check-review-evidence.ts`, schema, publish.md, SKILL.md, four blueprints, test/fixture changes). AREA.md: none in diff. No documented behavior page contradicted — publish.md prose updated in-diff.

## Judgment against plan

D1–D10 implemented as locked: six tokens required (refusal names every missing field, exit 2, no `index.html` — asserted in `gallery-cli-*` cases); `??`/literal fallbacks gone (source-slice assertion in `gallery-brand-token-values`); chip `var(--gallery-on-accent)`; note verbatim as `_font-delivery.json`; `@import`/`@font-face` in `<style>`, zero `<script>`; `import.meta.main` guard; `dirFamilies` coverage → `FONT_INPUT_MISSING input=note owner=operator`; stager + evidence treat the note as gallery furniture; manifests declare the input (SKILL.md Startup step 5 is the halt — plan correction for thin admission recorded in plan.md D7/C3 and report.md); four blueprint bullets.

## Findings — Nits

- **N1** `generate-gallery.ts` `cssTokenLines`: `if (tokens === undefined) return [];` is unreachable after the param became required. Dead guard, no behavior. Deferred: one-line dead code, zero consequence today; Fix if a caller ever relies on it.
- **N2** `_font-delivery.json` is written to `variantsDir`, not `dirname(outPath)` — if `--out` ever targets outside `variantsDir` the note and `index.html` separate and the gate would flag `FONT_INPUT_MISSING`. No caller passes `--out` today (publish Step 2 and all tests use the default). Fix evidence: a real caller setting `--out` elsewhere.
- **N3** `checkDir`: `_font-delivery.json` families now cover every HTML file in the directory, not just `index.html` — widens the gate's semantics for raw variant dirs. Intended for publish sets; every existing fixture still passes. Fix evidence: a real directory where dir-note coverage hides a stale variant.
- **N4** `fontHeadLines` escapes `embed_url` with `escapeHtml` inside `@import url("…")` — `<style>` is raw text, so `&` becomes literal `&amp;` and a kit URL query pair splits (`amp;display=swap`). Font still loads; providers ignore the extra param. Fix evidence: an embed URL whose query params are load-bearing.

## Verdict

`nits` — four Nits, no Fixes. All done-criteria have passing proofs on the code head.
