# Implementation report: design-asks-build

Base: `44f25315ff67b8552ee287f6d1726599bca8d653` (origin/main at fetch and at implement-end refresh; no rebase move).
Head: `aed57ad45c071fde0c781c10364307f09a8697e3`.
Plan commit (tests, from plan.synthesis): `16f756475b`.
Implementation commit: `5656a576b4c1c0b74aa12bd42fa19ac59dd35493` "Ask the build in check mode at composition finalize".
Census-reason commit: `aed57ad45c` "Record test census reason for design-asks-build steps" (adds `.claude/test-growth/design-asks-build.md`; see Verify below).

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts`: `--check` flag (no value, no `--project` required), passed to the extractor in place of `--out`; a failing set records exit 1 and continues in check mode instead of `process.exit(1)`, so every failing set prints and the `finally` removes the staging folder; normal runs still return at the first failing set and sweep only on full success. Header usage states the check meaning.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`: component map loads in check mode (`null` when no map is given); blank shown lists judged when a map is given (`thinValid = thinDeclared || components === null`); projections judged when a page plan is given (`check: check && pagePlan === undefined` in the derive context); header states both halves.
- `.claude/skills/dev-build-astro/scripts/lib/page-data/images.ts`: check mode passes a slot holding no photo (`media_path` absent on the custom slot or the template `by_page[member]` row) and still refuses a placed photo without alt; the implicit single-image slot now spreads `section.image` so a custom placed photo is seen. Header updated.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`: website variant gains `meta_mapping_path` and `page_plan_path` (frontmatter and input table); Gate 11 is landing-only; new Gate 14 after Gate 13 runs `derive-page-data.ts --check` with component map, meta mapping and page plan from the repository root with the leading slash of `/.spec/` paths dropped, halting on exit 1; report gains a Page Data Check section and the checklist tracks both gates.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`: Step 5 asks for `alt` beside every placed photo (batch, direct, client-gallery `{ slot, media_path, alt }`); the Step 6 worked example carries `alt`.
- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`: `composition-maps-finalize` gains `meta_mapping_path` and `page_plan_path` phase inputs with the same paths later phases already use. Landing blueprint unchanged.

No test file was edited by implement A. The plan commit already carries the spine runner step, the projection step change and the renamed image fixture.

## Proof results (command, commit, result)

All runs below on head `5656a576b4` unless marked pre-commit; pre-commit runs used the same tree plus the extractor header rewrap that landed in the commit.

- Criterion 1, recorded (charting-cases `-v`, 70 sites): `check implement-final-charting: 0` (`implementation/check-implement-final-charting-1797472955416-2960854.log`). 67 `ok`, 3 `LATE STOP` (the known no-photo slots: `photo-not-filled-yet` custom and template, `placed-single-photo-no-alt` template). Decisive lines: `custom report-a: gate=0 check=1 write=1`, `PAGE_DATA_MISFIT ORPHAN_CONTENT home home.md:10 hub Gamma`; `template report-b: gate=0 check=1 write=1`, `ORPHAN_CONTENT home home.md:10 hub Gamma`; `report-b-items` gate/check/write 0 as custom and as template. On base the same script printed `check=null` and 23 `LATE STOP` (plan red log).
- Criterion 1+2, kept step: `runner --check over two failing custom pages names both and writes nothing` in `extract-template-family-spine.test.ts` passes (in the 285-test run below). Keep reason is the plan commit's `Test-Change:` trailer.
- Criterion 2, recorded small sites: `check implement-recorded-sites: 0` and again inside `check implement-final-targeted: 0`. Lines: `CASE c2 check-two-failing exit=1` naming page-a and page-b `ORPHAN_CONTENT ... Gamma` with no `--project`, input tree byte-identical after, no new `derive-members-*` staging folder; `CASE c2 check-all-pass exit=0 :: DERIVE_CHECKED custom page-c=1`; `CASE c2 normal-two-failing exit=1` at `DERIVE_FAILED custom page-a` with no page-a or page-b data file written.
- Criterion 3, recorded: `CASE c3 check-no-meta-mapping exit=0`; `CASE c3 check-with-meta-mapping exit=1 :: ORPHAN_CONTENT hero-page hero-page.md:7 hero Writer Heading Line`.
- Criterion 4, recorded plus kept step: `CASE c4 check-no-component-map exit=0`; `CASE c4 check-with-component-map exit=1 :: SECTION_FIELD_EMPTY list-page list-page.md:7 hub shown:items`; charting-cases `empty-shown-items` check=1 as custom and template. Kept step `check mode judges a projection only when a page plan is given` in `projection-extraction.test.ts` passes (in the 285-test run).
- Criterion 5, recorded plus kept fixture: charting-cases `photo-not-filled-yet` check=0 as custom and template; `placed-photo-no-alt` and `placed-single-photo-no-alt` check=1 `IMAGE_ALT_MISSING` as custom. `CASE c5 check-gallery-count exit=1 :: GALLERY_IMAGE_COUNT ... photos=2 images=1` and the normal run also exit 1 with `GALLERY_IMAGE_COUNT`. Renamed fixture `fail-check-placed-photo-no-alt` passes in `bun run test:extract-template-family` (part of `check implement-final-targeted: 0`).
- Criterion 5, deliberate break (fixture never went red at planning): with the alt guard in `images.ts` inverted (`media_path === 'string'` returns early), `bun run test:extract-template-family` went red only on `fail-check-placed-photo-no-alt: expected non-zero exit` printing `DERIVED services/plumbing`; `check deliberate-break-alt: 1` (`implementation/check-deliberate-break-alt-1797472744596-2927583.log`). Break reverted before commit; kept tests of the criterion then pass in the final-targeted run.
- Criterion 6, kept test plus recorded command: `receiving-contract-draft.test.ts` passes unchanged, 267 tests (`check implement-draft: 0`, `implementation/check-implement-draft-1797472728475-2927377.log`), including criterion 1 RESOLVED draft plus admission validation for `composition-maps-finalize` on all three website blueprints and the landing blueprint keeping no new requirement, and the recorded finalize handoff redraft staying RESOLVED. Recorded: `CASE c6 spec-root-clean exit=0` and `CASE c6 spec-root-orphan exit=1 :: ORPHAN_CONTENT home home.md:10 hub Gamma`, run from a temp root holding `.spec/` with the exact Gate 14 command shape and every path relative under `.spec/`.
- Criterion 7: reading half for seat B (Step 5 lines, batch/direct photo line, client-gallery line, Step 6 example all in the diff above).
- Targeted suites on the final head: `check implement-final-targeted: 0` (`implementation/check-implement-final-targeted-1797472908246-2956751.log`) covering `projection-extraction.test.ts`, `extract-template-family-spine.test.ts`, `receiving-contract-draft.test.ts` (285 pass, 0 fail), `check-review-edit-derivation.test.ts`, `buffalo-pages.test.ts` (19 pass, 0 fail), `bun run test:extract-template-family`, the recorded-sites script, and `bun run skills:typecheck`.
- Wall time: targeted suites report seconds in their summaries; each charting-cases run is a few minutes (70 sites × gate/check/write/coverage spawns) with no separate timer recorded.

## Refresh

Fetched origin at implement start and again at implement end. `origin/main` stayed `44f25315ff`; no rebase was needed and `AKROGON_BASE` is unchanged.

## Known limitations and unverified halves

- Criteria 6 and 7 reading halves are for seat B, as the plan states.
- Charting-cases keeps 3 known late stops, all image slots holding no photo yet (criterion 5 passes them by design; the template placed-single case is a photo on the shared section, which does not count for a member).
- Verify: first run on `5656a576b4` was red only on `check:test-census` (`.claude/hooks` census rose +70 lines since base with no reason file in the diff; `implementation/check-cheap-1797472984592-2969775.log`). Cause was in the leaf diff (the plan commit's planned steps), so implement added `.claude/test-growth/design-asks-build.md` naming `.claude/hooks` and the keep reason, committed as `aed57ad45c`. Rerun: `verify leaf aed57ad45c071fde0c781c10364307f09a8697e3: green`, `verify cheap: 0` (`implementation/check-cheap-1797473021801-2971540.log`), setup 0. The census file is not an input to any criterion proof, so no proof rerun was owed beyond verify itself.
