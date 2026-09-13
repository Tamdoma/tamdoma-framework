# Sub-brief 2: handoff-schema skipped_phases + docs

Parent: `implementation/brief.md` — read it first; its sections 5 and 8 apply. Unit 1 (types + phase-sequence) has already landed; `HandoffObject.skipped_phases` exists.

## 1. Goal

Plan D1 (field validation) + D3 (absent-by-decision inputs) + D4 (docs) in `validate-handoff-schema.ts`, plus tests.

## 2. Acceptance criteria

1. `skipped_phases` present in direct mode → error. Non-array or containing empty/non-string entries → `skipped-phases-invalid`. Name not in the active blueprint → `skipped-phase-unknown`. Name at index >= the handoff phase's index → `skipped-phase-not-prior`. Validation runs only when `phaseContext.phases` and the target phase resolve; a blueprint-mode handoff whose phase fails to resolve keeps its existing errors without adding skip errors.
2. With `skipped_phases` non-empty and the resolved target phase declaring `inputs:`, a `type: path` manifest input whose value template-matches the blueprint-declared path for its key and does not exist on disk is absent by decision: it takes the forward-path branch (security checks only, no existence error). Template match: normalize both paths, escape regex, each `[key]` segment → `[^/]+`, anchored. Non-declared keys, non-matching values, existing files, and array `items_type: path` items are unchanged.
3. `validateVerifiedInputs` gains optional `absentByDecision?: ReadonlySet<string>`; absent-by-decision keys are exempt from the listing requirement; existing callers and behavior unchanged.
4. `validateRouteContracts` returns `{ entries: string[]; phase: ParsedPhase | null }`; its single caller in `validateHandoffSchema` uses `.entries` and `.phase`.
5. `blueprint-call.md` Drive Rule step 2 and Abort Rule record `skipped_phases` in the next handoff; `handoff-schema.md` gains a field row and a short Phase Skip Records section (shape, sequence effect, absent-by-decision, `verified_inputs` exemption).
6. New tests in `validate-handoff-schema.test.ts` demonstrate red then green; existing tests stay green.

## 3. Read-first

- `issues/open/hook-ergonomics/phase-skip-record/plan.md` — D1, D3, D4
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffSchema` (~line 1490), `resolveBlueprintPhase` (~line 160), `validateRouteContracts` (~line 1295), `validateManifestInput` (~line 850), `validateVerifiedInputs` (~line 960), `resolveInPhaseInputProvenance` (~line 330)
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase.inputs`
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `createHandoffValidationContext` + `resolvedEffectivePhases` stub pattern (~line 115, ~line 2545)
- `.claude/hooks/tests/harness/state-fixtures.ts` — `resolvedEffectivePhases`
- `.claude/workflow/orchestrator/blueprint-call.md` — Drive Rule step 2, Abort Rule
- `.claude/workflow/orchestrator/handoff-schema.md` — Contextual Fields table, Input Verification rules
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `validate-handoff-schema.ts`:
  - `validateSkippedPhases(h, phaseContext, resolvedPhase, errors)`: shape + membership + prior-index checks (criterion 1).
  - `absentByDecisionKeys(h, resolvedPhase)`: `skipped_phases` non-empty + `resolvedPhase.inputs` → for each declared key, build the anchored template regex; return the Set of keys whose `h.inputs[key]` is a string matching its declared template. Compute once in `validateHandoffSchema` after `validateRouteContracts`.
  - `validateManifestInput` / `validateInputsAgainstManifest`: thread the set; a `type: path` input whose key is in the set routes to `validateForwardPathInput` when the file is missing (simplest: treat set membership like `inPhaseInputKeys` membership in the existing `forwardPath` computation).
  - `validateVerifiedInputs(h, manifest, errors, warnings, absentByDecision?)`: skip `enforceEntry` failures for keys in the set.
  - `validateRouteContracts` signature change per criterion 4.
- `validate-handoff-schema.test.ts`: new describe block. Fixture: a `resolvedEffectivePhases` stub with phases `[earlier, target]` where `target` has `inputs: { chosen_variant_path: '/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html' }` and a manifest requiring `chosen_variant_path` as `type: path` — reuse an existing fixture skill/phase pattern from the file rather than inventing a new skill.
- `blueprint-call.md`: Drive Rule step 2 — on decline, record the call phase in `skipped_phases` on the next handoff (in addition to Recent Actions); Abort Rule — same record when the excursion is abandoned and the caller resumes past phases.
- `handoff-schema.md`: `skipped_phases` row in Contextual Fields; a `### Phase Skip Records` section after Delta Handoffs covering: blueprint mode only, names must be prior blueprint phases, the phase-sequence hook allows transitions over listed phases, declared-path inputs matching a skipped-phase-wired declared path that are absent on disk pass as absent by decision and are exempt from `verified_inputs`.

## 5. Do-not, reasons and exceptions

- Do not relax `verified_inputs` or existence checks for keys not in the absent-by-decision set — that would hide real missing-file defects. Exception: none.
- Do not relax array `items_type: path` items — no per-key declared path exists. Exception: none.
- Do not attribute missing inputs to a specific skipped phase — blueprint phases declare no outputs; recorded plan limitation. Exception: none.
- Do not edit `validate-phase-sequence.ts` or the type files — unit 1 owns them. Exception: none.
- Do not add workflow state — handoff-level record only. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B.

Reasons restated: over-relaxing input checks hides real defects; per-phase output attribution has no source to resolve against; unit boundaries prevent double edits; the design forecloses new state. The only exception path is a revised brief from B.

## 6. Ordered steps

1. Write the new describe block in `validate-handoff-schema.test.ts` (criteria 1–3). Run, capture red.
2. Implement `validateSkippedPhases`, `absentByDecisionKeys`, the `validateRouteContracts` signature change, and the `validateVerifiedInputs` param in `validate-handoff-schema.ts`. Run, capture green.
3. Edit `blueprint-call.md` and `handoff-schema.md` (criterion 5).
4. Run the changed-test command from section 7.

Advisory size: about 2 source files + 1 test file + 2 docs, under 24 turns.

## 7. Commands

`AKROGON_BASE=aadfaff6fa93f95990818268c6caba8a0c3703ca bun run hooks:parity && bun run contracts:verify`

Red/green evidence: `bun test .claude/hooks/tests/validate-handoff-schema.test.ts`

## 8. Done-when, evidence and report

Done when criteria 1–6 verified with pasted red-then-green output and the changed-test command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
