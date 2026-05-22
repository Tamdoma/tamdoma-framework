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

**Decision trigger:** Both consultants agree on (a) which framework surfaces own the wiring, (b) where the verifier rule lives, and (c) where the canonical-source contract is documented. Then planning synthesis can proceed.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` carries an advisory row for `composition-maps` / `development-data-extraction` with `reason_blocking_not_owned: owner created by issue P-draft-canonical-geo-source. Promotion criterion: Runtime owner lands when `dataSource` validation, derived-dataset generation, and writer-side canonical-source refusal are implemented and covered by the build/composition verification lane.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

- Establish the contract: *if a piece of structured data is canonically present in `_navigation-spec.json`, every framework-owned section component that renders that data must consume the navigation spec, not a writer-authored copy.*
- Identify every framework-owned section component (current or planned) that renders link inventories already represented in `_navigation-spec.json`. Examples: county-hub city directory, service-area grid (per sibling `P-draft-canonical-local-business-sections`), footer link columns, "more services" cross-link sections, sitemap pages.
- Specify the wiring path through `dev-build-astro`'s content-extraction phase so canonical-source datasets are derived once and consumed by all section components that need them.
- Update `design-create-compositions`' composition validator to enforce the rule structurally: a composition section that declares a canonical-source-bound component must not also declare a writer-content `content_source` for the link inventory.
- Update `write-content`'s unit-spec extraction to flag (and refuse to emit) writer-template instructions that ask the writer to enumerate entities already enumerated in navigation data.
- Document the rule explicitly in `.claude/docs/` and surface it in `reference-index.md`.

- Phase Contracts refresh: `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` owns the advisory Phase Contracts row for `composition-maps` / `development-data-extraction`; promotion waits on `owner created by issue P-draft-canonical-geo-source` with `Promotion criterion: Runtime owner lands when `dataSource` validation, derived-dataset generation, and writer-side canonical-source refusal are implemented and covered by the build/composition verification lane.`

## Non-Goals

- Not changing `navigation-spec-v1` schema fields.
- Not removing writer authorship of editorial framing (eyebrow copy, county descriptors, intro paragraphs, CTA text) for these sections.
- Not introducing a new top-level data deliverable; the navigation spec already exists.
- Not building the canonical section components themselves (that work belongs to sibling `P-draft-canonical-local-business-sections`).

## Deliverables

1. A short framework doc — proposed path `.claude/docs/canonical-data-sources.md` — that names the rule, lists current canonical sources (starting with `navigation-spec-v1`), and gives examples of consumer-component wiring.
2. Updates to `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` describing a "derived datasets from canonical sources" sub-step that produces `src/data/shared/<derived>.json` files from the navigation spec for link-inventory sections.
3. Updates to `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` adding a new gate that detects the parallel-source anti-pattern.
4. Updates to `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` adding a verifier that refuses to emit unit-spec fields that ask the writer to enumerate cities, services, industries, or any other entity present in canonical navigation data.
5. Reference-index entry pointing at the new canonical-data-sources doc.
6. A migration note explaining how existing consumers retire writer-side enumeration fields.

## Inputs Reviewed

