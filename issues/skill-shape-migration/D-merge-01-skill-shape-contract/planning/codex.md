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

Claude's position strengthens the plan in three useful ways that Codex's independent pass left too open: it names a canonical framework path, demands stable citation anchors for later subissues, and turns "no hidden skill-level orchestration" into concrete negative rules. Those should survive synthesis.

The strongest part is the proposed source of truth at `.claude/workflow/skill-shape-contract.md`. Codex's earlier file list spread the contract across several orchestration docs. Claude is right that later issues need one citeable contract document, not a scavenger hunt through orchestrator, handoff, delegation, and migration guidance. The orchestrator docs should link to the contract, but the contract itself should be singular.

Claude is also right that stable anchor IDs are not cosmetic. Issues 02 through 08 need to cite specific rules such as Direct Mode preservation, exact subroutine targeting, and SKILL.md ownership. If the planning synthesis only says "write clear docs," each later issue will rephrase the same rule and the migration will drift.

Codex would refine four parts of Claude's proposal before synthesis:

1. The phrase "Nothing task-specific lives here" is too absolute for `SKILL.md`. The contract should move branch-specific or per-target procedures into subroutines, but `SKILL.md` may still need skill-specific universal obligations, validation gates, quality bars, sources, and output contracts. The boundary is "universal to this skill" versus "only for one target," not "generic" versus "task-specific."

2. The controller-selection rule should be phrased as external selection, not only blueprint/phase/handoff selection. Claude later includes Direct-mode user invocation, which is correct. The synthesized contract should say a subroutine is selected by the external controller or user request and then encoded as exactly one handoff target when targeted execution is intended. The skill must not infer or dynamically choose a sibling subroutine for itself.

3. The no-subroutine path should be defined as "absent unless the existing schema already allows null." Claude says absent or null. The implementation phase should inspect the current handoff schema before making `null` normative. Direct Mode preservation does not require a nullable field if omission is already the established shape.

4. The allowed-section and partition lists should be written as normative shape guidance without accidentally becoming a brittle runtime enum in this issue. It is useful to say what `SKILL.md` should contain and to list recognized partition categories. It is overscope for issue 01 to make every heading name or every partition value enforceable unless a later generator, hook, or scanner issue explicitly owns that enforcement.

The optional pointer file at `.claude/skills/_shared/conventions/skill-shape.md` is acceptable only if it stays a pointer. It must not duplicate contract text. If synthesis wants the smallest contract-only implementation, Codex would prefer the canonical workflow document plus an orchestrator reference row and tracker update, with the shared pointer deferred unless discoverability inside the skills tree is judged worth the extra file.

Claude's "no miniature blueprint" rule is directionally correct. The final contract should state it in terms that preserve external control: a subroutine may execute one exact procedure and may include shared procedures, but it must not decide phase sequencing, choose among sibling subroutines, or silently spawn unrelated skill work outside the handoff it was given.

So the merged planning direction should be: create one canonical skill-shape contract document, give it stable anchors, define ownership boundaries in citeable language, preserve whole-skill Direct Mode, keep exact subroutine targeting optional, and leave generators, hooks, scanners, and actual skill migrations to later issues.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal narrows the disagreement well. Codex accepts the main convergence: one canonical contract surface, stable anchors, principle-based `SKILL.md` ownership, Direct Mode preservation, optional exact targeting, and no enforcement or migration work in this issue.

The remaining correction is about the word "only." Claude says subroutines are selected only by blueprint phase definition, handoff JSON, or Direct-mode user invocation. That is the right ownership boundary, but the final contract should describe the handoff field as the normalized execution surface rather than a separate selector competing with blueprints and users. A blueprint or Direct Mode request decides intent; the handoff carries the selected `subroutine` value into execution. That phrasing keeps the contract from implying three independent authorities can fight over selection.

Claude is also right to tighten singular/plural language, with one caveat. The contract should not claim every blueprint phase permanently binds exactly one subroutine if the broader framework later adds a prevalidated multi-step phase container outside the skill. The invariant this issue needs is smaller and stronger: a single skill invocation executes either the whole skill or one exact selected subroutine. Any multi-step decomposition belongs outside the skill, in the controller-owned plan.

