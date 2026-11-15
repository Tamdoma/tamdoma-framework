# Review B: formspark-allowance-floor

2026-11-13, initial `check.review`, slot B.

- Base: `bd0c54cfd7322495f9a1120a475627b9fbccfec8`.
- Reviewed head: `799b885165b2cfa17eaca4c2740aaaa38557b7aa`.
- Verdict: **fix**.
- Reviewed the complete seven-file diff against brief, design, plan, report, Formspark client and provision flow, the integration contract, reference index, Formspark README and the live forms-provision instructions. No peer review was read.

## Fixes

### F1: Criterion 5 has no proof at its consumer boundary

Source: a successful `dev-build-astro` prep run consumes provision JSON containing `workspace-low-quota` or `workspace-near-form-cap` entries through `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` Step 3. The new instruction at lines 191–192 is present and correctly requests both output destinations.

The claimed C5 proof, `integrations/tests/formspark-forms-provision-subroutine.test.ts:25`, only reads that Markdown and checks five keywords at lines 27–31. It never invokes the subroutine, supplies a provision result, or observes task output or an execution log. The passing capture therefore establishes the instruction's presence, not the brief's required result that each entry is printed in both places. No other reported proof observes that result. This is a material verification gap under brief criterion 5 and plan-issue's rule that a command cannot prove a consumer result it does not observe. It is not a claim that the current instruction has already failed during a build.

The plan's C5 mapping and report's criterion-5 claim overstate the evidence. In addition, design line 25 and plan line 46 say there are no changed model-facing inputs, although this diff changes the instructions executed by the prep agent. The referenced standing design requires a current recording when instructions change. P1–P3 record Formspark API replies, not this agent's handling of `info`.

Required result: observe a successful prep consumer processing nonempty `info`, with each entry's type and detail present in both task output and the execution log, and keep the artifact. Correct the C5 proof mapping and report accordingly. Any proof correction must follow plan-issue's equivalence guard. A repair that changes the locked no-model-stage interpretation or needs a new/widened paid action belongs to A under check.repair's exceptions. No live or paid action is authorized or launched by this review.

## Verification evidence

All cited logs were read with `akrogon log`.

- Current committed-head criterion run: `check criteria-proof-head: 0 implementation/check-criteria-proof-head-1794604625326-672760.log`, 65 pass / 0 fail. The run includes the implementation-added existing=99 provision row and postdates the latest test/helper and product changes. Doctor/provision tests exercise real commands and the real client over mocked fetch. This supports criteria 1–4, including FREE skipping, all-workspace counts without configured ID, configured-error versus informational-error behavior, threshold edges and unchanged provision call count. The two subroutine cases in this same run are source-text checks only, as F1 explains.
- Configured check evidence: the implementation reports `akrogon verify` green on the reviewed head. `implementation/check-cheap-1794604649299-672953.log` identifies that head/base and contains the completed configured cheap suite. No planned tests or runner configuration were skipped, filtered, disabled or changed in the diff. No full suite rerun was needed on unchanged code.
- Red-first evidence: `check doctor-floor-red: 1 implementation/check-doctor-floor-red-1794604425075-579532.log` shows missing `info`/`formCount` and FREE-call behavior. `check provision-floor-red: 1 implementation/check-provision-floor-red-1794604426636-580149.log` shows missing quota/cap notes. Their current-head run above is green. `check subroutine-info-red: 1 implementation/check-subroutine-info-red-1794604428034-580688.log` fails on the absent word `info`, which does not close F1.
- No verification command was rerun and no code, test, brief, design or plan was edited during review. Worktree remained clean at the reviewed head.

## Test-Change trailers

The path rule in akrogon's `src/test-files.ts` matches all three changed test paths. Trailers in `bd0c54cfd7322495f9a1120a475627b9fbccfec8..HEAD`:

1. `9abf31cfe4`, `integrations/tests/formspark-doctor.test.ts`: added error routes, call tracking and per-workspace/info cases; changed healthy, missing-env, FREE and failed-forms expectations. Supported by brief criteria 1–3 and the design's explicit FREE exception. Existing assertions were extended or tightened, not weakened without a source.
2. `9abf31cfe4`, `integrations/tests/formspark-provision.test.ts`: added near-cap and low-quota cases, with no old expectation changed. Supported by criterion 4.
3. `9abf31cfe4`, `integrations/tests/formspark-forms-provision-subroutine.test.ts`: new file asserting the successful branch prints info and the halt remains unchanged. Criterion 5 supports the intended outcome, but the asserted source words do not prove it, as F1 records. A new test file requires no old-expectation citation.
4. `799b885165`, `integrations/tests/formspark-provision.test.ts`: added existing=99 to cover the inclusive total=100 boundary, citing criterion 4. This is a new case, no expectation correction. Its current green run is recorded above.

## Documentation and scope

The changed README describes the implemented doctor behavior. The successful prep branch contains the requested printing instruction and its halt branch is unchanged. Reference-index links to the integration docs remain valid. No AREA.md, lesson removal or affected index pointer changed. No further product defect was found in the reviewed diff.

