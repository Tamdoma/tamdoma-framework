# Brief 4: wait for fork completion on the early-stop drain path (authorized mismatch fix)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-trace`
Authorizes: brief-3 mismatch of 2026-09-26 (SubagentStop-before-PostToolUse race poisons effort state and blocks pooled slots)
Sanction: operator Q6 "fix the core bad design"; plan D5 requires measured 5-slot overlap, impossible while the first completing dispatch poisons the session.

## 1. Goal

Make the PostToolUse early-stop drain path wait for fork completion exactly like the SubagentStop path already does, so a forked dispatch that stops before its receipt binds still verifies instead of recording `unverified` and poisoning the session.

## 2. Numbered acceptance criteria

1. `posttool-skill.ts` early-stop branch (`drainPendingStop` hit) waits for the held transcript to classify complete (same probe semantics as `waitForForkComplete`: stop polling on non-`unverified` or `unattributed-entries`, same 5s budget) before `completeDispatch`.
2. The wait helper exists in exactly one place and both call sites use it (extract `waitForForkComplete` to `infrastructure/effort-evidence.ts` next to `buildForkEvidence`, or equivalent single home; no duplicated poll loop).
3. One regression test proves the fixed path: a held stop plus a forked receipt arriving while the transcript is still open ends `verified` once the transcript closes with end_turn, and no effort failure is recorded. Place it with the existing effort-evidence tests.
4. Full brief-2/brief-1 regression net still green: new test file, `check-slot-scratch-run.test.ts`, `effort-evidence.test.ts`, `effort-guard.test.ts`, `slot-dispatch.test.ts`, `hooks:typecheck`, `hooks:parity`, `contracts:verify`.
5. Surgical checksum updates only for hook files this brief touches (via exported `generateChecksum`, no full regen).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/posttool/posttool-skill.ts` lines 95-145 (early-stop branch; the fix site)
- `.claude/hooks/posttool/subagentstop-skill.ts` lines 38-80 (constants plus `waitForForkComplete` to move)
- `.claude/hooks/infrastructure/effort-evidence.ts` around `buildForkEvidence` (line 254; probe semantics and the new helper's home)
- `.claude/hooks/posttool/skill-completion.ts` lines 100-230 (how `unverified` becomes `setEffortFailure`; do not change this file)
- `.claude/hooks/tests/effort-evidence.test.ts` (copy the fixture/probe pattern for the regression test)
- Copy this pattern: `waitForForkComplete`'s poll loop verbatim, relocated not rewritten.

## 4. Change list and needed interfaces

Files: edit `.claude/hooks/posttool/posttool-skill.ts` (call the shared wait before `completeDispatch` in the `if (held)` branch); edit `.claude/hooks/posttool/subagentstop-skill.ts` (import the shared wait, delete the local copy); edit `.claude/hooks/infrastructure/effort-evidence.ts` (export the shared wait plus its constants); edit or add one test file under `.claude/hooks/tests/`; edit `.claude/hooks/checksums.json` (touched entries only). No other files.

Probe call shape (existing): `buildForkEvidence(PROBE_PIN, { kind: 'fork', transcriptPath, agentId, sessionId, hookEffortLevel: null }, PROBE_META)`. Keep `PROBE_PIN = { model: '', effort: '' }`, 5s budget, 50ms poll. In `posttool-skill.ts` the wait inputs are `held.agent_transcript_path`, `forkedReceipt.agentId`, `sessionId`; skip the wait when the transcript path is null (same as the subagentstop site).

## 5. Do-not, reasons and exceptions

- Do not change `skill-completion.ts` failure semantics or any guard rule: the bug is the missing wait, not the verdict; exception is a mismatch with evidence.
- Do not raise the 5s budget or slow the poll: same timing on both paths keeps behavior predictable; exception is a mismatch with evidence.
- Do not touch the trace script, checker, lib or skills in this brief: brief-3 resumes after this lands.
- Do not regen checksums: surgical entries only, or upstream drift pollutes the diff.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: exclusions above hold because this fix must stay a minimal root-cause repair inside the authorized file set; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; relocate the wait helper and wire both call sites (criteria 1, 2).
2. Write the regression test first against the unfixed behavior if the harness allows a red run (fail-first), else green with a comment naming the race it pins (criterion 3).
3. Update touched checksum entries surgically (criterion 5).
4. Run the section-7 commands; paste results in the report.

Advisory size: about 4 files and under 12 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order:

```bash
bun run hooks:typecheck
bun test ./.claude/hooks/tests/effort-evidence.test.ts
bun test ./.claude/hooks/tests/check-slot-scratch-run.test.ts
bun test ./.claude/hooks/tests/check-batch-lane-trace.test.ts
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command results. After returning, continue brief-3 trial runs in the same session (no new delegation needed).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
