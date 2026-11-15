# selection-guard blind notes, slot D

2026-11-13, HEAD 81ee7dd920. Blind: no other `selection-guard-*` file read. No repo edit apart from this return, no paid call, no model launch, no ledger write.

## Question 1: what happens to the hook

**Pick: 1a.** Keep the refusal and add the remedy to its message.

- Reason: all 7 wrong refusals are reads that the Read or Grep tool can do, and no hook watches those tools for this file. The helper loses nothing it needs, and what blocks does not change. It is the smallest change that removes the cost the operator approved removing. It also keeps the lock: no launch form that is refused today starts passing.
- Cost: a helper still loses one Bash call before it reads the message. A command that reads several files is refused whole (5 of the 7 rows are that shape). `git log`, `git diff` and `git blame` on the file have no Read or Grep equivalent and stay refused. The extensionless launch that passes today still passes.

**Rejected**

- 1b: free, but the helper gets a refusal with no way forward. Today's message is `select-mockup.ts refuses forked callers (agent_id present)`. It names no remedy, so each helper has to guess. 1a costs one sentence more.
- 1c: breaks the lock. The final-shape check showed launches the old rule refuses and K1 passes (wrapper script, `install -m 755` copy in one call, run after an earlier `+x`, copies). It trades a small read cost for new holes in the one guard on the selection record. It also still refuses common reads (`bunx tsc --noEmit <script>`, `bun run hooks:typecheck | grep <script>`), so it does not even end the false refusals.
- 1d: the only option that closes the launch class, since the script itself refuses. The price is too high for 7 refusals in 27 days. Every helper Bash call in every skill gets rewritten, so a fault in the rewrite breaks all helper shell work, not one script. Per the fork's doc note, the two permission modes are both bad: without a decision auto mode can deny the changed call, and with `allow` the call skips permission review, which is a new permission and against the lock. It adds two parts (rewrite and script check) where 1a adds none.

**Evidence**

- better-than-training, `.git/tamdoma-blocks.jsonl` read only, 2026-11-13: 7 `selection-writer` rows, 2026-10-17 (5) and 2026-11-11 (2). Every command is `grep`, `sed -n` or `cat -n` on the file. 5 of 7 read other files in the same call. None uses git on the file.
- better-than-training, `.claude/hooks/pretool/pretool-bash-lease.ts`, 2026-11-13: the message text above, built in `main`. It is the Bash hook only.
- better-than-training, search of `.claude/hooks` for `select-mockup`, 2026-11-13: outside tests only this hook and `validation/validate-selection-fields.ts` name it. No Read or Grep pretool hook does. So the remedy in 1a works.
- better-than-training, `.claude/hooks/tests/block-ledger.test.ts` and `selection-fields.test.ts`, 2026-11-13: tests assert the code `selection-writer` and the prefix `[tamdoma][BLOCK][selection-writer]`, not the rest of the sentence. A remedy sentence after the prefix needs no test change.
- better-than-training, my probe in the final-shape check (return `named-removals-final-check-D.md` F3), 2026-11-13: `bun <dir>/select-mockup select` runs a `.ts` script and does not match `/select-mockup\.ts/`. Proven on a scratch file.
- Not re-read: the Claude Code hooks reference on `updatedInput`. Taken from the fork text. My view of 1d rests on it.

**Pitfalls**

- The remedy sentence turns into a new rule: the leaf changes the message string only, adds no check, and the message says "read this file with the Read or Grep tool".
- A helper without Read or Grep: name both tools in the message. Every Claude helper type in this repo's skills has at least one of them. Unproven for custom agents with a Bash-only tool list (none searched for).
- The message change read as proof that false refusals ended: the leaf says plainly that the refusal count does not drop, only the recovery gets shorter.

**Questions the fork does not ask**

- Q-D1. `design-create-mockup` runs as `context: fork` (SKILL.md frontmatter), and its subroutine `targeted/apply-change.md` tells its reader to run `bun .claude/workflow/scripts/select-mockup.ts select <artifact-path> --words "..."` to refresh the hash. If that subroutine runs inside the fork, the hook refuses a documented step. Who runs that line, the main session or the fork? I did not trace it. This is the only place I found where the guard may refuse real work, and no ledger row shows it yet.
- Q-D2. Should the match drop `\.ts` (`/select-mockup\b/`) so the extensionless launch is refused too? It makes the guard refuse more, so it is the operator's call. Cost: commands that name `select-mockup` without the extension, such as `grep -rn "select-mockup" .`, become refused as well.

## Question 2: the flag value

**Pick: 2b, USD 1.50.**

- Reason: the operator's words were "$2 hard stop". The tool stops one request late, so only a lower flag value keeps spend under USD 2. The recorded capture made 5 requests for USD 0.57 to 0.72, so one request costs roughly USD 0.11 to 0.15. A USD 0.50 gap covers about three more requests. A run that reaches USD 1.50 is already at twice the highest recorded cost, so stopping it there loses no run that was going well.
- Cost: a run that would have finished between USD 1.50 and USD 2.00 is stopped, is not retried, and the leaf lands with the audit agent's behavior unproven (the 3b statement).

**Rejected**

- 2a: spend can pass USD 2 by one request, about USD 0.15 at recorded sizes and more if a request misses the cache at full context. That is small money, but it is a spend above the figure the operator approved, and A cannot widen that alone. It buys only the USD 1.50 to 2.00 band, which no recorded run comes near.

**Evidence**

- better-than-training, `kit/fixtures/recordings/pass-two-review-notes/transcript-parent.jsonl` usage fields, 2026-11-13: 5 distinct assistant requests, largest context 57,144 tokens, 44,576 cache-write tokens, 193,600 cache-read tokens.
- Taken from the fork and the earlier round, not re-read: USD 0.57 to 0.72 per session, and the P3 record (cap USD 0.01, spend USD 0.084).
- model-knowledge only: that the cap is checked between requests and not inside one. P3 is the only record and it fits. No search run for stronger proof, since proving it needs a paid call.
- better-than-training, `session-trace.ts` `launchSkillSessionAsync`, 2026-11-13 (my F6): a capped run exits 1 and its result JSON is dropped, so the leaf must keep stdout on that path or the stopped run's cost is unknown.

**Pitfalls**

- The cap value read as the spend limit: the leaf states both numbers, flag USD 1.50 and promised ceiling USD 2, and records `total_cost_usd` from the result JSON either way.
- A stopped run retried "once more": the work order grants one invocation and names the stopped outcome as final.
- P3's overshoot of 8 times the cap read as a rule: that was the first request, which carries the cache write. Later requests are cheaper, so the overshoot is one request, not a multiple of the cap.

**Question the fork does not ask**

- Q-D3. If the cap stops the run, does the leaf still land with the audit instruction changed and the gap stated, or does the audit half wait? 2b says the proof is cut at handoff but not which of these follows.

## Read and skipped

Read: the brief. selection-guard.md `## Question` with `### Carries`. named-removals.md Findings paragraph "Final-shape check" (`## Taken` held from this session). questions.md section "Blind peer exchange". The 7 ledger rows. Hook message and its test assertions. Line 44 of `apply-change.md` and the `context:` line of the mockup SKILL.md. Transcript usage fields of the capture recording.

Skipped: who executes `apply-change.md`. The hooks reference. run-harness-proof.md P3. Any result JSON with `total_cost_usd` (none found under `.temp/proof-34b`).
