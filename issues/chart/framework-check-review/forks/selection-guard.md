# Selection guard and the paid-test stop

## Question

Opened 2026-11-13 by A after the final-shape check of forks/named-removals.md. That check showed that no text rule keeps every known launch of `select-mockup.ts` refused (named-removals Findings, "Final-shape check"), so under the operator's answer 1a ("If no rule keeps all of them refused, I come back to you and the hook stays as it is") question 1 returns to the operator. Question 2 is the one part of the operator's "USD 2 hard stop" that the tool cannot give as worded.

1. The hook `.claude/hooks/pretool/pretool-bash-lease.ts` refuses every Bash call from a helper agent (a call with `agent_id`) whose text names `select-mockup.ts`. Seven real refusals, all reads with `grep`, `cat` or `sed`. What happens to it?
   - 1a Keep the refusal. Its message tells the helper to read the file with the Read or Grep tool, which this hook does not watch. No change to what blocks.
   - 1b Keep the hook exactly as it is. No leaf.
   - 1c Replace the text match with the launcher-word rule (K1 in named-removals), accepting the openings the check found: a wrapper script, an `install -m 755` copy, a run after an earlier `+x`, copies made with `cp`, `cat >`, `tee` or `ln`.
   - 1d The hook rewrites every helper Bash call to carry a marker variable, and `select-mockup.ts` refuses to run when it sees it. Claude Code docs (hooks reference, PreToolUse `updatedInput`, read 2026-11-13): with no `permissionDecision`, auto mode can deny the changed call; with `allow` the call skips permission review.
2. The humanizer leaf's one paid capture gets `--max-budget-usd`. The earlier record (issues/chart/skill-rewrite-tooling/forks/run-harness-proof.md P3, 2026-10-05) shows the cap ends the run after the turn in progress: a USD 0.01 cap ended at USD 0.084. Recorded sessions of this capture cost USD 0.57 to 0.72. What value does the flag get?
   - 2a USD 2. Spend may pass USD 2 by the turn in progress.
   - 2b USD 1.50, so one more turn most likely stays under USD 2. A run stopped by the cap is not retried and its proof is cut at handoff.
   - 2c No paid run (named-removals 3b): the audit change lands with the audit agent's behavior on the new text stated unproven. Added 2026-11-13 at B's request (rebuttal RB3): the only option that cannot pass USD 2.

   Under 2a and 2b a run stopped by the cap is not retried, and the leaf lands as under 2c (C R2, D R4).

### Carries

