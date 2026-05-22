# Planning Brief — Canonical Geo Source

## User Intent Snapshot

**Requested change:** Honor `navigation-spec-v1` as the canonical, machine-readable source of truth for site-wide link inventory data, and make every framework-owned section component that needs that inventory read it from the canonical source instead of from a parallel writer-authored data field.

**Outcome sought:** A consumer project with a populated `_navigation-spec.json` produces every link-inventory section (county-hub city directory, service-area grid, footer columns, "more services" cross-links, etc.) automatically — with zero writer-side enumeration of cities, services, or industries that already exist in the navigation spec.

**Why this matters now:** A real consumer project shipped a "Counties Served" county hub whose city-directory section was silently suppressed at build time because the section component looked for `citiesInCountyWithOfficeCleaning` in writer-authored content, while the actual list of 46 Nassau + 21 Suffolk cities already lived in `_navigation-spec.json`. The conditional gate evaluated false, the section emitted nothing, no warning fired, and crawlers saw a directory page with no directory. The same parallel-source pattern is latent in every other "link inventory" surface the framework has not yet canonicalized.

**Constraints and exclusions:**
- This is **not** a schema change — `navigation-spec-v1` is already the right shape.
- This is **not** a proposal to collapse navigation data and writer copy into one schema; per-page editorial copy stays writer-authored.
- This is **not** a header-rendering fix — that lives in the sibling issue `P-draft-nav-rendering-layer`. This issue concerns non-header section components that consume link inventories.
- The fix is at the **component-data-source level**, not at the schema level.

**Decision trigger:** RESOLVED. Both consultants converged on the substantive shape; three real forks (Props-vs-`acceptedProjections`, minimum-projections, Phase Contracts framing) resolved by synthesis. Plan ready for implementation planning.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. The four named blueprint advisory tables (`.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`) are currently empty for this issue's `composition-maps` / `development-data-extraction` row. Implementation Workstream 7 adds those advisory rows as its first ordered step and promotes them to blocking as its last ordered step, atomically with all three runtime pieces being proven by `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. Row shape on promotion: `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, meta-skill upkeep gate `meta-update-skill-subroutines`. Expected `contracts:verify` findings while the row is malformed or absent: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

## Scope

- Establish the contract: *if a piece of structured data is canonically present in `_navigation-spec.json`, every framework-owned section component that renders that data must consume the navigation spec, not a writer-authored copy.*
- Identify every framework-owned section component (current or planned) that renders link inventories already represented in `_navigation-spec.json`. Examples: county-hub city directory, service-area grid (per sibling `P-draft-canonical-local-business-sections`), footer link columns, "more services" cross-link sections, sitemap pages.
- Specify the wiring path through `dev-build-astro`'s content-extraction phase so canonical-source datasets are derived once and consumed by all section components that need them.
- Update `design-create-compositions`' composition validator to enforce the rule structurally: a composition section that declares a canonical-source-bound component must not also declare a writer-content `content_source` (or `content_mapping` in template compositions) for the link inventory.
- Update `write-content`'s unit-spec extraction to refuse structured writer enumeration fields that duplicate canonical navigation entity sets — not a free-text word scan.
- Extend `_vocabulary-manifest.json` so `dataSource` sections are visible to `dev-build-astro` and `verify-composition-coverage.js`; do not create a parallel manifest.
- Extend `verify-composition-coverage.js` to enforce two-sided coverage on declared canonical projection outputs.
- Document the rule explicitly in `.claude/docs/` and surface it in `reference-index.md`.
- Phase Contracts: add the four advisory rows as Workstream 7's first ordered step; promote to blocking atomically as Workstream 7's last ordered step, gated on all three runtime pieces being landed and proven.

## Non-Goals

- Not changing `navigation-spec-v1` schema fields.
- Not removing writer authorship of editorial framing (eyebrow copy, county descriptors, intro paragraphs, CTA text) for these sections.
- Not introducing a new top-level data deliverable; the navigation spec already exists.
- Not building the canonical section components themselves (that work belongs to sibling `P-draft-canonical-local-business-sections`).
- Not landing a second production projection in the initial milestone. `flat-link-list` and `category-grouped-services` are documented as extension points and implemented when a concrete consuming section is in scope.
- Not introducing a parallel hand-authored `acceptedProjections` schema in `_component-map.json`. Component Props remain the typed source of truth for projection-to-component compatibility.

## Deliverables

