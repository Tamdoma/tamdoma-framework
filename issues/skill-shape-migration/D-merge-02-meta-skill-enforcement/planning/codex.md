# Position

Codex's planning position is that meta-skill enforcement is the "stop making the problem worse" issue. Before migrating the current large skills, the framework must stop generating new oversized or old-shape skills.

This issue should update generation-time behavior, not runtime behavior. The target is every framework surface that creates or updates skill-shaped artifacts:

- `meta-create-skill`
- `meta-update-skill-subroutines`
- `meta-create-blueprint`
- `_template/SKILL.md`
- meta-skill kit templates and examples
- shared boilerplate that new skills copy
- any generation checklist that still treats huge `SKILL.md` bodies as normal

The meta-skills should encode the contract from issue 01:

```text
create a skill
  -> SKILL.md gets universal rules + dispatcher + navigation
  -> specific procedures go into subroutines when the work has distinct targets
  -> Direct Mode remains supported for broad/default execution

add a subroutine
  -> subroutine file gets exact procedure + inputs + outputs + HALT + verification
  -> SKILL.md table/dispatcher is updated
  -> Direct Mode can discover it from the advertised catalog when the handoff omits subroutine

create a blueprint
  -> phases select skill + optional exact subroutine
  -> blueprint does not stuff custom execution procedure into the skill
```

This should not force every new skill to have subroutines. A small single-purpose skill can still be a skill-only artifact. The enforcement should be shape-aware, not subroutine-maximalist.

The main planning principle is that generated artifacts should default to the new mental model without adding a new user mental model or polluting orchestrator context. The user should still ask for a skill, subroutine, or blueprint. The meta-skills should handle placement and structure behind the scenes. In Direct Mode, generated `SKILL.md` files should actively encourage the LLM to inspect the advertised subroutine catalog and choose the best-fitting subroutine or ordered subroutine set when `handoff.subroutine` is omitted. The orchestrator should not have to read full skill bodies to make that Direct Mode choice.

# Recommended Direction

The implementation plan should start by updating `meta-create-skill`. It is the highest-leverage generator because it creates the initial shape.

`meta-create-skill` should change its decision tree from "put the process in SKILL.md unless unit execution is needed" to:

```text
Is this a small single-purpose skill?
  yes -> SKILL.md may contain the full universal procedure if it remains compact
  no  -> SKILL.md gets universal rules and dispatcher; target procedures become subroutines

Does the skill have repeated units, branches, phases, or target-specific procedures?
  yes -> create subroutines and route them through a table
  no  -> keep whole-skill Direct Mode
```

The generated `SKILL.md` should include:

- semantic frontmatter
- required inputs and variants
- startup/handoff validation
- Direct Mode behavior
- universal rules
- subroutine table when present, including ID, purpose, use-when, key inputs/outputs when helpful, and multi-subroutine suitability
- Direct Mode Local Planning instructions that encourage best-fit advertised subroutine selection
- dispatcher instructions
- final log/output contract
- references to supporting files

It should not include:

- long reference manuals
- every target-specific step
- duplicated template prose
- branch-specific instructions that belong in `subroutines/`

`meta-update-skill-subroutines` should become the canonical way to add exact targets. Its spec should require:

- `subroutine_id`
- target skill path/name
- purpose
- required inputs
- outputs written
- HALT conditions
- verification
- whether Direct Mode or whole-skill behavior changes
- required updates to the SKILL.md table and input variants
- purpose/use-when text good enough for Direct Mode local planning
- whether the subroutine can participate in multi-subroutine Direct Mode plans
- context/library binding if the framework has context-loading metadata active

This subissue should not implement the full context-loading issue, but it should avoid blocking it. If the repo already has `context_loading` support, the meta-skill templates should preserve that field and require explicit bindings where applicable.

`meta-create-blueprint` should be updated to generate phase plans that can select a precise target without forcing one. The blueprint guidance should say:

