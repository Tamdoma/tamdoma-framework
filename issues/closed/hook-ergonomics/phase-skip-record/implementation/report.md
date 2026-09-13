# Report: phase-skip-record implementation

## Changed files and reasons

- `.claude/hooks/types/contracts.ts`, `.claude/hooks/types/index.ts` — `skipped_phases?: string[]` on `HandoffObject`/`ParsedHandoff` (D1).
- `.claude/hooks/validation/validate-phase-sequence.ts` — `skippedPhases` on `PhaseSequenceRequest`; `validateSlotPosition` computes the required set (intermediate slots + expected-slot phases when no DONE log), blocks naming uncovered phases, allows naming recorded skips, warns `phase-skip-record` on stale entries; `validateResolvedTarget` extends the adjacent branch so a current phase in `skippedPhases` satisfies it (D2).
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` — `phaseRequest` passes `handoff.skipped_phases` (D2).
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateSkippedPhases` (direct-mode/shape/unknown/not-prior errors), `absentByDecisionKeys` + `declaredPathTemplateRegex` (anchored `[key]` → `[^/]+` match, missing-on-disk required), threaded through manifest input validation into `forwardPath`; `validateVerifiedInputs` gains optional `absentByDecision` exempting set keys; `validateRouteContracts` returns `{ entries, phase }` (D1, D3).
- `.claude/hooks/tests/validate-phase-sequence.test.ts` — tests 8–12: covered multi-slot skip allowed, empty record blocked naming uncovered phase, adjacent move via current-phase record, uncovered expected-slot phases blocked, stale name warns without blocking.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — 13 cases in `handoff-schema-skipped-phases`: shape/membership/prior-index errors, direct-mode rejection, absent-by-decision pass/fail pair, `verified_inputs` exemption.
- `.claude/workflow/orchestrator/blueprint-call.md` — Drive Rule step 2 + Abort Rule record `skipped_phases` (D4).
- `.claude/workflow/orchestrator/handoff-schema.md` — field row + Phase Skip Records section (D4).
- B repair: `absentByDecisionKeys` now requires the input path to be missing on disk before exempting (criterion: absent by decision, not merely declared-path-shaped).

## Tests run

- Red: `validate-phase-sequence.test.ts` 9 pass / 5 fail; `validate-handoff-schema.test.ts` 254 pass / 7 fail (new cases failing before implementation).
- Green: `validate-phase-sequence.test.ts` 14/0; `validate-handoff-schema.test.ts` 261/0.
- Changed-test command: `AKROGON_BASE=aadfaff6fa93f95990818268c6caba8a0c3703ca bun run hooks:parity` → 36/0; `bun run contracts:verify` → contracts: ok.
- Full suite: `bun run hooks:verify` → exit 0 (typecheck, selftest, parity, libraries, mojibake, image-prop-wiring all pass). Required `bun install` in the worktree first (node_modules absent).

## Known limitations

- Absent-by-decision relaxes any declared-path input missing on disk while a skip record exists; it does not attribute the path to a specific skipped phase (blueprint phases declare no outputs; `subroutines:` lists are dead syntax). Recorded in plan.
- Stale-entry WARN fires only on the forward-jump path where a required set exists.
- `skipped_phases` shape/membership checks skip when the target phase fails to resolve; the handoff already fails on `phase-not-in-blueprint`.

## Unverified criteria

None.
