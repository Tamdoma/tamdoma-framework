# Review A: capture-inputs-stamped

- Phase: check.review (initial, blind)
- Base: `23039a69584787a52d925862e2ceed65d43e845b` (= `origin/main` at review)
- Reviewed head: `b59ef1e707180617e20685e2a3675d76d2e5f65c`
- Verdict: **nits**

## Scope checked

- Read: brief.md, design.md (unchanged since planning), plan.md, implementation/report.md, and the full diff `23039a695..HEAD` (25 files).
- Each plan decision D1–D11 appears in the diff as written. No recording, skill text or `.claude/skills/` file changed (design Exclusions).
- Consumers of the changed state:
  - `rewritePrepHandoff` inherits the new roots.
  - `rewriteUnitIds`, `extractRewriteIds` and `PLANT_*` rely on rewrite ids and paths, which criterion 2 holds.
  - `capture-review.ts` and `capture-verify.ts` copy `website/inputs` wholesale and parse no IA or meta-mapping layout.
  - `ECOM_REQUIRED_FILES` names the ecommerce inputs, not these files.
  - `client-voice-spine.test.ts:3148` reads the shared meta-mapping and wireframes, which are unchanged.
- Docs: `F/website/README.md` now names the tree IA, the stamped plans, the H1 meta-mapping and the rewrite wireframes. No other fixture README mentions the old layout. No `AREA.md` is in the diff. No other documented behavior changed.

## Verification

- `akrogon run-check --name review-a-crit -- bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts ./.claude/hooks/tests/map-unit-types.test.ts`: `check review-a-crit: 0 implementation/check-review-a-crit-1795174620064-85295.log`, 25 pass, 0 fail, on the reviewed head.
- Red-first evidence for criterion 1 (`PAGE_PLAN_UNSTAMPED`, all six cases) and the condition breaks k1–k7 are in plan.md. Each break targets the condition its criterion states.
- Neighbor suites at implement: 304 pass, 0 fail (report).
- `checks.cheap` (`akrogon verify`): red on head and base, on `test:satellite-fixture-network` `RENDERER_RUNTIME_UNTESTED` (Bun 1.4.5 against a renderer tested on 1.4.4). `verify --known-red` passed. I agree with the judgment: same single nameless failure on both logs, the command ended on its own verdict, and the diff touches nothing on the satellite renderer path. Open report #768 already covers it. B owns the head/base log judgment.
- Test-to-criterion map: one test at the real CLI boundary proves C1–C5. No mocks. Each criterion has an assertion that fails on its violation.

## Fixes

None.

## Nits

- N1. `capture-local.ts` `sabPrepHandoff` now sends `page_plan_path` = `rewrite/page-plan.yaml` beside the SAB `ia_path`. That plan's routes are not the SAB IA's routes. Before this leaf it sent the shared unstamped plan, which was also mismatched and also halted. Deferred: the design puts local/SAB inputs out of scope, the report names the changed path, and no current run or test reaches it. A SAB capture halting on this plan after the SAB inputs are otherwise brought to the contract would promote it to a Fix.

## Operator actions

None.
