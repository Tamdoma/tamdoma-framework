# Brief U4: spine stage 8 (phase-close-obligations)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-close-obligations-u4`. Do all work there, on its detached HEAD (U1+U2 landed). Commit only your chunk when done and return the commit SHA.

## 1. Goal

Stage 8 of the outcome spine runs the real close. Plan D9, leaf AC9 (brief criterion 9).

## 2. Numbered acceptance criteria

1. A `stage 8` block in `.claude/hooks/tests/unit-outcome-spine.test.ts` runs the real close predicates over real stage 3+6+7 outputs and asserts close passes: seed a temp root with a manifest, produce per-unit dispositions via the real `evaluateAttempt`, produce triage acceptance via the real `buildTriageProblems`/`saveTriageProblems`/`recordAnswer` + `residueDisposition`, produce termination via the real `recordTermination`, then assert the close composition passes (the same predicates `decide()` uses for a manifest phase: `pendingRefusals` empty, `unfinishedUnits` empty, `triageRefusals` empty; import from `advance-phase.ts` like the stage 7 block does).
2. A second case asserts the close refuses naming the unproven unit when one unit lacks a complete outcome.
3. The `stage 8 stand-in` describe block is deleted.
4. The whole spine file is green.

## 3. Read-first list

- `.claude/hooks/tests/unit-outcome-spine.test.ts` (stage 7 block is the pattern to copy; stand-in block is the deletion target)
- `.claude/workflow/scripts/advance-phase.ts` as landed (`decide`, `pendingRefusals`, `triageRefusals`; read-only)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`evaluateAttempt`, `unfinishedUnits`)
- `.claude/hooks/infrastructure/residue-triage.ts` (triage builders + `residueDisposition`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`recordTermination`)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- `unit-outcome-spine.test.ts`: add the stage 8 block (criterion 1-2 shape above), delete the stand-in. Follow the stage 7 materialize + env-pin (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, cache resets) pattern already in the file.
- New `.claude/hooks/tests/fixtures/outcome-spine/stage-8/` dir only if the block needs committed fixtures; prefer generating seed files in temp like stage 7 does. Hand-written seed logs/manifests are allowed as inputs to the real functions (labeled hand-written like the stage 1 stand-in); hand-written dispositions or verdicts as proof are not.
- Admission and reconciliation stay residue-triage owned: wire the real close only.

Chunks that must land first: U2 (close behavior). Paths this unit owns: the spine test file plus the optional new fixture dir. Shared test resource: none. Consumed output: U2's landed close predicates.

## 5. Do-not, reasons and exceptions

- Do not modify stages 1-7 or their fixtures. Reason: sibling-owned proof; stage 8 only composes their real outputs. Exception: none.
- Do not touch source files or other tests. Reason: owned by U2/U3. Exception: none.
- Do not hand-write a disposition, acceptance, or verdict and assert on it. Reason: criterion 9 requires the real functions' outputs. Exception: none.
- Do not change scope or an interface on conflict. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction, then wait for a revised brief.

Restated: add stage 8 and delete the stand-in only, run everything through the real functions, and return a mismatch rather than reinterpreting the plan.

## 6. Ordered steps

1. Read the section 3 files, especially the stage 7 block pattern.
2. Write the stage 8 pass case; run green.
3. Write the refusal case; run green.
4. Delete the stand-in; whole spine file green.
5. Run the section 7 command green.
6. Commit only your chunk with a `Test-Change: .claude/hooks/tests/unit-outcome-spine.test.ts <added stage 8 block and deleted stand-in>` trailer; return the SHA with the section 8 report.

Advisory size: about 3 files and under 14 turns.

## 7. Commands

Run from the worktree root:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted check: `bun test --isolate ./.claude/hooks/tests/unit-outcome-spine.test.ts` (the `./` prefix is required).

## 8. Done-when, evidence and report

Done when criteria 1-4 pass with pasted results. The commit carries the `Test-Change:` trailer for the spine file. Never commit anything under `issues/`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
