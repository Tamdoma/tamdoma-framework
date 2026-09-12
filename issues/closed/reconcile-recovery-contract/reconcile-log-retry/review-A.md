# Review A: reconcile-log-retry

Base: 228e92c2478fded235379c785f15a60e18e06b0d
Reviewed head: 572c54354 (feat(apply-framework-update): no-mutation reconcile logs keep merge range retryable)
Debate: off — no positions/rebuttal artifacts, expected.

## Verification evidence

- C1 `findRangeCollision` unit assertions prove both directions: mutation vs no-mutations basenames for the same range do not collide either way; two no-mutations basenames collide across dates. Fixture B proves a mutation run on a range already holding a mutation log halts (`HALT: LOG_ALREADY_EXISTS` observed in subprocess stderr, exit non-zero via `execFileSync` throw).
- C2 `planLegacyMigration` filters basenames whose `logIdentity` ends with `-no-mutations.md` before the reduce; unit assertion yields empty `moves` and `blocked`. Fixture A pre-seeds a suffixed log in the legacy dir and asserts it stays there and never reaches the canonical dir.
- C3 `bun run test:apply-framework-update-reconcile` → 91 assertions passed, exit 0 (rerun by reviewer; the `HALT: LOG_ALREADY_EXISTS` stack trace in output is fixture B's expected subprocess stderr). Fixture A: live workspace (`phase_active`) hard-blocks → `DONE`, state.md keeps the stale ref, `-no-mutations` log written, mutation slot free; workspace parked to `awaiting_operator_resume` → same handoff re-run repairs the ref, both logs exist with distinct names.
- C4 Fixture B: stale ref restored, mutation log bytes snapshotted, third run throws `HALT: LOG_ALREADY_EXISTS`, log byte-identical, stale ref still in state.md (halt precedes mutation — `prepareLogPreflight` runs before the mutation block).
- `bun run skills:typecheck` → exit 0 (covers both edited .ts files).
- `bun run hooks:parity` → 35 pass / 0 fail. `bun run contracts:verify` → `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` subroutines, unrelated to this diff).
- No other call sites of `reconcileLogBasename`/`expectedLogPath` outside the two edited files (grep clean). No `docs/reference-index.md` pointers to this skill or its log naming. No AREA.md files in the diff — area check vacuous.
- Plan conformance: D1 suffix inside identity after `-rehearsal`; D2 declared `log_path` stays mutation-form, write path derived post-mutations, `Log:` line prints actual path; D3 preflight passes `noMutations: false`, collision scope unchanged; D4 filter before reduce; D5 `appliedMutations` already counts `migrated` entries so migration-only runs write the mutation form; D6 fixtures A/B as specified; D7 one sentence in SKILL.md Step 7.
- Fixture assertions check file existence, byte-identity, halt prefix, and state.md content only — no log prose asserted (verbatim-assertion lesson honored).

## Findings

### Nits

- N1: `planLegacyMigration` filter uses `!(logIdentity(basename)?.endsWith(...) ?? false)` — a double-negative optional-chain where `logIdentity(basename)?.endsWith(...) !== true` would read more directly. Equivalent behavior; style only.

## Verdict

ready

---

## Re-check after check.fix (round 1)

Repair head: 38f0eccb3 (fix(hooks): pending log read keys to the printed Log path)
Scope inspected: repair diff only (posttool-agent.ts, posttool-skill.ts, one contract fixture).

### Repair assessment

- Defect repaired: posttool hooks keyed `pending_log_reads` to the declared `outputs.log_path`, but this leaf's D2 makes the printed `Log:` line the actual written path (possibly `-no-mutations`). Both hooks now prefer the printed path and fall back to the declared one — correct direction, minimal diff.
- `LOG_PATH_PATTERNS` and the skill-side regex both match `Log: /.spec/...-no-mutations.md` (`[^\s]+\.md` covers the suffix).
- New contract fixture `task_completion_prefers_printed_log_path` pins the behavior: declared `log_path` unsuffixed, printed path suffixed, `pending_log_reads` keyed to the printed path.
- Original leaf files untouched by the repair; earlier findings stand (N1 unchanged, still a nit).
- No new defects introduced.

### Re-check evidence

- `bun run hooks:parity` → 36 pass / 0 fail (new fixture test included).
- `bun run contracts:verify` → `contracts: ok` (same pre-existing warnings).
- `bun run test:apply-framework-update-reconcile` → 91 assertions passed.

### Re-check verdict

ready

---

## Merge evidence (slot A)

- Rebased `reconcile-log-retry` onto `origin/main` @ 34ea69e26 (clean, no conflicts); head `800cbf235`.
- `AKROGON_BASE` refreshed to 34ea69e265d7fc1c423da00159efad44c76014a6 post-rebase.
- `bun run hooks:parity` → 36 pass / 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings).
- `bun run hooks:selftest` → 1455 pass / 0 fail.
- `test`/`test_changed` checks are parity + contracts:verify composites — covered above.
- N1 not carried to lessons: style-only preference, no reusable mechanism.
