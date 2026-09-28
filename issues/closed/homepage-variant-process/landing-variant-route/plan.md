# Plan: landing-variant-route

Debate: no. Direct synthesis from brief.md + design.md + live surfaces. Design wins on conflict.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `.claude/hooks/AREA.md`
- `.claude/workflow/AREA.md`
- `.claude/workspaces/website/blueprints/local-business-website.md:63-90,755-777,1472-1475,1542`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:40-57,480,486-515,782-793,989,1172-1173,1344`
- `.claude/skills/design-create-mockup/SKILL.md:50-110,138-145,170-177`
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`
- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts`
- `.claude/skills/design-create-mockup/test/variant-plan-fixtures/explore-freely/_variant-assignments.yaml`
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md`
- `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/_variant-assignments.yaml`
- `.claude/hooks/validation/validate-handoff-schema.ts:1182-1210`
- `.claude/hooks/tests/parallel-execution-mandate.test.ts:452-465`
- `.claude/docs/browser-pack-candidates.md:65-73`
- `learnings/LESSONS.md` (routed-manifest-replacement 2026-09-12, named-fixture-sibling-file 2026-09-18, bun-test-./-prefix 2026-09-13, leaf-artifacts-authoritative-checkout 2026-09-13)

## Interfaces

- Handoff input `landing`: optional boolean. Declared in `design-create-mockup/SKILL.md` optional after `reference_url` and in `prep/variant-planner.md` optional. Absent means homepage path.
- `_variant-assignments.yaml`: `meta.landing` boolean. When true, top-level `landing: {audience, offer, conversion_action, approved_copy_path, form_intent}` with all five non-empty strings. `approved_copy_path` is one repo-relative file, same for all 3 variants, present in every unit `content_files`. Briefs cover the same five facts in free prose, no fixed headings.
- `manifest.yaml` units: unchanged 10 keys. Landing rule only constrains `content_files`: must include `approved_copy_path`, must not name `landing-page-variants.md`.
- Review measured fields, added per `variant-NN.json` only when plan `meta.landing` is true: `first_screen: {"360": {text: [], controls: []}, "1440": {text: [], controls: []}}` and `conversion_actions: [{destination, elements}]`. Destinations are distinct link/button/form targets; repeats to the same destination count once. No verdict in the script.
- Phase names: `mockups-prep`, `mockups`, `mockups-finalize`, `mockups-content-verify`, `mockups-impeccable-audit`, `lens-client-review`, `mockups-refine`. Routes: `variant-planner`, `variant-finalize`, `rendered-variants`. `repairs_with: design-variant-batch` on the audit phase.
- Review output: `[output_path]/_variant-review/variant-NN.json`, `summary.json`, `repairs.json`, `variant-NN-360.png`, `variant-NN-1440.png`.

## Decisions

