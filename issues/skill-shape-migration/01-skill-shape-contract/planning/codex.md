# Position

Codex's planning position is that the skill-shape contract must be defined before any enforcement or migration work. This issue should answer one durable question: who owns what in the new skill shape?

The answer should be:

```text
External controller
  decides what should happen
  chooses skill + optional exact subroutine
  writes handoff / blueprint phase / direct objective

SKILL.md
  contains universal rules for that skill
  validates startup and handoff shape
  dispatches to an exact subroutine when one is selected
  points to supporting files instead of carrying every procedure inline

subroutine file
  contains the exact procedure for one target
  states its required inputs, outputs, halt conditions, and verification
  does not decide project sequencing
```

This preserves external control. The skill does not decide the project plan. The blueprint, phase, handoff, or Direct Mode request still decides what is being asked. The skill only owns its internal expertise: how to perform the selected work once invoked.

The contract also needs to preserve Direct Mode. Direct Mode should not require users to know subroutine IDs. If the user asks broadly, the orchestrator can invoke the skill without `subroutine` and the skill runs the whole-skill/default path. If the user asks narrowly and the target is known, the orchestrator can include an exact `subroutine`.

The key distinction is:

```text
skill only
  broad work, simple skill, or Direct Mode default

skill + subroutine
  narrow work where the exact internal target is known

subroutines catalog
  list of available targets, not an execution sequence
```

This issue should be contract-only. It should update the framework vocabulary and source-of-truth docs, but it should not add scanners, hook enforcement, or skill migrations. Those later issues need this one to be stable first.

# Recommended Direction

The implementation plan should update the docs that define orchestration boundaries. The exact file list should be confirmed during implementation, but the planning target should include:

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/orchestrator/delegation.md`
- `.claude/workflow/orchestrator/craftsmanship.md`
- `.claude/workflow/guides/skill-partitioning-migration.md`
- shared boilerplate that describes subroutine execution contracts

The contract should define the new shape in precise terms:

```text
SKILL.md contains:
  frontmatter
  semantic description
  universal skill rules
  startup and validation gates
  Direct Mode behavior
  dispatcher table
  links to subroutines and supporting files
  final verification/logging contract

SKILL.md does not contain:
  every branch-specific procedure
  long reference manuals
  per-target step-by-step implementation
  blueprint phase sequencing

subroutine contains:
  one target's procedure
  target-specific inputs
  target-specific outputs
  HALT conditions
  verification checklist

external controller contains:
  project objective
  phase sequencing
  selected skill
  selected subroutine when exact
  handoff inputs and output paths
```

The contract should also explicitly reconcile this framework with Claude Code's official skill guidance. Claude Code documentation presents `SKILL.md` as the required overview/navigation file for a skill and recommends moving detailed reference material to supporting files while keeping `SKILL.md` under 500 lines. Tamdoma should adopt that shape without losing its own Task-based envelope, handoff validation, library injection, and log verification requirements.

The docs should avoid saying "always use a subroutine." That would increase complexity and break Direct Mode. The better wording is:

```text
Use a subroutine when the work target is specific and the skill advertises an exact target.
Omit subroutine when the request is broad, simple, or the whole skill is the correct unit.
```

The contract should also clarify plural versus singular language:

- `subroutines` means an available catalog, allowlist, or discovered set.
- `subroutine` means the one exact target selected for execution.

That distinction matters because blueprints may list several valid subroutines for a phase, but a handoff should execute one selected target when targeted work is intended.

# Risks

The main risk is writing a contract that sounds good but cannot be enforced. The contract must be simple enough for issue 02 to generate, issue 03 to validate, issue 04 to scan, and issues 05 through 08 to apply.

The second risk is violating external control. If subroutines start choosing phases or deciding project-level sequencing, the skill becomes a hidden orchestrator. The contract must keep sequencing outside the skill.

The third risk is overcorrecting into mandatory subroutines. That would make simple Direct Mode work worse. A user should not need to know whether `design-create-mockup` has `subroutines/render/html.md` before asking for a mockup.

The fourth risk is treating the official 500-line guidance as a hard functional requirement. It should be a scanner threshold and design pressure, not a reason to delete obligations. A 533-line skill with preserved behavior is better than a 300-line skill that lost verification gates.

The fifth risk is contradictory terminology. The contract must use `SKILL.md`, `subroutine`, `subroutines`, `handoff`, `phase`, and `Direct Mode` consistently, or later validation will encode confusion.

# Simpler Alternative

The simpler alternative is to add one short paragraph to the README saying "`SKILL.md` should be slim and use subroutines."

That is not enough. The migration spans runtime validation, generators, scanners, and existing skills. The contract has to define ownership boundaries with enough precision that later issues can enforce them.

The smallest acceptable version is a dedicated contract section in the existing orchestration docs plus one migration guide update. It does not need a brand-new doctrine document if the existing docs can carry the contract cleanly.

# Checklist

- [ ] Define `SKILL.md` ownership in framework docs.
- [ ] Define subroutine ownership in framework docs.
- [ ] Define external controller ownership in framework docs.
- [ ] Preserve Direct Mode as valid skill-only invocation.
- [ ] Define when `subroutine` should be present.
- [ ] Define when `subroutine` should be omitted.
- [ ] Define plural `subroutines` as catalog/allowlist, not execution.
- [ ] Define singular `subroutine` as exact selected execution target.
- [ ] State that subroutines do not own blueprint sequencing.
- [ ] State that handoffs own inputs, outputs, and objective.
- [ ] State that skills own expertise and verification for their domain.
- [ ] State that `SKILL.md` keeps universal obligations and dispatcher logic.
- [ ] State that branch-specific procedures move to subroutine files.
- [ ] Cite Claude Code skill guidance as shape motivation.
- [ ] Preserve Tamdoma's Task-based `context: fork` runtime contract.
- [ ] Avoid adding scanner behavior in this issue.
- [ ] Avoid adding hook validation in this issue.
- [ ] Avoid migrating any current skill in this issue.
- [ ] Produce language that issues 02 through 08 can cite directly.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Pending peer planning position.

## Addendum Log

- Rewritten as a detailed independent planning position for the contract subissue.
