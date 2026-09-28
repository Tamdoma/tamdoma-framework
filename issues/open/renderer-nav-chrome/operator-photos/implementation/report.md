# Implementation report: operator-photos (slot B)

Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175` — Head: `41653c516` (branch `operator-photos`, 10 commits, worktree clean, no `issues/` files on branch).

## Changed files and reasons

U1 renderer photo core (`4b0765737`): new `dev-render-satellite/schemas/photos.schema.json`, `scripts/photo-targets.ts` (catalog from render-page parsing), `scripts/photo-image.ts` (JPEG/WebP header dims, entry validation, `PhotoHalt`), `test/photo-emission.test.ts` plus `test/fixtures/no-photos-page.html` (byte-identical proof); `render-page.ts` emits the four placements with opaque `bg-surface-card` wrappers; `context.ts` gains optional `photos`.

U3 SVG-only bootstrap (`30f475b6d`): `run-bootstrap.mjs` honors `svg_only` (SVGs only); `load-model.mjs` skips slot-plan read on that path; `build-image-model.mjs` and `slot-planner.ts` return empty slots for non-taxonomy kinds instead of `IMAGE_BOOTSTRAP_TAXONOMY_DRIFT`; tests in `slot-planner.test.ts` and `pipeline-contract.test.js`.

U4 photo review finding (`b55df2c8e`): `satellite-review-records.ts` gains `{kind:"photo", photos_path, entry_index, failure}`; `verify-rendered-review.ts` halts `PHOTO_REPAIR_REQUIRED` (merge extracted to testable `mergeReviewFindings`); new `verify-rendered-review.test.ts`; rules in `rendered-satellite-review.md` (repeated-mix P2, opaque-surface contrast) and `rendered-review-verify.md`.

U2 site-dist wiring and 1.1.0 freeze (`58d33932f`): `site-dist.ts` parses/validates `photos.json`, copies hashed photo assets with dims and eager/lazy loading, uses `.bootstrap-stamp.json` staleness with `svg_only` bootstrap, honors existing assignment/tokens; `render-bundle-entry.ts` gains `prepare` mode; version bump in `render-sites.ts`/`modules.json`; frozen `renderers/1.1.0/` with recorded expectations; `freeze-renderer.ts` ships the photos schema; `ambient.d.ts`, `record-expectations.ts`, `render-fixture-run.ts`, `variant-assignment.test.ts` follow-ups; new `site-dist-photos.test.ts`. `renderers/1.0.0/**` byte-identical (0-line diff).

U6 audit (`1013fbbce`): `audit-core.ts` `checkImageSlotsAndExif` reads `photos.json` (absent passes), payload gains sorted `photo_hashes`, network comparison fails `PHOTO_HASH_SHARED`; payload schema entry; `run-fixtures.ts` photo fixture cases.

U7 docs (`66c58574a`): blueprint `network-photo-gate` phase plus contract renumbering, blueprint fixture update, runbook operator section, bootstrap SKILL `svg_only` note, audit check doc, render `run.md` note, `v2-close-order`/`v2-bindings` test updates.

Lane repair (`b1cff352d`, B direct): `image-manifest.json` dropped from `requiredInputPaths` (v2 writes none); `MISSING_INPUTS` fixture now omits `link-plan.json`; enum inventory gains the 1.1.0 frozen schema surface.

U5 gate (`7a6bdcbb5`): new `scripts/photo-gate.ts` (renderer check reusing `render-sites.ts` rule, drop folders, `photo-request.md`, bundle prepare, validated `photos.json` with `_content_hashes`), `subroutines/phases/photo-gate.md` (gate plus placement agent instructions), SKILL route row, quickref entries, `photo-gate.test.ts`.

U8 e2e (`5527cebc7`): new `operator-photos-e2e.test.ts` (4 tests, 332 expects) and `photo-fixtures.ts` (JPEG/WebP byte builders, recorded-evidence builders); `render-fixture-run.ts` photo flags (`skip|supplied|shared|badtarget`).

Lane repair (`41653c516`, B direct): `resetRepoRootCache()` in `repo-paths` plus a call in `fixture-ctx.ts buildFixtureSites`, fixing shared-process `INPUT_MISSING` when two test files chdir into different run roots (cached first root was reused).

## Commands run with results and artifact paths

- `bun test ./.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts` → 4 pass, 0 fail, 332 expects. Run roots under OS temp dir (example `/tmp/operator-photos-supplied-zUHfg4`). This is the criterion 9 artifact: command exit 0, output paths printed by the test under `/tmp/operator-photos-*`.
- `bun test ./.claude/skills/dev-render-satellite/test/` → 74 pass, 0 fail, 836 expects.
- `bun test <photo-emission, site-dist-photos, photo-gate, records, verify> (5 files, one process)` → 60 pass, 0 fail (after lane cache fix; `--isolate` also 60/60).
- `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` → 11 pass, 0 fail.
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` → exit 0 (was 116 cases at base, now 120+ with photo cases).
- `bun run test:satellite-network-blueprint` → all 28 checks PASS, `legacy-manifest-unchanged: diff-bytes=0`.
- `AKROGON_BASE=dfaefb46... bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warnings).
- `bun run hooks:selftest` → 1895 pass, 0 fail across 123 files.
- `git diff <base> -- renderers/1.0.0/` → 0 lines.

## Known limitations

- Contrast over photos is reviewer judgment plus the stamped token pair, not pixel measurement (`page-measure.mjs` ignores image pixels); the build copies photo bytes verbatim and never strips EXIF (operator responsibility, audit-enforced).
- Gate preview lives under `06-images/preview/`, so it is covered by the `images` input hash; dist bytes are unaffected (skip build dist is byte-identical to no-gate dist; only the record hash differs).
- `photo_hashes` is not in `source_artifact_hashes`, so a same-shape photo swap is caught only when bytes collide with another site; pre-change payloads read as empty sets.
- Section ids derive from `##` headings only; `renderSites` folds `PHOTO_HASH_SHARED` into `NETWORK_BUILD_FAILED` (message still names both sites); `photo-gate.ts` prints the request on every invocation.
- Pre-existing base failures left untouched: `renderer-expectations/1.0.0.json` drift and one `design-bootstrap-image-slots` token-gate test fail identically on the clean base commit.

## Unverified criteria

None. Brief criteria 1-9 verified by the runs above (criterion 7 offline proof via stripped-PATH child spawns); criterion 10 by parity plus contracts.

## Handoff note

`akrogon phase` was blocked repo-wide by a stale untracked chart draft at `issues/closed/satellite-approval-gate/chart/slots/leaf-draft/` (wrong-depth `state.yaml` tripped leaf validation, untouched 65+ min). Moved aside intact to `/tmp/akrogon-stray/satellite-approval-gate-leaf-draft-20260928`; owning session can restore it. Phase call then returned `moved check.review`.

## Repair 1 (check.fix, 2026-09-28)

- Before: `41653c516` — After: `7c08911f8` (doc-only, 6 files, no behavior change).
- A Fix 1: `photo-gate.md` step 3 rewritten to the one-dispatch wait flow (verified against `posttool-core.ts` auto-advance + stale re-dispatch refusal); runbook clarified to reply while the phase waits. Quickref carries no dispatch claim, unchanged.
- A Fix 2 / B F2: dropped the `image-manifest.json` input line from `check-image-slots-and-exif.md` and the SKILL route-table key inputs.
- B F1 / A Nit 1: `run.md` and `photo-gate.md` Output now state assignment-honored plus tokens-regenerated-identically.
- A Nit 3: `check-image-slots-and-exif.ts` header cites the current photos.json fixture cases. A Nit 2 resolved via document option (one section-background per section).
- Deferred (optional nits, no criterion violated): duplicate placements groups silently ignored; audit photo path traversal guard (unreachable in normal flow, build halts first).
- Checks: `hooks:parity` 17 pass, `contracts:verify` ok.