- D1: Blueprint frontmatter `phases:` 40-57 is replaced with the website triple verbatim from `local-business-website.md:63-90`: `mockups-prep` (design-create-mockup, scope prep, route variant-planner), `mockups` (design-variant-batch, scope execution, parallelizable true), `mockups-finalize` (design-create-mockup, scope finalize, route variant-finalize), `mockups-content-verify` (test-verify, route mockup-content), `mockups-impeccable-audit` (test-audit-design-impeccable, route rendered-variants, repairs_with design-variant-batch), `lens-client-review` (dev-lens-connector, checkpoint true), `mockups-refine` (design-create-mockup, checkpoint true, route mockup-refine).
- D2: Phase Contracts table is updated with the phase rename or `contracts:verify` fails phase-name classification. `PCC-LAND-007` becomes `design-system-impeccable-audit -> mockups-prep`, `PCC-LAND-008` becomes `mockups-finalize -> mockups-content-verify`. `No Blocking Cross-Phase Contract` gains `mockups | Batch exec phase; its contract boundaries are carried by mockups-prep (consumes) and mockups-finalize (produces)`, mirroring `PCC-LBW-011/012` and the website no-blocking row. This is required by criterion 16 though outside the design owned-lines list.
- D3: Phase 3b prose (486-515) is rewritten to the shared process. Input keeps `tokens.yaml`, `landing-page.md`, brand assets; `landing-page-variants.md` is removed. Output lists `variant-01` to `variant-03` only, plus `_variant-notes.md` and `_mockup-notes.md`; no `variant-07`, no `_preview-links.md`. Subroutines list keeps only `prep/variant-planner.md` plus a Sub-phases line `mockups-prep (route variant-planner) -> mockups (design-variant-batch) -> mockups-finalize (route variant-finalize)`. Actions state the prep handoff passes `landing: true`, `client_direction`, and `landing-page.md` as the content file; `landing-page-variants.md` is never passed to variant workers. No 7-10 count, no above-the-fold/mobile-first steps. Re-run note mirrors the website note: three phases `mockups-prep`, `mockups-finalize`, `mockups-refine` with `phase` + `scope` discriminator.
- D4: Stale landing prose is cut. Line 480 action 1 drops spacing/form/button tokens (keeps color and typography). Handoff 6 context line 989 drops above-the-fold/mobile-first results and names rendered-review evidence. Tier 2 rows 1172-1173 are deleted. Handoff note 1344 is rewritten to point at the `rendered-variants` review instead of above-the-fold/mobile validation.
- D5: Pre-deploy validation drops the nav block. Line 782 `no-navigation.md` check line is deleted. Action 2 (789) is rewritten to verify the build keeps the approved mockup navigation and its single conversion intent. Action 6 (793) blocks on the remaining checks without no-navigation. `_shared/subroutines/validation/no-navigation.md` is untouched.
- D6: `landing` is declared in both manifests. `SKILL.md` optional after `reference_url`: `key: landing, type: boolean, description: True for landing jobs; planner writes meta.landing and the landing data block.` Same entry in `variant-planner.md` optional. Dual declaration is required because `resolveEffectiveInputManifest` replaces the skill manifest with routed subroutine manifests.
- D7: Planner copies `landing` to `meta.landing` and writes the data block. `variant-planner.md` gains an input row, a Step 6b/11b: when handoff `landing` is true write `meta.landing: true` plus `landing: {audience, offer, conversion_action, approved_copy_path, form_intent}`; every brief covers the five in free prose; `approved_copy_path` is the same repo-relative `landing-page.md` for all 3; all 3 use the same approved primary copy and CTA wording. Section order: the copy-prep recommended order may be used for one variant, the other two commit to different orders.
- D8: `verify-variant-plan.ts` gates landing only when `meta.landing` is true. New halt codes: `VARIANT_PLAN_LANDING_FIELD` (a landing field missing/empty), `VARIANT_PLAN_LANDING_COPY` (`approved_copy_path` not readable), `VARIANT_PLAN_LANDING_CONTENT` (a unit `content_files` lacks `approved_copy_path`), `VARIANT_PLAN_LANDING_FORBIDDEN` (a unit `content_files` names `landing-page-variants.md`). When `meta.landing` is false or absent, no landing checks run. Self-test table gains one pass plus four fails.
- D9: The preview route is deleted. Remove `landing-variants:` route (3 entries), `context_loading.targets.subroutines` entries `validation/above-the-fold` and `validation/mobile-first`, and the two catalog table rows. Delete `subroutines/validation/above-the-fold.md` and `subroutines/validation/mobile-first.md`. `grep -rn "landing-variants\\|validation/above-the-fold\\|validation/mobile-first"` over the owned file set in the checklist returns nothing. Repo-wide references (browser-core SKILL.md, arch-design-landing-wireframe) are out of scope.
- D10: Orphan references are repaired. `parallel-execution-mandate.test.ts:452-465` handoffSubroutines become `prep/variant-planner` + `validation/visual-validation` with identical assertions. `browser-pack-candidates.md` rows 67-68 are deleted and the remaining rows renumbered 1-5.
- D11: `landing-measures.mjs` is measured-only. New file `test-audit-design-impeccable/kit/scripts/lib/landing-measures.mjs` exports one function taking `(runtimeDir, target, width)` or a collect helper; `review-variants.mjs` calls it per variant per viewport only when loaded plan has `meta.landing: true` and merges `first_screen` + `conversion_actions` into `variant-NN.json`. `first_screen` uses in-page eval: visible text nodes and interactive controls (`a, button, input, select, textarea, [role=button]`) whose bounding rect is within the viewport at the current 360/1440 width. `conversion_actions` groups `a[href]`, `button`, `form[action]` by normalized destination (href/action or `#` + form id when missing); repeats collapse to one entry with element count. No verdict, no threshold.
- D12: The review subroutine judges landing from measured fields. `rendered-variant-review.md` gains a landing block after Step 2: when `meta.landing` is true, judge that first screen at 360 and 1440 shows offer, audience, conversion action; exactly one distinct `conversion_actions` destination; form usable at 360. Approved navigation is not a failure by itself. Any landing failure is a `functional` repair entry.
- D13: Review fixtures are per-case planned. New `variant-review-fixtures/approved-nav/` (landing variant with approved nav links + one conversion destination) and `variant-review-fixtures/two-actions/` (two distinct destinations), plus `variant-review-fixtures/_variant-assignments-landing.yaml` with `meta.landing: true`. `review-variants.mjs` self-test gains a per-case `plan` override so only the two landing cases use the landing plan; existing cases keep the current plan and get no landing fields.
- D14: Handoff test uses the real validator. New `.claude/hooks/tests/validate-handoff-schema-landing.test.ts` builds three `design-create-mockup` + `variant-planner` handoffs through `resolveEffectiveInputManifest` + `validateHandoffSchema`: `landing: true` valid, absent `landing` valid, `landing: "yes"` invalid with boolean type error.
- D15: Verification is the six suites plus E2E logs. `bun run test:variant-plan`, `bun run test:variant-review`, `bun run hooks:verify`, `bun run skills:scan`, `bun run contracts:verify`, `bun run framework:verify` exit 0. E2E runs the real verifier on landing fixture plans and the real review script on `approved-nav` + `two-actions` in real Chrome; logs go to `.temp/homepage-variant-process/landing-variant-route/`.

