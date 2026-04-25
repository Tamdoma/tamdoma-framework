# 03 Runtime Validation

## Inherited Intent Snapshot

**Requested change:** Make skill/subroutine targeting enforceable in blueprints, handoffs, and hooks without breaking Direct Mode whole-skill invocation.

**Execution outcome sought:** When an external controller names a subroutine, the framework verifies it exists and matches the selected skill/phase. When no subroutine is named, valid whole-skill invocation still works.

**Why this implementation matters now:** The skill-shape migration depends on external control. A blueprint or handoff that says `skill + subroutine` must be checked before spawn, or hidden routing mistakes remain possible.

**Constraints and exclusions:** Do not require subroutines everywhere. Do not migrate skill content here. Do not add complex subroutine sequencing.

**Complexity posture:** Add narrow validation around explicit fields that already exist or are being formalized.

**Execution trigger:** Execute after `01-skill-shape-contract` and preferably after `02-meta-skill-enforcement`.

## Scope

- Blueprint phase schema and docs for exact subroutine target.
- Handoff schema validation for skill/subroutine existence.
- Phase-to-handoff alignment validation in Blueprint Mode.
- Direct Mode permissiveness for whole-skill invocation.
- Tests for valid, missing, mismatched, and Direct Mode cases.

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

- If a handoff has `subroutine`, validate format `partition/name`.
- If a handoff has `subroutine`, validate `.claude/skills/<skill>/subroutines/<partition>/<name>.md` exists.
- In Blueprint Mode, if the active phase declares a singular execution `subroutine`, handoff must match it.
- In Blueprint Mode, if the active phase does not declare a subroutine, handoff may omit it.
- In Direct Mode, handoff may omit subroutine.
- In Direct Mode, if handoff includes subroutine, validate existence.
- Existing `subroutines` allowlist/catalog behavior must be clarified or preserved without becoming execution order.

## Ordered Execution Plan

1. Inspect current blueprint phase parsing and schema support for `subroutines`.
2. Decide exact field name for singular target, likely `subroutine`.
3. Update blueprint schema to allow singular `subroutine` if absent today.
4. Update phase parser to read singular `subroutine`.
5. Update handoff validator to compare blueprint phase target with handoff target when available.
6. Add validation messages that distinguish:
   - missing subroutine file
   - invalid subroutine format
   - phase/handoff mismatch
   - valid whole-skill invocation
7. Add tests for Blueprint Mode exact target.
8. Add tests for Blueprint Mode whole-skill phase.
9. Add tests for Direct Mode whole-skill invocation.
10. Add tests for Direct Mode valid subroutine invocation.
11. Update docs and examples.

## Regression Checklist

- [ ] Existing handoffs without subroutine still pass when valid.
- [ ] Existing Direct Mode workflows are not forced into subroutines.
- [ ] Blueprint phases with only `skill` still work.
- [ ] Invalid subroutine format blocks.
- [ ] Missing subroutine file blocks.
- [ ] Blueprint phase/handoff target mismatch blocks.
- [ ] Catalog `subroutines` is not mistaken for ordered execution.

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
