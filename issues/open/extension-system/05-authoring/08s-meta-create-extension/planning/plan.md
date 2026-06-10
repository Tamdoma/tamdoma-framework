# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `05-authoring`
Issue root: `issues/open/extension-system/05-authoring/08s-meta-create-extension/`
Execution mode: sequential (single-leaf authoring phase)
Dependency barrier: `04-integration` merged so the proven fixture is the acceptance target.

## User Intent Snapshot

Requested change: Build the `meta-create-extension` authoring skill that authors the extension definition itself - the inserted phase list referencing existing skills plus the contribution map - with skill sufficiency analysis routing every skill-side gap to the meta skill that owns it.

Outcome sought: An operator with an extension intent ("clients keep asking for a CMS option") runs one skill that plans the phase list, checks that every referenced skill and every contributed consumer-skill subroutine actually exists, halts with a routed sufficiency report when something is missing ("run meta-create-skill for dev-build-wordpress first"), and scaffolds a schema-valid definition that passes all four verify gates without hand-editing.

Why this matters now: Hand-authoring an extension requires manually coordinating the registry definition, skill availability, consumer-skill subroutines, and Phase Contracts rows with nothing checking sufficiency. The operator named this coordination pain explicitly during the grill; with the mechanism proven (wave 04), automating authorship is the series' final deliverable.

Constraints and exclusions: This skill never authors skills - extensions are inserted phases that USE skills as building blocks (operator clarification, 2026-06-10); skill creation belongs to `meta-create-skill`, and consumer-skill subroutine changes land only through `meta-update-skill-subroutines` with its blocking Phase Contracts impact gate. No runtime mutation of skills at attach time. No changes to the runtime mechanism.

Decision trigger: Operator-locked decision 10 made this skill the final series leaf; the operator's mid-materialization clarification fixed its semantics (definition-authoring only, missing skills route to meta-create-skill). The integration barrier has lifted, so the fixture exists as the acceptance target.

## Observed Symptom

Authoring an extension by hand requires manually coordinating the registry definition, skill availability, consumer-skill subroutines, and Phase Contracts rows with nothing checking sufficiency or suggesting what goes where. The framework already solved this coordination problem at blueprint scale (`meta-create-blueprint`'s skill sufficiency analysis) but not at extension scale.

## Expected Behavior

The skill takes an extension intent and:

- plans the inserted phase list (referencing existing skills only) and the contribution map (referencing existing consumer-skill subroutines only),
- runs skill sufficiency analysis over the planned phases the way `meta-create-blueprint` already does for blueprints,
- routes missing skills to `meta-create-skill` and missing consumer-skill integration subroutines to `meta-update-skill-subroutines`, halting with a routed sufficiency report rather than proceeding or improvising,
- scaffolds a schema-valid definition referencing only existing skills, complete enough to pass all four verify gates unedited.

## Scope Of The Leaf

- New `.claude/skills/meta-create-extension/` following the established meta-skill shape conventions.
- Composition with the existing `meta-create-skill` and `meta-update-skill-subroutines` skills - routing and reporting, never inlining their work.
- The acceptance run: regenerating a definition equivalent to the proven fixture extension that passes verify without hand-editing.
- No changes to the runtime mechanism (waves 01-03) and no skill authoring inside this skill.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill and the mid-materialization clarification (binding, not re-litigable in leaf planning):

- Decision 10: `meta-create-extension` composes with the existing `meta-update-skill-subroutines`; it is the final series leaf.
- Operator clarification (2026-06-10): extensions are inserted phases that use skills as building blocks; this skill authors the extension definition itself and never authors skills (`meta-create-skill` owns that); when a phase's skill does not exist the skill halts with a routed sufficiency report.
- Decision 5: skill-owned, extension-referenced subroutines; consumer-skill edits land only through `meta-update-skill-subroutines` and its blocking Phase Contracts impact gate; no runtime mutation of skills.
- Decision 11: authored output uses "extension" vocabulary exclusively.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the definition format and schema the scaffold must satisfy.
- Consumes from `05p-walk-composition`: the contribution validity rules - the authoring skill must propose only contributions the runtime would accept, or the authoring tool and the runtime disagree about what a valid extension is.
- Consumes from `06s-verify-gates`: the four checks as the unedited-output acceptance bar.
- Consumes from `07s-fixture-extension`: the proven fixture as the regeneration acceptance target.
- Provides to nothing downstream: this is the series' terminal leaf.

## Recommended Direction

Mirror meta-create-blueprint's skill sufficiency analysis at extension scale - extensions are inserted phases that use skills as building blocks, so the authoring skill creates definitions and delegates every skill-side gap to the existing meta skills.

## Open Questions For Planning

Consultants must resolve these in their positions; they are deliberately unsettled in this brief:

1. Composition seam: how does this skill drive `meta-update-skill-subroutines` for missing consumer-skill subroutines - the same way `meta-create-blueprint` composes with other meta skills today, or a documented handoff the operator executes? The existing composition pattern must be confirmed against the live skill, not assumed.
2. Sufficiency-report shape: what the routed report contains (which skill is missing, which meta skill to run, which subroutine gap maps to which consumer skill) and where the halt leaves the in-progress definition.
3. Contribution suggestion: how the skill proposes which downstream skills need which integration subroutines during extension creation (the operator asked for a suggestion mechanism during the grill) - and how it does that read-only against target blueprints.
4. Phase Contracts authorship: how the scaffold produces the extension's Phase Contracts rows so check (c) passes unedited.
5. Whether a hand-authoring guide remains a deliverable alongside the skill (the format docs from 01p may already carry it; avoid duplication).

## Acceptance Criteria

- [ ] `.claude/skills/meta-create-extension/` exists following the meta-skill shape conventions.
- [ ] Sufficiency pass covers both planned phases (skill existence) and contributions (consumer-skill subroutine existence on disk).
- [ ] Missing skill: the skill halts with a routed report naming `meta-create-skill` and the missing skill; it never scaffolds placeholder skills.
- [ ] Missing consumer subroutine: routed through `meta-update-skill-subroutines` with its Phase Contracts impact gate intact; this skill never edits a consumer skill directly.
- [ ] Clean-sufficiency output is schema-valid and passes all four verify gates without hand-editing.
- [ ] Acceptance run: the skill regenerates a definition equivalent to the proven fixture extension.
- [ ] The skill performs no runtime mutation of any skill and no change to the waves 01-03 mechanism.

## Constraints And Exclusions

Depends on every prior wave, never authors skills itself (meta-create-skill owns that), performs no runtime mutation of skills at attach time, and uses the fixture extension as the acceptance target. Suggestion output is advisory routing, never automatic creation - the operator stays the decision-maker on every skill-side artifact.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