1. A short framework doc — `.claude/docs/canonical-data-sources.md` — naming the rule, listing current canonical sources (`navigation-spec-v1` only, for now), and giving a worked example of consumer-component wiring.
2. Updates to `.claude/skills/design-create-compositions/kit/contracts.md` adding the optional `dataSource` section field and its mutual exclusion with `content_source` / `content_mapping`.
3. Updates to `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` adding Gate 8 (Canonical Source Coherence) with Props-driven projection-to-component compatibility checking.
4. Extension of `_vocabulary-manifest.json` output so `dataSource` sections are visible to downstream skills.
5. Updates to `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` adding a "Derived canonical datasets" sub-step that produces `src/data/shared/<projection>.json`, with a `CANONICAL_DATASET_EMPTY` HALT.
6. Updates to `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` and `.claude/skills/dev-build-astro/verification-gates.json` adding two-sided coverage for declared canonical projection outputs.
7. Updates to `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` adding structured-field refusal against IA navigation entity sets, with `HALT: CANONICAL_SOURCE_VIOLATION`.
8. Contract-test fixtures proving the projection vocabulary is shape-pluggable, not hard-coded.
9. Reference-index entry pointing at the new canonical-data-sources doc plus rule lines in `framework-overview.md` and `llm-context.md`.
10. Phase Contracts advisory rows (added first) and blocking promotion (added last) on the four named blueprints.
11. A migration note explaining how existing consumers retire writer-side enumeration fields.

## Inputs Reviewed

- Seed report: `issues/P-draft-canonical-geo-source.md` (imported).
- `.claude/docs/reference-index.md` — skill, principle, and doc anchor map.
- `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` — framework vocabulary anchoring.
- `.claude/skills/design-create-compositions/SKILL.md` and `kit/contracts.md` — `navigation-spec-v1` definition and the `_navigation-spec.json` production contract (mandatory when `navigation.md` exists; HALT otherwise).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gates 1-7, `_vocabulary-manifest.json` single-authoritative-vocabulary contract.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — current `_navigation-spec.json` → `src/data/shared/navigation.json` flow and `NAV_PARITY_DRIFT` gate.
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` — JSON data patterns consumed by section components.
- `.claude/skills/dev-build-astro/kit/contracts.md` — typed-Props binding contract; component Props drive typed data generation, with project-local parser fallback only when Props cannot express the shape.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` and `verification-gates.json` — current render-coverage gate.
- `.claude/skills/write-content/SKILL.md` and `subroutines/prep/extract-unit-specs.md` — where writer enumeration would be asked for.
- `.claude/skills/arch-create-ia/subroutines/mapping/sab-service-areas.md` — SAB IA generates the source `navigation.md` that becomes `_navigation-spec.json`.
- `.claude/skills/_principles/principles-dev.md` — "Read Before Write" and "Copy, Don't Re-Implement" support the proposed contract.
- `.claude/workflow/scripts/contracts-verify.ts` — `CROSS_CHECK_MATRIX` for valid `enforced_by` / `blocks_at_kind` pairings.
- Sibling seed reports `issues/P-draft-canonical-local-business-sections.md` (defines the consuming `service-area-grid` component) and `issues/P-draft-nav-rendering-layer.md` (parallel render-half contract gap in the canonical header).

## Findings

1. **`navigation-spec-v1` already is the canonical link-inventory source.** Production is mandatory when `navigation.md` exists; absence HALTs `composition-validator` with `MISSING_NAV_SPEC`. The schema captures grouping (`dropdown.groups[]`, `mega-menu.categories[]`) and labels verbatim from the IA. This is more than a header data source — it is the structural roll-up of every routable link the IA produced, grouped semantically.
2. **The framework already enforces nav-spec → navigation.json parity at build time** (`Step 1.6: Verify Navigation Parity` in `content-extraction.md`, with `NAV_PARITY_DRIFT` as a hard halt). The mechanism for "read from canonical nav source" exists; it is just narrowly scoped to header navigation rather than to link-inventory sections generally.
3. **Composition JSON has no current contract that says "this section's data comes from a canonical source, not from `content_source`."** Every section in `composition-v1` ties to either `content_source` or `content_mapping`, both of which point at writer-authored content. There is no opt-in marker for nav-spec-derived sections.
4. **Writer-side enumeration is silently invited.** Nothing in `write-content/prep/extract-unit-specs.md` prevents a unit spec from including a field like `citiesInCountyWithOfficeCleaning: []` for the writer to fill. Empty defaults plus conditional rendering produce the exact silent-suppression failure mode the seed report describes.
5. **`navigation-spec-v1` carries semantic grouping the IA tree does not.** Cities grouped under counties show up as `dropdown.groups[]` (header) or footer `columns[]` (footer). The IA page tree by itself does not encode that grouping; it only encodes the routes. So nav-spec is the structurally correct source for "county-grouped city directory" rendering — even though one could in theory walk the IA tree by URL prefix.
6. **`_vocabulary-manifest.json` is the single authoritative downstream vocabulary surface.** `composition-validator.md` is explicit that no other skill emits competing vocabulary data. A parallel canonical-source registry would directly violate that contract and reopen the silent-omission class. The manifest must be extended, not replaced.
7. **Component Props are already the typed binding contract.** `dev-build-astro/kit/contracts.md` specifies that target component Props drive typed data generation; a hand-authored `acceptedProjections` schema would duplicate that lane and invite drift.
8. **There is a related-but-distinct problem in sibling issue `P-draft-nav-rendering-layer`:** the canonical header itself does not consume the `type`, `categories`, `groups` fields. This issue and that issue share the contract "honor what the spec encodes" but target different consumers (sections here, header there). They can land independently if naming stays distinct.