- forks/named-removals.md `## Taken` (operator 2026-11-13T12:14:55Z): 1a repair intent with the lock; 3a one paid capture with a tool-enforced USD 2 stop and no paid retry.
- Lock from named-removals question 1 (B's challenge, accepted): the hook stays until a rule keeps every known launch form refused; no general shell parser; no new permission for a form that cannot be classified.
- named-removals Findings "Final-shape check" (2026-11-13): K1's openings, K2's plumbing and cost-record gaps.
- Signposts of this door session (issues/chart/form-delivery/forks/signposts.md): 1a fewer parts wins a tie; 4a fix the producer first, every change to what blocks is the operator's; 5a every paid proof names its run limit.
- Operator, 2026-11-12, whole session, verbatim: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Operator corrections: none.

## Findings

Notes: slots/selection-guard-A.md, -B.md, -C.md (after one nudge for the missing file; C was still working), -D.md; merge slots/selection-guard-merged.md; rebuttals slots/selection-guard-rebuttal-B.md, -C.md, -D.md. All 2026-11-13, HEAD 81ee7dd920.

- Q1: all four slots pick 1a (A,B,C,D). The hook is registered only for `Bash` (`.claude/settings.json`), no other hook refuses reads of this file, and tests assert only the code and the `[tamdoma][BLOCK][selection-writer]` prefix (A,B,C,D). Two sessions retried a Bash read within 6 and 22 seconds of the refusal (C). Not every refused command maps one-for-one to Read or Grep: chained commands with `ls`, loops and other files must be split (C rebuttal R3). `git log`, `git diff`, `git blame` on the file stay refused (D).
- Message wording: names the Read and Grep tools only (B,D). C would add "keep its name out of Bash" and "ask the main session"; B: the first reads as advice to dodge the guard; D: a helper cannot ask the main session mid-run, and no Bash-only helper exists (`.claude/agents/` holds only README and template, no skill `allowed-tools` with Bash and without Read or Grep). C: restricted launches exist (`allowedTools: ['Skill']`, `['Task','TaskStop']`) though no Bash-only child is shown. A takes B and D: Read and Grep only.
- 1d dropped by all (A,B,C,D): every helper Bash call rewritten for a guard hit 7 times in 27 days; no hook here emits `updatedInput` (C); a `X=1 cmd` prefix does not reach later parts of a chain, `unset` and `env -i` remove it (C, free shell probe); B reads the hooks reference as less absolute than A's summary on auto-mode denials. A subagent's shell has the same variable names as the main session (A).
- D's Q-D1 answered: `design-create-mockup/subroutines/targeted/apply-change.md` Post-Edit Obligations say the selection writer is fork-refused and the orchestrator runs it. No refusal of real work.
- Q2 split: 2a (A,C), 2b (B,D). No flag value gives a literal ceiling (A,B,C,D). D rebuttal R2: losing the proof on a stop happens under both values, so it does not separate them; the only difference is the USD 1.50 to 2.00 band, which no recorded run comes within USD 0.78 of. A accepts and moves to 2b. B: tell the operator spend can still pass USD 2, and that only no paid run gives an absolute limit (named-removals 3b). C R4: late requests in the recording are cheaper than the average, but a run that reaches the cap is not a recorded-shape run.
- Stopped run (C R2, D R4, B RB3): landing with the behavior stated unproven turns 3a into 3b's result, so the round states that consequence for every flag value and the operator's answer covers it.
- N10 probe, 2026-11-13T20:31:40Z (A, signposts N10 (1) supplied 2026-11-13T20:29:43Z, one invocation, no retry): `claude -p --model claude-opus-5-5 --effort medium --max-budget-usd 0.01 --output-format json "Reply with the word ok."` on claude 2.1.323, operator's local login, run from an empty scratch folder. Exit 1. Stdout: one result JSON, `subtype: error_max_budget_usd`, `is_error: true`, `terminal_reason: budget_exhausted`, `num_turns: 1`, `errors: ["Reached maximum budget ($0.01)"]`, `total_cost_usd: 0.1518188`. Stderr empty. Cleanup: scratch folder deleted; claude's own session transcript stays in the login's history. Limits: a one-turn prompt; it shows the stop shape and that spend passes the cap by the turn in progress (USD 0.14 here), not how far a multi-turn capture passes USD 1.50, and not the timeout path. It holds what humanizer-refusals criteria 4 and 5 rest on (proof P-HR5) and what topic-theme-fit's dollar stop relies on (signposts N10 consumer detail). Picks 1a and 2b unchanged.

## Taken

Operator 2026-11-13T15:10:28Z, door pane t3k, verbatim: "1a | 2b"

Reading: 1a, the hook keeps its match, exit code, code `selection-writer` and ledger row; only the message text (and the ledger diagnostic carrying it) changes, naming the Read and Grep tools and nothing else. 2b, the humanizer leaf's one paid capture runs with `--max-budget-usd 1.50`; a stop is final with no paid retry, and the leaf then lands with the audit agent's behavior on the new text stated unproven (as 2c). Bound into the leaves: the selection-writer message leaf states the guard stops accidents, not a bypassing helper; the humanizer leaf adds a budget field to `SkillLaunch` and `buildArgv`, proves it in the recorded argv, and keeps the result JSON and `total_cost_usd` on a non-zero exit. Plain option picks with no new mechanism or contract change, so no final-shape check.
