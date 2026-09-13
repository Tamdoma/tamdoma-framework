# Implementation brief: blueprint-phase-split

## 1. Goal

Convert every blueprint under `.claude/workspaces/` from phase-level `subroutines:` keys to `route:` keys, split each batch-backed `parallelizable: true` phase into the prep/execution/finalize triple, and land `repairs_with` end to end. Plan decisions D1–D10 in `../plan.md` are binding.

## 2. Acceptance criteria

1. Each batch-backed parallelizable phase (`content-writing-execution`, `composition-maps`, `development-data-extraction`, `development-page-assembly`) is three consecutive phases: `<name>-prep` (parent skill, `route:` naming the prep route), `<name>` (batch skill, `parallelizable: true`, original scope), `<name>-finalize` (parent skill, `route:` naming the finalize route).
2. No `subroutines:` key remains on any phase in any `.claude/workspaces/*/blueprints/*.md` file.
3. Every `route:` value on a phase exists as a key in that phase skill's `routes:` frontmatter map.
4. `repairs_with` is a schema field, parsed into `ParsedPhase`, and `validate-handoff-schema` accepts a handoff whose skill equals the phase's `repairs_with`.
5. Gate phases carry `repairs_with` per plan D6.
6. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` all exit 0.
7. New test `blueprint-phase-split.test.ts` enumerates the six brief-named blueprints and asserts criteria 1–3 mechanically.

## 3. Read-first list

- `../plan.md` — decisions D1–D10, per-blueprint route tables, limitations L1–L3
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase`, `normalizePhase`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveBlueprintPhase` ~line 181
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveRouteEntries`
- `.claude/skills/_shared/scripts/inject-context.ts` — route resolution
- `.claude/schemas/blueprint.schema.yaml` — phase item fields
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — field-order-sensitive `expectedPhases`
- `.claude/hooks/tests/parallel-execution-mandate.test.ts` — `UNIT_EXECUTION_SKILLS`, `BLUEPRINT_PHASE_NAMES`
- `.claude/hooks/tests/blueprint-output-declarations.test.ts` — `pinScopeRoute` shim
- `learnings/LESSONS.md` — verbatim-assertion traps

## 4. Units

- `brief-1.md` — schema/parser/validator + skill frontmatter routes + one new subroutine file (plan steps 1–7)
- `brief-2.md` — three website blueprints (plan steps 8–10)
- `brief-3.md` — advertising-landing-page, satellite-network, technical-seo-audit, technical-seo-fix, journey-strategy-audit, client-pitch-presentation, fixture-extension-proof, _template (plan steps 11–18)
- `brief-4.md` — test updates, new test file, satellite test interface, docs (plan steps 19–27)

## 5. Do-not

- Do not create batch skills or split non-batch parallelizable phases (L1).
- Do not touch extension `contributions[].subroutines` — live schema field.
- Do not edit `issues/` content on the leaf branch; issue artifacts live only in the registered checkout.
- Do not weaken or delete failing tests to make them pass; update them to the new correct shape.
- Do not reorder `parallel-with` edges or rename execution phases away from their base names.

## 6. Verification

Workers run the changed-test command only; B runs `bun run hooks:selftest` plus both blocking checks after the last unit.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=8e08c59d1c047aedc339a54f18e282d54d8af3cf`

## 8. Done-when

All criteria green, full suite + both checks pass, code committed on the leaf branch.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
