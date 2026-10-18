# Brief 3: U3 orchestrator docs

## 1. Goal
The orchestrator docs name the result notice as the way a completion is reported, and none still requires a log read before the next Skill call. Plan criterion C5; decisions D2, D6, D8 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/outcome-delivery/plan.md`. U1 (result notice and delivery) has landed on your starting HEAD.

## 2. Acceptance criteria
1. This exits 0:
   `sh -c "! git grep -nE 'pending-log|pending_log_read|Read execution log' -- .claude/workflow/*.md .claude/workflow/orchestrator .claude/docs && git grep -n 'result notice' -- .claude/workflow/orchestrator/invoke-contract.md"`
2. `invoke-contract.md` describes the notice accurately (content below), and every edited doc stays true to the code on your HEAD.

## 3. Read first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/workflow/orchestrator/invoke-contract.md` (:76, :131)
- `.claude/hooks/posttool/skill-completion.ts` `formatCompletionNotice` and `CompletionFailureCode` (the shipped notice), `.claude/hooks/posttool/posttool-skill.ts`, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/posttool/posttool-failure-skill.ts`, `.claude/hooks/userprompt/userprompt-controls.ts` (delivery points)

## 4. Change list
Owned paths, one edit each:
- `.claude/workflow/orchestrator/invoke-contract.md`: remove the `:76` `pending-log-read` gate line. At `:131` replace "sets `pending_log_read` from `outputs.log_path` on completion and on an async launch receipt" with a sentence saying posttool-skill delivers the result notice: one line per completion, `passed` with the log path, or `blocked` with the failure code, file, field, detail and log path (or that no log exists). Name the channels: PostToolUse additional context for a foreground completion, the next Skill PreToolUse for a deferred inline completion, PostToolUseFailure for a harness Skill failure, and the next user prompt (or matching task notification) for a background completion. In the same paragraph, "clearing its pending entry and window" becomes "closing its window and reporting NO_LOG". The phrase `result notice` must appear.
- `.claude/workflow/orchestrator/interaction-checkpoints.md:64`: drop `pending-log-read` from the Skill-lane gate set.
- `.claude/workflow/orchestrator/state-and-modes.md:39`: remove the `pending_log_read` state line.
- `.claude/workflow/orchestrator/halt.md:46`: "Read execution logs to understand what was created" matches the C5 pattern. Reword without changing meaning, for example "Check the execution logs to see what was created".
- `.claude/workflow/spec.md:23`: remove the `pending_log_read` gate row.
- `.claude/docs/architecture.md:77,110,114`: remove the pending-log discipline line, the `pending_log_reads` state field line and `pending_log_read` from the gate types; where line 77's list describes posttool behavior, name the result notice instead.
- `.claude/docs/validation.md:39,72`: remove the gate row; in :72 drop the `posttool-read.ts` pending-log clause (posttool-read now only refreshes the session lease).
Prerequisites: U1 landed. Shared test resource: none. U2 edits code in parallel; do not touch any `.ts` or `.json` file.

## 5. Do-not, reasons and exceptions
- Edit only the docs listed. No code, no tests. Code and tests belong to U2 and A.
- State current behavior only, no history ("previously", "removed"). Repo doc rule.
- Keep each edit minimal, no surrounding rewrites.
- Scope changes need a revised brief from A. Return a mismatch with evidence.
Reasons restated: code is U2's, tests are A's; docs describe current state; scope goes through A.

## 6. Ordered steps
1. Read `formatCompletionNotice` and the delivery points to confirm the facts above. If the code disagrees with this brief, the code wins; note it in your report.
2. Edit the 7 docs.
3. Run the section 7 command. Commit once.

Advisory size: 7 files, under 30 turns.

## 7. Commands
- `akrogon run-check --name u3-c5 -- sh -c "! git grep -nE 'pending-log|pending_log_read|Read execution log' -- .claude/workflow/*.md .claude/workflow/orchestrator .claude/docs && git grep -n 'result notice' -- .claude/workflow/orchestrator/invoke-contract.md"`

## 8. Done-when, evidence and report
Done when the command exits 0, with one commit on the worktree HEAD and no Co-Authored-By line. Cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