## Decision Framing

Four substantive forks plus the Phase Contracts row state. All resolved by synthesis; see `## Judge Synthesis` below for reasoning.

1. **Primary canonical source — RESOLVED: split by axis.** `navigation-spec-v1` is the canonical source for *grouped* link inventories (dropdown groups, mega-menu categories, footer columns). The IA page tree is the canonical source for *flat* full-route listings (sitemaps). One canonical source per axis; never "either".

2. **Where derived datasets live — RESOLVED: Option B (build-time, single-writer pre-pass).** `dev-build-astro/content-extraction` produces `src/data/shared/<projection>.json` for each declared composition `dataSource` projection. The pre-pass runs after Step 2.5 (Navigation Structure Extraction) and before page-parallel extraction, matching the existing single-writer constraint on `navigation.json`. Section components stay simple prop consumers; composition JSON does not carry data payload.

3. **Where the verifier rule lives — RESOLVED: multi-layer with two-stage timing.** Composition-time: `composition-validator` Gate 8 (Canonical Source Coherence) proves the projection name is allowed, the nav-spec node is shaped and present, `content_source` / `content_mapping` is mutually exclusive with `dataSource`, and projection-to-component shape compatibility holds against the target component's typed Props. Build-time: `content-extraction` HALTs with `CANONICAL_DATASET_EMPTY` if a declared projection resolves to an empty dataset; `verify-composition-coverage.js` cross-checks both directions — every `dataSource` section resolves to a generated dataset, and every generated `src/data/shared/<projection>.json` produced for a declared section has at least one consuming section. Writer-side: `write-content/prep/extract-unit-specs` HALTs with `CANONICAL_SOURCE_VIOLATION` when a unit-spec's structured enumeration field duplicates a canonical entity set (not a free-text word scan).

4. **How a section is declared canonical-source-bound — RESOLVED: composition-level `dataSource` field with Props-driven compatibility proof.** Sections carry `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "<name>" }` instead of `content_source` (or `content_mapping` in template compositions). Gate 8 proves projection-to-component compatibility using the target component's typed Props interface as the source of truth — `dev-build-astro` already inspects component Props for typed data binding, so an additional hand-authored `acceptedProjections` field in `_component-map.json` would duplicate that lane and invite drift. If component-map metadata is later added, it must be derived from or validated against Props, not become a second hand-authored schema.

