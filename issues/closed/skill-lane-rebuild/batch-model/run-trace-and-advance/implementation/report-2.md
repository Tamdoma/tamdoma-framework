# Sub-brief 2 report: DONE-log escape in phase-sequence validator

## Changed files and reasons

- `.claude/hooks/validation/validate-phase-sequence.ts` — added `currentPhaseDoneLogPath(state, phases)` helper that scans `specPath('orchestrator','handoffs')` for `*.json` handoffs matching the current phase and an equivalent blueprint name, then checks `outputs.log_path` via `resolveInRepo` for a non-empty log whose frontmatter `status` is `success` or `partial`. In `validateResolvedTarget`, when `requestedSlotIndex === expectedSlotIndex + 1` and a DONE log is found, the transition is allowed and `emit('INFO', 'phase-sequence-done-log', ...)` records the phase and evidence log path. All other cases fall through to `validateSlotPosition` unchanged. New imports: `path`, `resolveInRepo`, `ParsedHandoff` type.
- `.claude/hooks/tests/test-phase-sequence-done-log.ts` — new test file, 7 tests, fixture copied from `test-parallel-with-phase-flow.ts` (`createTempProjectRoot`, `TAMDOMA_STATE_PATH`, workspace `website`, blueprint `website/local-business-website`).

## Tests run

- `bun .claude/hooks/tests/test-phase-sequence-done-log.ts` — 7 passed, 0 failed. Covers: +1 slot allowed with `status: success` log; blocked when log missing; blocked on `status: failed`; blocked when no handoff for current phase; blocked when handoff names a different phase; +2 slot skip stays blocked even with DONE log; `status: partial` counts as DONE.
- `bun .claude/hooks/tests/test-parallel-with-phase-flow.ts` — 7 passed, 0 failed (regression check on the changed validator).
- `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` — 34 passed, 0 failed.
- `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run contracts:verify` — `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` subroutines, unrelated).
- `bun run hooks:typecheck` — not runnable in this worktree: `tsc` is not installed (`tsc: command not found`); `bun x tsc` pulls a TS version that rejects the repo's `moduleResolution=node10` config. Not caused by this change.

## Known limitations

- Existential DONE check only: one qualifying handoff suffices, matching the brief. Retried batches can leave multiple handoffs for a phase; any one DONE log allows the advance (open limitation recorded in plan.md).
- Unparseable handoff JSON files in the handoffs directory are skipped silently.

## Unverified criteria

- None. Criteria 1-5 verified by the test runs above. Criterion 3 (read-only hook) holds by inspection: the helper only reads; no writes added.
