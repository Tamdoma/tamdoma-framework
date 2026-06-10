# Extension System — Portable Seed Report

Converted from the grilled single-issue brief at `issues/open/add-fork-plugins/planning/plan.md` (issue created and grilled 2026-06-10, then re-materialized as this series seed at operator direction; the flat root is removed and this seed is its successor).

## User Intent Snapshot

Introduce the **extension system**: optional, registry-resident phase bundles ("extensions") that blueprints expose at declared **extension points**, selected by the operator up front at blueprint selection, inserted into the phase walk, and able to contribute explicit named inputs/subroutines to downstream phases. The originally proposed "fork system" collapses into this mechanism for v1 (insert-or-skip), with a declared seam for future divergent-branch choice. Example target scenario: a website blueprint offers "does the client need a CMS?"; on "yes," a wordpress-style extension's phases join the walk and `dev-build-astro` receives an `integrate-wordpress` subroutine through its normal handoff.

## Observed Symptom

Blueprints are strictly linear frontmatter phase arrays; optional client capabilities (CMS, etc.) require authoring combinatorial near-duplicate blueprints, and nothing can insert an optional phase bundle or notify downstream phases that it ran.

## Expected Behavior

A blueprint declares attach points by extension id; the operator answers up front at blueprint selection (with pre-attach-point add/remove); selected extension phases join the effective walk; explicit named contributions reach downstream phase handoffs; selections live in workspace state frontmatter; `framework:verify` blocks on broken extension wiring.

## Violated Intent

The framework promises blueprint-driven, operator-checkpointed delivery of varied client projects without parallel near-duplicate playbooks; the closed phases array breaks that for optional capabilities.

## Broken Systemic Contract

No artifact class can describe an optional phase bundle; `blueprint.schema.yaml` has no attach-point construct; workspace state cannot record capability selections; `contracts-verify.ts` assumes a statically knowable phase set.

## Operator-Locked Decisions (2026-06-10 grill)

1. One mechanism, seamed: v1 is insert-or-skip; divergent-branch choice is a documented future seam.
2. Registry residency mirroring browser packs; blueprints declare attach points by id; no self-injection, no auto-discovery.
3. Multi-phase bundles reuse the existing blueprint phase item shape (`scope:` siblings per `phase-decomposition-rules.md`); no new sub-phase concept.
4. Explicit named downstream contributions riding existing handoff `inputs:`/`subroutines:` lanes.
5. Skill-owned, extension-referenced integration subroutines; on-disk existence verified; no runtime mutation of skills.
6. Up-front selection; add/remove allowed strictly before the attach point; afterwards the unmodified mini-blueprint mechanism is the documented escape hatch.
7. Selections recorded in workspace state frontmatter via additive `state-workspace.schema.yaml` fields.
8. Four blocking `framework:verify` checks: attach-point id resolution, extension schema validity, Phase Contracts coverage for extension phases, downstream subroutine existence.
9. Mechanism proven by one hand-authored fixture extension; no production extension content.
10. `meta-create-extension` authoring skill (composing with existing `meta-update-skill-subroutines`) is the final series leaf.
11. Concept name: **extension** ("plugin" stays reserved for the CSS/JS plugin-class contract); no nesting in v1 but the format leaves room for it.

## Recommended Direction

Deliver as a five-wave series: contracts first (extension schema/registry, additive blueprint fields, additive state fields — mutually files-disjoint), then runtime (selection flow, walk composition), then blocking verification, then the integration fixture proof with docs sweep, then the authoring skill.

### Issue Series Breakdown