- Seed report: `issues/P-draft-canonical-geo-source.md` (imported).
- `.claude/docs/reference-index.md` — skill, principle, and doc anchor map.
- `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` — framework vocabulary anchoring.
- `.claude/skills/design-create-compositions/SKILL.md` and `kit/contracts.md` — `navigation-spec-v1` definition and the `_navigation-spec.json` production contract (mandatory when `navigation.md` exists; HALT otherwise).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 5 (Navigation Spec) already enforces structure but not consumption.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — current `_navigation-spec.json -> src/data/shared/navigation.json` flow and `NAV_PARITY_DRIFT` gate.
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` — the existing per-page JSON data pattern used by section components.
- `.claude/skills/write-content/SKILL.md` and `subroutines/prep/extract-unit-specs.md` — where writer enumeration would be asked for.
- `.claude/skills/arch-create-ia/subroutines/mapping/sab-service-areas.md` — SAB IA generates the source `navigation.md` that becomes `_navigation-spec.json`.
- `.claude/skills/_principles/principles-dev.md` — "Read Before Write" and "Copy, Don't Re-Implement" support the proposed contract.
- Sibling seed reports `issues/P-draft-canonical-local-business-sections.md` (defines the consuming `service-area-grid` component) and `issues/P-draft-nav-rendering-layer.md` (parallel render-half contract gap in the canonical header).

## Findings

1. **`navigation-spec-v1` already is the canonical link-inventory source.** Production is mandatory when `navigation.md` exists; absence HALTs `composition-validator` with `MISSING_NAV_SPEC`. The schema captures grouping (`dropdown.groups[]`, `mega-menu.categories[]`) and labels verbatim from the IA. This is more than a header data source — it is the structural roll-up of every routable link the IA produced, grouped semantically.
2. **The framework already enforces nav-spec → navigation.json parity at build time** (`Step 1.6: Verify Navigation Parity` in `content-extraction.md`, with `NAV_PARITY_DRIFT` as a hard halt). The mechanism for "read from canonical nav source" exists; it is just narrowly scoped to header navigation rather than to link-inventory sections generally.
3. **Composition JSON has no current contract that says "this section's data comes from a canonical source, not from `content_source`."** Every section in `composition-v1` ties to either `content_source` or `content_mapping`, both of which point at writer-authored content. There is no opt-in marker for nav-spec-derived sections.
4. **Writer-side enumeration is silently invited.** Nothing in `write-content/prep/extract-unit-specs.md` prevents a unit spec from including a field like `citiesInCountyWithOfficeCleaning: []` for the writer to fill. Empty defaults plus conditional rendering produce the exact silent-suppression failure mode the seed report describes.
5. **`navigation-spec-v1` carries semantic grouping the IA tree does not.** Cities grouped under counties show up as `dropdown.groups[]` (header) or footer `columns[]` (footer). The IA page tree by itself does not encode that grouping; it only encodes the routes. So nav-spec is the structurally correct source for "county-grouped city directory" rendering — even though one could in theory walk the IA tree by URL prefix.
6. **There is a related-but-distinct problem in the sibling issue `P-draft-nav-rendering-layer`:** the canonical header itself does not consume the `type`, `categories`, `groups` fields. This issue and that issue share the contract "honor what the spec encodes" but target different consumers (sections here, header there). They should be implemented in parallel under one named contract.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` carries an advisory row for `composition-maps` / `development-data-extraction` with `reason_blocking_not_owned: owner created by issue P-draft-canonical-geo-source. Promotion criterion: Runtime owner lands when `dataSource` validation, derived-dataset generation, and writer-side canonical-source refusal are implemented and covered by the build/composition verification lane.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Decision Framing

Four real forks to resolve in synthesis:

1. **Primary canonical source for link inventories — nav-spec, IA site-tree, or both?**
   The seed report assumes nav-spec. The IA page tree is arguably more fundamental (it lists every page), but it does not encode semantic grouping. Recommend declaring `_navigation-spec.json` the primary canonical source for *grouped* link inventories, and the IA site-tree the primary canonical source for *flat* full-route listings (sitemaps). One canonical source per axis, not "use either".

2. **Where do canonical-source derived datasets live at build time?**
   Option A: Section components read `src/data/shared/navigation.json` directly (already produced by `dev-build-astro/content-extraction`) and slice it themselves.
   Option B: `content-extraction` produces additional derived files like `src/data/shared/geo-directory.json` shaped specifically for the consuming section's prop interface.
   Option C: `design-create-compositions` resolves the canonical-source data at composition time and writes it into the composition JSON.
   Recommend B: derived datasets stay close to nav-spec extraction (already a single-writer pre-pass per the concurrency note), keep section components simple prop consumers, and avoid bloating composition JSON with content payload.

3. **Where does the new verifier rule live — composition validator, write-content extraction, or both?**
   Recommend **both**, with different severities. `write-content/prep/extract-unit-specs` should refuse to emit writer-side enumeration fields for entities present in nav data (a `HALT: CANONICAL_SOURCE_VIOLATION`). `design-create-compositions/finalize/composition-validator` should add a coverage check: if a section's component is annotated `canonicalSource: navigation-spec-v1` and the nav spec is empty or absent, HALT with a loud error rather than rendering empty.

4. **How is a section component declared "canonical-source-bound"?**
   Option A: Component metadata in `_component-map.json` carries a `canonicalSource` field that the validator and `dev-build-astro` read.
   Option B: The composition section entry carries `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" }` instead of `content_source`.
   Recommend B: keep canonical-source binding at the composition level (one composition file shows the full data wiring for a page), with the validator using `_component-map.json` to confirm the component supports the declared projection.

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Workstreams

