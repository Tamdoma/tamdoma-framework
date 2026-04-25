# Position

Codex's planning position is that runtime validation should enforce selected targets, not require targets everywhere.

That distinction is the whole issue.

The framework should accept these invocations:

```json
{ "skill": "dev-build-astro" }
```

when whole-skill or broad Direct Mode execution is intended.

It should also accept:

```json
{ "skill": "dev-build-astro", "subroutine": "targeted/apply-change" }
```

when exact targeted execution is intended and that subroutine exists.

It should reject:

```json
{ "skill": "dev-build-astro", "subroutine": "maybe/fix-stuff" }
```

when the selected target is not real, not in the right format, not part of the skill's advertised subroutine set, or conflicts with blueprint phase data.

This issue should not migrate skills, add the size scanner, or change the Task-based invocation envelope. It should make the contract from issue 01 enforceable at the validation boundary.

The current framework already has strong Task-lane assumptions: `orchestrator.md` says registered framework skills spawn through `Task`, `library-injection` runs on Task, and native Skill invocation is guarded. Runtime validation should fit that model. It should validate handoff/blueprint/subroutine target shape before or during Task spawn, without making native Skill invocation a new path.

# Recommended Direction

The implementation plan should target three validation surfaces:

1. Handoff validation.
2. Blueprint/phase validation.
3. Hook/runtime-adjacent tests that prove the behavior.

For handoffs, the schema should allow an optional singular `subroutine` field. When present, validation should require:

- string type;
- exact two-segment `partition/name` shape;
- kebab-case segments;
- skill exists;
- subroutine file exists at `.claude/skills/[skill]/subroutines/[partition]/[name].md`;
- selected subroutine does not conflict with active phase/blueprint metadata when that metadata exists.

When `subroutine` is absent, validation should preserve existing broad skill behavior. Missing subroutine should not be an error by itself.

For blueprints and phases, the plan should be careful with plural and singular fields:

```text
subroutines:
  catalog/allowlist/discovered valid targets for phase planning

subroutine:
  exact target selected for the phase execution
```

If the current blueprint schema only has plural `subroutines`, this issue should decide whether to add singular `subroutine` for execution targets or to keep exact target selection only in handoffs. My recommendation is to support singular `subroutine` where a phase is intentionally exact, because that gives the orchestrator a deterministic source for handoff generation.

The validation should not infer a target from a catalog. If a phase lists three possible `subroutines`, the runtime should not choose one by guessing. The handoff resolver or orchestrator must select one exact target when the work is narrow enough.

The hook tests should prove four cases:

```text
skill only                      -> valid
skill + existing subroutine      -> valid
skill + missing subroutine       -> invalid
blueprint exact target mismatch  -> invalid
```

The implementation should reuse existing registry and subroutine discovery helpers where available. If no helper exists, the smallest safe helper should do filesystem validation of the exact expected path. No semantic matching, fuzzy lookup, or fallback target selection should be added.

# Risks

The main risk is accidentally requiring subroutines in Direct Mode. That would increase user mental model and violate the agreed contract. The validator must treat absence of `subroutine` as valid unless a specific phase or skill explicitly requires targeted execution.

The second risk is guessing. If the validator or resolver sees a bad target and tries to find something close, it turns a deterministic contract into a hidden suggestion engine. Missing or invalid target should block.

The third risk is validating only syntax. A string like `targeted/apply-change` can be syntactically valid but not present on the skill. The check must reach the skill's subroutine files or registry metadata.

The fourth risk is confusing phase catalogs with execution targets. A plural `subroutines` list in a blueprint should not automatically mean "run all these" or "pick one." Runtime should care about the exact selected `subroutine`.

The fifth risk is broadening the issue into scanner or migration work. This issue should validate target correctness. It should not count SKILL.md lines or move procedures.

# Simpler Alternative

The simpler alternative is to add only a handoff-schema check for `subroutine` format and skip filesystem validation.

That is not enough. A correctly shaped but nonexistent target is still a broken invocation. The smallest acceptable implementation must validate both string format and actual subroutine existence.

If blueprint schema changes are too broad, the fallback is to validate singular `subroutine` only in handoffs now and leave blueprint exact-target fields to a follow-up. I do not prefer that, because blueprint phases are the natural source for handoff generation, but it is a possible scope reduction.

# Checklist

- [ ] Read the issue 01 contract before implementation.
- [ ] Identify the current handoff schema validation path.
- [ ] Add or confirm optional singular `subroutine` in handoff validation.
- [ ] Validate `subroutine` as exact `partition/name`.
- [ ] Enforce kebab-case for both path segments.
- [ ] Validate skill existence before subroutine existence.
- [ ] Validate subroutine file existence under the selected skill.
- [ ] Reject unknown selected subroutine targets.
- [ ] Preserve valid skill-only invocation.
- [ ] Preserve Direct Mode without mandatory subroutine choice.
- [ ] Decide whether blueprint phases get singular `subroutine`.
- [ ] Keep plural `subroutines` as catalog/allowlist language.
- [ ] Prevent runtime from deriving a selected target from plural catalogs.
- [ ] Add tests for skill-only valid handoff.
- [ ] Add tests for valid selected subroutine.
- [ ] Add tests for invalid subroutine format.
- [ ] Add tests for nonexistent subroutine path.
- [ ] Add tests for blueprint/handoff mismatch if phase metadata supports it.
- [ ] Do not add fuzzy matching.
- [ ] Do not migrate any skill.
- [ ] Do not implement the size scanner.
- [ ] Keep Task envelope behavior unchanged.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Pending peer planning position.

## Addendum Log

- Rewritten as a detailed independent planning position for the runtime validation subissue.
