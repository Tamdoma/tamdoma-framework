# Position

Codex recommends implementing narrow runtime validation for explicit subroutine targets only. This issue should make external control real without making subroutines mandatory.

The invariant should be:

```text
If a target is explicit, validate it.
If no target is explicit, preserve whole-skill behavior.
```

This aligns with the user's Direct Mode concern. Direct Mode can still route broad work to a whole skill. Blueprint Mode can lock a specific phase to a specific subroutine when the phase is narrow. The hook layer should only block when an explicit contract is violated: invalid format, missing file, skill mismatch, or blueprint phase mismatch.

# Recommended Direction

Implement validation in three layers.

1. Schema and parser layer

Target files:

- `.claude/schemas/blueprint.schema.yaml`
- `.claude/hooks/infrastructure/phase-actor.ts`
- any phase parsing helper used by `phase-sequence.ts`

Add singular optional `subroutine` to blueprint phase schema if absent. Keep `subroutines` as optional catalog if retained. The parser should expose both distinctly:

```ts
phase.subroutine      // exact execution target, optional
phase.subroutines     // catalog/allowlist, optional
```

Do not make `subroutine` required.

2. Handoff validation layer

Target file:

- `.claude/hooks/validation/validate-handoff-schema.ts`

The validator already has subroutine existence logic in some form. Tighten it to require:

- `subroutine` format is `partition/name`.
- `handoff.skill` exists.
- subroutine file exists at the resolved skill folder.
- invalid target produces a blocking error with the exact expected path.

Direct Mode behavior:

- missing `subroutine` is valid;
- present `subroutine` must validate.

3. Blueprint alignment layer

Target files:

- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`
- related phase-state helpers

When `handoff.mode === "blueprint"`:

- find the active blueprint phase;
- if that phase declares singular `subroutine`, require handoff `subroutine` to match exactly;
- if that phase does not declare singular `subroutine`, allow handoff to omit it;
- if handoff names a subroutine not declared by the phase, block unless the phase explicitly has an allowlist that includes it and the contract permits that behavior.

Codex prefers exact match for this issue. Allowlist execution can be added later if a real workflow needs it.

# Risks

1. Breaking Direct Mode.

Any validation path that requires `subroutine` for direct handoffs is wrong. Tests must prove omission is allowed in Direct Mode.

2. Breaking existing Blueprint phases.

Existing phases that name only `skill` must remain valid. The migration should add stronger behavior only when phase data is explicit.

3. Ambiguous `subroutines` array semantics.

Treating `subroutines` as execution order creates a second blueprint language. Avoid that. If retained, it is a catalog/allowlist.

4. Overreaching phase alignment.

The alignment check should run only in Blueprint Mode with a resolvable phase. If state is missing or direct mode is active, do not invent phase requirements.

5. Poor errors.

The orchestrator needs actionable block messages:

```text
Subroutine file not found for dev-build-astro: phases/page-assembly
Expected: .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md
```

# Simpler Alternative

Only validate file existence in handoff schema. This is useful and low risk, but incomplete: a handoff could run a valid subroutine that does not match the active blueprint phase. Codex recommends adding Blueprint alignment in the same issue because it is the actual external-control guarantee.

# Checklist

- [ ] Inspect current blueprint schema for `subroutines`.
- [ ] Add optional singular `subroutine` to `.claude/schemas/blueprint.schema.yaml`.
- [ ] Update phase parsing to expose singular target separately from plural catalog.
- [ ] Update handoff schema validation for exact `partition/name` format.
- [ ] Validate subroutine path exists under the handoff skill.
- [ ] Add Blueprint Mode alignment: phase `subroutine` must equal handoff `subroutine`.
- [ ] Preserve Blueprint phases with no subroutine.
- [ ] Preserve Direct Mode handoffs with no subroutine.
- [ ] Add test: Direct Mode whole skill passes.
- [ ] Add test: Direct Mode valid subroutine passes.
- [ ] Add test: Direct Mode missing subroutine file blocks.
- [ ] Add test: Blueprint exact match passes.
- [ ] Add test: Blueprint mismatch blocks.
- [ ] Add test: Blueprint phase with only skill passes.
- [ ] Add test: plural `subroutines` is not treated as ordered execution.
- [ ] Update handoff and invoke docs after behavior is implemented.
- [ ] Run targeted tests.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer implementation position.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). The position above adds optional singular `subroutine` to the blueprint schema and validates `partition/name` per scalar field; under plural-on-handoff, the schema grows the field to an ordered array, the validator does per-entry validation (each entry's shape, file existence, same-skill), and the Blueprint-Mode alignment check compares the handoff array to the phase array entry-by-entry in order. The "preserve plural `subroutines` as catalog only" framing is replaced: `subroutines` is the single field on every surface (blueprint phase, handoff JSON, SKILL.md catalog) — when non-empty it's mandatory exact ordered execution; when omitted/empty it's delegated to SKILL.md (mode-independent). The next consult-issue pass should re-evaluate the validator design under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
