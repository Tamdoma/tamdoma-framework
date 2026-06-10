# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `03-verification`
Issue root: `issues/open/extension-system/03-verification/06s-verify-gates/`

## User Intent Snapshot

Add the four blocking framework-verify checks covering attach-point id resolution, extension schema validity, Phase Contracts coverage for extension phases, and downstream subroutine existence.

## Observed Symptom

framework:verify cannot see dynamically attachable phases, so a broken extension reference or missing integration subroutine would surface mid-client-project instead of at verify time.

## Expected Behavior

An unresolvable attach-point id, schema-invalid definition, uncovered extension phase boundary, or missing on-disk downstream subroutine each fail framework:verify with a named finding.

## Scope Of The Leaf

Verification scripts wired into bun run framework:verify (extending contracts-verify.ts or adding a sibling script) plus failure fixtures.

## Recommended Direction

Follow the browser-pack verification precedent for id resolution and schema checks, splice extension Phase Contracts rows into contracts-verify coverage, and reuse the mini-blueprint on-disk subroutine validation rule for contributions.

## Acceptance Criteria

All four checks block with fixture-proven fail cases and pass on fixture-shaped definitions, with no live issues/open data used as fixtures.

## Constraints And Exclusions

Blocking from day one per operator decision, no advisory mode, and no runtime hook changes beyond what the checks need.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/docs/browser-packs.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/workspaces/global/blueprints/_template.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