### Workstream 1 — Contract & Doc
- Author `.claude/docs/canonical-data-sources.md` with the rule, the current canonical sources (`navigation-spec-v1` only, for now), and a "how a consumer-component is wired" worked example.
- Add the entry to `.claude/docs/reference-index.md` under `Documentation`.
- Cross-link the new doc from `framework-overview.md`'s "Key Concepts" table.

### Workstream 2 — Composition JSON Wiring
- Add an optional `dataSource` field to the composition-v1 section schema in `design-create-compositions/kit/contracts.md`. Shape: `{ kind: "canonical", source: "navigation-spec-v1", projection: "<named-projection>" }`. When present, `content_source` must be absent for the same section.
- Add Gate 8: Canonical Source Coherence to `composition-validator.md`. Detects mutual exclusion violations, validates that named projections are recognized, and HALTs if a section declares a canonical source while the corresponding nav-spec node is missing or empty.

### Workstream 3 — Build-Time Derived Datasets
- Extend `dev-build-astro/subroutines/phases/content-extraction.md` with a new sub-step "Derived canonical datasets" that runs after Step 2.5 (Navigation Structure Extraction) and writes `src/data/shared/<projection>.json` files for each projection a composition section declares.
- Define the initial projection vocabulary: `county-grouped-cities` (from `dropdown.groups[]` or `footer.columns[]`), `flat-link-list` (from `desktop.items[]` filtered by `type: link`), `category-grouped-services` (from `dropdown.groups[]` under a services parent). Document each projection's input slice and output shape.
- Add a parity-style gate: every projection that a composition declares must produce a non-empty derived dataset, else HALT.

### Workstream 4 — Writer-Side Refusal
- Update `write-content/subroutines/prep/extract-unit-specs.md` to scan generated unit specs for fields that ask for enumeration of cities, services, industries, or any other entity present in the IA's navigation graph. Refuse to emit those fields (HALT with `CANONICAL_SOURCE_VIOLATION`, naming the offending field and pointing the operator at canonical-data-sources.md).
- Document the rule in `.claude/skills/write-content/kit/contracts.md` so any future writer-template change is visibly bound.

### Workstream 5 — Migration Aid
- One-page migration note in the new canonical-data-sources doc: how a consumer with legacy writer-enumerated cities removes the enumeration and adopts `dataSource`.
- Note that this issue does not itself canonicalize section components; the consuming components land in sibling issue `P-draft-canonical-local-business-sections`.

## Dependencies

- This issue defines the contract that `P-draft-canonical-local-business-sections` consumes. That sibling issue cannot be implemented cleanly until the `dataSource` field and projection vocabulary exist.
- `P-draft-nav-rendering-layer` is parallel work and shares the principle "honor what the spec encodes". Coordinate naming so both fixes reference the same contract name.
- No schema versioning changes needed; `composition-v1` gains an optional field (additive, backward compatible).

## Detailed Checklist

