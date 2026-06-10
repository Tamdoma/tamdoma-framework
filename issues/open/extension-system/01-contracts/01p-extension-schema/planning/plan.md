# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `01-contracts`
Issue root: `issues/open/extension-system/01-contracts/01p-extension-schema/`
Execution mode: parallel (files-disjoint with `02p-blueprint-attach-fields` and `03p-state-selection-fields`)

## User Intent Snapshot

Requested change: Define the extension definition contract - a new extension schema under `.claude/schemas/`, the cross-blueprint extension registry folder home, and the manifest-plus-prose definition format extensions are authored in.

Outcome sought: An extension is declarable exactly once in a registry as ordered ordinary phase entries plus explicit named downstream contributions, schema-validated the way browser packs are, so blueprints can later reference it by id without carrying near-duplicate inline copies.

Why this matters now: This contract is the root dependency of the entire series - the blueprint attach fields (02p) reference extension ids this contract defines, the runtime wave composes the phase entries this contract shapes, and the verify gates (06s) validate against this schema. Nothing downstream can start until the artifact class exists.

Constraints and exclusions: No runtime behavior, no orchestrator changes, no real extension content, no skill changes. The term "plugin" stays reserved for the existing CSS/JS plugin-class contract at `.claude/skills/_shared/constants/plugin-class-catalogue.json`; all new surfaces use "extension" exclusively.

Decision trigger: The operator locked registry residency over inline residency during the 2026-06-10 planning grill, citing the documented inline-residency failure in `.claude/docs/browser-packs.md` ("near-duplicate copies"); the contract must be settled before any parallel leaf or downstream wave can bind to it.

## Observed Symptom

The framework has no artifact class that can describe an optional phase bundle, so optional capabilities (CMS, booking, multilingual, etc.) require authoring combinatorial near-duplicate blueprints. `blueprint.schema.yaml` has no conditional or attach construct, and there is no schema anywhere that could validate a reusable bundle of phases plus its downstream effects.

## Expected Behavior

An extension is declarable once in a registry as:

- ordered phase entries reusing the existing blueprint phase item shape (operator-locked decision 3 - no new sub-phase concept; `scope:`-disambiguated siblings per `.claude/workflow/phase-decomposition-rules.md`),
- plus an explicit contributions block naming target downstream phases, appended subroutines, and inputs (operator-locked decision 4 - contributions ride the existing handoff `inputs:`/`subroutines:` lanes),
- schema-validated the way browser packs are (id-named folder, manifest plus prose doc, id-match rule).

## Scope Of The Leaf

- New extension schema file under `.claude/schemas/` following the house schema style used by `blueprint.schema.yaml` (`required_fields`, typed `fields`, nested `item_fields`).
- The new registry folder home for extension definitions (location to be settled in leaf planning - candidates include workspace-scoped placement alongside `blueprints/` or top-level placement alongside browser packs; the residency argument must be grounded in how blueprints and packs are placed today).
- The definition format documentation: what files an extension definition consists of (manifest plus prose doc per the browser-pack precedent), the id rules, and the authoring shape.
- Documented future-seam fields for divergent-branch choice and nesting (operator-locked decisions 1 and 11): the format must leave explicit, gated room for both without implementing either.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 2: registry residency mirroring browser packs; blueprints declare attach points by id; no self-injection, no auto-discovery.
- Decision 3: multi-phase bundles reuse the existing blueprint phase item shape; no new sub-phase concept.
- Decision 4: explicit named downstream contributions riding existing handoff `inputs:`/`subroutines:` lanes.
- Decision 1 + 11: insert-or-skip only in v1; divergent-branch choice and nesting are documented seams, not behavior.
- Decision 11: concept name is **extension**; "plugin" is reserved.

## Cross-Leaf Dependencies

- Provides to `02p-blueprint-attach-fields`: the extension id format and id-match rule that blueprint attach declarations reference.
- Provides to `05p-walk-composition`: the phase-entry shape and contributions-block shape the composition rule consumes.
- Provides to `06s-verify-gates`: the schema file that check (b) validates definitions against, and the registry layout that check (a) resolves ids into.
- Provides to `07s-fixture-extension` and `08s-meta-create-extension`: the format the fixture is hand-authored in and the authoring skill scaffolds.
- Consumes from no other leaf: this leaf has no upstream dependency inside the series.

## Recommended Direction

Mirror the browser-pack registry shape (id-named folder, manifest plus prose doc) with phase entries reusing the blueprint phase item fields verbatim and a contributions block naming target phases, appended subroutines, and inputs, plus documented future-seam fields for divergent choice and nesting.

## Open Questions For Planning

Consultants must resolve these in their positions; they are deliberately unsettled in this brief:

1. Registry home: workspace-scoped (alongside `.claude/workspaces/<ws>/blueprints/`) versus top-level (alongside browser packs)? The answer must argue from how the referencing artifact class (blueprints) is placed and from whether extensions are genuinely cross-workspace.
2. Manifest field inventory: the minimal field set for v1, and exactly which one or two fields carry the divergent-fork and nesting seams without inviting cargo-cult reservation.
3. Phase-entry reuse mechanics: copy the blueprint phase `item_fields` list into the new schema, or document a normative "validates against the blueprint phase item contract" reuse rule? The drift risk of a forked field list must be weighed.
4. Contributions block shape: per-entry target phase naming, subroutine reference format (and how it maps to a consumer skill's on-disk subroutine path), and inputs typing.

## Acceptance Criteria

- [ ] The new schema file exists under `.claude/schemas/` and validates a fixture-shaped example definition (no production content).
- [ ] Registry id-resolution rules are documented: folder name, manifest id, and blueprint-referenced id must agree; id pattern documented.
- [ ] Phase entries reuse existing blueprint phase item fields - verifiably cross-checked against `blueprint.schema.yaml`'s phase `item_fields`, with the reuse mechanism (copy versus normative reference) recorded.
- [ ] The contributions block names target phases, appended subroutines, and inputs explicitly - no implicit or wildcard targeting.
- [ ] The divergent-fork seam and the nesting seam are documented in the format with their gating stated (present but inert in v1).
- [ ] The word "plugin" appears nowhere in the new schema, registry docs, or format documentation.
- [ ] No orchestrator, hook, skill, or existing-schema behavior changes.

## Constraints And Exclusions

No runtime behavior, no orchestrator changes, no real extension content; the term plugin stays reserved for the existing CSS/JS plugin-class contract. Id-resolution *enforcement* belongs to `06s-verify-gates`; this leaf only documents the rules. The fixture extension itself belongs to `07s-fixture-extension`; any example in this leaf's docs is illustrative, not registry-resident.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/docs/browser-packs.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- "Plugin" term collision resolved to **extension**: the live codebase reserves "plugin" for the CSS/JS plugin-class contract at `.claude/skills/_shared/constants/plugin-class-catalogue.json` (dev-build-astro Check 15; test-verify css-output-coverage). This leaf's schema and docs must use "extension" exclusively.
