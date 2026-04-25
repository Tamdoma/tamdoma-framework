# 01 Skill Shape Contract

## Inherited Intent Snapshot

**Requested change:** Define the framework-wide contract that `SKILL.md` files hold universal rules and dispatch, while subroutines hold specific procedures selected by blueprints or handoffs when appropriate.

**Execution outcome sought:** A clear source-of-truth contract that future issues can enforce without increasing user complexity or breaking Direct Mode.

**Why this implementation matters now:** All later migration and validation work depends on this boundary. If the contract is vague, meta-skills and hooks will encode different interpretations.

**Constraints and exclusions:** Do not migrate current skills in this issue. Do not require every invocation to name a subroutine. Do not turn subroutines into mini-blueprints.

**Complexity posture:** Prefer a small contract with strict definitions over broad new workflow concepts.

**Execution trigger:** Execute before meta-skill enforcement, runtime validation, scanner enforcement, or individual skill migrations.

## Scope

- Define the `SKILL.md` shape contract.
- Define the subroutine ownership contract.
- Define external-control boundaries for blueprint, orchestrator, skill, and subroutine.
- Define Direct Mode and Blueprint Mode behavior.
- Update docs and templates only enough to establish the contract.

## Non-Goals

- Do not change hook behavior yet.
- Do not add scanner enforcement yet.
- Do not rewrite existing oversized skills yet.
- Do not introduce conditional library loading here.

## Target Surfaces

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/orchestrator/delegation.md`
- `.claude/docs/creating-components.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/reference-index.md`
- `.claude/skills/_template/SKILL.md` only if a minimal contract note is needed before issue 02

## Contract To Encode

```text
SKILL.md owns:
  universal rules
  handoff startup contract
  logging contract
  HALT contract
  quality boundaries
  dispatcher/table of contents

Subroutine owns:
  specific procedure
  specific inputs and outputs
  context needs
  verification for that target

Blueprint/orchestrator owns:
  what work is selected
  sequencing
  skill selection
  optional subroutine selection
  input/output handoff construction
```

## Direct Mode Requirements

- Whole-skill invocation remains valid.
- Subroutine selection is optional.
- The orchestrator may select a subroutine only when the user request clearly maps to one.
- Custom `objective` and direct-mode paths remain authoritative.
- Missing or ambiguous subroutine selection must not block broad direct work.

## Blueprint Mode Requirements

- A phase may name a specific subroutine when the phase represents a specific target inside a larger skill.
- A phase may name only a skill when the whole skill is the natural unit.
- A blueprint phase must not list subroutines as an ordered hidden workflow unless future runtime contracts explicitly support that.
- Phase-selected subroutine must be carried into handoff as the exact execution target.

## Ordered Execution Plan

1. Add a short source-of-truth section to orchestrator docs explaining the external-control boundary.
2. Update invoke contract to describe whole-skill versus skill-plus-subroutine invocation.
3. Update handoff schema docs to clarify top-level `subroutine` as an execution target, not just a loose hint.
4. Update delegation docs so Direct Mode can still route broad tasks to whole skills.
5. Add Blueprint Mode guidance: specific phase means exact subroutine; broad phase means whole skill.
6. Update reference index for any new or changed docs.
7. Add examples for:
   - Direct targeted change: `dev-build-astro + targeted/apply-change`
   - Direct broad work: `dev-build-astro` without required subroutine
   - Blueprint subphase: `dev-build-astro + phases/page-assembly`
   - Blueprint whole phase: `arch-create-ia`

## Regression Checklist

- [ ] Direct Mode remains valid without `subroutine`.
- [ ] Existing handoff examples remain valid unless intentionally updated.
- [ ] Docs do not imply users must choose subroutines.
- [ ] Docs do not tell skills to self-select major workflow targets.
- [ ] Docs do not make subroutines sequence other major phases.

## Verification

- [ ] Run `rg -n "subroutine" .claude/workflow .claude/docs` and inspect updated language for consistency.
- [ ] Run `bun run hooks:verify` if any validation-facing docs or tests are touched.
- [ ] Run `bun run contracts:verify` if schema-adjacent docs or generated contracts are touched.

## Done Means

The framework has one written contract for skill shape and external control that later issues can enforce mechanically.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Created as the foundational contract issue for the skill-shape migration.