### Documentation
- [ ] Write `.claude/docs/canonical-data-sources.md` covering: rule, current canonical sources, projection vocabulary, worked example, migration note, links to consumers.
- [ ] Add `canonical-data-sources.md` row to `.claude/docs/reference-index.md` under Documentation.
- [ ] Add "Canonical data source" entry to the Quick Reference table in `.claude/docs/framework-overview.md`.
- [ ] Add the rule summary to `.claude/docs/llm-context.md` under Key Rules.

### Composition Contract
- [ ] Update `.claude/skills/design-create-compositions/kit/contracts.md` to specify the optional `dataSource` section field and the mutual exclusion with `content_source`.
- [ ] Update `.claude/skills/design-create-compositions/SKILL.md` Step 4 example to show one section using `dataSource` instead of `content_source`.
- [ ] Update `composition-validator.md` Gate sequence: add Gate 8 (Canonical Source Coherence) with mutual-exclusion check, projection-name validation, and required-non-empty-projection check.
- [ ] Wire `composition-validator` to fail loudly (HALT) rather than emit empty.

### Build-Time Wiring
- [ ] Update `dev-build-astro/subroutines/phases/content-extraction.md` with a "Derived canonical datasets" step after Step 2.5.
- [ ] Document the initial projection vocabulary inline in the same file plus a quick-reference table in `dev-build-astro/libraries/content-separation-patterns.md`.
- [ ] Specify the output file pattern: `src/data/shared/<projection>.json`.
- [ ] Add a `CANONICAL_DATASET_EMPTY` HALT for declared projections that resolve to empty datasets.
- [ ] Mark the derived-dataset writer as single-writer pre-pass (same constraint as `navigation.json`).
- [ ] Extend the parity gate: every projection declared in any composition must produce its derived dataset.

### Writer-Side Refusal
- [ ] Update `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` with a refusal check.
- [ ] Define the entity-set to scan against (IA navigation graph entries: cities-in-counties, services-in-categories, industries-in-categories).
- [ ] Emit `HALT: CANONICAL_SOURCE_VIOLATION` with the offending field name and a pointer to `canonical-data-sources.md`.
- [ ] Mention the rule in `.claude/skills/write-content/kit/contracts.md`.

### Verification
- [ ] Run a no-op build on a project with `_navigation-spec.json` containing grouped cities; confirm composition validator passes with a `dataSource`-bearing section.
- [ ] Confirm `dev-build-astro` writes the derived dataset and the section renders against it.
- [ ] Confirm an empty nav spec HALTs at composition-validator time, not at silent render.
- [ ] Confirm a unit spec that asks the writer to enumerate cities HALTs at `extract-unit-specs`.
- [ ] Confirm absence of `navigation.md` (no nav-spec produced) leaves the rule inert — sections that don't declare `dataSource` still work.

### Regression Preservation
- [ ] Existing `composition-v1` sections without `dataSource` continue to work unchanged.
- [ ] `NAV_PARITY_DRIFT` gate still fires on header drift.
- [ ] `MISSING_NAV_SPEC` HALT semantics unchanged.
- [ ] Writer-template fields that legitimately describe editorial framing (eyebrow, headline, intro prose, CTA text) are not flagged.
- [ ] No existing skill names, paths, or schema fields are renamed; only additive changes.

## Decision Gates / Open Questions

- **G1:** Confirm `_navigation-spec.json` is the only initial canonical source named in `canonical-data-sources.md`, or whether the doc should also enumerate future canonical sources (e.g., business data, design tokens) for shape symmetry.
- **G2:** Confirm projection vocabulary fits the immediate consumer (`service-area-grid`) and at least one footer-column case before merging.
- **G3:** Confirm whether `dataSource` should support more than canonical-source-bound (e.g., business-data-bound) at the same field, or whether kind=canonical is enough for v1.
- **G4:** Confirm severity of the writer-side refusal: HALT (recommended) vs. WARN. HALT is loud and safe; WARN risks the silent-suppression bug returning under load.

## Acceptance Criteria

