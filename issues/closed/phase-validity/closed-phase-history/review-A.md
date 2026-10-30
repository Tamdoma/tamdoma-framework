# Review A: closed-phase-history

- Base: `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`
- Reviewed head: `d06041bdf0ae34c26c804bf8634a1a92c43c3a83` (3 commits: red-first tests, test correction, product fix)

## Evidence

- Criterion suite green on reviewed head: `check c-tests: 0` (`implementation/check-c-tests-1793265918970-3159099.log`, 12 pass).
- Base red evidence exists: `check c-tests: 1` (`implementation/check-c-tests-1793265558580-3098514.log`).
- Neighbor suites green in isolation: `check verdicts-alone: 0`, `check advance-alone: 0`.
- `akrogon verify` green on head (receipt in run output).
- Condition-check temp-edit violations all red as planned (cond-c3/c4/c6 logs), discarded before commit — verified absent in the diff.

## Judgment against plan/design

- `phaseIsHistory` is one exported predicate; `walkPhases` carries the walk names on every resolved return; the completed tuple (`phase: completed`, `index == phases.length`) is checked before the indexed-name check, matching Correction 2 (LR-B2). `workflowState` is not read. ✓
- `residueDisposition` skips artifact/bindings-sha/bindings-current for history items only after the `entered_at` arm — re-entry voids stand (criterion 5). The empty `currentSlotPhases` for the completed walk makes the predicate cover both branches in one expression (D1/D2). ✓
- `problemBlocking` history short-circuit precedes the hard-break arm — closed-phase hard-break problems block nothing (criterion 6). ✓
- Gate rule: history filtered in all three branches; rerun admission (`isGateRerun`, `effortFailureRerunMatch`) untouched — direct-mode/unknown items keep blocking and admitting on matching rerun (criterion 3, 4). ✓
- `reconcileBlocked` skips history in all three loops. ✓
- `advance-phase.ts` `pendingRefusals`/`triageRefusals` unchanged — verified `advanceFromChecked` no-ops before the refusal passes when `from` is outside the current slot, so `from` is always in-slot at close; a predicate there is dead code. Plan D7 holds.
- Readers checked per design: `openDeliverableProblems`, `gateExcused`, photo/video intake holds need no predicate (each scoped to current/from phase or same-call leftovers). ✓
- Doc `residue-triage.md` claim verified against code: history blocks nothing; non-walk items stay open with rerun admission. No other docs describe residue semantics (grep over `.claude/docs`, `.claude/agents`, `.claude/workflow`). No AREA.md in the diff.
- Test rewrites cite the superseded 2026-10-21 decision; the two rewritten expectations were false under the locked design. Existing untouched tests pin unchanged behavior and stay green.
- `Test-Change:` trailers: B's check; A notes both commits carry them in the final block (verified via `%(trailers)`).

## Findings

### Nit

- N1. `.claude/hooks/tests/phase-aware-residue.test.ts:54` imports `problemBlocking` but never calls it — dead import added in the red-first commit. No behavioral consequence today; a one-line removal next time the file is touched. Evidence to promote: lint config that fails on unused imports in test files (none exists today; `tsconfig.hooks.json` excludes `**/tests/**` so typecheck never sees it).

## Notes

- The `residue-suites` combined `bun test` run failed 5 tests via cross-file env bleed (module-scope `CLAUDE_PROJECT_DIR`/`chdir` in `phase-aware-residue.test.ts` pre-dates this leaf; the repo runs `bun test --isolate` in `hooks:selftest`). Each failed file is green in isolation (`check verdicts-alone: 0`, `check advance-alone: 0`). Pre-existing, unrelated to the diff.
- No env values needed; no grants used.