## Acceptance criteria (from brief, locked)

- C1: Blueprint phases 40-57 match website names/skills/routes/repairs_with.
- C2: Landing prep handoff passes `landing: true`, `client_direction`, `landing-page.md`; `landing-page-variants.md` never reaches variant workers.
- C3: Phase 3b lists exactly `variant-01..03`; no 7-10, no `_preview-links.md`, no fold/mobile subroutines; re-run note names new phases.
- C4: Line 480 drops spacing/form/button tokens; 989/1172-1173/1344 drop deleted validators; 1344 points to rendered review.
- C5: `landing` boolean optional after `reference_url` (65) in SKILL.md and in `variant-planner.md`, copied to `meta.landing`.
- C6: Handoff validator: `landing: true` accepted, absent accepted, `landing: "yes"` rejected.
- C7: `meta.landing` true gives `landing: {audience, offer, conversion_action, approved_copy_path, form_intent}`; every brief covers them; same copy path all 3.
- C8: `verify-variant-plan.ts` fails empty field, unreadable copy, unit missing copy, `landing-page-variants.md` in `content_files`; skips when false/absent; fixtures cover each.
- C9: Route + context_loading entries + table rows + two subroutine files deleted; owned-files grep returns nothing.
- C10: Hook test uses existing subroutines with same assertions; browser-pack rows 67-68 removed.
- C11: `landing-measures.mjs` called when `meta.landing` true adds `first_screen` (360+1440 text+controls) and `conversion_actions` (distinct destinations); no verdict.
- C12: Review subroutine judges first screen, single action, form at 360, approved nav not a failure; failure is `functional` repair.
- C13: Blueprint 782/789/793 drop no-navigation invoke/block; Action 2 checks approved nav + single intent; shared validator unchanged.
- C14: `approved-nav` reports one destination, `two-actions` reports two.
- C15: Content coverage verifier and `mockup-content` route unchanged.
- C16: Six suites exit 0.
- C17: E2E runs real verifier + real Chrome review; logs under `.temp/homepage-variant-process/landing-variant-route/`; report names path + exit codes.

