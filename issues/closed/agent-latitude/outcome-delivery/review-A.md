# Review A: outcome-delivery (check.review)

- Base: 866a435b4b99e8a2b037782dfb30bb3021aa2461 (AKROGON_BASE)
- Reviewed head: b668b8d6dfd47b2105f207bb016b5813ebb5aeea
- Inputs: brief.md, design.md, plan.md (including Implementation notes 2026-10-16), implementation/report.md, ponytail.md, `git diff 866a435b4..HEAD` (53 files).

## Verification evidence
No code has changed since the report's runs. All of these ran on b668b8d6d and I did not rerun them:
- C1: `check c1-result-notice: 0 …/check-c1-result-notice-1792160536571-2411068.log` (17 pass) and `check c1-background: 0 …/check-c1-background-1792160539089-2411429.log` (24 pass).
- C1, C2, C3: `check c1-c3-hook-delivery: 0 …/check-c1-c3-hook-delivery-1792160537143-2411147.log` (5 pass).
- C4: `check c4-no-removed-state: 0 …/check-c4-no-removed-state-1792160536328-2410846.log`. The filter is plan Implementation note 2026-10-16. A repo-wide `git grep -l` for `pending-log|pending_log_read|read_acknowledg|Read execution log`, excluding `*.jsonl`, issues and learnings, matches only `hook-state-core.ts` (the D9 deletes) and `posttool-skill.test.ts` (the C2/C3 absence checks).
- C5: `check c5-docs-result-notice: 0 …/check-c5-docs-result-notice-1792160536426-2410940.log`.
- Whole hook suite: `check hooks-selftest: 0 …/check-hooks-selftest-1792160570654-2412309.log` (3733 pass, 0 fail).
- checks.cheap: `akrogon verify` reported `verify leaf b668b8d6d…: green` (`check-cheap-1792160601233-2451688.log`).

## Diff judged against the plan
- D1, D2, D3, D5: `completeDispatch` builds one `CompletionResult`. It derives `failure_evidence`, the record outcome and `notice_line` from the same values. The `failure_evidence` strings are unchanged. Each D3 code maps to its stated source.
- D6: the PostToolUse, PreToolUse (allow exit only) and PostToolUseFailure writes all use `writeHookSpecificOutput`. There is one taker, `takeCompletionNotices`, and the drain calls it.
- D7: `handleTaskNotification` emits the matched record's pending line, keeps the dedup for an emitted notice, and keeps the generic line when no record matches.
- D8, D9, D10, D12: the removal matches the change list. `windowCoversPath` is kept. The legacy keys are deleted on load and on persist.
- AREA.md: none in the diff.
- Test-Change trailers: three A commits carry them, each with a cited source (D2, D8, and real output from u2-c2-c3 and u2-rerun-engine). Slot B judges the trailers.

## Fixes
F1. `.claude/workflow/orchestrator/parallel.md:117` still says each completed batch posts `Batch <label> complete — log: <path>`, emitted by the UserPromptSubmit hook from each task notification.
- Realistic source: a real parallel batch run. Its `<task-notification>` names the log path of a dispatch record that has a pending notice. Under D7 (`userprompt-controls.ts` `handleTaskNotification` → `takePendingNoticeForLog`), the hook now emits that record's result line, for example `Skill … blocked: LOG_RESIDUE — …`, not `Batch … complete`.
- Consequence today: the orchestrator doc for queue draining describes the old "complete" line as the per-batch status. That is the exact misreport this leaf removes, and the doc tells the orchestrator to expect it.
- Gap hit: done-criterion 5 ("The orchestrator documents name the result notice as the way a completion is reported"). This is also an implement-rule gap: a doc the diff made stale was not updated. The plan's doc checklist missed this file, and the C5 grep pattern does not match this line.
- Fix: say that the status line is the batch's result notice (passed, or blocked with code, file, field and log), and keep the generic `Batch <label> complete` line only for a notification with no matching record.

## Nits
N1. `formatCompletionNotice` strips `\bcomplete\b` and `\bpassed\b` from the whole `detail`. Inside a path in the detail, such as `logs/complete/x.md`, a matching segment is removed, and a check detail like "2 of 3 passed" loses its verb.
- The separate `Log:` field keeps the full path.
- Deferred: there is no real skill output or log path showing this wording. The report already lists awkward stripped wording as a known limitation.
- Would promote it: a real log path or check detail whose stripped notice misnames a file the orchestrator then acts on.

N2. `pretool-skill.ts` keeps record-less lines in a module-level array. Each hook run is a separate process, so the array never outlives one call. This is a style concern only, with no consequence today.

## Verdict
fix (F1)