5. **Phase Contracts row state — RESOLVED: tense correction + atomic promotion.** The brief's earlier "advisory row carried" framing was upstream-of-implementation. The four named blueprint advisory tables are currently empty for this issue. Implementation Workstream 7's first ordered step adds the four advisory rows; its last ordered step promotes them to blocking — gated on all three runtime pieces (`dataSource` validation, derived-dataset generation, writer-side refusal) being landed and proven by `verify-composition-coverage.js`. The row shape on promotion: `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, meta-skill upkeep gate `meta-update-skill-subroutines`. If any of the three runtime pieces is deferred, promotion is deferred with it.

## Judge Synthesis

Both consultants converged on most of the substantive shape: composition-level `dataSource`, build-time derived projections under `src/data/shared/`, `_vocabulary-manifest.json` extension (not a parallel registry), two-stage validator timing, multi-layer enforcement, nav-spec scoped to grouped link inventories, structured-field writer refusal (not free-text scans), Phase Contracts tense correction. Three real forks remained.

**Fork A — Component-projection compatibility binding.** Claude proposed explicit `_component-map.json` `acceptedProjections` arrays as Gate 8 input, arguing that without it, a `dataSource: { projection: "county-grouped-cities" }` could bind to a component whose Props are shaped for a flat list and Gate 8 would still pass. Codex pushed back that component Props are already the typed contract `dev-build-astro` consumes, so a parallel hand-authored schema duplicates that lane and invites drift. Codex's evidence is stronger: `.claude/skills/dev-build-astro/kit/contracts.md` already specifies that target component Props drive typed data binding, and the framework's DRY posture rejects parallel schemas where an existing primitive covers the need. Gate 8 therefore uses Props as the source of truth; component-map metadata is optional and must be derived from Props if added later. Claude's underlying concern (shape mismatch must be caught) is fully addressed by making Gate 8 prove Props-vs-projection compatibility, not by adding a second schema.

**Fork B — Initial projection milestone scope.** Claude proposed a minimum of two projections of materially different shape (county-grouped-cities plus footer-column or flat-link-list) to exercise the projection vocabulary against shape variance during implementation. Codex argued that the seed failure was specifically county-grouped city suppression, and forcing a second production projection without a named consuming section expands scope beyond the reported failure. Codex's evidence is stronger: the brief's named consumers (county-hub city directory, service-area-grid in sibling `P-draft-canonical-local-business-sections`) both consume county-grouped. The footer-column consumer is potential but not named in any current composition section. The merged milestone lands one production projection (`county-grouped-cities`) plus contract-test fixtures (Workstream 6) proving the projection vocabulary is not hard-coded to one shape. `flat-link-list` and `category-grouped-services` are documented as extension points and implemented when a concrete consumer lands. This satisfies Claude's underlying concern (calcification risk) at near-zero scope cost.

**Fork C — Phase Contracts framing.** Codex framed Phase Contracts as subordinate to the runtime plan. Claude pushed back that they form a closed binding loop: the row declares the future enforcement owner; the runtime script becomes that enforcement; row promotion closes the loop by binding the framework to that script's verdict. Both consultants agree operationally — the row stays advisory until all three runtime pieces are landed and proven. Claude's framing is more precise about implementation order: runtime decisions are primary in *planning sequence* (which surfaces own what), but row promotion is atomic with runtime landing in *implementation sequence* (one pass, not two phases). The merged plan adopts Claude's atomic-promotion framing while preserving Codex's correct read that runtime decisions are the primary planning concern. Workstream 7 records this as "first step add advisory rows, last step promote atomically with runtime proof."

The merged plan also incorporates: (a) the two-sided verifier check from Claude's first-round rebuttal narrowed to declared canonical projection outputs per Codex's Round-2 sharpening — `navigation.json` is a base shared artifact and is excluded from orphan checks; derived `<projection>.json` files are the output-of-record; (b) writer refusal targets structured enumeration fields against the IA navigation graph's enumerated entity sets, not free-text word scans, per both consultants; (c) Phase Contracts tense correction realized as Workstream 7's first ordered step.

## Decision

Adopt the brief's `dataSource` direction at composition level. Land one production projection (`county-grouped-cities`) plus contract-test fixtures for projection-vocabulary stress. Enforce at four layers: composition validator Gate 8 (composition-time), `content-extraction` HALT (build-time), `verify-composition-coverage.js` two-sided check (build-time), `write-content/prep/extract-unit-specs` refusal (writer-time). Use component Props as Gate 8's compatibility source of truth — no parallel `acceptedProjections` schema. Extend `_vocabulary-manifest.json` rather than creating a second manifest. Add the four blueprint advisory rows as Workstream 7's first ordered step; promote them to blocking as its last ordered step, atomically with all three runtime pieces being proven.

Plan ready for approval. No unresolved forks remain.

## Workstreams

### Workstream 1 — Contract & Doc
- Author `.claude/docs/canonical-data-sources.md` with the rule, the current canonical source (`navigation-spec-v1` only), the initial projection (`county-grouped-cities`), documented extension points (`flat-link-list`, `category-grouped-services`), a worked example of consumer-component wiring, and the migration note.
- Add the entry to `.claude/docs/reference-index.md` under `Documentation`.
- Cross-link from `framework-overview.md`'s "Key Concepts" table and `llm-context.md` Key Rules.

### Workstream 2 — Composition JSON Wiring
- Update `.claude/skills/design-create-compositions/kit/contracts.md` to add the optional `dataSource` section field: `{ kind: "canonical", source: "navigation-spec-v1", projection: "<named-projection>" }`. For `composition-v1`, mutually exclusive with `content_source`. For `template-composition-v1`, mutually exclusive with `content_mapping` on content-area sections.
- Update `.claude/skills/design-create-compositions/SKILL.md` Step 4 example to show one section using `dataSource`.
- Update `composition-validator.md` Gate sequence: add Gate 8 (Canonical Source Coherence) covering: mutual-exclusion enforcement; projection-name validation against the documented vocabulary; nav-spec node presence and non-emptiness for the projection's input slice; projection-to-component shape compatibility against the target component's typed Props interface.
- Extend `_vocabulary-manifest.json` output so `dataSource` sections are visible to `dev-build-astro` and `verify-composition-coverage.js`. Reuse the existing manifest contract — no second manifest.

### Workstream 3 — Build-Time Derived Datasets
- Extend `dev-build-astro/subroutines/phases/content-extraction.md` with a "Derived canonical datasets" sub-step after Step 2.5 (Navigation Structure Extraction) and before page-parallel extraction. Marked single-writer pre-pass, matching `navigation.json`.
- Initial production projection: `county-grouped-cities` only (input slice: `dropdown.groups[]` filtered to county-parent groups, OR `footer.columns[]` with county labels; output shape: typed against the consuming component's Props). Document `flat-link-list` and `category-grouped-services` as extension points without implementing them.
- Output file pattern: `src/data/shared/<projection>.json`.
- Add `CANONICAL_DATASET_EMPTY` HALT for declared projections that resolve to empty datasets.
- Quick-reference table in `dev-build-astro/libraries/content-separation-patterns.md` listing projection name → input slice → output shape.

### Workstream 4 — Coverage Verification
- Extend `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` to enforce two-sided coverage on declared canonical projection outputs:
  - Every composition section with `dataSource` must resolve to a generated dataset.
  - Every generated `src/data/shared/<projection>.json` produced for a declared section must have at least one consuming composition section.
  - Scope the orphan-dataset check to declared canonical projection outputs only. `navigation.json` and other shared base artifacts are excluded.
- Exclude canonical-source sections from writer-content orphan checks (they are not writer-backed).
- Update `.claude/skills/dev-build-astro/verification-gates.json` to register the canonical-source coverage rule under `composition-coverage`.

### Workstream 5 — Writer-Side Refusal
- Update `write-content/subroutines/prep/extract-unit-specs.md` to refuse structured writer enumeration fields that duplicate canonical navigation entity sets. The refusal compares the unit-spec's structured field set against the IA navigation graph's enumerated entity sets (cities-in-counties, services-in-categories, industries-in-categories) — not a free-text word scan.
- Emit `HALT: CANONICAL_SOURCE_VIOLATION` with the offending field name and a pointer to `canonical-data-sources.md`.
- Editorial framing fields (headlines, intros, county descriptors, CTA copy, prose) remain writer-owned and unflagged.
- Document the rule in `.claude/skills/write-content/kit/contracts.md`.

### Workstream 6 — Projection Vocabulary Contract Tests
- Add contract-test fixtures proving the projection vocabulary is shape-pluggable, not hard-coded to one shape.
- Fixtures exercise at minimum: county-grouped (production path); one alternative shape (e.g., `flat-link-list` as a fixture-only projection) to prove the dispatcher accepts a second shape; one degenerate shape (empty source node) to confirm the `CANONICAL_DATASET_EMPTY` HALT path; one Props-mismatched fixture to confirm Gate 8 fails when a projection is bound to an incompatible component.
- Fixtures are documentation of the contract, not production projections. They live alongside existing test fixtures for the affected skills.

### Workstream 7 — Phase Contracts Promotion (Atomic)
- **First ordered step of the implementation phase:** add the four advisory rows under `composition-maps` / `development-data-extraction` to:
  - `.claude/workspaces/website/blueprints/local-business-website.md`
  - `.claude/workspaces/website/blueprints/national-brand-website.md`
  - `.claude/workspaces/website/blueprints/ecommerce-website.md`
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
  - Reason text: `owner created by issue P-draft-canonical-geo-source. Promotion criterion: Runtime owner lands when dataSource validation, derived-dataset generation, and writer-side canonical-source refusal are implemented and covered by the build/composition verification lane.`
- **Last ordered step of the implementation phase:** promote the four advisory rows to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, meta-skill upkeep gate `meta-update-skill-subroutines`. Promotion is gated on all three runtime pieces (Workstreams 2, 3, 5) being landed and proven by `verify-composition-coverage.js` (Workstream 4). If any runtime piece is deferred, promotion is deferred with it.
- Run `contracts:verify` before and after promotion to confirm no malformed-row findings.

### Workstream 8 — Migration Aid
- One-page migration note inside `canonical-data-sources.md`: how a consumer with legacy writer-enumerated cities removes the enumeration and adopts `dataSource`.
- Note that this issue does not itself canonicalize consuming section components; those land in sibling `P-draft-canonical-local-business-sections`.

## Dependencies

- This issue defines the contract that `P-draft-canonical-local-business-sections` consumes. That sibling issue cannot be implemented cleanly until the `dataSource` field and `county-grouped-cities` projection exist.
- `P-draft-nav-rendering-layer` is parallel work and shares the principle "honor what the spec encodes". Coordinate naming so both fixes reference the same contract name.
- No schema versioning changes needed; `composition-v1` and `template-composition-v1` gain an optional field (additive, backward compatible).
- Phase Contracts row promotion depends on `verify-composition-coverage.js` enforcing both directions (Workstream 4) and on the runtime pieces in Workstreams 2, 3, 5.

## Detailed Checklist

### Documentation
- [ ] Write `.claude/docs/canonical-data-sources.md` covering: rule, current canonical source (`navigation-spec-v1`), initial projection (`county-grouped-cities`), documented extension points (`flat-link-list`, `category-grouped-services`), worked example, migration note, links to consumers.
- [ ] Add `canonical-data-sources.md` row to `.claude/docs/reference-index.md` under Documentation.
- [ ] Add "Canonical data source" entry to the Quick Reference table in `.claude/docs/framework-overview.md`.
- [ ] Add the rule summary to `.claude/docs/llm-context.md` under Key Rules.

### Composition Contract
- [ ] Update `.claude/skills/design-create-compositions/kit/contracts.md` to specify the optional `dataSource` section field and the mutual exclusion with `content_source` (for `composition-v1`) and `content_mapping` (for `template-composition-v1` content-area sections).
- [ ] Update `.claude/skills/design-create-compositions/SKILL.md` Step 4 example to show one section using `dataSource` instead of `content_source`.
- [ ] Update `composition-validator.md` Gate sequence: add Gate 8 (Canonical Source Coherence) with: mutual-exclusion check; projection-name validation against the documented vocabulary; nav-spec-node-present-and-non-empty check; Props-driven projection-to-component compatibility check (using the target component's typed Props interface as source of truth, not a parallel `acceptedProjections` schema).
- [ ] Wire `composition-validator` to fail loudly (HALT) rather than emit empty.

### Manifest Extension
- [ ] Extend `_vocabulary-manifest.json` output schema in `composition-validator.md` so `dataSource` sections are emitted alongside writer-backed sections.
- [ ] Confirm `dev-build-astro` and `verify-composition-coverage.js` read the extended manifest deterministically.
- [ ] No second manifest, no parallel registry.

### Build-Time Wiring
- [ ] Update `dev-build-astro/subroutines/phases/content-extraction.md` with a "Derived canonical datasets" step after Step 2.5.
- [ ] Document the initial production projection (`county-grouped-cities`) inline plus extension points (`flat-link-list`, `category-grouped-services`) as unimplemented.
- [ ] Quick-reference table in `dev-build-astro/libraries/content-separation-patterns.md`.
- [ ] Specify the output file pattern: `src/data/shared/<projection>.json`.
- [ ] Add `CANONICAL_DATASET_EMPTY` HALT for declared projections that resolve to empty datasets.
- [ ] Mark the derived-dataset writer as single-writer pre-pass (same constraint as `navigation.json`).

### Coverage Verification
- [ ] Extend `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` to require, for every composition section with `dataSource`, a corresponding generated dataset under `src/data/shared/`.
- [ ] Extend the same script to require, for every generated `src/data/shared/<projection>.json` produced from a declared section, at least one consuming composition section. Narrow the orphan-dataset rule to declared canonical projection outputs only; do not include `navigation.json` or other shared base artifacts.
- [ ] Exclude canonical-source sections from writer-content orphan checks.
- [ ] Update `.claude/skills/dev-build-astro/verification-gates.json` to register the canonical-source coverage rule under `composition-coverage`.

### Writer-Side Refusal
- [ ] Update `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` with a structured-field refusal check.
- [ ] Define the entity-set to scan against (IA navigation graph entries: cities-in-counties, services-in-categories, industries-in-categories).
- [ ] Compare the unit-spec's structured field set against those entity sets; refuse only structured fields that duplicate canonical entities. Do not perform free-text word scans.
- [ ] Emit `HALT: CANONICAL_SOURCE_VIOLATION` with the offending field name and a pointer to `canonical-data-sources.md`.
- [ ] Mention the rule in `.claude/skills/write-content/kit/contracts.md`.

### Contract-Test Fixtures
- [ ] Add a county-grouped fixture exercising the full production path.
- [ ] Add a second-shape fixture (e.g., `flat-link-list`) as a no-op fixture proving the projection dispatcher accepts a second shape.
- [ ] Add a degenerate fixture (empty source node) confirming the `CANONICAL_DATASET_EMPTY` HALT path.
- [ ] Add a Props-mismatched fixture confirming Gate 8 fails when a projection is bound to an incompatible component.

### Phase Contracts (Atomic)
- [ ] **First ordered step:** add advisory rows under `composition-maps` / `development-data-extraction` to `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md` with the prescribed reason text.
- [ ] Run `contracts:verify` after advisory rows are added; confirm no malformed-row findings.
- [ ] **Last ordered step:** promote the four advisory rows to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, meta-skill upkeep gate `meta-update-skill-subroutines`. Promotion is gated on all three runtime pieces being landed and proven; if any one is deferred, promotion is deferred with it.
- [ ] Run `contracts:verify` after promotion; confirm no malformed-row findings.

### Verification
- [ ] Run a no-op build on a project with `_navigation-spec.json` containing grouped cities; confirm composition validator passes with a `dataSource`-bearing section.
- [ ] Confirm `dev-build-astro` writes the derived dataset and the section renders against it.
- [ ] Confirm an empty nav-spec node referenced by `dataSource` HALTs at composition-validator time, not at silent render.
- [ ] Confirm a generated `<projection>.json` with no consuming section fails `verify-composition-coverage.js`.
- [ ] Confirm a unit spec that asks the writer to enumerate cities HALTs at `extract-unit-specs`.
- [ ] Confirm absence of `navigation.md` (no nav-spec produced) leaves the rule inert — sections that don't declare `dataSource` still work.

### Regression Preservation
- [ ] Existing `composition-v1` and `template-composition-v1` sections without `dataSource` continue to work unchanged.
- [ ] `NAV_PARITY_DRIFT` gate still fires on header drift.
- [ ] `MISSING_NAV_SPEC` HALT semantics unchanged.
- [ ] Writer-template fields that legitimately describe editorial framing (eyebrow, headline, intro prose, CTA text) are not flagged.
- [ ] No existing skill names, paths, or schema fields are renamed; only additive changes.
- [ ] `navigation.json` and other shared base artifacts under `src/data/shared/` are not affected by the new orphan-dataset rule (it scopes only to declared canonical projection outputs).

## Decision Gates / Open Questions

- **G1: RESOLVED.** `canonical-data-sources.md` names `navigation-spec-v1` as the only initial canonical source; future canonical sources are documented as extension points without being implemented in this issue.
- **G2: RESOLVED.** Initial projection vocabulary lands `county-grouped-cities` only (covers the county-hub city directory consumer and the `service-area-grid` in sibling `P-draft-canonical-local-business-sections`). Footer-column and flat-link-list cases are documented as extension points; contract-test fixtures (Workstream 6) prove the vocabulary is shape-pluggable without forcing a second production projection.
- **G3: RESOLVED.** `kind: "canonical"` is enough for v1. Other `kind` values are deferred until a concrete second-kind consumer exists.
- **G4: RESOLVED.** Writer-side refusal severity is HALT. WARN would risk the silent-suppression bug returning under load.

## Acceptance Criteria

- A project with a populated `_navigation-spec.json` produces a populated county-hub city directory automatically when its composition section declares `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" }`.
- The writer template does not enumerate cities anywhere; `extract-unit-specs` refuses to emit structured enumeration fields against canonical entity sets.
- Removing a city from `navigation.md` removes it from every section that references it on the next build; no writer edit required.
- An empty or absent nav node referenced by a `dataSource`-bearing section HALTs at validator time with a clear error pointing at the canonical-data-sources doc.
- Gate 8 fails when a `dataSource` projection is bound to a component whose typed Props cannot consume that projection's shape — Props are the source of truth.
- `verify-composition-coverage.js` fails when a declared canonical projection output has no consuming composition section.
- `_vocabulary-manifest.json` reflects `dataSource` sections; no parallel manifest is introduced.
- Contract-test fixtures exercise county-grouped (production), a second shape (fixture-only), an empty-source HALT path, and a Props-mismatch failure.
- `.claude/docs/canonical-data-sources.md` exists and is linked from `reference-index.md`, `framework-overview.md`, and `llm-context.md`.
- Phase Contracts: `contracts:verify` passes with the four advisory rows in place after Workstream 7's first step, then passes with blocking rows after Workstream 7's last step using `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, and meta-skill upkeep gate `meta-update-skill-subroutines`.

## Done Means

- Synthesis of `claude.md` and `codex.md` is recorded above; all real forks are resolved.
- Resolved plan lists the exact file diffs by path under `.claude/docs/`, `.claude/skills/design-create-compositions/`, `.claude/skills/dev-build-astro/`, `.claude/skills/write-content/`, and `.claude/workspaces/`.
- Implementation phase opens with `I-draft-canonical-geo-source` and inherits this plan's checklist as the execution contract.
- Phase Contracts acceptance: blueprint advisory rows added at Workstream 7's first step; rows promoted to blocking at Workstream 7's last step using the prescribed literals; `contracts:verify` clean at both checkpoints.

## Framework Anchors

### Skills

- `.claude/skills/design-create-compositions/SKILL.md` — emits `_navigation-spec.json` and currently owns `navigation-spec-v1` definition.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — owns Gates 1-7; will own new Gate 8 for canonical-source coherence and the extended `_vocabulary-manifest.json` output.
- `.claude/skills/design-create-compositions/kit/contracts.md` — composition-v1 / template-composition-v1 schemas and `navigation-spec-v1` shape.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — owns Step 2.5 (nav extraction) and Step 1.6 (parity gate); will own derived-dataset sub-step.
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` — JSON data file patterns consumed by section components.
- `.claude/skills/dev-build-astro/kit/contracts.md` — typed-Props binding contract; component Props as Gate 8's source of truth.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` and `verification-gates.json` — render-coverage gate; will own the canonical-source coverage rule.
- `.claude/skills/write-content/SKILL.md` and `subroutines/prep/extract-unit-specs.md` — unit-spec generation; will own writer-side refusal.
- `.claude/skills/arch-create-ia/subroutines/mapping/sab-service-areas.md` — SAB IA upstream producer of `navigation.md`.
- `.claude/skills/design-create-components/` — canonical component library; consumes `_navigation-spec.json` already for nav-component coverage gating.

