# Brief-9: repair 35 red selftests (session-lease unit 9)

## 1. Goal

Make `bun run hooks:verify` green by updating stale test isolation and verbatim literals to the locked lease design. No criterion weakened, no product change: each fix carries the old intent onto the new surface. Plan D1-D7 stay.

## 2. Numbered acceptance criteria

1. `subagent-stop-completion.test.ts` 36/36 pass: `clearStateArtifacts` also deletes the lease file plus `.lock`, so sequential cases with different `session_id` start leaseless.
2. `slot-dispatch.test.ts` 9/9 pass via the same isolation fix in its `clearStateArtifacts`.
3. `hook-state.test.ts` workspace-scoping case passes: the seeded `test-session` dispatch completes with progression allowed by seeding the lease file for `test-session` (or taking it via the module) before `runPosttoolSkill`; no product change.
4. `phase-actor.test.ts` snapshot-reuse test passes with the invariant intact: assert progression still runs inside the single `withProgression` writer, now directly or inside `withLeaseOwner` when lease-scoped; update the literal to the new exact code, keep a real assertion, do not delete the test.
5. `verification-gates.test.ts` two structural tests pass with updated literals matching the new exact `processVerifiedSkillCompletion`/`processProgression` call shape (added lease-scope arg); same invariants (verification before progression dispatch, deferred deliverable verification), new strings.
6. Full `bun run hooks:verify` passes (`--isolate` authoritative); `checksums.json` surgically updated if any further hook `.ts` file changes.

## 3. Read-first list

- `.claude/hooks/tests/subagent-stop-completion.test.ts` `clearStateArtifacts` plus `STATE_DIR` constants (copy the `run-hook.ts` lease-delete shape B landed)
- `.claude/hooks/tests/slot-dispatch.test.ts` `clearStateArtifacts` (same fix)
- `.claude/hooks/posttool/posttool-core.ts` lease-wrapped `withProgression` call and `.claude/hooks/posttool/skill-completion.ts` `completeDispatch` scope threading (copy exact literals for tests 4-5)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read before editing. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Edit `subagent-stop-completion.test.ts`: in `clearStateArtifacts`, after the existing `rmSync` loop, delete `join(STATE_DIR,'..','session-lease.json')`? No: lease lives at `rootSpecPath('orchestrator','session-lease.json')`, which in this harness is `join(TEMP_ROOT,'.spec','orchestrator','session-lease.json')` (STATE_DIR is `join(TEMP_ROOT,'.spec','orchestrator')`, so lease is `join(STATE_DIR,'session-lease.json')`). Delete it plus `.lock` via `fs.rmSync(...,{force:true})`. Same in `slot-dispatch.test.ts` using its `STATE_DIR`/`TEMP_ROOT` equivalents.
- Edit `hook-state.test.ts` workspace case: before `runPosttoolSkill`, write `join(tempRoot,'.spec','orchestrator','session-lease.json')` with `{"session_id":"test-session","last_seen":Date.now()}` (use the test's `tempRoot` variable); no other hunk.
- Edit `phase-actor.test.ts`: replace the `withProgression<CheckedProgression>` literal with the new exact wrapped shape (grep `posttool-core.ts` for `withLeaseOwner` plus `withProgression`); keep the other three assertions unchanged.
- Edit `verification-gates.test.ts`: update the two `processVerifiedSkillCompletion({...})` literals to the new exact call with the lease-scope second arg (grep `skill-completion.ts`); keep the order assertions.
- Update `.claude/hooks/checksums.json` surgically via exported `generateChecksum` for any touched hook `.ts` file, last write.
- Failing output pasted: `hooks:selftest` 1827 pass, 35 fail. Representative: `effort pretool exit: [BLOCK][session-lease] Session sess-forked holds the lease` (subagent-stop 30x), `first dispatch allowed: [BLOCK][session-lease] Session sess-spawn-allowed holds the lease` (slot-dispatch 1x), `workspace state should auto-advance Expected to contain phase: approval Received phase: content-writing-prep` (hook-state 1x), `progression must run inside the single progression writer Expected true Received false` (phase-actor 1x), `Verified completion dispatch should exist` (verification-gates 2x).

## 5. Do-not, reasons and exceptions

- Do not modify any product file under `.claude/hooks/infrastructure/`, `.claude/hooks/pretool/`, `.claude/hooks/posttool/`, `.claude/workflow/scripts/`, or `session-lease.ts`; these failures are stale isolation plus literals, and product edits would void the proof. Exception: none.
- Do not delete or weaken any test; each updated test keeps its original invariant with the new literal. Exception: none.
- Do not touch the R5 replay or held tests; they already pass. Exception: none.
- Do not change scope or any interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite beyond the required rerun in step 4. Exception: none.
- Restated: product frozen because the design is locked and failures are test-side; tests keep invariants because weakening hides regressions; R5/held frozen because they prove the leaf; scope changes return as mismatch unless B revises; full suite rerun once because B verifies after.

## 6. Ordered steps

1. (Criteria 1-2) Apply the lease-delete hunks in the two `clearStateArtifacts` functions.
2. (Criterion 3) Seed the lease file in the hook-state workspace case.
3. (Criteria 4-5) Update the three literal assertions to the new exact code strings.
4. Run `bun test ././.claude/hooks/tests/subagent-stop-completion.test.ts`, `slot-dispatch.test.ts`, `hook-state.test.ts`, `phase-actor.test.ts`, `verification-gates.test.ts` from the repo root; all fully green. Then run `bun run hooks:verify` once; green.
5. If any hook `.ts` changed, surgically update `checksums.json` last via `generateChecksum`; confirm diff touches only this leaf's entries plus the five test files.
6. Run the section 7 command; paste all results.

Advisory size: 5 test files plus checksums, under 14 turns.

## 7. Commands

```bash
export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. The five `bun test ./` files and `bun run hooks:verify` are additionally allowed in steps 4-6 only.

## 8. Done-when, evidence and report

Done when the five files pass unmodified in intent, `hooks:verify` is fully green with pasted output, checksums diff is surgical, and the section 7 result is pasted. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