## Ordered checklist

- F1: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` frontmatter phases -> D1, C1. Then Phase Contracts PCC-LAND-007/008 + No Blocking row -> D2, C16.
- F2: Same blueprint Phase 3b 486-515 -> D3, C2, C3.
- F3: Same blueprint 480, 989, Tier2 1172-1173, 1344 -> D4, C4.
- F4: Same blueprint 782, 789, 793 -> D5, C13. Verify `_shared/subroutines/validation/no-navigation.md` untouched.
- F5: `.claude/skills/design-create-mockup/SKILL.md` optional `landing` after `reference_url`, delete `landing-variants` route + context_loading entries + catalog rows -> D6, D9, C5, C9.
- F6: `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` optional `landing`, copy to `meta.landing`, landing block + brief rule -> D6, D7, C5, C7.
- F7: Delete `.claude/skills/design-create-mockup/subroutines/validation/above-the-fold.md`, `.../mobile-first.md` -> D9, C9.
- F8: `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts` landing gate + self-test table -> D8, C8.
- F9: `.claude/skills/design-create-mockup/test/variant-plan-fixtures/landing-pass/` (pass, meta.landing true, 3 briefs cover landing facts, manifest content_files include approved_copy_path) -> D8, C7, C8.
- F10: `.../variant-plan-fixtures/fail-landing-empty-field/` (one landing field empty -> VARIANT_PLAN_LANDING_FIELD) -> D8, C8.
- F11: `.../variant-plan-fixtures/fail-landing-unreadable-copy/` (`approved_copy_path` points to missing file -> VARIANT_PLAN_LANDING_COPY) -> D8, C8.
- F12: `.../variant-plan-fixtures/fail-landing-missing-copy/` (one unit `content_files` lacks `approved_copy_path` -> VARIANT_PLAN_LANDING_CONTENT) -> D8, C8.
- F13: `.../variant-plan-fixtures/fail-landing-forbidden-variants/` (one unit `content_files` names `landing-page-variants.md` -> VARIANT_PLAN_LANDING_FORBIDDEN) -> D8, C8. Each fixture is a full plan dir (`_variant-assignments.yaml`, `manifest.yaml`, `briefs/`, `content.md`, `tokens.yaml`, `blueprint.yaml`, `_batch-assignments.yaml`); grep each named case in its named dir.
- F14: `.claude/hooks/tests/validate-handoff-schema-landing.test.ts` new, real validator, three cases -> D14, C6.
- F15: `.claude/hooks/tests/parallel-execution-mandate.test.ts:452-465` subroutine swap -> D10, C10.
- F16: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/landing-measures.mjs` new + call site in `review-variants.mjs` gated on `meta.landing` + per-case plan override in self-test -> D11, D13, C11.
- F17: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` landing judge block -> D12, C12.
- F18: `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/approved-nav/variant-01.html` (header nav + hero offer/audience + one form/button destination) -> D13, C14.
- F19: `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/two-actions/variant-01.html` (two distinct href/action destinations) -> D13, C14.
- F20: `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/_variant-assignments-landing.yaml` (meta.landing true, 3-variant ids for planFields) -> D13, C11.
- F21: `.claude/docs/browser-pack-candidates.md` delete rows 67-68, renumber 1-5 -> D10, C10.
- F22: Regenerated `.claude/hooks/tests/context-loading-coverage.md` via `bun run hooks:verify`, committed -> D9, C16. On merge conflict re-run and commit output.
- F23: `test-verify` mockup-content coverage + `mockup-content` route: no change, verify untouched -> C15.

## Agent and human docs

- Agent blueprint `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: phases + Phase 3b + pre-deploy + handoff prose updated per D1-D5.
- Agent skill `.claude/skills/design-create-mockup/SKILL.md`: landing input added, preview route/entries/rows removed.
- Agent subroutine `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`: landing input + meta.landing + landing block documented.
- Agent review `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md`: landing judge block added.
- Human doc `.claude/docs/browser-pack-candidates.md`: deleted-subroutine rows removed.

