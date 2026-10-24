# Review B: rest-lanes

Date: 2026-10-20. Phase: check.review. Verdict: **fix**.

Base: `7f3874862cc64fb1225ac644bd3dcdcbf1a50309`.
Reviewed head: `f9fa5d4ebd3b2be015ce97e59e346052931829f5`.
Worktree was clean. Debate is off, so no positions/rebuttal artifacts were expected. Review was blind.

## Fixes

### F1 — Criterion 1's local-optimum proof contradicts the recorded numbers

Source and boundary: brief done-criterion 1 explicitly requires that no single-item move from the slowest planned lane lowers the maximum planned lane total. This review re-added the implementation report's base per-member table against the actual package.json assignment, as the plan requires.

The published table sums to rest-a **139.1 s**, rest-b **117.1 s**, rest-c **117.3 s**, rest-d **139.3 s**, rather than the claimed 139.34/117.39/117.38/139.34 s. Moving `test:analytics-apply-gate` (recorded base time 0.1 s) from rest-d to rest-a produces 139.2/117.1/117.3/139.2 s. This preserves the split of former rest-a members across those two lanes, the parity placement, promotion-map pin and emdash ordering, while lowering the recorded maximum by 0.1 s.

The report's separate millisecond assertion does not resolve this: it calls 139340 ms and 139341 ms tied and argues that leaving one lane at 139340 ms cannot lower 139341 ms. That arithmetic is false. The table is rounded to tenths, so it cannot establish whether the exact measurements produce the same improving move. The precise base capture named in the plan (`/tmp/rest-lanes-base-times.json`) is absent, and the retained implementation logs contain only the head member capture. Consequently the current evidence cannot establish the required outcome, even though the runtime improvement is substantial.

Correction: retain the precise measured base member times with the leaf, recompute the actual lane totals and all eligible single-item/pair moves from those same numbers, and reconcile the assignment and report with criterion 1. Do not infer a 0.1 s product regression from the rounded table alone. If the assignment changes, rerun the affected planned proofs and final-head measurements. This is a material criterion-1 evidence gap, not a request for a tighter runtime cap or a new runner.

Evidence, read back with `akrogon log`:

- `check review-timing-arithmetic: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-speed/rest-lanes/implementation/check-review-timing-arithmetic-1792480415255-3396873.log` records the re-addition and improving moves.
- `check review-docs: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-speed/rest-lanes/implementation/check-review-docs-1792480395971-3396037.log` reports that both temporary measurement files are absent. This is an inspection command's missing-file result, not a failed configured check.
- `check review-evidence-metadata: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-speed/rest-lanes/implementation/check-review-evidence-metadata-1792480428755-3397782.log` lists the retained evidence and confirms the missing base capture.

## Verification and scope

The entire three-file diff was reviewed against the brief, design, plan and report. Package.json adds only rest-d, keeps four sequential no-exit-on-error rest lanes inside parallel no-exit-on-error core, leaves fast and cheap unchanged, preserves the check closure, splits former rest-a between a/d, removes parity from b and preserves the emdash pair and promotion-map pin. Existing failure fixtures exercise continued execution and nonzero failure propagation. Playback coverage enumerates the new lane dynamically.

The five retry cases retain their original assertions, replace only the test clock and add backoff assertions. The unchanged afterEach restores Bun.sleep. The minute-reset case and runtime retry implementation are unchanged.

Existing proof logs were reused because no code changed and their runs follow the latest relevant edits:

- `check lane-shape: 0` — `implementation/check-lane-shape-1792479912266-3101994.log`, read through `akrogon log`: 23 tests pass across verify-aliases and playback-lane on the reviewed head. The planned test-only red log `implementation/check-lane-shape-1792479803379-2886702.log` has 18 pass / 2 fail on the missing fourth lane and namespace.
- `check index-urls: 0` — `implementation/check-index-urls-1792479829476-3063019.log`, read through `akrogon log`: 23 pass, 0 fail, 13 ms, including minute reset. The report records the original base wall as 13.02 s. The earlier kept intermediate log `implementation/check-index-urls-1792479807961-2898695.log` is 3.02 s with the health case still sleeping; it is not the original base measurement and was not substituted for it.
- `check cheap: 0` — `implementation/check-cheap-1792480107978-3221048.log`, read through `akrogon log`; report records the committed-head `akrogon verify` green receipt. No configured check or runner was changed, skipped or filtered.
- `check verify: 0` — `implementation/check-verify-1792480337212-3226737.log`, read through `akrogon log`: fast 75.3 s, core 149.9 s, both exit 0. This agrees with the report's head stage times. The report records base core 224.2 s and host loads for both runs.
- `check member-times-head: 0` — `implementation/check-member-times-head-1792480070133-3102399.log`, read through `akrogon log`: retained per-member head measurement. The report contains base/head member tables and the criterion-4 reduction, 224.2 to 149.9 s. The blocking issue is the criterion-1 precision and arithmetic above.

The planned commands were run with their named test scope. No proof-command correction is recorded or needed for the unchanged test and configured-check commands. No tests were rerun during this review because current green evidence exists and the specific concern is report arithmetic, which was checked independently.

Opened docs/reference-index.md, .claude/hooks/AREA.md, the hook README and validation page, and dev-index-urls/SKILL.md. No documented user behavior changed. No AREA.md or lessons file is in the diff, so no changed-area path listing or lesson-removal check applies.

## Test-Change trailers

Commit `ee9cdb9f05f84936dd7b53f1e8ef5349bafda390` contains:

