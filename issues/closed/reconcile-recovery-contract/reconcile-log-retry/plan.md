# Plan: reconcile-log-retry

## Decisions

- **D1 — The no-mutation identity is a `-no-mutations` basename suffix.** A module-level `NO_MUTATIONS_SUFFIX = "-no-mutations"` is appended after the range key and after `-rehearsal` when present: `<date>-reconcile-<pre12>-<post12>[-rehearsal][-no-mutations].md`. `logIdentity` needs no change: the suffix lives inside the identity, so `findRangeCollision` already treats the two forms as distinct lanes. The mutation basename is byte-identical to today.
- **D2 — The declared `log_path` stays the mutation-form name; the written path is derived after mutations.** `assertDeclaredLogPath` and the handoff contract are unchanged. In `main`, after the mutation block, the write target is `expectedLogPath({date, ...normalizedShas, dryRun, noMutations: !dryRun && appliedMutations.length === 0})`. The `Log:` stdout line prints the actual written path.
- **D3 — Preflight collision checks stay on the mutation identity only.** `prepareLogPreflight` is unchanged: an existing mutation log halts any run on the range (mutation or no-mutation), and an existing no-mutation log never blocks a mutation run. A second no-mutation run on the same date is refused by the existing `wx`/`EEXIST` → `logAlreadyExistsHalt` write guard; cross-date no-mutation logs for one range are permitted (each blocked run keeps its dated audit record).
- **D4 — `planLegacyMigration` ignores the suffixed identity.** Basenames whose `logIdentity` ends with `-no-mutations.md` are filtered out of `legacyBasenames` before the reduce, so they are neither moved nor listed under Unmigrated. The preflight legacy collision check needs no change: a suffixed legacy file can never equal the unsuffixed candidate identity.
- **D5 — Mutation count includes legacy-log moves.** `appliedMutations` already counts `migrated <basename>` entries, so a migration-only run writes the mutation-form log. No change needed; fixtures must not contradict it.
- **D6 — Two subprocess fixtures prove the contract end to end.** Fixture A (criteria 2, 3): temp spec root; a suffixed-identity file pre-seeded in the legacy dir; a live workspace (`workflow_state: phase_active`) with a stale ref → run completes DONE, state.md untouched, suffixed log written, legacy file unmoved; workspace rewritten to `awaiting_operator_resume`; same handoff re-run → repair applied, mutation log written, both logs exist. Fixture B (criterion 4): after the mutation log exists, restore the stale ref and re-run → non-zero exit, `HALT: LOG_ALREADY_EXISTS` on stderr, mutation log byte-identical, stale ref still in state.md (halt precedes mutation).
- **D7 — SKILL.md gains one sentence** in Step 7 next to the log-path examples: blocked and clean runs log under the `-no-mutations` identity and a re-run of the range is expected after parking.

## Read-first

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — `reconcileLogBasename` (:322), `expectedLogPath` (:338), `logIdentity` (:359), `findRangeCollision` (:364), `planLegacyMigration` (:382), `assertNoRangeCollision` (:530), `prepareLogPreflight` (:545), `main` mutation block and log write (:585-615).
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` — provenance section (:290-340), existing subprocess fixture pattern (:380-437), `renameMap()`/`stateMd()`/`dormantFm` helpers (:36-58).
- `.claude/skills/admin-apply-framework-update/SKILL.md` — Step 7 log-path examples and Acceptance Criteria (end of file).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `TEST_SPEC_ROOT_ENV` (:5), `rootSpecDir` (:93): the env var redirects `rootSpecPath` to the temp root inside the subprocess.
- `learnings/LESSONS.md` — verbatim-assertion lesson: fixtures assert only behavior this plan pins (file existence, byte-identity, halt prefix), not log prose.

## Interfaces

```ts
const NO_MUTATIONS_SUFFIX = "-no-mutations";

reconcileLogBasename(input: {
  date: string; preSha: string; postSha: string;
  dryRun: boolean; noMutations: boolean;   // noMutations is new, required
}): string

expectedLogPath(input: {
  date: string; preSha: string; postSha: string;
  dryRun: boolean; noMutations: boolean;   // noMutations is new, required
}): string

// planLegacyMigration unchanged in signature; suffixed basenames filtered internally.
// logIdentity, findRangeCollision, assertDeclaredLogPath, prepareLogPreflight unchanged.
```

## Checklist (ordered)

1. `run-reconcile.ts` — add `NO_MUTATIONS_SUFFIX`; extend `reconcileLogBasename` and `expectedLogPath` with required `noMutations`; filter suffixed identities in `planLegacyMigration`; in `main` derive the write path via `expectedLogPath({..., noMutations: !preflight.dryRun && appliedMutations.length === 0})` and print it in the `Log:` line; pass `noMutations: false` in `prepareLogPreflight`. → criteria 1, 2
2. `run-fixtures.ts` — update all `reconcileLogBasename`/`expectedLogPath` call sites with `noMutations`; add unit assertions: suffixed vs unsuffixed basenames do not collide either direction, two suffixed basenames collide across dates, `planLegacyMigration` drops a `-no-mutations.md` basename from moves and blocked; add subprocess fixtures A and B per D6 (real `git rev-parse HEAD` SHAs, `TAMDOMA_TEST_SPEC_ROOT`, `execFileSync` with `try/catch` on the halting run). → criteria 1-4
3. `SKILL.md` — one sentence per D7. → brief Why
4. Run `bun run test:apply-framework-update-reconcile`, `bun run skills:typecheck`, `bun run hooks:parity`, `bun run contracts:verify`. → all

## Acceptance criteria (from brief)

1. `logIdentity`/`findRangeCollision` distinguish a no-mutation log from a mutation log for the same range; a mutation run on a range already holding a mutation log still halts.
2. The legacy migration neither migrates nor collides on a suffixed identity, proven by a fixture.
3. `bun run test:apply-framework-update-reconcile` passes and includes an end-to-end fixture: live workspace hard-blocks and writes a no-mutation log; workspace set to `awaiting_operator_resume`; same range re-run applies repairs; both logs exist with distinct names.
4. A fixture asserts a second mutation run on the same range halts and leaves the first mutation log byte-identical.

## Verification

- `bun run test:apply-framework-update-reconcile` (owned runner; fixtures A/B cover criteria 2-4, unit assertions cover criterion 1)
- `bun run skills:typecheck` (covers both edited .ts files)
- `bun run hooks:parity && bun run contracts:verify` (blocking checks)

## Notes / limitations

- Design line cites (:364, :369-375, :386-396, :464-472, :549, :626) predate the liveness-two-fields merge; current locations are :359, :364-369, :382, :530-541, :585-615. Same functions, no conflict.
- Cross-date no-mutation logs for one range are permitted (D3): the write-time guard is path-scoped, matching how mutation logs already behave across dates. A range is closed only by its mutation log.
- A dry run keeps the `-rehearsal` form; `noMutations` is computed as `!dryRun && appliedMutations.length === 0`, so the rehearsal lane is unchanged.
- Dependency `liveness-two-fields` is merged; this leaf only consumes its `awaiting_operator_resume`-is-dormant result in fixture A.
- Exclusions per design: no overwrite, move-aside, or delete of existing logs; no liveness changes.
