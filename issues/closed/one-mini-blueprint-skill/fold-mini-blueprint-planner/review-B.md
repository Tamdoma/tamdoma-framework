# Slot B review

Base `0c64f004569e1784aa03c90712646338140cfc30`. Reviewed head `1e9e7c33a9f87ae568147fee6f54433a7b865936`. Verdict **fix**.

## Fixes

- **F1**. Two published phase plans omit a route required at dispatch. The folded skill says an omitted route resolves to `default` and demonstrates that with `final-audit` (SKILL.md lines 99–104, 114 and 182). The updated resume example also omits it for `next-phase-dispatch` (lines 17–20). An ordinary walk built from either example is handed to the orchestrator through the new `Plan:` path. If it follows the plan as written, the planned audit or resumed phase cannot start. The runbook's Route Resolution section and `validate-handoff-schema.ts` lines 1336–1343 require the explicit route. The review check read both committed examples and exercised the real validator with the remaining handoff fields filled. Both returned only `direct-route-required` and both validated after adding `route: default`. Align the phase examples and the planner's rule with the runbook. This hits C2's folded Phase Plan shape and C5's resume example. Evidence: `check review-b-isolate-example-routes: 0 implementation/check-review-b-isolate-example-routes-1795797177031-798810.log`.
- **F2**. The create-only filename procedure omits the recovery for a collision discovered during Write. Two sessions in the same workspace can issue the documented `/admin-mini-blueprint "add a pricing page"` command on the same day. If both Glob before either writes, both choose the unsuffixed path. The second Write is refused under the tool contract cited at charting. The runbook's Plan File Location section (line 118) and SKILL.md (lines 66–68) only describe choosing a suffix when the name already exists at lookup. The losing walk can end without a plan file to approve. The binding fold-shape C2 correction explicitly requires the losing writer to advance to the next free suffix. Put that branch in the runbook's filename rule, which the fork and replacement writers use. This hits D4 and the collision behavior behind C3. The current suffixed-path cases show the hooks accept the resulting filename.

## Verification

- C1. `implementation/check-proof-c1-removal-1795796856209-723305.log` records the absent folder, empty live-name sweep and single coverage row. `implementation/check-proof-c1-coverage-scan-1795796925064-733862.log` records the scanner passing for 106 skills. The scanner invocation is exactly the script behind `bun run hooks:verify-libraries` in package.json.
- C2–C5. The reported combined Bun invocation ran all five planned files at the reviewed head, after the latest change to the entry test. It kept all planned cases and passed 24 tests. The tests cover typed admission, the existing path judges, both handback outcomes and the document checks. The contracts proof passed against the real registry and W3/H-A pin. Logs: `implementation/check-proof-c2-c3-c5-tests-1795796930036-734772.log` and `implementation/check-proof-c2-contracts-verify-1795796933773-735645.log`.
- The planned red logs show the coverage scanner catches the still-present folder, the typed-entry tests catch refusing positional expansion, the C3 tests catch both validator regressions and the C4 test catches treating `Plan:` as a log label. The baseline skill text also trips the entry and retargeted YAML checks. The current kept logs show 72 related tests passing and the configured `cheap` check green. Logs: `implementation/check-proof-batch-posttool-final-1795796962324-740538.log` and `implementation/check-cheap-1795796986060-745207.log`.
- Read the survivor against the retired skill and quickref. It carries the classification, owners, QA and parallel rules, mockup walk, and malformed-plan recovery. Read the runbook and its orchestrator, command, inventory, shape-contract and reference-index pointers. The approval rules bind the displayed plan to its exact path, make edited and pasted plans new files, and require asking and re-approval when resume evidence is missing. No AREA.md changed. The route contradiction is recorded in F1.
- Read the archived P2 and P3 results. They demonstrate the positional fork shape and the next turn seeing the path and request in print mode. They used Haiku and did not exercise this skill's phase planning, two simultaneous writers, interactive continuation or live approval/resume. No covered operation ran in slot B.

## Test-Change trailers

Reviewed all trailers in `origin/main..HEAD` under the installed changed-test path rule.

| Commit | Test-Change path | Cited source and judgment |
|---|---|---|
| `6174d5531b` | `.claude/hooks/tests/mini-blueprint-entry.test.ts` | Seed #937 removes the planner handoff and its generated log. The retired drafting assertions no longer describe the typed entry. The existing walk repair and phase-draft assertions remain in the replacement test. |
| `6174d5531b` | `.claude/hooks/tests/typed-entry.test.ts` | Seed #937 removes the skill whose refusal was asserted. The generic handoff and alias refusals and the survivor's typed expansion remain. |
| `6174d5531b` | `.claude/hooks/tests/posttool-skill.test.ts` | The fold-shape decision adds `context: fork` to the survivor. Removing it from the inline-only cases follows the registry change. |
| `6174d5531b` | `.claude/hooks/tests/batch-scripts.test.ts` | Seed #937 deletes the scanned document. The scan still covers the survivor and the other existing paths. |
| `6174d5531b` | `.claude/hooks/tests/handoff-inputs-checked.test.ts` | The fold-shape decision folds the quickref into the survivor. The test reads all three actual fenced YAML blocks on this head, preserving the placeholder rule. |
| `6174d5531b` | `.claude/hooks/tests/variant-handoff-examples.test.ts` | Seed #937 moves the examples into the survivor. The removed-field check still scans the examples. |
| `6174d5531b` | `.claude/hooks/tests/context-loading-coverage.md` | Seed #937 removes one skill. The generated inventory drops its row and matches the live scan. |
| `1e9e7c33a9` | `.claude/hooks/tests/mini-blueprint-entry.test.ts` | C1's exact sweep matched the test's own literal needle. Building the same string keeps the negative assertion and clears the self-match. The current test log postdates the correction. |

