# Review B — package-layout-repair

Date: 2026-10-27. Phase: check.review. Verdict: **fix**.

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`.
Reviewed head: `cd5298836441f19ff07c6ff72c2978af458fb6bc`.
Worktree was clean before and after review. No code changes or commits made. Initial review was independent of slot A.

## Fixes

### F1 — Correct and record criterion 4's proof command

Source: an implementer or reviewer running the criterion 4 command in `plan.md:84` executes `run-fixtures.ts --only 'PHOTO_REPAIR_REQUIRED'`. The runner matches case names by substring (`run-fixtures.ts:143-147`), and no case name contains that text. On the reviewed head the exact planned invocation exits 1 after skipping every case:

> error: --only "PHOTO_REPAIR_REQUIRED" matched no fixture cases

Evidence, read back through `akrogon log`:

`check b-c4-planned: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/package-layout-repair/implementation/check-b-c4-planned-1793133367938-1295381.log`

Consequence today: the prescribed proof cannot exercise the required photo halt and absence of design-request writes. `implementation/report.md:27` instead reports `--only 'photo finding halts'`, but does not record the old/new command, the reason, and the equivalence guard required by plan-issue's proof-command correction rule. The command defect is in this leaf's plan, so this is not an unrelated base-red check and needs no unrelated-red retry or filing.

The replacement does exercise the intended outcome. I read its green log (`check-c4-e2e-1793133238162-1275931.log`), which records `PASS a photo finding halts before any design request is written`, and the planning deliberate-break log (`check-c4-e2e-1793132509923-1002023.log`), which fails that same case with `request written before the photo halt: site-1`.

Required correction: A records the exact old and replacement commands, the substring mismatch, and those same-case red/green logs as the equivalence guard beside criterion 4, and corrects the plan's executable proof command. No product change or new test is requested. This is the proof-command correction exception for B's repair pass and belongs under `Handed to A`.

## Review scope and contracts

Read the brief, binding design, full plan and report, reference index and skills area, changed reviewer and verify instructions, parser/schema, verify diff and callers, comparison's skipped-status producer, and design-prep's existing request consumer.

The product diff implements the required heading-less design shape, normalizes legacy heading fields away, formats reasons as `<url_path>: <failure>`, and uses one merge at every site count. Pair-file validation remains inside the two-site guard. Finding/pair reasons fold onto one request, spent allowances block, and content/photo halts remain before writes. The comparison produces `skipped` below its minimum only after its existing input/QA checks. The design-prep consumer reads reasons and emits revision + 1 through its unchanged repair path.

The reviewer instructions state the package-owner rule and preserve the content, chrome, photo and unidentified-owner routes. Updated verify docs describe the changed behavior. No AREA.md or lesson-list file changed. The T-e2e-3 prose mentions a pair-file spec_path, but plan D5 explicitly keeps the creating finding's site-review spec_path. The implementation follows D5 and the blocked-row test checks that rule.

No product defect, operator action, or Nit remains in this review apart from F1's proof-command correction.

## Verification

Reused completed evidence on the unchanged reviewed head instead of rerunning green checks. Every cited log below was read with `akrogon log`.

| Criterion | Evidence |
|---|---|
| 1 | `check c1-parse: 0 implementation/check-c1-parse-1793133231054-1274192.log` — 15 passing tests, including heading-less shape, legacy tolerance and missing failure. `check c1-e2e: 0 implementation/check-c1-e2e-1793133233574-1275064.log` — request and operator entry pass. `check changed-tests-prep: 0 implementation/check-changed-tests-prep-1793133144890-1259377.log` — 12 passes including next-revision repair with reasons. |
| 2 | `check c2-e2e: 0 implementation/check-c2-e2e-1793133234019-1275421.log` — one-site design request passes. Planning red `implementation/check-c2-e2e-1793132487071-1001170.log` halts INSUFFICIENT_SITES. |
| 3 | `check c3-e2e: 0 implementation/check-c3-e2e-1793133237294-1275648.log` — both finding/pair folding and spent-site blocking pass. Separate blocked receipt: `check c3-e2e-blocked: 0 implementation/check-c3-e2e-blocked-1793133237775-1275779.log`. |
| 4 | `check c4-e2e: 0 implementation/check-c4-e2e-1793133238162-1275931.log` — photo halt before writes passes. Existing page-content/photo unit halts pass in c5-rubric. Deliberate-break red confirmed above. Planned command is red as F1 records. |
| 5 | `check c5-rubric: 0 implementation/check-c5-rubric-1793133231290-1274282.log` — 25 passes. Also manually read the actual reviewer rule and finding table. |

The current-head verify receipt is `/home/ivan/.akrogon/verify-passes/0a4b3354-c442-4387-a991-ec32c6d0ce08/record.yaml`, SHA `cd5298836441f19ff07c6ff72c2978af458fb6bc`, completed status 0. Its output records `verify cheap: 0` with `implementation/check-cheap-1793133258471-1276281.log` and `verify leaf cd5298836441f19ff07c6ff72c2978af458fb6bc: green`. Read the cheap log as well. Receipt inspection: `check review-receipt-status: 0 implementation/check-review-receipt-status-1793133401761-1297799.log`.

All changed tests were last changed in `05186bab3cfff07c5ffca8c77213ab6518e01210`, before the final current-head proof runs. No package runner configuration, planned test, or case was removed or disabled in the diff. The changed c4 filter is the sole unrecorded proof correction. Planning parser/schema, one-site and reason-format red logs show the corresponding regressions before the product changes. The criterion 4 deliberate break proves its guard catches reordered writes.

Review setup used the configured install under the repository install lock: `check review-setup: 0 implementation/check-review-setup-1793133356102-1294598.log`. The additional review run was only the exact c4 command needed to resolve F1. Diff whitespace check passed. No live or paid actions were needed or performed.

## Test-Change trailers

In `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c..HEAD`, only `05186bab3cfff07c5ffca8c77213ab6518e01210` changes existing files matched by akrogon's `src/test-files.ts`. Its final trailer block contains:

- `Test-Change: .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts — design-finding parse cases for the url_path+failure shape, legacy heading tolerance and the missing-failure halt`
- `Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts — mergeVarietyFindings null-pairs routing and blocked spec_path cases, rubric ownership-rule token test, design-only fixture updated to the heading-less shape`
- `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts — verify-boundary cases: design finding writes the request (two-site), same on a one-site network, finding+same_design pair folds into one request, spent site blocks, photo halt precedes any merge write`

All three are justified by brief criteria 1–5 and locked design Q2. The changed heading expectation and design-only fixture implement the explicitly required shape change, while a separate legacy case keeps compatibility coverage. No old regression assertion was removed without a source. Product and doc commits touch no matched test paths and require no trailers.

## 2026-10-27 — check.repair

Read both initial reviews for `cd5298836441f19ff07c6ff72c2978af458fb6bc`, plus the current brief, design, plan, implementation report and skill references. A reported no Fixes. B's F1 remains the only Fix. There are no operator actions or B-owned repairs.

Head remains `cd5298836441f19ff07c6ff72c2978af458fb6bc` and the worktree is clean. No code, test, command, input or dependency changed, so the existing green criterion proofs and verify receipt remain applicable. No tests rerun and no commits made during this handoff-only pass.

Context evidence: `check repair-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/package-layout-repair/implementation/check-repair-context-1793133474673-1306052.log`, read back with `akrogon log`. F1's prior failing log was also read back and still shows the unmatched `PHOTO_REPAIR_REQUIRED` filter.

### Handed to A

- **F1** — Proof-command correction exception: correct criterion 4's plan command to `akrogon run-check --name c4-e2e -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo finding halts'` and record the old/new commands, substring mismatch and same-case deliberate-break red/current green evidence beside criterion 4 in `implementation/report.md` under plan-issue's equivalence rule.