## Verification (concrete)

- `bun ./.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts --self-test` (= `bun run test:variant-plan`) exits 0; covers landing-pass + 4 landing fails + existing cases.
- `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` (= `bun run test:variant-review`) exits 0 in real Chrome; covers `approved-nav` (one destination) + `two-actions` (two destinations).
- `bun test ./.claude/hooks/tests/validate-handoff-schema-landing.test.ts` exits 0 (note `./` prefix).
- `grep -rn "landing-variants\\|validation/above-the-fold\\|validation/mobile-first" .claude/skills/design-create-mockup/SKILL.md .claude/skills/design-create-mockup/subroutines .claude/workspaces/landing-pages/blueprints/advertising-landing-page.md .claude/hooks/tests/parallel-execution-mandate.test.ts .claude/docs/browser-pack-candidates.md` returns nothing.
- `bun run hooks:verify`, `bun run skills:scan`, `bun run contracts:verify`, `bun run framework:verify` exit 0.
- E2E: run the two real suites with logs under `.temp/homepage-variant-process/landing-variant-route/`; implementation report names the log path and each exit code.
- Confirm `git status` shows no change to `test-verify` verifier, `mockup-content` route, or `_shared/subroutines/validation/no-navigation.md`.

## Open limitation

- Blueprint lines 1150-1151 and Tier 3 row 1180 still describe `validation/no-navigation` as the pre-deploy check. They sit outside the locked owned-lines list (40-57, 480, 486-515, 782/789/793, 989, 1172-1173, 1344) so this leaf leaves them stale; a follow-up leaf should reword them to approved-nav + single-intent.

## Dependencies and credentials

- Dependencies: none. `variant-brief-planner`, `isolated-variant-workers`, `rendered-variant-review` are merged; no execution ordering remains.
- Credentials: none. No env names to check.

## Conflict note

- None. Brief and design agree; L1-A/L3-A/L4-A/Q4-A foreclosures (no thin alias, no landing-only policy, no per-variant copy map, always 3) are preserved.

## Implementation notes (2026-09-23)

- N1 (refines D1, D9): the same blueprint file holds three more tables that contradict the rename once F1 lands. Update them in the same file, not as new scope: Phase Index rows 7-11 become the prep/exec/finalize triple (`mockups-prep` design-create-mockup prep, `mockups` design-variant-batch execution parallelizable Yes, `mockups-finalize` design-create-mockup finalize) with all following rows renumbered; Prerequisites `design-create-mockup` row drops "plus validation subroutines" and lists `mockups-prep`, `mockups-finalize`, `mockups-refine`. Lines 1150-1151 and 1180 stay untouched per the open limitation.
- N2 (refines D8): landing checks run at the end of `verifyPlan`, after the requirement checks, so a fixture fails on its intended landing code only when the rest of the plan is valid. `fail-landing-forbidden-variants` must ship a readable `landing-page-variants.md` file in its own dir, otherwise the earlier `VARIANT_PLAN_DANGLING_PATH` check fires instead of `VARIANT_PLAN_LANDING_FORBIDDEN`.
- N3 (refines F22): B regenerates `context-loading-coverage.md` via `bun run hooks:verify` after the last worker and commits the output. `checksums.json` is left alone (nothing reads it; the generator emits walk-order noise). If `contracts:verify` reports a stale `skill-dependencies.yaml`, B runs `bun run generate:deps` and commits that too.