```text
phase has broad work
  -> skill: name
  -> omit subroutine

phase has exact target
  -> skill: name
  -> subroutine: partition/name
```

If the blueprint lists `subroutines`, it should be clear whether that is a catalog of available targets or the exact selected target. The selected target should be singular when execution is intended.

Blueprint generation must not rely on Direct Mode local planning. Blueprint Mode should stay explicit: if a phase needs a subroutine, the blueprint phase should name the exact singular `subroutine`; if it is broad, it should omit the field intentionally.

That split is the context-saving reason for the structure: Blueprint Mode keeps subroutine selection in the blueprint/phase artifact, while Direct Mode lets the spawned skill use its own `SKILL.md` catalog after the orchestrator has chosen the skill.

The template update should remove stale examples that duplicate `default_load: true`, encourage huge SKILL bodies, or treat libraries and subroutines as optional afterthoughts. Templates should show the new shape once, clearly.

# Risks

The main risk is making generators too rigid. If `meta-create-skill` forces subroutines for every skill, the framework becomes harder to use. The generator should support both compact whole-skill artifacts and partitioned skills.

The Direct Mode-specific risk is under-documenting the subroutine catalog. If generated `SKILL.md` tables only list paths, the LLM cannot choose the best subroutine intelligently when `handoff.subroutine` is omitted. The table needs concise purpose/use-when descriptions without pulling procedure bodies back into `SKILL.md`.

The second risk is leaving one generator behind. Updating `meta-create-skill` but not `meta-update-skill-subroutines` means future edits can still degrade the shape. Updating both but not `meta-create-blueprint` means blueprint phases may target ambiguous internals.

The third risk is creating duplicate rules across templates. If the same contract is copied into five places, it will drift. The implementation should prefer shared boilerplate or short references where the repo already has that pattern.

The fourth risk is mixing this with current skill migrations. This issue should not slim `dev-build-astro` or `meta-create-skill` as a migrated skill. It updates the generator behavior of `meta-create-skill`; the later migration issue can slim its own large body.

The fifth risk is under-specifying verification. Generated artifacts must be testable by the scanner and runtime validation issues. The meta-skill checklists should tell the generator to run or satisfy those checks, not just produce nice-looking files.

# Simpler Alternative

The simpler alternative is to update only `_template/SKILL.md` and trust future skill creation to follow it.

That is not enough because the meta-skills contain their own examples, decision trees, and checklists. If those remain old-shape, they will override or muddle the template.

The smallest acceptable implementation is to update `meta-create-skill`, `meta-update-skill-subroutines`, `meta-create-blueprint`, and `_template/SKILL.md` in one pass, with minimal edits to shared boilerplate only where needed.

# Checklist

- [ ] Read the finalized contract from issue 01 before implementation.
- [ ] Update `meta-create-skill` creation decision tree.
- [ ] Preserve compact whole-skill generation for simple skills.
- [ ] Add partitioned-skill generation for multi-target or large workflows.
- [ ] Ensure generated `SKILL.md` contains universal rules, startup, dispatcher, and navigation.
- [ ] Ensure partitioned generated `SKILL.md` files include a subroutine catalog with purpose/use-when detail.
- [ ] Ensure the generated catalog can record multi-subroutine suitability when relevant.
- [ ] Ensure partitioned generated `SKILL.md` files instruct Direct Mode workers to choose the best helpful advertised subroutine(s) when `handoff.subroutine` is omitted.
- [ ] Ensure generated target-specific procedures go into `subroutines/`.
- [ ] Remove or fix examples that duplicate `default_load: true`.
- [ ] Remove language that implies every crucial detail belongs inline in `SKILL.md`.
- [ ] Update `_template/SKILL.md` to show the agreed shape.
- [ ] Update `meta-update-skill-subroutines` spec requirements.
- [ ] Require subroutine files to include inputs, outputs, HALT conditions, and verification.
- [ ] Require SKILL.md table/dispatcher updates when subroutines are added.
- [ ] Require SKILL.md catalog updates with enough routing detail for Direct Mode local planning.
- [ ] Preserve Direct Mode behavior when adding subroutines.
- [ ] Update `meta-create-blueprint` to distinguish catalogs from selected targets.
- [ ] Use singular `subroutine` for exact phase target selection.
- [ ] Use plural `subroutines` only for available target lists.
- [ ] Avoid touching existing skill migrations in this issue.
- [ ] Add verification expectations for generated artifacts.
- [ ] Keep edits DRY by referencing shared boilerplate where possible.
- [ ] Confirm later scanner/runtime issues can validate the generated shape.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Claude's position is materially stronger than the original Codex position on the post-issue-01 dispatch shape. Codex should adopt Claude's correction that generated artifacts must use `handoff.subroutines` as an optional ordered array, not the older singular `handoff.subroutine` framing. That correction affects `meta-create-skill`, `meta-create-blueprint`, `_template/SKILL.md`, and the blueprint template examples. Codex's earlier "singular selected target" guidance should be replaced in synthesis with the contract rule:

```text
subroutines omitted or empty -> delegated local planning by SKILL.md
subroutines non-empty array  -> exact mandatory ordered execution
```

Codex also agrees with Claude that the generated `SKILL.md` catalog needs more than a path list. The catalog must carry enough routing semantics for Direct Mode to choose a whole-skill path, one advertised subroutine, or an ordered set of advertised subroutines without reading every subroutine body first. The required catalog shape should include exact id, purpose, concrete use-when trigger, and multi-subroutine suitability. Optional key inputs and outputs are appropriate when they materially affect routing.

The main place Codex would tighten Claude's plan is the proposed new shared anchors. A shared `#dispatch-contract` and `#subroutines-catalog` can reduce drift, but they also risk creating a second canonical contract beside `/.claude/workflow/skill-shape-contract.md`. The synthesis should allow shared anchors only if they are explicitly framed as template includes that cite the workflow contract as canonical and contain no independent policy. If the implementation finds that adding anchors forces a broad rewrite of `_shared/common-boilerplate.md`, the safer minimum is to reference the workflow contract directly from templates and meta-skill checklists.

Codex partially disagrees with treating `_template/SKILL.md` size trimming as part of this issue. Removing stale dispatcher snippets and replacing old catalog scaffolding is in scope because it directly enforces the new shape. General template slimming is not. Issue 04 owns scanner thresholds, and issues 05-08 own migration residue. The implementation plan should phrase template-size work as "remove only obsolete scaffold made redundant by the new contract" rather than "keep the template under a reasonable size envelope."

Codex agrees with Claude's boundary around runtime and scanner work. This issue should not rename the meta-skills' own optional input manifests, change hook enforcement, add schema validation, or migrate existing oversized skills. It should update generated examples, generator instructions, templates, and validation checklists so new artifacts stop being born in the old shape.

Codex also agrees that `meta-update-skill-subroutines` must be in scope. Codex's independent position already identified it as a high-risk generator, but Claude's version is more execution-grade: updating the spec template, updater table writer, required catalog columns, ordering rule, and rejection behavior for missing `use_when` or `multi_fit` should be carried into synthesis. That is the smallest way to prevent later subroutine additions from degrading a skill that was originally generated correctly.

For `meta-create-blueprint`, Codex accepts Claude's plural-array correction and would merge it with Codex's earlier intent split: blueprint phases should be explicit when they hard-pin subroutines and intentionally delegated when they do not. The generated blueprint should prefer omission for delegated phases, because omission is clearer to authors, while still acknowledging the contract treats omission and an empty array as delegated local planning.

The synthesis should therefore prefer a merged plan:

- adopt Claude's exact plural `subroutines` field shape and concrete file surface list;
- preserve Codex's shape-aware principle that simple whole-skill artifacts remain valid;
- include `meta-create-skill`, `meta-update-skill-subroutines`, `meta-create-blueprint`, `_template/SKILL.md`, meta-skill kit templates, and global blueprint templates;
- keep shared anchors conditional on being contract references, not a parallel source of truth;
- exclude runtime hooks, scanner thresholds, existing skill migrations, and broad template slimming;
- make verification inspect the generated shape, catalog fields, Direct Mode local-planning instructions, blueprint omit-vs-non-empty behavior, and tracker row freshness.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal mostly closes the real forks rather than opening new ones. Codex accepts Claude's correction that the planning synthesis must not preserve any singular `subroutine` field language from Codex's independent position. The correct generated shape is plural `subroutines` everywhere dispatch targets are encoded, with a length-1 array for one exact target and omission for delegated local planning.

Codex also accepts Claude's correction that Blueprint Mode may delegate to SKILL.md local planning. The better distinction is not "Blueprint Mode must always be explicit"; it is "a blueprint phase must make its dispatch choice unambiguous." A phase with selected mandatory targets uses a non-empty ordered `subroutines:` array. A delegated phase omits the key in generated frontmatter. Generated prose can explain that the contract treats omission and an empty array as delegated, but the generator should emit omission because it is the clearer authoring shape.

The one point Codex would still narrow is Claude's fallback requirement that, if shared anchors are not used, the partitioned template must carry the dispatch contract verbatim. Verbatim duplication is itself a drift risk. The implementation plan should prefer one of two low-drift forms:

- shared anchors in `_shared/common-boilerplate.md` that cite `/.claude/workflow/skill-shape-contract.md` as canonical; or
- short direct references from templates and generator checklists to the canonical workflow contract anchors, plus only the minimal local examples needed to make generated artifacts usable.

Codex agrees that a generated artifact must be mechanically inspectable, but synthesis should avoid over-specifying one markdown serialization unless the downstream scanner actually requires it. The acceptance contract should require stable `## Subroutines` and `## Dispatch` sections, required catalog fields, exact `subroutines` array behavior, and enough structure for issue 03 and issue 04 to validate. It should not prematurely require a "fenced markdown table" if a normal markdown table is what the templates already use.

The remaining disagreement is therefore small: Claude wants shared anchors as the preferred route with inline restatement as fallback; Codex wants shared anchors or direct canonical references, but no new free-standing duplicate contract. Synthesis can resolve this as: add shared anchors only if they remain citation-bound helper text; otherwise reference the workflow contract directly. In both cases, generated examples and validation checklists must use the plural-array contract and must preserve shape-aware whole-skill generation.

## Addendum Log

- Rewritten as a detailed independent planning position for the meta-skill enforcement subissue.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. Generation must make the `SKILL.md` catalog useful for choosing one or multiple advertised subroutines when the handoff omits `subroutine`.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). Non-empty = mandatory exact ordered execution, where subroutines are mandatory because the source (Blueprint phase first spawn or Direct Mode handoff) listed them. Omitted/empty = delegated to SKILL.md (local plan or whole-skill) — the same rule for Direct Mode, Blueprint phases that omit subroutines, and follow-up orchestrator dispatches inside an active phase. The position above was authored against `handoff.subroutine` (singular) and uses "use singular `subroutine` for exact phase target selection" framing. The next consult-issue pass should re-evaluate generator deliverables (`meta-create-skill`, `meta-update-skill-subroutines`, `meta-create-blueprint`, `_template/SKILL.md`, blueprint quickref) against plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
- 2026-04-26: Added Codex rebuttal to Claude's planning position. Rebuttal accepts the plural `handoff.subroutines` correction, narrows shared-anchor and template-slimming scope, and recommends a merged synthesis path.
- 2026-04-26: Added explicit rebuttal-of-rebuttal after Claude's rebuttal. Codex accepts Claude's plural-field and Blueprint delegation corrections while narrowing the fallback away from verbatim duplicate contracts.
