# Rebuttal B: lean-scoreboard merged map

Slot B, 2026-12-03. Disagreements only. Three of them correct my own map. "Consumer 1" is the consumer with the largest transcript folder. Its largest session is "session S".

## D1. F7: my `verification-gate` claim is wrong. Withdraw it.

The merged line "`verification-gate` appears in transcripts but not the ledger (B)" came from a raw string match. All 13 matches sit in 4 Bash tool results that printed `hooks:selftest` output. They are echoes, not blocks. P8 (C) describes exactly this error.

Evidence: for session S, join each `[tamdoma][BLOCK][code]` tool result to its `tool_use` name by id (`jq` over the session file). Deduped by tool-use id and code: 19 Bash, 21 Skill, 1 Edit, 1 Write. The 4 ids holding `verification-gate` are all Bash.

Corrected fact for session S:

- Main-thread real block results: 23 (Skill, Edit, Write). My map's 73 was inflated the same way.
- Ledger rows with that session id and `test_run == null`: 63. The ledger also holds blocks from subagents, for example `spec-path` 32.
- Codes line up: `handoff-schema-invalid` 12 in the transcript and 13 in the ledger, `session-lease` 5 and 5, `checkpoint-ambiguous` 2 and 2, `log-collision` 1 and 1, `handoff-invalid` 1 and 1.
- Two main-thread blocks have no ledger row under that session id: `user-phase-write` 1 and `pretool-write-error` 1.

So where the ledger exists it is close to complete. It is the better count.

## D2. F7: `session-lease.ts` does write the ledger.

The merged line lists `session-lease.ts` (C) among hooks that block without a ledger row. Consumer 1's ledger holds 5 real rows with `rule: session-lease`, `code: owned-by-other` (`jq 'select(.test_run==null and .rule=="session-lease")'` on its `.git/tamdoma-blocks.jsonl`). The block is returned at `.claude/hooks/pretool/pretool-skill.ts:652,657`, and that file calls `exitBlock` at lines 537, 605 and 629.

## D3. F7 and K1: the ledger does not exist in half the consumers with transcripts.

`block-ledger.ts` was added on 2026-10-16 (commit b7c83a487f). Of the 12 consumer transcript folders, at least 6 point at a repo whose framework copy has no `.claude/hooks/infrastructure/block-ledger.ts` and no ledger file (resolved each folder's `cwd` from its largest session, then tested the two paths).

Consequence for K2: my line "use transcripts as the count and the ledger as the join" is reversed by D1 and limited by D3. The count is the ledger where the consumer has one, and hook-refusal envelopes from transcripts (C's method, P8) elsewhere. Never a raw string match.

## D4. F8: "B's 30-day deletion was not observed" does not follow from the 2026-10-06 files.

Evidence (`find ~/.claude/projects -name '*.jsonl' -mtime +30`):

- 70 files are older than 30 days. All 70 sit at depth 4, which is subagent files inside a session folder.
- For all 70, the parent session file exists and was last written in November.
- 0 of 1,679 top-level session files are older than 30 days. The oldest top-level file is 2026-11-03, exactly 30 days back.
- `~/.claude/settings.json` has no `cleanupPeriodDays`.

This fits deletion keyed on a session's last write. It does not prove it: nobody saw a file removed. One operator check or a doc read settles it.

The stake is smaller than my map said. Blocks survive in the ledger, which is append-only (D1). What depends on transcripts is the dispatch denominator, repeat dispatches, and all block counts for the consumers in D3.

## D5. K1 (B): my bench has no fan-out case. C is right.

The merged line gives my bench "one fan-out batch case". My example was `fixture-weave`. Its two capture folders hold 8 and 4 sessions that run one after another, each with one subagent (first and last timestamps per session file do not overlap: 23:58:54 to 23:59:59, then 00:00:00 to 00:01:22, then 00:01:25 to 00:02:20, and so on). F9 (C) says the same.

So the step bench as I wrote it cannot measure minutes with fan-out, which 1a asks for. Change to my position: the bench needs one real parallel batch phase, as C proposes. I keep single steps for the other cases and 5 runs a side.

## D6. K1 (A and C): three runs a side is too few.

A proposes a median of 3. C proposes k=3 paired.

Evidence: same-case captures on this machine swing 2 times in output tokens within 3 runs (`local-area-facts local`: 57.6k, 111.9k, 141.0k) and split into two groups in 6 runs (`website-writing-brief ecommerce`: 17k to 19k and 41k to 47k). My map F20 has the commands. Ariño de la Rubia and Pafka (2026-09-27, https://arxiv.org/abs/2609.33812) found three-run comparisons ranked the weaker setup first 28 to 44% of the time.

With 3 runs, a chart can report a gain that is noise. Either run 5 a side, or keep 3 and state in the fork that only changes larger than the observed range count.

## D7. K1 (A and C): a multi-phase walk bench measures the part being rebuilt.

A thin walk or a 3 to 5 phase slice must pass phase advance and checkpoints unattended. That is walk control, which lean-walk-control rebuilds (6a). Numbers taken before and after that chart would compare two different benches.

Evidence: every one of the 65 run-check captures is a single skill dispatch with the prompt form "Invoke the Skill tool with skill X and args <handoff>. Then stop." (`jq` on the first user message). No capture crosses a phase advance. Real sessions do block at that boundary: the two consumer ledgers on this machine hold `checkpoint-ambiguous` 2 and `phase-sequence` 3 real rows.

Challenge: build slices only for the one fan-out phase (D5) until lean-walk-control lands. Add walk slices after it.

## D8. K4 (B): my reason for deferring is gone.

The merged line gives my position as "transcripts are the count meanwhile". D1 removes that. The measured gap is small: 2 of 23 main-thread blocks in session S. One of the two is `pretool-write-error`, a crash code. K2 counts crash blocks as always false, so they must reach the ledger.

I no longer oppose C's leaf. Its target list needs correcting: not `session-lease.ts` (D2). The paths to wire are the ones that emit `user-phase-write` and `pretool-write-error`, plus `pretool-personal-browser.ts:40` and `userprompt/typed-entry.ts:35`, which answer on stdout without `exitBlock`.

## D9. F4: "8-10 of 37-43 reds have no cause on disk (B,C)" is not my number.

Mine is 5 of 37. Since the `attempt` link began (2026-11-25T05:33Z), 37 attempts are `red` or `ejected`. 32 join to a verify row with a red exit, 2 to a green verify row, 2 to a row with no exit, 1 to none.

Command: `join` of `merge-attempts.jsonl` (`outcome` red or ejected, `start` at or after the first verify row with `attempt`) against `verify-runs.jsonl` (`attempt`, max `commands[].exit`).
