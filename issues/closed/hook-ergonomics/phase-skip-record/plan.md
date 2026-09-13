# Plan: phase-skip-record

Direct synthesis (debate off). A sanctioned phase skip is a `skipped_phases` record on the handoff envelope: the phase-sequence hook honors it for transitions, and the handoff-schema validator treats declared-path inputs wired to skipped-phase outputs as absent by decision. No new workflow state.

## Decisions

- **D1 — Field shape.** `skipped_phases?: string[]` on the handoff envelope, sibling of `delta`. Blueprint mode only; present in direct mode → error. Validation in `validate-handoff-schema.ts`: must be an array of non-empty strings; each name must resolve to a phase in the active blueprint (`skipped-phase-unknown`); each must sit at an index strictly before the handoff's `phase` (`skipped-phase-not-prior`); shape failures → `skipped-phases-invalid`. `HandoffObject` (types/contracts.ts) and `ParsedHandoff` (types/index.ts) gain `skipped_phases?: string[]`.

- **D2 — Sequence rule.** `PhaseSequenceRequest` gains `skippedPhases?: string[] | null`; `rules/phase-sequence.ts` `phaseRequest` passes `handoff.skipped_phases`. In `validateResolvedTarget`, when `requestedSlotIndex > expectedSlotIndex`: required set = every phase in slots `(expectedSlotIndex, requestedSlotIndex)` plus the expected slot's phases when the current phase has no DONE log. Any required phase absent from `skippedPhases` → BLOCK `phase-sequence` naming the uncovered phases. All covered → allow, message names the recorded skips. Listed names outside the required set → WARN `phase-skip-record` (stale or typo evidence), never a block. The existing `requestedSlotIndex === expectedSlotIndex + 1` DONE-log branch is preserved and extended: the current phase listed in `skippedPhases` also satisfies it — that is the declined-call-phase case from `blueprint-call.md` Drive Rule step 2. Fail-closed is preserved: `current_phase_index` of -1 makes every slot up to the target required.

- **D3 — Absent-by-decision inputs.** In `validateHandoffSchema`, after phase resolution: when `skipped_phases` is non-empty and the resolved target phase declares `inputs:`, a `type: path` input whose value template-matches the blueprint-declared path for that key and does not exist on disk is absent by decision — it takes the forward-path branch (security checks only), same as in-phase provenance. Template match: normalize both paths, escape regex, each `[key]` segment → `[^/]+`, anchored. Non-declared keys, non-matching values, and existing files are unchanged. `validateVerifiedInputs` gains an optional `absentByDecision?: ReadonlySet<string>` param; absent-by-decision keys are exempt from the listing requirement — `verified_inputs` attests a path exists on disk, which an absent-by-decision path cannot do. Array `items_type: path` items are not relaxed (no per-key declared path exists to match).

- **D4 — Docs.** `orchestrator/blueprint-call.md`: Drive Rule step 2 and the Abort Rule record `skipped_phases` in the next handoff instead of only marking Recent Actions. `orchestrator/handoff-schema.md`: field row plus a short Phase Skip Records section covering shape, sequence effect, absent-by-decision, and the `verified_inputs` exemption. No new workflow state, no state.md field.

- **D5 — Tests.** `validate-phase-sequence.test.ts`: existing no-record cases already assert the block; add record-passes cases (current-phase skip adjacent move, multi-slot skip), uncovered-intermediate block, stale listed name warns. `validate-handoff-schema.test.ts`: shape errors, `skipped-phase-unknown`, `skipped-phase-not-prior`, direct-mode error, absent-by-decision input passes with record and fails without, `verified_inputs` exemption. Schema tests use `createHandoffValidationContext` + `resolvedEffectivePhases` stubs; sequence tests use the existing `phase-sequence-done-log` fixture pattern.

## Read-first

