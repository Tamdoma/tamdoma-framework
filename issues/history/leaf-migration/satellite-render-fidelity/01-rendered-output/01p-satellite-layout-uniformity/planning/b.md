# Position

Interview scan: scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture scanned; material fuzz: none.

### C1 — Declare structural variants in the existing build kit

Recommendation: Add `kit/layout-structures.json` with three stable structure IDs and make `pattern-layout-template.astro` render the selected site-wide structure through explicit semantic branches.

Evidence: The current template has one fixed header/nav, main, and footer sequence while also owning shared head, View Transitions, and motion behavior at `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:Props` and `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:<body>`.

Smallest safe change: Vary only body-region arrangement and nesting, including top navigation, side navigation, and footer navigation structures. Keep metadata, global CSS, named slots, skip-link target, View Transitions, and motion scripts common and unchanged outside the branch.

Verify: Render every catalog entry and assert pairwise-distinct tag/depth skeletons, one `main#main-content`, one navigation landmark, a reachable skip link, and preserved head and motion contracts.

### C2 — Assign structures deterministically from network build inputs

Recommendation: Resolve one `layout_structure_id` using `(SHA-256(picker_seed) rotation + layout_variance_seed_offset + site ordinal) mod catalog length`, with site ordinal taken from declared network site order.

Evidence: The network schema already declares `picker_seed` and `layout_variance_seed_offset`, while the build handoff and phase hash omit layout inputs at `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:properties.picker_seed`, `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:properties.layout_variance_seed_offset`, `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:buildDevBuildAstroHandoffInputs`, and `.claude/workspaces/seo/satellite-network/phase-input-map.json:per-site-build`.

Smallest safe change: Make both existing seed fields required, pass seed, offset, and site ordinal through `DevBuildAstroHandoffInputs`, add them as one all-present-or-all-absent input group in `.claude/skills/dev-build-astro/SKILL.md`, resolve against the kit catalog in a small build-owned selector, and include `satellite-network-config.json` in the per-site-build phase hash.

Verify: Fixed fixtures reproduce the same IDs across reruns, an offset rotates assignments, a five-member fixture spans all three structures, reordered site inputs predictably change ordinal-based assignments, and partial or unknown inputs halt.

### C3 — Preserve generic builds and cosmetic anonymization

Recommendation: Keep the current structure as the generic dev-build default when no layout-selection group is supplied, and leave both anonymizer passes untouched.

Evidence: Satellite-only optional inputs already cross the generic build boundary at `.claude/skills/dev-build-astro/SKILL.md:inputs`, while cosmetic DOM permutation and class hashing are separately owned at `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts:permuteNonSemanticDom` and `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses`.

Smallest safe change: Add no anonymizer option, seed dependency, per-workspace catalog, or page-level layout prop. Generate one validated structure ID into each site's copied `BaseLayout.astro`.

Verify: A generic handoff produces the existing stacked structure, a satellite handoff produces its selected structure on every page, and the two anonymizer source files have no diff from the implementation base.

### C4 — Extend the existing network comparison instead of adding another audit

Recommendation: Correct structural digests to serialize tag name, nesting depth, and class-token count, then derive `all_members_one_skeleton` from the existing complete set of DOM pair results.

Evidence: `structuralHash` currently hashes only tag order despite the documented digest contract, and network comparison already computes every pair and blocks values above the configured threshold at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralHash`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md:Steps`, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:buildPairwiseResults`, and `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:pairwiseResults`.

Smallest safe change: Preserve `structural_digests`, compute the flag as true only when every expected site pair fails `dom_structural_similarity`, expose it in network comparison output, and emit `DOM_STRUCTURAL_SIMILARITY_TOO_HIGH` when DOM similarity blocks readiness. Reuse the existing pair list without another comparison pass.

Verify: Class renaming and color changes leave a digest unchanged, tag/nesting/class-count changes alter it, an all-uniform three-site fixture sets the flag and blocks readiness, and a mixed-structure fixture clears the flag.

### C5 — Give each existing concept one explicit name

Recommendation: Reserve `brand_archetype` for persona identity, rename route-indexability vocabulary to `nonindexable route segment`, and use only `layout_structure_id` for rendered structure.

Evidence: Route matching currently calls terminal segments archetypes, the production persona schema uses `brand_archetype`, and audit payload v2 requires the ambiguous bare field `archetype` at `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json:segments`, `.claude/skills/dev-build-astro/scripts/verify-nonindexable-archetypes.js:matchesNonindexableArchetype`, `.claude/skills/arch-define-entity/data/persona.schema.json:properties.brand_archetype`, and `.claude/skills/test-audit-satellite-network/data/per-site-comparison-payload.schema.json:required`.

Smallest safe change: Rename the route-segment constant and its direct verifier, fixture, finalizer, gate, and reference names; replace payload `archetype` with `brand_archetype`; and version the changed payload and network schemas together.

Verify: Schema fixtures accept `brand_archetype` and reject bare `archetype`, route-segment fixtures retain exact terminal matching, and targeted searches find no layout use of `archetype` or route use of the old names.

### C6 — Prove build assignment, rendered variance, audit behavior, and rollout safety

Recommendation: Add focused build-selector and audit fixtures, then run the existing framework verification gates before merge.

Evidence: The audit fixture runner already constructs site distributions and network cases, but its persona fixture uses legacy `archetype`, and its default threshold of `1` cannot fail identical similarity under the current greater-than comparator at `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:makeSite`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:makeNetwork`, and `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:pair`.