`4fdad2ab50` changes no test path. The new handback test has no prior expectations to change and was included in the planning commit.

## check.repair — 2026-11-27

Both initial reviews cover `1e9e7c33a9`. Slot A recorded two Nits and no additional Fixes or operator actions.

### Handed to A

- **F1**. Fix the two route declarations and the conflicting planner rule, together with a regression proof. The existing criterion tests do not exercise the declared route of either phase. The review diagnostic establishes the validator refusal on the original examples and acceptance with an explicit route. It does not serve as an acceptance test for repaired examples.

### Repaired in slot B

- **F2**. Commit `22f00297bcff253213f4d361fe807a205a2ca698` adds the binding C2 collision retry to the runbook's `## Plan File Location`. Before, the writer chose a suffix only when the first lookup found a collision. After, the runbook explicitly says, “If Write refuses because another writer took the chosen path, Glob again and retry the create-only write with the next free `-<n>`.” Both replacement paths already point to the same rule. The existing C3 checks accept the suffixed path for root and active-workspace writers. The retry itself was verified by reading the runbook against design.md line 43. No live concurrent writer was run.

### Verification on the repair commit

- `check repair-b-c1: 0 implementation/check-repair-b-c1-1795797577558-857514.log`. Folder absence, retired-name sweep, single inventory row and `bun run hooks:verify-libraries` passed. The scanner classified 106 skills.
- `check repair-b-contracts: 0 implementation/check-repair-b-contracts-1795797578343-857513.log`. Contracts passed.
- `check repair-b-criterion-tests: 0 implementation/check-repair-b-criterion-tests-1795797587405-857512.log`. All 96 tests across the seven criterion and related suites passed.

The first phase request required a citation for the runbook because the planning phase froze that file. Trailer-only commit `dcb94d95075875efd7c953e327cb55f040ab1be0` cites the binding C2 correction. Its tree matches the tested repair commit.

## check.review re-check — 2026-11-27

Verdict **ready**. Base `0c64f004569e1784aa03c90712646338140cfc30`. Prior reviewed head `1e9e7c33a9f87ae568147fee6f54433a7b865936`. Repaired head `7197f08c06efe86055558370732a406554c8b69b`. The range comparison confirms the three original commits are identical and only repair commits were added. Evidence: `check recheck-b-range-diff: 0 implementation/check-recheck-b-range-diff-1795798051044-925612.log`.

- **F1 resolved.** Both published audit phases explicitly declare `route: default`. The planner's rule agrees with the runbook and live validator. The added test parses the published YAML and passes each declared route to the real validation boundary. On the pre-fix reproduction commit `94b6fb65cd`, the test fails with `direct-route-required` for `final-audit`. The earlier isolated check established the same cause for `next-phase-dispatch`. On the repaired head, the regression and all 96 other tests pass across the seven suites. Evidence: `check recheck-b-route-before-fix: 1 implementation/check-recheck-b-route-before-fix-1795798105049-927386.log` and `check recheck-b-tests-on-final-head: 0 implementation/check-recheck-b-tests-on-final-head-1795798112953-927388.log`.
- **F2 resolved.** The runbook explicitly retries a create-only Write at the next free suffix after a collision. The skill and both replacement paths use this location rule. The current C3 cases pass for suffixed paths in both folders. The instruction was checked against the binding design. Concurrent model execution remains unobserved.
- C1 removal, sweep, single inventory row and library scan pass on the final head. Evidence: `check recheck-b-c1: 0 implementation/check-recheck-b-c1-1795798096335-927387.log`.
- The configured `cheap` receipt `3cb12142` completed green on `c21dd664f1`. It covers the current tree `d6ebbd717a42492b62729ad1c4b6af7ba947d6c6`. The final commit adds only citations. The prior typecheck report shows TS2345 in the newly added test context, and the green log confirms the typed context correction. No harness settings changed. No AREA.md changed. Read the changed planner and resume examples against the runbook's Route Resolution and checked the associated command and inventory pages.

### Repair Test-Change trailers

- `dcb94d9507`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`. The binding C2 correction explicitly calls for a second create-only attempt with a new suffix.
- `94b6fb65cd`, `.claude/hooks/tests/handoff-inputs-checked.test.ts`. The published examples and validator refusal substantiate the new case. Existing assertions are intact.
- `c21dd664f1`, `.claude/hooks/tests/handoff-inputs-checked.test.ts`. The TS2345 output substantiates correction of the validation context. The route assertions and cases are intact, and the current test run covers the corrected code.
- `7197f08c06`, `.claude/skills/admin-mini-blueprint/SKILL.md` and `.claude/workflow/orchestrator/resume-round-trip-example.md`. The F1 diagnostic establishes the refusal for each named example and the valid explicit route. These citations cover the frozen inputs modified by the repair.
