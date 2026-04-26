# 03 Runtime Validation

## Inherited Intent Snapshot

**Requested change:** Make skill/subroutine targeting enforceable in blueprints, handoffs, and hooks without breaking Direct Mode whole-skill invocation.

**Execution outcome sought:** When an external controller names a subroutine, the framework verifies it exists and matches the selected skill/phase. When no subroutine is named, valid whole-skill invocation still works.

**Why this implementation matters now:** The skill-shape migration depends on external control. A blueprint or handoff that says `skill + subroutines: [...]` must be checked before spawn, or hidden routing mistakes remain possible.

**Constraints and exclusions:** Do not require subroutines everywhere. Do not migrate skill content here. Do not add complex subroutine sequencing.

**Complexity posture:** Add narrow validation around explicit fields that already exist or are being formalized.

**Execution trigger:** Execute after `01-skill-shape-contract` and preferably after `02-meta-skill-enforcement`.

## Scope

- Blueprint phase schema and docs for the optional ordered `subroutines` array (0..N).
- Handoff schema validation: each entry in `subroutines` is exact `<partition>/<name>`, kebab-case, file exists under the selected skill.
- Phase-to-handoff alignment validation: when a phase lists `subroutines:`, the first spawn handoff must carry the same ordered array (no reorder, no skip, no substitute).
- Mode-independent permissiveness for omitted/empty `subroutines` (Direct Mode, follow-up dispatches, blueprint phases without listed subroutines).
- Tests for valid, missing, mismatched, and delegated cases.

## Non-Goals

- Do not add conditional context loading.
- Do not require all phases to name subroutines.
- Do not let subroutines chain other major phases.
- Do not change Task-vs-Skill spawn contract.

## Target Surfaces

- `.claude/schemas/blueprint.schema.yaml`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`
- `.claude/hooks/infrastructure/phase-actor.ts`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/phase-*.md` or related phase docs
- `.claude/hooks/tests/*handoff*`
- `.claude/hooks/tests/*phase*`

## Required Behavior

- If a handoff carries non-empty `subroutines`, validate each entry's format (`<partition>/<name>`, kebab-case segments).
- If a handoff carries non-empty `subroutines`, validate each entry's file exists at `.claude/skills/<skill>/subroutines/<partition>/<name>.md`, same-skill only.
- Validate array order is preserved end-to-end: blueprint phase array order = handoff array order = SKILL.md execution order.
- In Blueprint Mode, when the active phase lists `subroutines:`, the first spawn handoff MUST carry the same ordered array verbatim. Mismatches block.
- In Blueprint Mode, when the active phase does not list `subroutines:`, the handoff may omit/empty the field; SKILL.md will local-plan or run whole-skill (same as Direct Mode).
- In Direct Mode and follow-up orchestrator dispatches inside an active phase, the handoff may omit/empty `subroutines`; SKILL.md will local-plan or run whole-skill.
- In Direct Mode and follow-up dispatches, when the handoff carries non-empty `subroutines`, validate each entry as above.

## Ordered Execution Plan

1. Inspect current blueprint phase parsing and schema support for `subroutines`.
2. Coordinate the additive expansion of the optional handoff field from singular `subroutine` (scalar) to plural `subroutines` (ordered array, 0..N) in `handoff-schema.md`, the resolver, and the library-injection rule.
3. Update blueprint schema if needed so phases can carry an ordered `subroutines` array.
4. Update phase parser to read `subroutines` as an ordered array.
5. Update handoff validator to compare blueprint phase array with handoff array entry-by-entry, in order.
6. Add validation messages that distinguish:
   - one or more missing subroutine files (per-entry reporting)
   - invalid subroutine format (per-entry)
   - phase/handoff array mismatch (cardinality, order, or content)
   - valid omitted/empty `subroutines` (delegated)
7. Add tests for Blueprint Mode phase with non-empty `subroutines` (mandatory exact ordered execution).
8. Add tests for Blueprint Mode phase with omitted/empty `subroutines` (delegated).
9. Add tests for Direct Mode handoff with omitted/empty `subroutines` (delegated).
10. Add tests for Direct Mode handoff with non-empty `subroutines` (per-entry validation).
11. Add tests for follow-up orchestrator dispatch inside an active phase (handoff carries omitted/empty `subroutines`; delegated).
12. Update docs and examples to use plural-array form.

## Regression Checklist

- [ ] Existing handoffs with omitted/empty `subroutines` still pass when valid.
- [ ] Existing Direct Mode workflows are not forced into populating `subroutines`.
- [ ] Blueprint phases with only `skill` (no `subroutines:`) still work.
- [ ] Invalid per-entry subroutine format blocks.
- [ ] Any missing subroutine file in the array blocks.
- [ ] Blueprint phase/handoff array mismatch (cardinality, order, content) blocks.
- [ ] Array order is treated as execution order; the validator does not invent or reorder.

## Verification

- [ ] Run targeted new tests.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.

## Done Means

Explicit subroutine targets are externally controlled and hook-verified, while broad whole-skill execution remains valid.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Created as the runtime enforcement issue for skill/subroutine targeting.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Validator must check each entry (shape, file existence, same-skill), enforce array order as execution order, and verify blueprint-to-handoff continuity (non-empty phase array carried verbatim). Schema work is an additive expansion of the existing optional field. The Codex implementation draft (`implementation/codex.md`) predates this reversal and designs the validator around the singular `subroutine` field; the next consult-issue pass should re-evaluate the validator design under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