Smallest safe change: Add deterministic-assignment, catalog/template parity, distinct rendered skeleton, all-uniform network, mixed network, renamed schema, stale-payload, and anonymizer-preservation cases. Override the DOM threshold to `0.7` in structural failure fixtures rather than changing comparator semantics.

Verify: Run `bun run test:audit-satellite-network`, `bun run test:satellite-network-blueprint`, the new layout-structure fixture command, and `bun run framework:verify`.

# Recommended Direction

Add three declared build-kit layout structures, rotate them deterministically across ordered satellite members from the existing layout seed inputs, and extend the current network audit with an explicit uniformity flag. Keep the anonymizer and generic build path unchanged.

# Simpler Alternative

Only add the network uniformity flag. Reject this because it would detect the fixed skeleton without creating structural variety at `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:<body>`.

# Checklist

- [ ] Re-open the template, build handoff, phase-input map, audit core, schemas, route-segment constant, and anonymizer boundaries before editing.
- [ ] Add the catalog and semantic template branches while preserving common layout contracts. Basis: C1.
- [ ] Wire deterministic seed, offset, and member-index assignment into the satellite build handoff and phase hash. Basis: C2.
- [ ] Preserve the generic default and leave anonymizer implementation untouched. Basis: C3.
- [ ] Correct structural digest fidelity and derive the network-wide uniformity flag from existing pair results. Basis: C4.
- [ ] Complete the bounded terminology and schema migration. Basis: C5.
- [ ] Add focused fixtures and run targeted plus full verification. Basis: C6.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Where should structural variety be defined? | In one build-kit catalog and the existing layout template | It changes the shared source before anonymization without per-workspace layouts | If structures are authored per workspace, network behavior drifts and cannot be verified centrally | C1, C3 |
| F2 | How should members receive structures? | Deterministic seeded rotation across declared site order | It guarantees repeatability and catalog coverage without randomness or branding coupling | If independent random or hash-only picks are used, a network can remain uniform or change between runs | C2 |
| F3 | Should anonymization participate? | No | Cosmetic transformation remains a separate unchanged stage | If anonymization owns layout selection, structural intent becomes post-build and couples unrelated systems | C3 |
| F4 | How should uniformity be detected? | Extend existing structural digests and pairwise comparison with an all-members flag | It reuses the network gate and adds no parallel audit | If a separate checker is added, digest rules and readiness outcomes can diverge | C4 |
| F5 | What does archetype mean after this change? | Only the explicit field `brand_archetype`; use route segment and layout structure elsewhere | Each concept receives a distinct machine-readable name | If bare or overloaded archetype names remain, schemas and audit evidence can misclassify the selected concept | C5 |
| F6 | What is the rollout gate? | Blocking fixture coverage plus full framework verification | The change affects generated markup and pre-go-live readiness | If only selector unit tests run, template regressions and network false negatives can reach deployment | C6 |

## Outside Frame

## Rebuttal Addendum

### Rebuttal Round 1

1. **a-F1 — Concede** (`a-C1`, `a-C2`, `a-C5`; `b-C1`, `b-C2`). Withdraw the new layout catalog and ordinal assignment. Amend B to use `.claude/skills/design-pick-from-pool/scripts/generate-layout-plan.mjs:buildLayoutPlan` as the sole deterministic layout authority, retaining its existing seed inputs and no run ordinal.
2. **a-F2 — Concede** (`a-C2`; `b-C1`, `b-C2`). Amend B to add `layout_plan_path` to `.claude/skills/design-create-compositions/SKILL.md:inputs` and `.claude/skills/dev-build-astro/SKILL.md:inputs`, make `section_sequence` authoritative in `.claude/skills/design-create-compositions/subroutines/build/template-composition.md:Step 1`, pass it through `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:buildDevBuildAstroHandoffInputs`, and hash it in `.claude/workspaces/seo/satellite-network/phase-input-map.json:per-site-build`.
3. **a-F3 — Concede in part** (`a-C3`; `b-C4`). Amend B to repair `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralHash` in place, preserve the metric and threshold identifiers, derive tag, nesting, and class-list shape from rendered DOM, and drop the proposed `all_members_one_skeleton` gate. Retain disagreement only on preserving the current generic halt code: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runNetworkComparison` must emit the documented `DOM_STRUCTURAL_SIMILARITY_TOO_HIGH`.
4. **a-F4 — Concede** (`a-C4`; `b-C2`, `b-C4`). Amend B so audit comparison uses rendered `dist` HTML. `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json:network_structural_variance_hash` remains planning provenance, not evidence of rendered structural variance.
5. **a-F5 — Concede** (`a-C5`; `b-C5`, `b-C3`). Withdraw the `brand_archetype` migration and any new archetype meaning. Preserve `section_sequence`, `structural_variance_hash`, and the unrelated legacy `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:buildPayload` persona field unchanged.
6. **a-F6 — Concede** (`a-C6`; `b-C4`, `b-C6`). Amend B's rollout to treat `01-rendered-output` as a barrier pair because both leaves modify `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`.
7. **a-F7 — Concede** (`a-C8`; `b-C6`). Amend B's verification scope to register `.claude/skills/design-pick-from-pool/test/run-all.mjs` under `package.json:framework:verify:core`, alongside focused audit fixtures and the full core verification run.

## Addendum Log

Initial independent slot-b position.
