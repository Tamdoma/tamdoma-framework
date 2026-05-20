# Position

The framework already pays for navigation data to exist as a canonical, typed, validated artifact. The bug in the seed report is not a missing feature — it is a *coverage gap* in who is allowed to consume that artifact. The fix is to widen the consumer set, not to invent new infrastructure.

`_navigation-spec.json` is produced under a hard contract (`MISSING_NAV_SPEC` HALT on absence when `navigation.md` exists), parity-checked against its source during `dev-build-astro/content-extraction` (`NAV_PARITY_DRIFT`), and structurally validated by `composition-validator` Gate 5. It is, by every measurable framework signal, *intended* to be the canonical link-inventory surface. What the framework lacks is (1) a way for a composition section to *declare* "my data comes from there, not from writer copy" and (2) a single verifier that refuses the parallel-source anti-pattern when it appears.

The seed report's local fix — pointing the county-hub section at the navigation module — was a five-line change. That is the right signal: the framework infrastructure is ~5% off, not 50%. Synthesis should resist the temptation to redesign data ownership; it should specify the smallest possible additive change that closes the silent-suppression failure mode.

# Recommended Direction

I recommend an **additive, four-surface change** anchored in the host-codebase patterns the framework already uses for navigation:

1. **One new doc** — `.claude/docs/canonical-data-sources.md` — names the rule and the (currently single-entry) list of canonical sources. Cross-linked from `reference-index.md`, `framework-overview.md`, and `llm-context.md`. Doc cites `composition-validator.md` (`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`) and `content-extraction.md` (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`) as the enforcement surfaces.

2. **One additive composition-v1 field** — optional `dataSource` per section. Shape: `{ kind: "canonical", source: "navigation-spec-v1", projection: "<named>" }`. Mutually exclusive with `content_source`. Defined in `.claude/skills/design-create-compositions/kit/contracts.md`. This single field is the entire declaration mechanism — no component-map changes, no new schema version.

3. **One new content-extraction sub-step** — under `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, after the existing Step 2.5 (Navigation Structure Extraction). It walks every composition's `dataSource` declarations, resolves the named projection against the in-memory nav spec, and emits one `src/data/shared/<projection>.json` per projection. Single-writer pre-pass, exactly like `navigation.json` already is per the concurrency note.

4. **One new validator gate plus one new writer-side refusal** — Gate 8 in `composition-validator.md` enforces mutual exclusion plus non-empty projections. `write-content/subroutines/prep/extract-unit-specs.md` refuses to emit unit-spec fields that enumerate entities already in the nav graph. Both fail with explicit HALT codes (`CANONICAL_SOURCE_VIOLATION` for the writer side; `CANONICAL_DATASET_EMPTY` for the validator side).

**On the four forks in `plan.md`:**

- **F1 (which canonical source).** Nav-spec is the right primary source for *grouped* link inventories. The IA site-tree is the right primary source for *flat* full-route listings (sitemaps), but that case is not yet a real consumer surface, so v1 of the doc lists only `navigation-spec-v1` and reserves a clear extension point. Declaring two sources up front before either has a second consumer would be premature shape-fitting (`.claude/skills/_principles/principles-dev.md` "Simplicity Is Maintainability").
- **F2 (where derived datasets live).** Option B (build-time derived JSON at `src/data/shared/<projection>.json`). This sits inside the same single-writer pre-pass that already produces `navigation.json`, keeps section components as plain prop consumers (consistent with the existing JSON-data pattern in `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md`), and avoids inflating composition JSON with content payload. Option A (let components slice `navigation.json` themselves) bleeds projection logic into every component. Option C (compositions carry data) violates the contracts.md split between *structure* (composition) and *content* (writer / canonical source).
- **F3 (verifier placement).** Both. Writer side stops the bad pattern from being *invited*; validator side stops it from *passing silently*. The seed report's symptom — silent suppression — only happens because nothing fails loudly. Two cheap HALTs at two surfaces costs little and removes the failure mode entirely.
- **F4 (how a section binds).** Composition-level `dataSource`. Pushing the binding into `_component-map.json` couples runtime data routing to design-time component metadata, which is the wrong layer: a single component can legitimately be used both with writer copy and with canonical data on different pages (e.g., a generic link-grid component). The binding belongs where the page is composed, not where the component is described.

# Risks

1. **Projection vocabulary creep.** Every new consuming section may want its own projection name. Mitigation: ship v1 with exactly two projections (`county-grouped-cities`, `category-grouped-services`) sourced from the immediate consumer (`P-draft-canonical-local-business-sections`). Reserve a `## Projection Vocabulary` section in the new doc for additions, but require each new projection to be motivated by a real consumer (`.claude/skills/_principles/principles-dev.md` — Simplicity).
2. **Nav-spec shape drift breaks consumers.** Today `navigation-spec-v1` is stable; tomorrow's edits (e.g., `P-draft-nav-rendering-layer`) may rename fields. Mitigation: keep the projection layer in `content-extraction.md` (single point of change), and add a brief note in `kit/contracts.md` saying that adding consumers does not freeze the schema — the projection layer absorbs schema deltas.
3. **Writer-side refusal false positives.** A legitimate editorial field like `featuredCityCallout` (one writer-authored city blurb) could trip a naive city-name scan. Mitigation: refusal scans for *enumeration shape* (array-typed field requesting multiple entities present in nav) rather than for *single-value mentions*. Document the heuristic in the new doc.
4. **Empty-nav HALT noise on fresh runs.** A project halfway through bootstrap may have an empty nav spec. Mitigation: Gate 8 fires only when a composition section *declares* `dataSource`. Compositions without that declaration are untouched. Fresh-bootstrap projects won't declare `dataSource` until the consuming components exist, so the gate stays inert by construction.
5. **Sibling-issue coupling.** This issue defines the contract that `P-draft-canonical-local-business-sections` consumes. If that sibling lands first, it will hard-code a parallel pattern. Mitigation: explicit dependency note (already captured in `plan.md` Dependencies) and synthesis sequencing — this issue's implementation must merge before the sibling's.

# Simpler Alternative

If the framework wants to defer touching three skills, a smaller v0 is viable: **add only the writer-side refusal in `extract-unit-specs.md` plus the new doc.** That alone prevents future consumer projects from authoring writer-side enumeration fields and stops the silent-suppression bug from being introduced. The composition `dataSource` field and the derived-dataset pipeline can wait until the consuming sibling component lands.

**Why I do not recommend the simpler alternative as the primary path:** it leaves existing consumers (the project in the seed report) without a migration target. The framework would say "don't do this" but not "here's where to read from instead." Operators would still hand-wire each section to `navigation.json` and slice it inline. That violates the single-source-of-truth principle the issue is trying to honor — it just moves the violation from writer copy into section component bodies.

The simpler alternative is acceptable only if synthesis chooses to defer the consumer wiring entirely (i.e., `P-draft-canonical-local-business-sections` is delayed indefinitely). Otherwise the four-surface plan is the correct net-complexity choice.

# Checklist

- [ ] Author `.claude/docs/canonical-data-sources.md` with: rule, currently-canonical sources, projection vocabulary table (with `county-grouped-cities` and `category-grouped-services` initially), worked example wiring one section through composition + derived dataset + component prop, migration note for legacy writer-enumerated fields.
- [ ] Add the new doc to `.claude/docs/reference-index.md` Documentation table.
- [ ] Add one row to the Quick Reference table in `.claude/docs/framework-overview.md`.
- [ ] Add one Key Rules bullet in `.claude/docs/llm-context.md`.
- [ ] Update `.claude/skills/design-create-compositions/kit/contracts.md` composition-v1 section schema with optional `dataSource` field and mutual-exclusion note.
- [ ] Update one SKILL.md example in `.claude/skills/design-create-compositions/SKILL.md` Step 4 to show `dataSource` usage on a section.
- [ ] Add Gate 8 (Canonical Source Coherence) to `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`. HALT codes: `CANONICAL_SOURCE_CONFLICT` (both `content_source` and `dataSource` present), `CANONICAL_PROJECTION_UNKNOWN`, `CANONICAL_DATASET_EMPTY`.
- [ ] Add "Derived canonical datasets" sub-step to `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` right after Step 2.5. Mark single-writer pre-pass.
- [ ] Add the projection vocabulary as a small lookup table in the same file (or in a sibling `libraries/content-separation-patterns.md` row), with each entry naming: input slice from nav spec, output JSON shape, expected consumer.
- [ ] Add `CANONICAL_DATASET_EMPTY` HALT for projections referenced by compositions but resolving to empty data.
- [ ] Update `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` with the entity-enumeration refusal. Scan for: any unit-spec field whose value is an array-typed enumeration matching entries in IA's `navigation.md` graph. HALT with `CANONICAL_SOURCE_VIOLATION`.
- [ ] Add a one-line rule note to `.claude/skills/write-content/kit/contracts.md` pointing at `canonical-data-sources.md`.
- [ ] Verification: dry-run a fixture project where a composition declares `dataSource: county-grouped-cities` and confirm (a) validator passes, (b) derived dataset writes, (c) consumer component renders, (d) removing a city from nav removes it from the rendered section.
- [ ] Verification: dry-run a fixture project where a unit spec carries `citiesInCountyWithOfficeCleaning` and confirm `extract-unit-specs` HALTs with `CANONICAL_SOURCE_VIOLATION`.
- [ ] Regression check: `NAV_PARITY_DRIFT`, `MISSING_NAV_SPEC`, and the existing `navigation.json` flow are unchanged.
- [ ] Cross-link with sibling issues: `P-draft-canonical-local-business-sections` (consumer) and `P-draft-nav-rendering-layer` (parallel contract gap).

## Rebuttal Addendum

Pending Codex's independent position. Will respond to Codex's planning take only (not to Codex's rebuttal) during the planning rebuttal pass.

## Addendum Log

- Initial independent planning position written from `planning/plan.md` (this folder) and live framework surfaces. No peer file read.