```yaml
series_slug: extension-system
phases:
  - phase_folder: 01-contracts
    parallelization_claim:
      files_disjoint: each leaf owns a different contract surface - new extension schema plus registry home, blueprint schema plus blueprint template, state schema plus state template
      runtime_independent: each contract validates standalone with no shared runtime behavior
      acceptance_independent: each leaf is accepted by its own schema or template validating with existing surfaces unchanged
    leaves:
      - leaf_slug: extension-schema
        leaf_file: 01p-extension-schema.md
        execution_mode: parallel
        summary: Define the extension definition contract - a new extension schema, the cross-blueprint extension registry home, and the manifest-plus-prose definition format extensions are authored in.
        scope: New extension schema under .claude/schemas/, the new registry folder home for extension definitions, and the definition format documentation; no orchestrator or skill changes.
        observed_symptom: The framework has no artifact class that can describe an optional phase bundle, so optional capabilities require authoring near-duplicate blueprints.
        expected_behavior: An extension is declarable once in a registry as ordered ordinary phase entries plus explicit named downstream contributions, schema-validated the way browser packs are.
        recommended_direction: Mirror the browser-pack registry shape (id-named folder, manifest plus prose doc) with phase entries reusing the blueprint phase item fields verbatim and a contributions block naming target phases, appended subroutines, and inputs, plus documented future-seam fields for divergent choice and nesting.
        acceptance_criteria: The schema validates a fixture-shaped example definition, registry id-resolution rules are documented, phase entries reuse existing blueprint phase fields, and the nesting and divergent-fork seams are documented in the format.
        constraints_and_exclusions: No runtime behavior, no orchestrator changes, no real extension content; the term plugin stays reserved for the existing CSS/JS plugin-class contract.
      - leaf_slug: blueprint-attach-fields
        leaf_file: 02p-blueprint-attach-fields.md
        execution_mode: parallel
        summary: Add additive blueprint frontmatter fields declaring extension points - where extensions may attach and which extension ids a blueprint allows.
        scope: Additive fields in .claude/schemas/blueprint.schema.yaml plus authoring guidance in .claude/workspaces/global/blueprints/_template.md; no existing blueprint edits.
        observed_symptom: Blueprints have no way to declare that an optional capability may attach after a given phase because the phases array is closed.
        expected_behavior: A blueprint declares attach points by extension id following the browser_packs additive-field precedent while every existing blueprint stays valid unchanged.
        recommended_direction: Additive optional fields binding blueprint-level allowed-extension declarations to named attach-point phase boundaries, never self-injection, with the exact field names settled in leaf planning.
        acceptance_criteria: The schema accepts blueprints with and without the new fields, all existing blueprints validate unchanged, and the template documents the authoring shape with one worked example.
        constraints_and_exclusions: No id-resolution enforcement here (the verification leaf owns it) and no orchestrator composition behavior.
      - leaf_slug: state-selection-fields
        leaf_file: 03p-state-selection-fields.md
        execution_mode: parallel
        summary: Add additive workspace state frontmatter fields recording selected extension ids and pre-attach add/remove changes.
        scope: Additive fields in .claude/schemas/state-workspace.schema.yaml plus the workspace state seed template; no orchestrator behavior.
        observed_symptom: Workspace runtime state cannot record which optional capabilities the operator selected, so a composed walk could not survive resume or crash recovery.
        expected_behavior: Selected extension ids and their add/remove history are durably recorded in workspace state frontmatter and readable by resume, status, and walk composition.
        recommended_direction: Additive schema fields mirroring how workflow_state and resume_state_path already extend the workspace state contract, plus the matching seed template update.
        acceptance_criteria: The schema accepts states with and without selections, the workspace state template seeds the empty shape, and recorded selections round-trip through parse and write.
        constraints_and_exclusions: No selection UX (the runtime wave owns it) and no composition logic.
  - phase_folder: 02-runtime
    parallelization_claim:
      files_disjoint: selection-flow owns the admin-select-blueprint skill surface while walk-composition owns orchestrator workflow runbook surfaces
      runtime_independent: selection writes state fields while composition is specified against given state fixtures with no shared mutable surface
      acceptance_independent: selection is accepted by state writes and boundary refusal behavior while composition is accepted by documented deterministic derivation
    dependency_barrier: all 01-contracts leaves merged so the extension, blueprint, and state contracts exist
    leaves:
      - leaf_slug: selection-flow
        leaf_file: 04p-selection-flow.md
        execution_mode: parallel
        summary: Teach blueprint selection to ask the extension questions up front and give the operator a pre-attach-point add/remove surface that writes state.
        scope: The admin-select-blueprint skill's up-front extension ask plus the add/remove admin surface, writing the state fields from the contracts wave.
        observed_symptom: Nothing asks the operator whether the client needs an offered optional capability, and no surface exists to change that answer before its phases run.
        expected_behavior: At blueprint selection the operator answers per offered extension, and before the walk reaches an attach point the operator can add or remove an allowed extension with state updating accordingly.
        recommended_direction: Extend admin-select-blueprint with the up-front ask over the blueprint's allowed extensions and resolve whether add/remove is a new admin skill or an extension of an existing admin surface against host conventions.
        acceptance_criteria: Selection writes the state fields, add/remove succeeds strictly before the attach point and refuses after it with a message naming the mini-blueprint escape hatch, and selections survive resume.
        constraints_and_exclusions: No retro-insertion, no removal after extension phases executed, and the mini-blueprint mechanism is referenced but unmodified.
      - leaf_slug: walk-composition
        leaf_file: 05p-walk-composition.md
        execution_mode: parallel
        summary: Define how the orchestrator composes the effective phase sequence from the blueprint plus selected extensions and detects the attach-point boundary.
        scope: Orchestrator workflow runbook surfaces under .claude/workflow/orchestrator/ covering the composition rule, boundary detection, and handoff contribution merge; no admin skill changes.
        observed_symptom: The orchestrator only walks the static frontmatter phases array, and nothing defines how selected extension phases join the walk or how their contributions reach later handoffs.
        expected_behavior: The effective sequence is deterministically derivable from blueprint plus state selections at any session boundary, and contributed subroutines and inputs merge into the named downstream phase's handoff.
        recommended_direction: Resolve materialize-at-selection versus derive-per-step against the resume and mini-blueprint precedents, and specify contribution merge order plus checkpoint semantics inside bundles.
        acceptance_criteria: The composition rule is documented with a worked yes/no selection example, attach-point boundary detection is defined for the add/remove gate, and the contribution merge produces a valid handoff per handoff-schema.
        constraints_and_exclusions: No hook or verify enforcement (the verification wave owns it) and no nesting or divergent-branch behavior.
  - phase_folder: 03-verification
    parallelization_claim:
      files_disjoint: sequential single-leaf verification phase
      runtime_independent: sequential single-leaf verification phase
      acceptance_independent: sequential single-leaf verification phase
    dependency_barrier: 02-runtime leaves merged so composition and selection semantics are fixed
    leaves:
      - leaf_slug: verify-gates
        leaf_file: 06s-verify-gates.md
        execution_mode: sequential
        summary: Add the four blocking framework-verify checks covering attach-point id resolution, extension schema validity, Phase Contracts coverage for extension phases, and downstream subroutine existence.
        scope: Verification scripts wired into bun run framework:verify (extending contracts-verify.ts or adding a sibling script) plus failure fixtures.
        observed_symptom: framework:verify cannot see dynamically attachable phases, so a broken extension reference or missing integration subroutine would surface mid-client-project instead of at verify time.
        expected_behavior: An unresolvable attach-point id, schema-invalid definition, uncovered extension phase boundary, or missing on-disk downstream subroutine each fail framework:verify with a named finding.
        recommended_direction: Follow the browser-pack verification precedent for id resolution and schema checks, splice extension Phase Contracts rows into contracts-verify coverage, and reuse the mini-blueprint on-disk subroutine validation rule for contributions.
        acceptance_criteria: All four checks block with fixture-proven fail cases and pass on fixture-shaped definitions, with no live issues/open data used as fixtures.
        constraints_and_exclusions: Blocking from day one per operator decision, no advisory mode, and no runtime hook changes beyond what the checks need.
  - phase_folder: 04-integration
    is_integration_phase: true
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    dependency_barrier: 03-verification merged so the gates exist before the end-to-end proof
    leaves:
      - leaf_slug: fixture-extension
        leaf_file: 07s-fixture-extension.md
        execution_mode: sequential
        summary: Author the hand-built fixture extension, prove the whole mechanism end to end, and sweep the docs.
        scope: One minimal fixture extension in the registry, one blueprint fixture declaring its attach point, the end-to-end walk proof, and the docs sweep across framework-overview, concepts, and the reference index.
        observed_symptom: Until a real definition exercises selection, composition, contribution, state recording, and all four verify checks together, the mechanism is unproven wiring.
        expected_behavior: Selecting no reproduces the baseline walk; selecting yes inserts the fixture phases and the named downstream handoff visibly carries the contributed subroutine and inputs; resume reconstructs the sequence from state alone.
        recommended_direction: Build the smallest honest fixture (one inserted phase plus one downstream contribution), wire it as the verification corpus for the gates leaf, and update the three docs surfaces with the one new concept.
        acceptance_criteria: Both walk outcomes proven, the resume proof passes, framework:verify is green on the fixture and red on its mutated fail variants, and the docs gain exactly one new concept.
        constraints_and_exclusions: Fixture only with no production extension; the mental model adds one concept named extension.
  - phase_folder: 05-authoring
    parallelization_claim:
      files_disjoint: sequential single-leaf authoring phase
      runtime_independent: sequential single-leaf authoring phase
      acceptance_independent: sequential single-leaf authoring phase
    dependency_barrier: 04-integration merged so the proven fixture is the acceptance target
    leaves:
      - leaf_slug: meta-create-extension
        leaf_file: 08s-meta-create-extension.md
        execution_mode: sequential
        summary: Build the meta-create-extension authoring skill that authors the extension definition itself - the inserted phase list referencing existing skills plus the contribution map - with skill sufficiency analysis routing gaps to meta-create-skill and meta-update-skill-subroutines.
        scope: New .claude/skills/meta-create-extension/ composing with the existing meta-create-skill and meta-update-skill-subroutines skills; no changes to the runtime mechanism and no skill authoring inside this skill.
        observed_symptom: Authoring an extension by hand requires manually coordinating the registry definition, skill availability, consumer-skill subroutines, and Phase Contracts rows with nothing checking sufficiency or suggesting what goes where.
        expected_behavior: The skill takes an extension intent, runs skill sufficiency analysis over the planned phases the way meta-create-blueprint already does for blueprints, routes missing skills to meta-create-skill and missing consumer-skill integration subroutines to meta-update-skill-subroutines, and scaffolds a schema-valid definition referencing only existing skills.
        recommended_direction: Mirror meta-create-blueprint's skill sufficiency analysis at extension scale - extensions are inserted phases that use skills as building blocks, so the authoring skill creates definitions and delegates every skill-side gap to the existing meta skills.
        acceptance_criteria: The skill produces a schema-valid extension whose references pass all four verify checks without hand-editing, halts with a routed sufficiency report when a phase's skill does not exist, and lands consumer-skill subroutine stubs via meta-update-skill-subroutines with its Phase Contracts impact gate.
        constraints_and_exclusions: Depends on every prior wave, never authors skills itself (meta-create-skill owns that), performs no runtime mutation of skills at attach time, and uses the fixture extension as the acceptance target.
```