- `.claude/hooks/validation/validate-phase-sequence.ts` — `validateResolvedTarget`, `validateSlotPosition`, `currentPhaseDoneLogPath`, `PhaseSequenceRequest`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffSchema`, `resolveBlueprintPhase`, `validateRouteContracts`, `validateManifestInput`, `validateVerifiedInputs`, `resolveInPhaseInputProvenance`
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` — `phaseRequest` handoff → request mapping
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase` (`inputs`, `parallel_with`), `computePhaseSlots`, `getSlotForPhaseIndex`
- `.claude/hooks/types/contracts.ts` (`HandoffObject`), `.claude/hooks/types/index.ts` (`ParsedHandoff`)
- `.claude/workflow/orchestrator/blueprint-call.md` — Drive Rule step 2, Abort Rule
- `.claude/workflow/orchestrator/handoff-schema.md` — field tables, Input Verification rules
- `.claude/hooks/tests/validate-phase-sequence.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`, `.claude/hooks/tests/harness/state-fixtures.ts`
- `issues/chart/website-run-defects/INTAKE.md` F24/A59 — the canonical skip scenario
- `learnings/LESSONS.md` — routed-subroutine manifests replace the skill manifest; exemption must apply to the merged effective manifest

## Interfaces

- `HandoffObject.skipped_phases?: string[]` — `types/contracts.ts`
- `ParsedHandoff.skipped_phases?: string[]` — `types/index.ts`
- `PhaseSequenceRequest.skippedPhases?: string[] | null` — `validate-phase-sequence.ts`
- `validateVerifiedInputs(h, manifest, errors, warnings, absentByDecision?: ReadonlySet<string>)` — optional param, existing callers unchanged
- `validateRouteContracts(...)` returns `{ entries: string[]; phase: ParsedPhase | null }` — single caller updated; avoids a second `resolveBlueprintPhase` pass
- Error names: `skipped-phases-invalid`, `skipped-phase-unknown`, `skipped-phase-not-prior`; warn code `phase-skip-record`

## Ordered checklist

1. `types/contracts.ts`, `types/index.ts`: add `skipped_phases` to both handoff types. — `bun run hooks:typecheck`
2. `validate-phase-sequence.ts`: `skippedPhases` on the request; coverage logic in `validateResolvedTarget`/`validateSlotPosition` per D2. — `bun test .claude/hooks/tests/validate-phase-sequence.test.ts`
3. `rules/phase-sequence.ts`: `phaseRequest` passes `handoff.skipped_phases`. — `bun run hooks:typecheck`
4. `validate-handoff-schema.ts`: field validation (D1), `validateRouteContracts` signature, absent-by-decision set + forward-path routing (D3), `validateVerifiedInputs` param. — `bun test .claude/hooks/tests/validate-handoff-schema.test.ts`
5. Docs: `blueprint-call.md` Drive Rule step 2 + Abort Rule; `handoff-schema.md` field row + Phase Skip Records section. — doc review
6. New test cases in both owner files per D5. — `bun test` both files
7. Full gate: `bun run hooks:verify`.

## Verification

- Skip without record still blocks: existing `phase-sequence-done-log` tests 2–6 unchanged and green.
- Skip with record passes: state at phase A, handoff for phase C carrying `skipped_phases: ["B"]` → `validatePhaseSequence` allowed, message names B.
- Current-phase skip: state at declined call phase P, handoff for next phase carrying `skipped_phases: ["P"]` → allowed without a DONE log for P.
- Uncovered: handoff for phase D carrying `skipped_phases: ["B"]` while C also intervenes → blocked, message names C.
- Absent-by-decision: blueprint phase declares `inputs: { chosen_variant_path: .../final.html }`, file absent, handoff carries `skipped_phases` → schema valid; same handoff without `skipped_phases` → `references non-existent file` error.
- `verified_inputs` omits an absent-by-decision key → no error; omits a normal required path key → existing error unchanged.
- `bun run hooks:verify` → 0.

## Open limitations (recorded, not fixed here)

- Absent-by-decision relaxes any declared-path input that is missing while a skip record exists; it does not attribute the missing path to a specific skipped phase. Blueprint phases declare no outputs and `subroutines:` lists are dead syntax (handoff-contract-slim), so per-phase output attribution has no source to resolve against. Phase-level declared outputs would be a separate leaf.
- The record is per-handoff: a later handoff that drops `skipped_phases` re-tightens its own input checks. That is intentional — the record is scoped to the handoff that feels the skip.