### Documentation

- `.claude/docs/reference-index.md` — index that will gain the new canonical-data-sources entry.
- `.claude/docs/framework-overview.md` — vocabulary anchor; will gain a Quick Reference row.
- `.claude/docs/llm-context.md` — agent-facing vocabulary surface; will gain a Key Rules line.
- `.claude/docs/concepts.md` — candidate companion landing place for the principle if scoped narrowly.
- `.claude/docs/validation.md` — references the `verify-composition-coverage.js` gate; will reflect the canonical-source coverage extension.

### Workflow

- `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — already verifies `_navigation-spec.json` shape and presence; no changes expected.
- `.claude/workflow/skill-dependencies.yaml` — references `_navigation-spec.json` in dev-build-astro deps; no changes expected.
- `.claude/workflow/scripts/contracts-verify.ts` — `CROSS_CHECK_MATRIX` validates the `enforced_by` / `blocks_at_kind` pairing used for Workstream 7's promotion.

### Principles

- `.claude/skills/_principles/principles-dev.md` — "Read Before Write" and "Copy, Don't Re-Implement" already endorse single-source consumption; the new rule extends that posture to data-source selection.

### Root Artifacts

- None expected. No schema-version bump, no package.json changes.

## Doc/Code Tensions

- **Schema contract vs. consumer coverage.** `composition-validator` Gate 5 enforces `_navigation-spec.json` structure but says nothing about whether *consumers other than the header* are using it. The framework currently ships a contract whose enforcement stops at the header boundary. Gate 8 extends the contract to non-header consumers via composition-level `dataSource`.
- **`navigation.json` rename in dev-build-astro vs. derived datasets here.** `dev-build-astro/content-extraction` already renames `_navigation-spec.json` → `src/data/shared/navigation.json`. That output is header-shaped. The new derived datasets are projection-shaped. The naming `navigation.json` is fine for the header but is not reused for projections; new files live at `src/data/shared/<projection>.json`. The orphan-dataset coverage rule (Workstream 4) is scoped to declared canonical projection outputs only — `navigation.json` is excluded.
- **Sibling-issue overlap.** `P-draft-nav-rendering-layer` proposes rewiring the canonical header to honor `type/groups/categories`. That work consumes `src/data/shared/navigation.json` directly. This issue's derived datasets are a different output. Both can land independently if naming stays distinct.
- **Planning brief vs. live Phase Contracts rows — RESOLVED INTO WORKSTREAM 7.** The brief's earlier "advisory row carried" framing was upstream-of-implementation; the four named blueprint advisory tables are currently empty for this issue. Workstream 7's first ordered step adds those advisory rows; its last ordered step promotes them to blocking atomically with the runtime pieces being proven. No standing tension remains; this is now an execution step.

## Addendum Log

- Imported from `issues/P-draft-canonical-geo-source.md` (seed report) on planning kickoff.
- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-22: Codex independent planning pass recorded a live Phase Contracts tension after checking the advisory tables in the four named blueprints.
- 2026-05-22: Codex rebuttal addendum written against Claude's independent position.
- 2026-05-22: Claude rebuttal addendum written engaging the four substantive forks beyond the advisory-row carry; added Fork 4 component-projection-compatibility sharpening and minimum-two-projections divergence.
- 2026-05-22: Round 2 rebuttal-of-rebuttal exchange under operator-invoked deeper-debate exception. Codex narrowed Claude's orphan-dataset check to declared canonical projection outputs and pushed back on `acceptedProjections` as a parallel schema; Claude pushed back on the "subordinate" Phase Contracts framing in favor of atomic promotion.
- 2026-05-22: Planning synthesis pass rewrote `plan.md` as one coherent decision brief. Resolved Fork A (Props as Gate 8 source of truth), Fork B (one production projection plus contract-test fixtures), Fork C (atomic-promotion framing for Phase Contracts). Eight workstreams added with Workstream 7 owning the atomic Phase Contracts advisory-add (first step) and blocking-promotion (last step).