- A project with a populated `_navigation-spec.json` produces a populated county-hub city directory automatically when its composition section declares `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" }`.
- The writer template does not enumerate cities anywhere; `extract-unit-specs` refuses to emit such fields.
- Removing a city from `navigation.md` removes it from every section that references it on the next build; no writer edit required.
- An empty or absent nav node referenced by a `dataSource`-bearing section HALTs at validator time with a clear error pointing at the canonical-data-sources doc.
- `.claude/docs/canonical-data-sources.md` exists and is linked from `reference-index.md`, `framework-overview.md`, and `llm-context.md`.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Done Means

- Synthesis of `claude.md` and `codex.md` agrees on the four forks above.
- Resolved plan lists the exact file diffs by path under `.claude/docs/`, `.claude/skills/design-create-compositions/`, `.claude/skills/dev-build-astro/`, and `.claude/skills/write-content/`.
- Implementation phase opens with `I-draft-canonical-geo-source` and inherits this plan's checklist as the execution contract.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `composition-maps` / `development-data-extraction`, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/design-create-compositions/SKILL.md` — emits `_navigation-spec.json` and currently owns `navigation-spec-v1` definition.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — owns Gates 1-7; will own new Gate 8 for canonical-source coherence.
- `.claude/skills/design-create-compositions/kit/contracts.md` — composition-v1 schema and `navigation-spec-v1` shape.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — owns Step 2.5 (nav extraction) and Step 1.6 (parity gate); will own derived-dataset sub-step.
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` — JSON data file patterns consumed by section components.
- `.claude/skills/write-content/SKILL.md` and `subroutines/prep/extract-unit-specs.md` — unit-spec generation; will own writer-side refusal.
- `.claude/skills/arch-create-ia/subroutines/mapping/sab-service-areas.md` — SAB IA upstream producer of `navigation.md`.
- `.claude/skills/design-create-components/` — canonical component library; consumes `_navigation-spec.json` already for nav-component coverage gating (`gap-analysis.md`).

### Documentation

- `.claude/docs/reference-index.md` — index that will gain the new canonical-data-sources entry.
- `.claude/docs/framework-overview.md` — vocabulary anchor; will gain a Quick Reference row.
- `.claude/docs/llm-context.md` — agent-facing vocabulary surface; will gain a Key Rules line.
- `.claude/docs/concepts.md` — candidate companion landing place for the principle if scoped narrowly.

### Workflow

- `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — already verifies `_navigation-spec.json` shape and presence; no changes expected.
- `.claude/workflow/skill-dependencies.yaml` — references `_navigation-spec.json` in dev-build-astro deps; no changes expected.

### Principles

- `.claude/skills/_principles/principles-dev.md` — "Read Before Write" and "Copy, Don't Re-Implement" already endorse single-source consumption; the new rule extends that posture to data-source selection.

### Root Artifacts

- None expected. No schema-version bump, no package.json changes.

## Doc/Code Tensions

- **Schema contract vs. consumer coverage.** `composition-validator` Gate 5 enforces `_navigation-spec.json` structure but says nothing about whether *consumers other than the header* are using it. The framework currently ships a contract whose enforcement stops at the header boundary. This issue extends the contract to non-header consumers.
- **`navigation.json` rename in dev-build-astro vs. derived datasets here.** `dev-build-astro/content-extraction` already renames `_navigation-spec.json` -> `src/data/shared/navigation.json`. That output is header-shaped. The new derived datasets are projection-shaped. The naming `navigation.json` is fine for the header but should not be reused for projections; new files belong at `src/data/shared/<projection>.json` to avoid implying the projection is the header dataset.
- **Sibling-issue overlap.** `P-draft-nav-rendering-layer` proposes rewiring the canonical header to honor `type/groups/categories`. That work consumes `src/data/shared/navigation.json` directly. This issue's derived datasets are a different output. Both can land independently if naming stays distinct.

## Addendum Log

- Imported from `issues/P-draft-canonical-geo-source.md` (seed report) on planning kickoff.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

