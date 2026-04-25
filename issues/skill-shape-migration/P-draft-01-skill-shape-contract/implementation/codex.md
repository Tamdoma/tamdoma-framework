# Position

Codex recommends keeping `01-skill-shape-contract` as a pure contract-definition issue. This issue should not change hook behavior, migrate skills, add scanners, or alter blueprint parsing. Its job is to define the vocabulary and ownership boundaries that every later issue must follow.

The most important implementation decision is to define `subroutine` as an externally selected execution target, not as an internal skill decision and not as a mandatory field. This preserves the external-control principle:

```text
Blueprint/orchestrator decides WHAT target to run.
Skill/subroutine owns HOW that target is executed.
```

The contract should explicitly support three valid invocation shapes:

```text
Direct broad:
  skill only

Direct targeted:
  skill + subroutine, selected by orchestrator when obvious

Blueprint specific phase:
  phase declares skill + subroutine, handoff must match
```

This issue should also clarify `subroutine` versus `subroutines`. The singular `subroutine` should mean the execution target. Any plural `subroutines` field should be described as a catalog or allowlist only, not a sequence and not a plan.

# Recommended Direction

Implement this by adding concise contract language to the runtime docs.

Primary edits:

- `.claude/workflow/orchestrator.md`
  - Add a short "Skill Shape Contract" section near the existing runtime contract.
  - State that `SKILL.md` contains universal rules, startup, dispatch, HALT, logging, and quality boundaries.
  - State that subroutines contain specific executable procedures.

- `.claude/workflow/orchestrator/invoke-contract.md`
  - Update the invoke flow to describe whole-skill invocation and skill-plus-subroutine invocation.
  - Keep Step 6 Task spawn shape unchanged.
  - Clarify that a handoff may carry `subroutine` when the external controller has selected a specific target.

- `.claude/workflow/orchestrator/handoff-schema.md`
  - Clarify top-level `subroutine` as the exact execution target.
  - Add examples for:
    - whole skill Direct Mode;
    - targeted Direct Mode;
    - Blueprint phase with exact subroutine.

- `.claude/workflow/orchestrator/delegation.md`
  - Add Direct Mode guidance: choose a subroutine only when the request maps cleanly to one; otherwise invoke the whole skill.

- `.claude/docs/framework-overview.md` and `.claude/docs/creating-components.md`
  - Add operator-facing wording that `SKILL.md` should not become a full manual.
  - Avoid telling ordinary users they must think about subroutines.

The contract text should include a small table:

| Surface | Owns | Does Not Own |
|---|---|---|
| Blueprint/orchestrator | sequencing, skill choice, optional target choice | procedure details |
| SKILL.md | universal rules, dispatcher, contracts | long task-specific procedure |
| Subroutine | exact procedure, inputs, outputs, verification | selecting itself as workflow step |

If this issue touches `.claude/skills/_template/SKILL.md`, keep it minimal. Full template changes belong to issue `02`.

# Risks

1. Making `subroutine` feel mandatory.

This would increase complexity and break the user's Direct Mode concern. The contract must say "optional exact target," not "required second routing layer."

2. Preserving hidden skill orchestration.

If docs say the skill can decide which major subroutine to run, the migration fails. Skills may dispatch to the requested target, but they should not secretly choose a workflow target that the blueprint or orchestrator did not select.

3. Confusing plural and singular fields.

The existing blueprint surface includes `subroutines` as a catalog/allowlist. This issue must prevent future contributors from treating it as ordered execution.

4. Writing too much documentation.

The contract should be compact. The more pages it spans, the easier it is for one page to drift.

# Simpler Alternative

Only update `invoke-contract.md`. This is cheap, but too weak because later work needs a shared boundary across docs, templates, blueprints, and validation. Codex recommends updating the core docs listed above and keeping the wording synchronized.

# Checklist

- [ ] Add a source-of-truth skill shape contract to `.claude/workflow/orchestrator.md`.
- [ ] Update `.claude/workflow/orchestrator/invoke-contract.md` for whole-skill and skill-plus-subroutine flows.
- [ ] Update `.claude/workflow/orchestrator/handoff-schema.md` to define top-level `subroutine`.
- [ ] Update `.claude/workflow/orchestrator/delegation.md` for Direct Mode target selection.
- [ ] Update `.claude/docs/framework-overview.md` only if needed to keep the overview honest.
- [ ] Update `.claude/docs/creating-components.md` only with high-level shape guidance.
- [ ] Add examples covering Direct broad, Direct targeted, Blueprint targeted, and Blueprint whole-skill.
- [ ] State that `subroutine` is optional.
- [ ] State that subroutines do not secretly sequence major phases.
- [ ] State that plural `subroutines` is not an execution plan.
- [ ] Run `rg -n "subroutine|subroutines" .claude/workflow .claude/docs` and review language for consistency.
- [ ] Run `bun run contracts:verify` if any schema-adjacent generated docs are touched.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer implementation position.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