Next requested phase: `check.fix` for A to complete F1.

## 2026-10-27 — check.review after check.fix

Verdict: **ready**. F1 resolved. No open Fixes, operator actions or B-held Nits.

Prior reviewed base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. Prior and current reviewed head: `cd5298836441f19ff07c6ff72c2978af458fb6bc`. The repair changes only leaf artifacts: `plan.md:84` now uses `--only 'photo finding halts'`, and the report's `check.fix 2026-10-27` section records both complete commands, the unmatched-name reason, and the same-case red/green equivalence evidence. No branch refresh, repair commits, test changes or product diff occurred. No new Test-Change trailers are required. No documented product behavior changed in this repair.

Read the current brief, design, plan, report and skill references. Re-read all three correction logs with `akrogon log`: `check b-c4-planned: 1 implementation/check-b-c4-planned-1793133367938-1295381.log` proves the old filter matches no case; `check c4-e2e: 0 implementation/check-c4-e2e-1793133238162-1275931.log` passes the intended photo-halt/no-write case; `check c4-e2e: 1 implementation/check-c4-e2e-1793132509923-1002023.log` fails that same case under the deliberate write-before-halt break. This satisfies plan-issue's correction equivalence guard without changing any expectation or weakening the required outcome.

Verification evidence remains current: clean worktree, empty prior-head-to-HEAD diff, unchanged head, and completed green verify receipt `0a4b3354-c442-4387-a991-ec32c6d0ce08` for this SHA. Confirmed through `check recheck-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/package-layout-repair/implementation/check-recheck-diff-1793133553912-1313593.log`, read back with `akrogon log`. Earlier criterion evidence is retained because no tested inputs changed. No test rerun or commit was needed.