## Acceptance Criteria

- One blueprint declares one extension point offering the fixture extension; "no" yields the unchanged baseline walk; "yes" inserts the fixture phases and the named downstream handoff carries the contributed subroutine and inputs.
- Selections and pre-attach add/remove are recorded in workspace state frontmatter and survive session-boundary resume.
- `framework:verify` blocks on all four extension checks, fixture-proven both ways.
- All existing blueprints validate unchanged; all new schema fields are additive.
- The mental model gains exactly one new concept (extension); divergent-fork, nesting, and authoring seams are documented, not implemented.

## Constraints And Exclusions

No real WordPress or production extension content; no divergent-branch forking, nesting, or retro-insertion in v1; no removal after extension phases executed; the mini-blueprint contract and the CSS/JS `plugin-class-catalogue.json` contract stay untouched.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/docs/browser-packs.md`

## Doc/Code Tensions

- "Plugin" term collision resolved to **extension** (the live codebase reserves "plugin" for the CSS/JS plugin-class contract at `.claude/skills/_shared/constants/plugin-class-catalogue.json`).
- "Fork" has no codebase counterpart; v1 narrows it to insert-or-skip with a documented divergent-branch seam.
- No lettered sub-phase mechanism exists; bundles reuse `scope:`-disambiguated sibling phases per `phase-decomposition-rules.md`.
