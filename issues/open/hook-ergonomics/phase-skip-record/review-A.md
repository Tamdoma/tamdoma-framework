# Review A: phase-skip-record

Base: `aadfaff6fa93f95990818268c6caba8a0c3703ca`
Reviewed head: `18994dc28b751a47690037080c54281ea6c8a719` (branch `phase-skip-record`, worktree clean)
Debate: off — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts` → 14 pass / 0 fail (new tests 8–12 green; pre-existing 1–7 unchanged).
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 261 pass / 0 fail (13 new `handoff-schema-skipped-phases` cases green).
- `AKROGON_BASE=aadfaff6… bun run hooks:parity` → 36 pass / 0 fail.
- `bun run contracts:verify` → `contracts: ok` (warnings pre-existing, unrelated files).
- `bun run hooks:verify` → exit 0.
- No `AREA.md` files in the diff; area-path check not applicable.

## Criteria check (brief §2)

1. **Field validation (D1)** — `validateSkippedPhases` enforces blueprint-only, non-empty-string array, `skipped-phase-unknown`, `skipped-phase-not-prior` via `phaseContext.phases.indexOf(resolvedPhase)`; `resolveBlueprintPhase` returns an element of `phaseContext.phases`, so identity holds. Verified by tests.
2. **Sequence rule (D2)** — `validateSlotPosition` builds the required set (intermediate slots + expected-slot phases when no DONE log), blocks naming `uncovered`, allows naming recorded skips, warns `phase-skip-record` on stale names. Adjacent branch extended: current phase in `skippedPhases` satisfies the DONE-log rule. Fail-closed preserved: `current_phase_index` −1 → `expectedSlotIndex` 0 → all slots up to target required. `phaseRequest` passes `handoff.skipped_phases` filtered to strings.
3. **Absent-by-decision (D3)** — `absentByDecisionKeys` requires: non-empty `skipped_phases`, resolved phase declaring `inputs:`, value string, file missing on disk, anchored template match (`[key]` → `[^/]+`, literals escaped via `escapeRegex`). Forward path = `validateForwardPathInput` (security checks only). `verified_inputs` exemption via `enforceEntry` skip + `manifestHasVerifiableEntries` filter. Array `items_type: path` items not relaxed (`validateArrayInput` bypasses `forwardPath`). Existing-file and non-matching-value cases keep existence checks — all covered by tests.
4. **Docs (D4)** — `blueprint-call.md` Drive Rule step 2 + Abort Rule updated; `handoff-schema.md` field row + Phase Skip Records section covers shape, sequence effect, absent-by-decision, `verified_inputs` exemption.
5. **Gate** — `hooks:verify` exit 0.

## Findings

### Nits

- **N1 — Stale-name WARN only fires on the multi-slot path.** When `requestedSlotIndex === expectedSlotIndex + 1` and the current phase is in `skippedPhases`, the adjacent branch returns before `validateSlotPosition`, so a second listed-but-unneeded name never warns (e.g. `skipped_phases: ['current', 'typo-name']` on an adjacent move allows silently). Diagnostic gap only — the transition is correctly allowed either way, and schema validation already rejects unknown names. Not worth restructuring the early return for.

## Verdict

`nits` — all acceptance criteria verified against the live diff and green checks; one diagnostic-only nit.

## Merge evidence (slot A)

- Rebase: `phase-skip-record` rebased onto `origin/main` `7634a42a8` cleanly; head `7e0db16e3`.
- `AKROGON_BASE` refreshed to `7634a42a8c45bf871eda062458c8e9d7a42a298e` post-rebase.
- `bun run hooks:parity` → 36 pass / 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `test_changed` (`AKROGON_BASE` set) → parity + contracts green.
- `bun run hooks:selftest` → 1507 pass / 0 fail across 95 files.
