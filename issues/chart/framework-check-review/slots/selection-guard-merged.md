# Merged notes: selection-guard

Merged by A on 2026-11-13 from slots/selection-guard-A.md, -B.md, -C.md, -D.md. Tags name the slots that hold a line and cite only what that slot wrote. Tier for code and records: better-than-training, read 2026-11-13, HEAD 81ee7dd920.

## Question 1: pick 1a (A,B,C,D)

- Reason: every one of the 7 ledger refusals was a Bash read that the Read or Grep tool can do (A,B,C,D). The hook is registered only for `Bash` in `.claude/settings.json` and no other hook refuses reads of this file (A,B,D). What blocks does not change, and no refused launch starts passing (A,B,D).
- Retry evidence (C): two sessions were refused twice within 6 and 22 seconds, both second attempts again Bash reads. Today's message names no way forward (A,C,D).
- Message wording (C P1): most refused commands were chained searches naming several files (5 of 7, D). The message says both: read this file with the Read or Grep tool, and keep its name out of Bash commands.
- Cost: a helper still loses one Bash call (A,B,C,D). `git log`, `git diff` and `git blame` on the file have no Read or Grep equivalent and stay refused (D). The refusal count does not drop, only recovery gets shorter (D).
- Tests: `selection-fields.test.ts` and `block-ledger.test.ts` assert only the code `selection-writer` and the prefix `[tamdoma][BLOCK][selection-writer]` (C,D). A message tail after the prefix needs no test change.
- Rejected 1b: leaves a refusal with no way forward (A,B,C,D).
- Rejected 1c: breaks the lock with proven openings and still refuses common reads (A,B,C,D).
- Rejected 1d: more parts than the problem needs; every helper Bash call rewritten (B,C,D); no hook here emits `updatedInput` today (C); `export` reaches later parts of a chained command but a `X=1 cmd` prefix does not, and `unset` or `env -i` remove it (C, free shell probe). B: the hooks reference says settings command hooks can often rewrite Bash without the auto-mode denial, with exceptions, and `allow` still honors deny and ask rules, so the fork's "denied or skips review" wording overstates both sides. A's wording came from a docs-agent summary, not the raw page. Either way 1d is unproven in this harness (B).

Pitfalls, with what removes each:
- The message advises copying, renaming or running the script: it names only Read and Grep and keeping the name out of Bash (B,C).
- A helper with no Read or Grep tool: unproven either way (C,D). C proposes a fallback line, ask the main session for the file. A: no Bash-only helper type found in this repo's skills (D searched none). Open for rebuttal.
- The guard taken for a security boundary: it stops accidents, not a helper trying to bypass; an extensionless `bun .../select-mockup` already passes today (B,C,D). The leaf states this.
- Changing more than the message: code, exit code, match and ledger row stay (A,B,C).

Questions raised and their answer:
- D Q-D1, does the hook refuse a documented step in `design-create-mockup` (`context: fork`), whose `targeted/apply-change.md` says to run `select-mockup.ts select`? A checked: the same file's Post-Edit Obligations say "the caller discharges these obligations ... (the selection writer is fork-refused, so the orchestrator runs it)", and SKILL.md's completion paragraph gives that step to the operator outside a blueprint phase. No refusal of real work.
- D Q-D2, drop `\.ts` from the match so the extensionless launch is refused too: refuses more, the operator's call, and `grep -rn "select-mockup" .` would be refused as well. Not asked unless a slot holds it.
- C Q1a, threat: the guard is against honest mistakes. Recorded as the leaf's stated scope.
- C Q1b, does Claude Code put an agent marker in a subagent's Bash environment: A checked 2026-11-13, a subagent and the main session list the same variable names (`env | cut -d= -f1`). No marker.

## Question 2: slots differ

- 2a, USD 2 (A,C). Reason: no flag value gives a literal ceiling, because the stop lands after the turn in progress (A,B,C,D). USD 2 is about three times the recorded USD 0.57 to 0.72 (A,C). 2b cuts a run between USD 1.50 and 2 with no retry, losing the approved proof after most of the money is spent (A,C). Cost: spend may pass USD 2 by one turn, size not bounded by the flag (A,C).
- 2b, USD 1.50 (B,D). Reason: the operator's words were "$2 hard stop", and only a lower flag value keeps spend likely under USD 2 (B,D). D: the recording made 5 requests for USD 0.57 to 0.72, about USD 0.11 to 0.15 each, so USD 0.50 covers about three more requests, and a run at USD 1.50 is already twice the highest recorded cost. B: accept 2b only with the operator told plainly that spend can still pass USD 2. Cost: a run that would finish between USD 1.50 and 2 is stopped and its proof cut (B,D).
- B Q4: if USD 2 is an absolute limit, the only option meeting it is no paid run, with the behavior gap stated (named-removals 3b). B asks that this be offered explicitly.
- Evidence: P3 record (A,B,C); `claude --help` 2.1.323 (A,C); CLI reference says the threshold uses estimated cost, which can differ from billing (B); recording `pass-two-review-notes/transcript-parent.jsonl` usage: 5 requests, largest context 57,144 tokens (D).

Pitfalls, with what removes each (A,B,C,D agree):
- The flag never reaches the process: the leaf adds a budget field to `SkillLaunch` and `buildArgv` in `session-trace.ts` and the capture's recorded argv shows it (A,B,C).
- A stopped run loses its cost: the leaf keeps the result JSON on the non-zero exit path for this launch and records `total_cost_usd` (A,B,D).
- A stop read as a failure, or retried: the work order says a stop is final, one invocation, no paid retry (B,C,D).
- The cap covers this one process; Bash is allowed, so a nested `claude -p` would sit outside it; nothing asks for one; the leaf states the scope (C).
- What a stopped run means (C Q2a, D Q-D3): A proposes the leaf lands with the audit change and states the audit agent's behavior on the new text unproven, as named-removals 3b worded it. Open for rebuttal.
