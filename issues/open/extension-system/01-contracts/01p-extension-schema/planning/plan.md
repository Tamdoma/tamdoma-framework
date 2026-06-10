# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `01-contracts`
Issue root: `issues/open/extension-system/01-contracts/01p-extension-schema/`

## User Intent Snapshot

Define the extension definition contract - a new extension schema, the cross-blueprint extension registry home, and the manifest-plus-prose definition format extensions are authored in.

## Observed Symptom

The framework has no artifact class that can describe an optional phase bundle, so optional capabilities require authoring near-duplicate blueprints.

## Expected Behavior

An extension is declarable once in a registry as ordered ordinary phase entries plus explicit named downstream contributions, schema-validated the way browser packs are.

## Scope Of The Leaf

New extension schema under .claude/schemas/, the new registry folder home for extension definitions, and the definition format documentation; no orchestrator or skill changes.

## Recommended Direction

Mirror the browser-pack registry shape (id-named folder, manifest plus prose doc) with phase entries reusing the blueprint phase item fields verbatim and a contributions block naming target phases, appended subroutines, and inputs, plus documented future-seam fields for divergent choice and nesting.

## Acceptance Criteria

The schema validates a fixture-shaped example definition, registry id-resolution rules are documented, phase entries reuse existing blueprint phase fields, and the nesting and divergent-fork seams are documented in the format.

## Constraints And Exclusions

No runtime behavior, no orchestrator changes, no real extension content; the term plugin stays reserved for the existing CSS/JS plugin-class contract.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/docs/browser-packs.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- "Plugin" term collision resolved to **extension**: the live codebase reserves "plugin" for the CSS/JS plugin-class contract at `.claude/skills/_shared/constants/plugin-class-catalogue.json` (dev-build-astro Check 15; test-verify css-output-coverage). This leaf's schema and docs must use "extension" exclusively.
