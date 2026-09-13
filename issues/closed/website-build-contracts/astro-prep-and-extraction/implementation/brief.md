# Implementation brief: astro-prep-and-extraction

## 1. Goal

Give dev-build-astro a shared-data prepass, deterministic template-family extraction, brand asset handling, and named prep output lanes. Plan decisions D1–D8 in `../plan.md`.

## 2. Acceptance criteria (from leaf brief)

1. `subroutines/prep/shared-data-prepass.md` produces `navigation.json` and `site-chrome.json` before any batch; `compute-content-batch-assignments.md` consumes them and no longer HALTs on their absence; the blueprint prep phase lists the prepass.
2. `scripts/extract-template-family.ts` deterministically extracts content for every page of a template family from the writer deliverable; `compute-content-batch-assignments.md` assigns only CUSTOM pages to agents plus one representative per family for review.
3. `phases/media-asset-integration.md` copies brand assets (logo, favicon, og image) from the design-system deliverable and `phases/content-extraction.md` reads the logo path from `site-chrome.json`.
4. `prep/compute-batch-assignments.md` names its output by the `batch-assignments` lane in `validate-spec-path.ts`.
5. A fixture run over a three-family, one-CUSTOM site yields one script extraction per family and one agent unit; existing dev-build-astro tests pass.

## 3. Units

| Unit | Brief | Scope |
|------|-------|-------|
| 1 | `brief-1.md` | New `prep/shared-data-prepass.md`; strip moved steps from `phases/content-extraction.md`; logo from site-chrome |
| 2 | `brief-2.md` | `scripts/extract-template-family.ts` + fixtures + verify runner + package.json script |
| 3 | `brief-3.md` | `prep/compute-content-batch-assignments.md` rewrite (drop HALT, family/CUSTOM/review split, `script_families`) |
| 4 | `brief-4.md` | `phases/media-asset-integration.md` brand-asset step; `prep/compute-batch-assignments.md` unit-specs lane |
| 5 | `brief-5.md` | SKILL.md route/table/context_loading/scope block; blueprint `route: data-extraction` on all data-extraction phases |

## 4. Resolved decisions workers must not reopen

- Brand asset source: `/.spec/shared/business/brand/assets/` (A88's lane; design-system deliverable records the logo path as override). Target: `public/images/brand/`.
- Blueprint wiring: `route: data-extraction` on the phase + a `data-extraction` entry in SKILL.md `routes:`. Blueprint `subroutines:` keys are documentation only; `handoff.subroutines` is removed.
- `site-chrome.json` is produced by the prepass (brief wins over intake A92's `page-assembly-prep` wording).
- `_content-batch-assignments.yaml` keeps its current path; only `_batch-assignments.yaml` moves to the `unit-specs/` lane.
- "One agent unit" in criterion 5 = one agent extraction unit (the CUSTOM page); per-family representatives are `review` units.

## 5. Commands

Workers run only: `: "AKROGON_BASE=5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5" && bun run hooks:parity && bun run contracts:verify` (plus unit 2's own fixture runner).

B runs after the last unit: full `checks` (`hooks:parity`, `contracts:verify`, `selftest`), `bun run skills:scan`, `bun run test:extract-template-family`, and existing dev-build-astro fixture tests.

## Report

Changed files and reasons: `subroutines/prep/shared-data-prepass.md` (new prepass owning navigation, site-chrome, canonical datasets, meta-lookup); `phases/content-extraction.md` (producing steps removed, read-only consumption + logo from site-chrome); `scripts/extract-template-family.ts` + `verify-extract-template-family-fixtures.ts` + `test/extract-template-family-fixtures/` (deterministic per-family extraction, 3 families + 1 CUSTOM fixture); `prep/compute-content-batch-assignments.md` (HALT gate removed, custom/family/secondary split, `script_families`, representative `page` units with `review_for`/`review_only`); `phases/media-asset-integration.md` (Step 1C brand-asset copy to `public/images/brand/`); `prep/compute-batch-assignments.md` (output moved to `unit-specs/_batch-assignments.yaml` lane); `SKILL.md` (`data-extraction` route, scope block, table row, context_loading, parallel_notes; dead `handoff.subroutines` input removed to fit the 500-line gate); blueprints `route: data-extraction` on all `scope: data-extraction` phases; `validate-handoff-schema.test.ts` (pinned vocabulary list gained the prepass `output_path`); `package.json` (`test:extract-template-family`).

Tests run: `hooks:parity` 36/0; `contracts:verify` ok (pre-existing backlink-portfolio warnings); `hooks:selftest` 1455/0; `skills:scan` compliant=78 failures=0; `test:extract-template-family` all PASS incl. red cases (SECTION_SHAPE_MISMATCH, SECTION_FIELD_EMPTY); `test:canonical-data-sources`, `test:section-required-fields`, `test:section-content-purity`, `test:nav-closure` all PASS.

Known limitations: script covers template families only (CUSTOM N:1 excluded by design); non-conforming writer files exit non-zero and must be re-routed to an agent unit manually; `dev-extract-batch` maps `page` only, so review representatives are `page` units with markers.

Unverified criteria: none.

## Repair report (check.fix round 1)

Fixed review findings F1 and F2 (commit da116b55):

- **F1 — review units unreachable:** `make-batch-handoffs.sh` now emits `review_only: true` units even when their output file exists on disk; `dev-extract-batch` Turn 2 gained a review instruction (verify script output vs writer source, correct only when unambiguous, log `reviewed <unit_id>: PASS | CORRECTED | FAIL`). Verified with a live run: a `review_only` unit with an existing file is emitted into `work.items`.
- **F2 — Step 1C unreachable on default path:** routing table now sends `auto` and `skip` modes through Step 1C; Step 1A's early-exit guard no longer skips the brand copy; provisioning list documents that every non-HALT path runs Step 1C.
- **N1 — stale logo literal:** `navigation.json` examples in `shared-data-prepass.md` now use `/images/brand/logo.svg`.

Checks: hooks:selftest 1455/0, hooks:parity 36/0, contracts:verify ok, skills:scan compliant=78 failures=0, test:extract-template-family PASS.
