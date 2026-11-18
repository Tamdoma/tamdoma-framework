# Brief 2: validate-phase-sequence freshness + phase_reset deletion (U2, wave 1)

## 1. Goal

`validate-phase-sequence.ts` drops the dead `phase_reset` reads and its
DONE-log admission only accepts evidence written after the current
`phase_entered_at`. `enforcement/rules/phase-sequence.ts` loses the
`phase_reset` clause in its header. `validate-progression-tuple.ts` gains
`rewind-phase.ts` in its writer lists. Plan decision D8, D9 (validator
half). Leaf criteria 3 and 5.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/validate-phase-sequence.test.ts`
   passes: cases 15-17 green (15: stale handoff blocks, 16: stale log
   blocks, 17: fresh pair admits), all 24 pre-existing cases stay green.
2. `grep -n 'phase_reset' .claude/hooks/validation/validate-phase-sequence.ts
   .claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` prints
   nothing.
3. `validate-progression-tuple.ts` docstring and both refusal-message
   strings name `rewind-phase.ts` alongside the existing three scripts.
4. No test file edits: the planned tests are the contract; a wrong or red
   planned test is a mismatch returned with evidence.

## 3. Read-first list

- `.claude/hooks/validation/validate-phase-sequence.ts` —
  `PhaseResetBlock` ~40, `StateFrontmatter` ~47,
  `checkPhaseResetInvariants` ~475, `checkRevisionScope` ~440 (its
  `state.phase_reset` early-return), `currentPhaseDoneLogPath` ~385,
  `validateResolvedTarget` ~560.
- `.claude/hooks/tests/validate-phase-sequence.test.ts` — the
  `phase-sequence-done-log` describe (~line 540-800), helpers
  `writeDoneHandoff`, `writeLog`, `writeStateAtPhaseWithEntry`.
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`
  header comment (mentions phase_reset).
- `.claude/hooks/validation/validate-progression-tuple.ts` — docstring
  list of writers and the two refusal strings inside
  `validateProgressionTuple`.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

### `.claude/hooks/validation/validate-phase-sequence.ts`

- Delete `interface PhaseResetBlock` and the `phase_reset` field on
  `interface StateFrontmatter`.
- Delete `checkPhaseResetInvariants` and its call site inside
  `validatePhaseSequence` (`const resetBlock = checkPhaseResetInvariants(state); if (resetBlock) return resetBlock;`).
- Delete the `if (state.phase_reset) return null;` early-return at the top
  of `checkRevisionScope`.
- Add `phase_entered_at?: number` to `StateFrontmatter`.
- In `currentPhaseDoneLogPath(state, phases)`: after the existing checks
  (phase match, blueprint equivalent, `log_path` non-empty, log non-empty,
  facts outcome not FAILED / coverage not residue), require freshness when
  `typeof state.phase_entered_at === 'number' && Number.isFinite(...)`: the
  handoff file's `fs.statSync(entry-abs-path).mtimeMs` and the log file's
  `fs.statSync(logPath).mtimeMs` must both be `>= state.phase_entered_at`,
  else `continue`. The handoff absolute path is `path.join(handoffsDir,
  entry)`. Nothing changes when `phase_entered_at` is absent (legacy
  behavior for all 24 existing cases).

### `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`

- Header: delete the `phase_reset` clause from the "Sequence refusal"
  sentence (currently "or outside an active revision's items, or under
  contradictory phase_reset state").

### `.claude/hooks/validation/validate-progression-tuple.ts`

- Docstring: add `.claude/workflow/scripts/rewind-phase.ts` to the checked
  writers list (keep the existing three named).
- In `validateProgressionTuple`: update the `reason` string and the `emit`
  message to name `advance-phase.ts`, `enter-blueprint.ts`,
  `reconcile-phase.ts` and `rewind-phase.ts`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file; a red or wrong planned test is a mismatch
  returned with evidence, never a test fix.
- Do not touch `hook-state-checkpoint.ts`, `rewind-phase.ts` or any `.md`
  file — U1/U3 own them.
- Do not run `git stash` (every worktree shares one stash). To set work
  aside: WIP-commit then `git reset --soft a6c0212e58` before your
  final commit so A's cherry-pick carries one commit.
- Do not remove the `revision` scope check or any non-`phase_reset`
  behavior; this is a surgical deletion plus one freshness gate.
- No optional-chaining band-aids on `state.phase_entered_at` beyond the
  finite-number guard above.
- Keep the diff inside the three named files only.

## 6. Ordered steps

Advisory size: ~3 files, ~12 turns.

1. Read the freshness cases 15-17 and the helpers; they are the contract.
2. Apply the phase_reset deletions.
3. Add the `phase_entered_at` field and the mtime freshness gate.
4. Update `rules/phase-sequence.ts` header and `validate-progression-tuple.ts`
   strings.
5. Run the targeted command (section 7) and the `phase_reset` grep; iterate
   until green.

## 7. Commands

```bash
bun test --isolate ./.claude/hooks/tests/validate-phase-sequence.test.ts
grep -n 'phase_reset' .claude/hooks/validation/validate-phase-sequence.ts .claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts || true
```

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the
printed `check <label>: <exit> <path>` lines. Install deps first if needed:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

The targeted command exits 0, the grep prints nothing, one commit on the
worker worktree HEAD containing only the three named files; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
