---
seat: check.review slot A
base: e01fc9d3f14f8101930502c1ecd30c6a9b6837e1
head: 0de428eeccab2c8973c6b2289e0b684fe39a69e3
verdict: ready
---

# Review A — page-data-spine-rerecord

## Criteria

1. Spine: stage 6 runs the real `extract-template-family.ts` in-process and byte-asserts the committed stage-10 inputs; stage 7 runs `--check`; `recordings/stage-6/` gone; stage-10 re-recorded once under the grant; stage-11 binds `src/data/services/`; stage-12 typed coverage green. Met — `check pds-all: 0`, `check pds-spine: 0`.
2. Read-model guidance names the derived envelope, derived paths and `normalizePage`; the sanctioned `src/offers/<slug>/data/_approved` offer lines stay per plan D6; quickref's `blocks[]` belongs to the emdash pattern (out of leaf scope). Met — `page-data-guidance.test.ts` 18/18.
3. Vocabulary: rule 14 roles, rule 13/Gate 8.6 `items`, `consumes_shape` member-reader rule, `images[].alt` required, `alt` carried in `assign` (verified at `image-slot-assignment.ts:320-326`), `SectionImage.source` = the three accepted values, `.md` deleted with `.ts` repoints; no remaining `.claude` reference to `section-shape-contract.md` outside the test asserting its absence. Met.
4. Step 8 names `homeHref`, `block` optional. Met (verified in diff).
5. Route ends on `prep/derive-page-data`; three blueprints bind `meta_mapping_path`; `compute-content-batch-assignments` emits the zero-unit form; `content-extraction.md` direct lane derives and keeps the prepass; `coverage.md` Step 4 keeps the offer command only; `checkManifestRule` early-returns on parsed `units: []` while the different-manifest and unfinished/failed checks still run (verified at `advance-phase.ts:715-760`). Met.
6. `resolveFamilies` adds the `status` bucket via `statusKindForRoute`: status-route units count assigned (`UNIT_NO_ARTIFACT` on missing artifact), existing family/custom/secondary claims win the partition, `/404` generated skip untouched, `check` prints `status`. Met — verified in diff and resolver tests.
7. No reader code needed; stage-12 is the real-boundary proof over derived data. Met.

## Paid evidence vs grant

Grant: one `capture.ts --stage 10` launch, claude-sonnet-5-5 medium, via `akrogon run-check`. Observed: exactly one launch, `check spine-capture-10: 0`, `meta.json` launch = claude-sonnet-5-5 medium, `captured_at` 2026-11-24T21:50Z, skipPermissions false. In bounds; no unexplained paid activity.

## Judgments on diff details

- Stage-10 page asserts are model-independent (normalizePage import, `sections[`, derived path, consumer IDs, scaffold components) — standing-design compliant; markup itself is not asserted.
- Scaffold components were slot-only shells; they now render the props the recorded page spreads (`items` incl. markdown-image strings → figure, `stats` → dt/dd, cta fields). Fixture machinery, not model output.
- Stage-12 `skipped`/`matched` updates follow the derived item projection (sub-12-char scalars skip under MIN_PROSE_CHARS; markdown-image alt renders visibly in figcaption) — expectation changes carry a real cited source (the derived data shape + coverage projection).
- `extracted-entries` corpus rehomed under `fixtures/extracted-entries/` keeps `check-extracted-entries.js` regression coverage after `recordings/stage-6/` deletion.
- Plan's recorded limitation (a `units: []` manifest beside a record naming a different manifest still advances) did not materialize: the different-manifest refusal runs before the zero-unit branch. Stricter than planned, no finding.
- No AREA.md in diff; no `learnings/LESSONS.md` lines touched; no model-choice gates in the diff; `hooks:typecheck` clean; `akrogon verify` green.

## Nits

- N1 (informational): markdown-image item strings render their alt text inside `<figcaption>`; coverage requires alt+caption as one visible paragraph — inherent to the derived item shape, acceptable for the fixture scaffold.

## Verdict

ready
