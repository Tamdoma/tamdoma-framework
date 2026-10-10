# Brief U3: replay + close proofs (phase-close-obligations)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-close-obligations-u3`. Do all work there, on its detached HEAD (U1+U2 landed; read the landed close refusal strings from `advance-phase.ts` before writing assertions). Commit only your chunk when done and return the commit SHA.

## 1. Goal

Committed proofs for the close rule. Plan D8, leaf AC1-AC8 (brief criteria 1-5, 7-8).

## 2. Numbered acceptance criteria

New `.claude/hooks/tests/phase-close-obligations.test.ts` proves, each through the real `advance-phase.ts` on the temp spec sandbox:

1. Round 1 completes units 1-4 and fails unit 5; round 2 carries only unit 5 (assert the round-2 handoff carries just unit 5); close passes.
2. Killed record + all units proven + confirmed termination closes; same record without confirmed termination blocks; a unit with no complete outcome blocks and is named.
3. Residue list naming only unit 5 leaves units 1-4 unproven (close refuses naming them).
4. HALT/effort for one unit refuses naming that unit; context-delivery/Skill failure refuses naming every unit in that dispatch.
5. Failed A+B+C gate + selection B refuses; B-only rerun with `repairs: []` passes; dropping A/C repairs without rerun refuses.
6. Checkpoint approval, entry freshness, cohort barrier refuse as before (extend the existing coverage only where the close path changed under it).
7. Output file exists + disposition not complete refuses naming the unit. This is the real bug fix (HEAD counts the file as done): show fail-before by copying the new test file into a temp worktree at `AKROGON_BASE` and running this case red there, then green here; plus one deliberate-break red of your choice on the new file.
8. `phase-advance-replays.test.ts` is green with r2/r3/r4 expectations updated to the Taken rule; every changed old assertion carries a comment citing `close-rule Taken Q1-1a`; no other expectation is weakened.

## 3. Read-first list

- `.claude/hooks/tests/phase-advance-replays.test.ts` (harness helpers + r2/r3/r4; the pattern to copy)
- `.claude/workflow/scripts/advance-phase.ts` as landed (exact refusal strings; read-only)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`evaluateAttempt`, `readOutcomes`)
- `issues/chart/phase-outcomes/forks/close-rule.md` (Taken Q1-1a, the cited source for every old-expectation change)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- New `phase-close-obligations.test.ts`: reuse the replay harness helpers (copy the minimal setup: temp spec root, `blueprintState`, `phaseHandoff`, `writeManifest`, `admit`/`forkedReceipt`/`stopAgent`, `advance`, outcome seeding via real `evaluateAttempt` where dispositions matter). Seed outcome stores through the real evaluator, never by hand-writing `unit-outcomes.json` dispositions.
- `phase-advance-replays.test.ts`: update r2/r3/r4 (and only other assertions that contradict Taken Q1-1a, each cited). A case added to this file without changing an existing expectation needs no cited source but still needs the trailer.

Chunks that must land first: U2 (close behavior). Paths this unit owns: the two test files. Shared test resource: none. Consumed output: U2's landed refusal strings.

## 5. Do-not, reasons and exceptions

- Do not touch source files or docs. Reason: owned by U2/U5; test-only unit. Exception: none.
- Do not change or delete an existing assertion without a cited brief outcome or real source it contradicts. Reason: expectations guard real regressions. Exception: none (your source is Taken Q1-1a).
- Do not touch the spine test or fixtures. Reason: owned by U4. Exception: none.
- Do not change scope or an interface on conflict. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction, then wait for a revised brief.

Restated: tests only, every old-expectation change cited, stay out of the spine, and return a mismatch rather than reinterpreting the plan.

## 6. Ordered steps

1. Read the section 3 files and the landed close code paths for exact strings.
2. Write the new test file case by case; run each green as it lands.
3. Update r2/r3/r4 with cited reasons; whole replay file green.
4. Fail-before: temp worktree at `AKROGON_BASE`, copy in the new test file, run criterion 7 red, remove the worktree. One deliberate-break red on the new file, then restore.
5. Run the section 7 command green.
6. Commit only your chunk with a `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts <what changed and Taken Q1-1a reason>` trailer; return the SHA with the section 8 report.

Advisory size: about 2 files and under 16 turns.

## 7. Commands

Run from the worktree root:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted checks: `bun test --isolate ./.claude/hooks/tests/phase-close-obligations.test.ts` and `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` (the `./` prefix is required).

## 8. Done-when, evidence and report

Done when criteria 1-8 pass with pasted results, including the fail-before red and deliberate-break red evidence. The commit carries the `Test-Change:` trailer for the replay file. Never commit anything under `issues/`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