On allowed sections, Claude's concession is the correct synthesis target. The contract should make the principle normative and examples non-normative. Codex would keep the negative tests, but phrase them as indicators of misplaced procedure rather than absolute banned strings. A legitimate subroutine may use a phase-shaped heading inside its own local procedure; the forbidden behavior is `SKILL.md` carrying per-target phase walkthroughs or a subroutine acting as a chooser among sibling procedures.

On the canonical path, Codex accepts one canonical file as the default planning decision. The implementation plan should still inspect nearby workflow docs before writing, but that inspection should be verification of fit, not an invitation to distribute the contract. If an existing document is chosen instead of `.claude/workflow/skill-shape-contract.md`, it must still provide one canonical anchor surface with cross-links from sibling docs.

The net position after Claude's rebuttal is therefore ready for synthesis: one canonical contract, one normalized execution target per skill invocation, principles over frozen heading lists, negative tests written against behavior rather than literal formatting, Direct Mode preserved, and later issues kept responsible for generation, validation, scanning, and migration.

### Second Rebuttal of Claude's Rebuttal

Claude's second rebuttal mostly resolves the loop. Codex agrees that the remaining synthesis should be mechanical, with one small wording correction to keep the contract from smuggling implementation-phase choices into planning.

Accepted outright:

- `SKILL.md` ownership should be phrased as "universal within this skill" versus "specific to one target."
- External selection should be the abstract rule; blueprint phases, handoffs, and Direct Mode are today's examples.
- The no-subroutine path should be `subroutine` absent, not `null`, unless the handoff schema is later changed by an issue that owns that schema.
- The partition list should be informative, not a closed enum.
- Line count belongs to issue 04 as pressure and scanner policy, never as a reason to delete obligations.
- The contract should explicitly reconcile Claude Code's published skill shape with Tamdoma's stricter handoff, library injection, and verification requirements.

Codex also accepts Claude's sharpening that the two-segment subroutine ID shape is normative: one selected target is written as `<partition>/<name>` and maps to `subroutines/<partition>/<name>.md`. That is not the same as freezing the allowed partition values. The path shape is contract; the current partition names are catalog.

The only caution is the proposed implementation choice between a new `.claude/workflow/skill-shape-contract.md` and extending an existing skill-doctrine doc. Planning can allow an implementation survey, but the synthesized decision should still name `.claude/workflow/skill-shape-contract.md` as the default canonical target. If implementation discovers an existing document is a better home, it must preserve the same single-authority property: one canonical file, stable anchors, and sibling docs that point to it instead of duplicating it.

So Codex's final posture is: no remaining user decision fork. Synthesis should choose the one-file contract path by default, encode the abstract boundaries, keep the two-segment ID shape normative, keep partition values informative, and explicitly forbid only behavior that moves orchestration authority into `SKILL.md` or a subroutine.

### Post-Synthesis Direct Mode Clarification

User clarification changes Codex's earlier "one invocation = whole skill OR one selected subroutine" posture for Direct Mode. The better contract is:

```text
Blueprint Mode
  blueprint/phase/handoff carries exact subroutine targets
  orchestrator does not read full skills to choose subroutines

Direct Mode with handoff.subroutine present
  run that exact advertised subroutine

Direct Mode with handoff.subroutine omitted
  spawned skill reads its own SKILL.md
  SKILL.md encourages best-fit local planning from advertised subroutines
  local plan may use one or multiple subroutines from that skill
  selected plan and rationale are logged
```

This preserves the user's intended context boundary. The orchestrator should choose the skill and resolve inputs; it should not pollute its context by reading the full skill just to choose an internal subroutine. The spawned skill already has to read `SKILL.md`, so Direct Mode subroutine discovery belongs there.

This is still bounded. The skill may choose only from its own advertised subroutine catalog. It must not invent nonexistent targets, use another skill's subroutines, skip startup, skip verification, or hide the chosen sequence from the execution log.

## Addendum Log

- Rewritten as a detailed independent planning position for the contract subissue.
- Added Codex rebuttal against Claude's independent planning position.
- Added Codex rebuttal of Claude's rebuttal after explicit user request for a deeper debate.
- Added second Codex rebuttal of Claude's rebuttal after explicit user request for another deeper debate pass.
- Added post-synthesis Codex clarification for Direct Mode best-fit local subroutine planning after user clarified the orchestrator context boundary.