1. `Test-Change: .claude/hooks/tests/verify-aliases.test.ts replaces the rest-b remnant test with the four-lane disjoint-members test and adds framework:verify:rest-d to the pinned namespace`
2. `Test-Change: .claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts records Bun.sleep calls in the five retry cases instead of waiting real backoff; all assertions kept`

Both paths match src/test-files.ts. The first change is authorized by brief criteria 1/2 and design's four-lane contract, which supersede the old two-lane remnant expectation. The second follows criterion 3 and design's test-clock decision, preserving previous assertions. No unrelated old expectation was removed or weakened.

## Nits and operator actions

None.

## check.repair — 2026-10-20

Read both initial reviews at reviewed head `f9fa5d4ebd3b2be015ce97e59e346052931829f5`. A has no Fixes. B's only Fix is F1, a criterion-1 proof gap: the retained base table is rounded and does not support the precise totals or local-optimum claim. A product defect on the precise measured inputs has not yet been established, so changing package.json from the rounded numbers would be premature.

### Handed to A

- **F1:** Criterion 1 lacks the precise base per-member timing capture needed to reproduce the lane totals and single-item/pair-move calculation. Exception: check.repair assigns a missing proof capture/recording to A. Existing tools are Bun's package-script runner (`bun run framework:verify:core`, and `bun run <member>` in the D2/D9 measurement procedure), `akrogon run-check` for retaining results, and report-side arithmetic. Recover the original precise capture or record a fresh base measurement on this host, retain the full-precision values under the leaf, and reconcile the assignment and local-optimum proof from those same values. If recovery requires correcting the planned proof command, record its old/new commands, reason and equivalence evidence under the plan.synthesis rule. If the assignment changes, rerun its affected proofs and final-head measurements. No new production runner or other leaf's work is needed.

No B-owned Fix remains, no operator action is open, and no code, test, plan or design was changed. No repair commit or test rerun was needed for this evidence-only handoff. Prior green check evidence remains associated with the unchanged head; this pass does not claim F1 is resolved. A's cosmetic N1 is deferred as recorded in review-A.md and is not a repair request.

Context evidence, read back with `akrogon log`: `check repair-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-speed/rest-lanes/implementation/check-repair-context-1792480515567-3401819.log` confirms the unchanged head and clean worktree.

## Re-check after check.fix — 2026-10-20

Verdict: **nits**. F1 is resolved. No blocking findings or operator actions remain.

Base remains `7f3874862cc64fb1225ac644bd3dcdcbf1a50309`. Prior reviewed head: `f9fa5d4ebd3b2be015ce97e59e346052931829f5`. Repaired head: `e35f6169820f6421b188a07445d618750d15fcce`. No branch refresh is reported or present, so range-diff is unnecessary. Review scope was the single repair commit and its updated evidence. The worktree is clean.

### F1 resolution

The new `implementation/base-member-times.json` retains 133 successful base member measurements at exact millisecond precision. Every base value in the report table matches that capture. Re-adding the actual package.json assignment yields a/b/c/d totals of **124411 / 104934 / 104931 / 124411 ms**. Independent enumeration of 369 single-item and ordered-pair moves found **zero improving moves**. The exact tie between a and d proves the required local optimum without a rounding tolerance.

The repair changes only the four rest-lane bodies in package.json. Independent checks confirm the same 124 unique rest members as the base, former rest-a members still confined to a/d, promotion-map still in b, parity outside b, and emdash unit/e2e adjacent in order in c. Core, fast, cheap, runner flags and all test files are unchanged by the repair. No documented user behavior changed. The hook documentation and reference entry points were reopened. No AREA.md or lesson removal is involved.

The revised report supersedes the lost original sample with a fresh measurement on the same base and host. The retained capture gives base core wall **198496 ms** with every member exiting zero. The head member capture has 133 successful members and wall **152281 ms**. The planned staged verification records **146.9 s** core wall versus **198.5 s** base, with fast first and both stages exiting zero. The measurement method remains D2/D9's member-replicating run, so this is a replacement capture, not a proof-command correction. No changed test or helper invalidates the retained index-urls proof.

Evidence read through `akrogon log`:

- `check recheck-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-speed/rest-lanes/implementation/check-recheck-repair-diff-1792481346681-3834157.log` — exact repair scope, head and clean worktree.
- `check recheck-balance: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-speed/rest-lanes/implementation/check-recheck-balance-1792481366883-3835064.log` — exact capture/table equality, lane sums, full move enumeration, membership and pin checks.
- `check lane-shape: 0` at `implementation/check-lane-shape-1792480880441-3542400.log` — 23 tests pass on repaired head, including playback coverage and failure propagation.
- `check member-times-head: 0` at `implementation/check-member-times-head-1792481036314-3542695.log` — 133 members, zero nonzero exits.
- `check verify: 0` at `implementation/check-verify-1792481260096-3659493.log` — fast 73.5 s / core 146.9 s, exit zero for both.
- `check cheap: 0` at `implementation/check-cheap-1792481298066-3825489.log` — current configured check, with the report recording `verify leaf e35f61698: green`.

The affected planned proofs were rerun after the repair commit. No checks were skipped or weakened. Existing green evidence was reused without another suite run. The repair changes no test file, so it needs no additional Test-Change trailer; the original two trailers and their source judgments above still apply.

### N2 — One stale explanatory pair total

The revised report's criterion-1 paragraph says the emdash pair is 91938 ms. Its precise table/capture give 18928 + 65293 = **84221 ms**. Deferred because the exact lane totals and independent enumeration are correct, the pair is in c rather than a slowest lane, and this isolated prose number does not affect any criterion outcome. Promote to a Fix if a proof or assignment actually uses the incorrect value. No test or new issue is warranted. This isolated stale number adds no reusable Nit mechanism to record in learnings.