## Grants and operator actions

`readiness.yaml` has no grants. No paid or live operations, fixtures, cleanup duties, unexplained covered launches or bound overruns occur in the implementation artifacts or this review. No operator-only action was attempted or established. Environment values were never read.

## check.repair — 2026-11-13

Read both initial reviews, the current brief/design/plan/report, readiness and the check.repair rules. Head remains `799b885165b2cfa17eaca4c2740aaaa38557b7aa`, base `bd0c54cfd7322495f9a1120a475627b9fbccfec8`, with a clean worktree. A found no Fixes. B's F1 is the sole blocking finding. A's N1 concerns a possible future cap change and is not repaired.

### Handed to A

- **F1, criterion 5:** correct the C5 proof command/mapping and its report claim to observe nonempty provision `info` reaching both the prep consumer's task output and execution log. This meets check.repair's exception for a needed proof-command correction under plan-issue's `plan.synthesis` rule. The design's no-model-facing-input-change interpretation also needs reconciliation by A if the corrected proof executes the changed agent instructions. The current `bun test integrations/tests/formspark-forms-provision-subroutine.test.ts` observes Markdown only. Preserve the criterion's result, record the old/new commands, reason and equivalence evidence, and do not widen paid/live actions without a covering grant.

No eligible product Fix remains for B. No code, tests, expectations, plan or design changed, no commits were made, and no proof or configured check was rerun on unchanged inputs. Earlier green evidence for criteria 1–4 remains applicable. No new operation established an operator-only blocker or absent proof machinery. No paid/live operation launched and no cleanup is pending. Requested destination: `check.fix`, slot B, for A's proof correction.

## Re-check after check.fix — 2026-11-13

- Prior reviewed base/head: `bd0c54cfd7322495f9a1120a475627b9fbccfec8` / `799b885165b2cfa17eaca4c2740aaaa38557b7aa`.
- Handed-off and reviewed base/head: `a39da5a759a39c4ed182fa89e2e91ae989cf55b5` / `788993d1f4a48d89dac1233c96b305b61f5da85f`.
- Verdict: **ready, with the operator-accepted unverified criterion 5 below**. This is not a claim that all five criteria passed.

### Repair scope and evidence

Computed the required range-diff independently through `akrogon run-check`: `git range-diff bd0c54cfd7322495f9a1120a475627b9fbccfec8..799b885165b2cfa17eaca4c2740aaaa38557b7aa a39da5a759a39c4ed182fa89e2e91ae989cf55b5..788993d1f4a48d89dac1233c96b305b61f5da85f`.

`check repair-range-diff-B: 0 implementation/check-repair-range-diff-B-1794605444242-1138485.log`, read back with `akrogon log`, maps both commits with `=`: `9abf31cfe4` → `592994a0c9`, `799b885165` → `788993d1f4`. No added/changed patch or conflict resolution needs code review. Main's intervening commits are outside this repair review. The clean worktree and head were confirmed. The four Test-Change trailers remain unchanged in substance, with the two mapped commit IDs above, so their initial judgments still apply. No documented product behavior, AREA.md or index pointer changed in this repair.

Read current plan implementation notes and report. The old C5 command, corrected consumer observation, reason and proposed equivalent success/break cases are now recorded. The correction has not run, so neither its positive result nor its deliberate-break evidence is established. It remains a deferred proof description, not passing verification.

### F1 disposition: accepted deferral, result remains unverified

The report records the operator's 2026-11-13 decision via t6: no paid prep-agent session or new grant, and the operator will check the behavior live. A live read of supervising terminal t6 corroborated that it resumed this leaf under the operator's “skip testing, we'll see live” rule and instructed A to mark criterion 5 unverified. This decision supersedes F1's blocking disposition for this pass. It does not resolve the factual evidence gap.

Criterion 5 remains **UNVERIFIED**: no run has observed each `info` entry in both the prep consumer's task output and execution log. A correctly distinguishes the text-presence test from that outcome in the final criterion map, and retains the corrected proof for the deferred operator check. No paid or live proof is requested or launched here, and the accepted deferral is not reopened as an operator blocker.

### Current verification and conclusion

Read back `check criteria-proof-fix: 0 implementation/check-criteria-proof-fix-1794605367745-1045812.log`: 65 pass / 0 fail on the handed-off head. It supports criteria 1–4 and the presence of the printing instruction, with the C5 limit above. No tests, helpers or fixtures changed after this run. The report records `akrogon verify` green on `788993d1f4a48d89dac1233c96b305b61f5da85f`; `implementation/check-cheap-1794605395187-1046356.log` was read back and shows the configured suite completing. No new cause warranted repeating these checks.

No defect introduced by the repair, additional blocking finding, or reusable Nit held by B remains. The prior factual F1 is retained as an operator-accepted verification exception. No product/test changes, commits, covered launches or cleanup occurred in this re-check. Move requested: `merge` with verdict `ready`.
