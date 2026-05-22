# Implementation Brief — Canonical Geo Source

## Inherited Intent Snapshot

**Requested change:** Implement the canonical-source contract decided during planning so that framework-owned section components consume link inventories from `_navigation-spec.json` instead of writer-authored content. The contract surfaces are: optional composition-level `dataSource` field, composition-validator extension (Gates 4, 7, and new Gate 8), build-time derived datasets sub-step in `dev-build-astro`, writer-side refusal in `extract-unit-specs`, two-sided coverage verification, and atomic Phase Contracts promotion across four blueprints.

**Execution outcome sought:** A fresh framework build emits the new `canonical-data-sources.md` doc, the additive `dataSource` composition field, the derived-dataset content-extraction sub-step in `dev-build-astro` (`Step 2.6`), new composition validator behavior across Gates 4 / 7 / 8, and writer-side refusal in `extract-unit-specs` sourced from the IA. A fixture project with a populated nav spec renders a county-hub city directory section without writer enumeration; the validator and writer-side refusal both HALT loudly when violated; the coverage verifier catches both forward (missing dataset) and reverse (orphan projection) drift; the four blueprint advisory rows are added first and promoted to blocking last, atomically with the runtime pieces being proven by the seven contract-test fixtures.

**Why this implementation matters now:** Silent-suppression of section content based on writer-authored enumeration of nav-resident entities is the exact failure mode the seed report observed. Until the contract is enforced at validator, build, writer, and coverage-script surfaces, every future link-inventory section is one missing field away from rendering empty with no warning. The implementation closes that failure mode.

**Constraints and exclusions:**
- No schema-version bump on `composition-v1` or `template-composition-v1` (additive optional field only).
- No schema-version bump on `_vocabulary-manifest.json` unless the consumer-grep in Step 4 finds a downstream parser that hard-validates the `source` enum (in which case bump `version: 2` → `version: 3` and gate strict-mode behavior on the schema version).
- No rename of any existing skill, subroutine, schema field, or framework file.
- No new framework dependency.
- No changes to the canonical site header — that work lives in sibling `P-draft-nav-rendering-layer`.
- No canonical section components added in this issue — that work lives in sibling `P-draft-canonical-local-business-sections`.
- No new shared Props-parser primitive is pre-committed. Step 4 first attempts to reuse an existing parser surface in `dev-build-astro`; a narrow `_shared/` extraction is permitted only if no reusable primitive covers the need (host-codebase fit per the Standard Review Sequence).
- No second production projection. `flat-link-list` and `category-grouped-services` are documented as extension points and exercised only as fixture-only second shapes.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Implementation synthesis approved and the issue root promoted to `I-ready-canonical-geo-source` by the issue-state sync rule.

## Implementation Scope

Land the eight planning workstreams as nine ordered execution steps. Steps 1 and 9 are the atomic Phase Contracts pair (advisory rows first, blocking promotion last). Steps 2–8 land the doc, composition contract, validator gates, build-time derived datasets, writer-side refusal, coverage verifier, and contract-test fixtures in dependency order. Touched surfaces:

- `.claude/docs/canonical-data-sources.md` — new file.
- `.claude/docs/reference-index.md` — Documentation table row.
- `.claude/docs/framework-overview.md` — Quick Reference row.
- `.claude/docs/llm-context.md` — Key Rules bullet.
- `.claude/skills/design-create-compositions/kit/contracts.md` — additive `dataSource` field on composition-v1 and template-composition-v1 schemas; mutual-exclusion rule.
- `.claude/skills/design-create-compositions/SKILL.md` — Step 4 example using `dataSource`.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 4 extension, Gate 7 emission extension with Gate-8-gated dataSource entry write, new Gate 8 (Canonical Source Coherence).
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — new `Step 2.6: Derived Canonical Datasets` in the existing single-writer pre-pass, plus `## Execution Model: Three-Phase Split` update.
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` — projection vocabulary table.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — forward + reverse coverage checks for canonical projection outputs; writer-content orphan-check exclusion for canonical-source sections.
- `.claude/skills/dev-build-astro/verification-gates.json` — register the canonical-source coverage rule under `composition-coverage`.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — writer-side refusal sourced from `ia_path` (not `_navigation-spec.json`).
- `.claude/skills/write-content/kit/contracts.md` — one-line cross-reference.
- `.claude/workspaces/website/blueprints/local-business-website.md` — advisory row (Step 1), blocking promotion (Step 9).
- `.claude/workspaces/website/blueprints/national-brand-website.md` — advisory row (Step 1), blocking promotion (Step 9).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — advisory row (Step 1), blocking promotion (Step 9).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — advisory row (Step 1), blocking promotion (Step 9).
- Seven contract-test fixtures placed alongside existing test fixtures for `design-create-compositions`, `dev-build-astro`, and `write-content` per host-codebase fixture conventions.

## Non-Goals

- Building canonical link-inventory section components themselves.
- Rewriting the canonical site header to honor mega-menu / dropdown panel shapes.
- Migrating any specific consumer project's writer content.
- Producing or consuming any new schema version of `composition-v1`, `template-composition-v1`, or `navigation-spec-v1`.
- Shipping a second production projection. `flat-link-list` and `category-grouped-services` remain documented extension points; the fixture-only second-shape projection exists solely to prove the dispatcher is shape-pluggable.
- Pre-committing to a `_shared/` Props-parser extraction. Step 4's Gate 8 Props compatibility check reuses an existing parser surface where one exists; a narrow shared helper is permitted only if no reusable primitive covers the need.

## Deliverables

1. `.claude/docs/canonical-data-sources.md` — rule statement, canonical source (`navigation-spec-v1`), initial production projection (`county-grouped-cities`), documented extension points marked not-yet-implemented, worked example showing a composition section with `dataSource` plus matching component Props, migration note.
2. Doc-table rows in `reference-index.md`, `framework-overview.md`, and `llm-context.md`.
3. `dataSource` field on `composition-v1` and `template-composition-v1` section schemas in `design-create-compositions/kit/contracts.md`, with mutual-exclusion validation rule.
4. `composition-validator.md` extensions: Gate 4 accepts `dataSource` as a third valid alternative; Gate 7 iterates `dataSource` sections and emits canonical entries only after Gate 8 validates each; new Gate 8 (Canonical Source Coherence) covering mutual exclusion, projection-name validation, nav-spec node presence + non-emptiness, and Props-driven projection-to-component compatibility.
5. `content-extraction.md` new `Step 2.6: Derived Canonical Datasets` in the single-writer pre-pass; `## Execution Model: Three-Phase Split` description updated; `content-separation-patterns.md` projection vocabulary table; `CANONICAL_DATASET_EMPTY` HALT.
6. `verify-composition-coverage.js` two-sided coverage extension (forward `dataSource` → dataset; reverse declared canonical projection output → consuming section), writer-content orphan-check exclusion for canonical-source sections, registration in `verification-gates.json` under `composition-coverage`.
7. `extract-unit-specs.md` writer-side refusal sourced from IA via `ia_path`; `CANONICAL_SOURCE_VIOLATION` HALT for structured enumeration fields that duplicate canonical entity sets; cross-reference in `write-content/kit/contracts.md`.
8. Seven contract-test fixtures: (a) county-grouped production, (b) fixture-only second-shape `flat-link-list`, (c) empty-source HALT (`CANONICAL_DATASET_EMPTY`), (d) Props-mismatch HALT (Gate 8), (e) dataSource section with missing generated dataset (verifier forward), (f) declared projection output without consuming section (verifier reverse), (g) writer structured-enumeration refusal (`CANONICAL_SOURCE_VIOLATION`).
9. Phase Contracts advisory rows on the four named blueprints (Step 1) and blocking promotion (Step 9) with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, meta-skill upkeep gate `meta-update-skill-subroutines`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Gate 4 extension breaks legacy structural validation.** Gate 4 items 5–6 currently HALT on missing `content_source` / `content_mapping`. The extended rule HALTs only when a section has NONE of the three alternatives. Mitigation: Step 4 includes a fixture pair confirming each individual variant (`content_source` alone; `content_mapping` alone; `dataSource` alone) passes, and a fourth section with two-of-three HALTs at Gate 8 (mutual exclusion).

- **`_vocabulary-manifest.json` schema extension may be backward-incompatible.** Current schema is `version: 2`; adding `source: "canonical"` and a per-entry `projection: "<name>"` field is additive. Risk: a downstream parser may hard-validate the `source` enum. Mitigation: Step 4's first sub-task is a grep over `_vocabulary-manifest.json` consumers (at minimum `verify-composition-coverage.js` line ~199 where `vocabularyManifest.sections[sectionKey]` is read, and `dev-build-astro` typed-data binding via Props). If any consumer hard-validates the enum, bump to `version: 3` and gate strict-mode behavior on the schema version. Grep first; bump only if needed.

- **Gate 8 must fire before Gate 7 emits `dataSource` entries.** Heading order in `composition-validator.md` keeps Gate 7 before Gate 8 for readability, but the emission contract is: Gate 7 emits writer-backed entries first; Gate 8 validates each `dataSource` section; Gate 7 then emits `dataSource` entries only for sections that passed Gate 8. Without this sequencing, an abnormal exit between Gate 7's full manifest write and Gate 8's coherence check would leave incoherent `dataSource` entries on disk for downstream skills. The manifest is the single downstream vocabulary artifact; letting invalid canonical rows leak into it would reintroduce the silent-downstream-failure class this issue is closing.

- **Props-driven compatibility check requires parsing TypeScript Props interfaces from `composition-validator`.** Gate 8's fourth check parses component Props. `dev-build-astro/kit/contracts.md` already documents the Props-as-typed-binding-contract lane. Risk: the Props-parser primitive is currently owned by `dev-build-astro` and may not be exposed to `composition-validator`. Mitigation: Step 4 first attempts to reuse an existing parser surface from `dev-build-astro/scripts/` (invoked from `composition-validator`); only if no reusable primitive exists does the step extract a narrow shared helper into `_shared/`. No new abstraction is pre-committed. Props remain the typed source of truth; no parallel hand-authored `acceptedProjections` schema is introduced.

- **Step 5 derived-dataset pre-pass runs on projects without any `dataSource` sections.** The existing Step 2.5 navigation pre-pass already runs unconditionally when `composition_maps_path` is provided. Step 2.6 follows the same pattern: read `_vocabulary-manifest.json` and no-op + INFO log when zero `source: "canonical"` entries exist. Mitigation: explicit early-return at Step 2.6 entry; documented as a `## Validation` item in `content-extraction.md`.

- **Writer-side refusal entity-set source must come from IA, not `_navigation-spec.json`.** `extract-unit-specs` runs at `content-writing-prep` (phase 6 in the local-business blueprint, `local-business-website.md` line 38), well before `composition-maps` (phase 15) produces `_navigation-spec.json`. Sourcing entity sets from `_navigation-spec.json` would be a phase-ordering violation. Mitigation: source from the IA deliverable at `ia_path` (already a required input on `extract-unit-specs` per its frontmatter `inputs.required.ia_path`). The IA encodes city-county and service-category memberships through `arch-create-ia/subroutines/mapping/sab-service-areas.md` and `mapping/plb-locations.md`.

- **Writer refusal false-positive risk on legitimate editorial fields.** Word-list scans on `cities` / `services` would block legitimate prose ("our cleaners cover three boroughs") and miss disguised enumerations. Mitigation: scan structured enumeration shape, not single-value mentions. Editorial framing fields (`seo.*`, `voice.*`, `internal_links[]`, `target_word_count`, `usps`, `location_details.*`) remain writer-owned and unflagged. Free-text content is never scanned.

- **Step 9 promotion gated on Step 8 fixtures.** If any fixture fails, Step 9 holds. Mitigation: the implementation phase fixes the failure in this same pass — do not defer to a check-issue C-fix loop. Advisory rows added at Step 1 remain valid and pass `contracts:verify` independent of the runtime pieces, so a partial defer leaves the framework in a self-consistent state.

- **Sub-step naming collision in `content-extraction.md`.** The current step numbering reads `Step 1 → Step 2.5 → Step 1.6 → Step 2 → Step 3 → Step 4 → Step 5 → Step 6`. Naming the new sub-step `Step 2.6: Derived Canonical Datasets` matches the existing pre-pass naming convention and pins the position unambiguously. Mitigation: update the `## Execution Model: Three-Phase Split` description (lines 56–63) to list Steps 2.5, 1.6, and 2.6 together in the sequential pre-pass.

- **Single-writer pre-pass concurrency.** Step 2.6 must reuse the existing single-writer block that produces `navigation.json` so the file-write window remains serialized. Concurrency note at line 168 must continue to apply unchanged.

- **Gate 8 vs. coverage-script enforcement-strength asymmetry.** `composition-validator.md` is a skill instruction surface (LLM-mediated enforcement — the agent running `design-create-compositions` must comply with the markdown gate text). `verify-composition-coverage.js` is a deterministic Node.js script (script-mediated enforcement that runs the same way regardless of agent). The contract holds because both layers run: Gate 8 catches `dataSource` violations early at composition-time; the coverage script catches what Gate 8 missed at build-time. The Props-compatibility check lives solely at composition-time because the coverage script does not parse component Props — its enforcement is therefore observable only through the Props-mismatched fixture (Step 8 (d)). Mitigation: every critical Gate 8 promise must be observable through fixtures or the build coverage script.

## Ordered Execution Structure

**Step 1 — Phase Contracts advisory rows (FIRST atomic step).** Add four advisory rows under the `## Phase Contracts` → `### Advisory` table in each of the four named blueprints: `local-business-website.md` (Advisory table currently empty, lines 1099–1103), `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`. Row shape: `produced_by: composition-maps`, `consumed_by: development-data-extraction`, `reason_blocking_not_owned: owner created by issue P-draft-canonical-geo-source. Promotion criterion: Runtime owner lands when dataSource validation, derived-dataset generation, and writer-side canonical-source refusal are implemented and covered by the build/composition verification lane.` Run `bun run contracts:verify` after the four rows are added; confirm no malformed-row findings (`.claude/workflow/scripts/contracts-verify.ts`).

**Step 2 — Doc landing.** Create `.claude/docs/canonical-data-sources.md` (rule statement, canonical source `navigation-spec-v1` citing `design-create-compositions/kit/contracts.md`, initial production projection `county-grouped-cities`, documented extension points `flat-link-list` and `category-grouped-services` marked not-yet-implemented, worked example, migration note). Add the row to `reference-index.md` under `## Documentation`. Add a Quick Reference row in `framework-overview.md`. Add a Key Rules bullet in `llm-context.md`. Steps 3–7 reference this doc by path, so it must exist before they ship.

**Step 3 — Composition contract.** Update `design-create-compositions/kit/contracts.md`: add the optional `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "<projection-name>" }` field to the composition-v1 section schema (after existing optional fields, around lines 70–79) and to the template-composition-v1 content-area section schema. Document the mutual-exclusion rule in `## Validation Rules`: composition-v1 sections accept exactly one of `content_source` or `dataSource`; template-composition-v1 content-area sections accept exactly one of `content_mapping` or `dataSource`. Update `design-create-compositions/SKILL.md` Step 4 example to show one section using `dataSource`.

**Step 4 — Composition validator (Gates 4, 7, 8).** Update `design-create-compositions/subroutines/finalize/composition-validator.md` in four sub-tasks:

- **Sub-task 4a: Manifest-consumer grep.** Grep for `_vocabulary-manifest.json` consumers (at minimum `verify-composition-coverage.js` line ~199 and `dev-build-astro` typed-data binding). If any consumer hard-validates the `source` enum, bump schema to `version: 3` and gate strict-mode behavior on schema version; otherwise keep `version: 2`. Record finding in the implementation addendum log.
- **Sub-task 4b: Gate 4 (Structural Validation) extension.** Change item 5 ("Verify every section in CUSTOM compositions has `content_source` or `content_mapping`") to "Verify every section in CUSTOM compositions has exactly one of `content_source`, `content_mapping`, or `dataSource`." Apply equivalent change to item 6 for template compositions. HALT semantics preserved when none is present.
- **Sub-task 4c: Gate 7 (Vocabulary Manifest Emission) extension with Gate-8-gated dataSource emission.** Gate 7 emits writer-backed entries first. Gate 8 (sub-task 4d) then runs. Gate 7 emits `dataSource` entries with `source: "canonical"` and per-entry `projection: "<name>"` field only for sections that passed Gate 8. Mechanically this is a single in-gate sequencing rule, not a renumbering — heading order keeps Gate 7 before Gate 8 for readability, but the `dataSource`-entry emission within Gate 7 is gated by Gate 8's verdict.
- **Sub-task 4d: Gate 8 (Canonical Source Coherence) — new gate, document-order after Gate 7.** Four blocking checks:
  - Mutual-exclusion confirmation: HALT if a section has both `dataSource` and `content_source` (composition-v1) or both `dataSource` and `content_mapping` (template-composition-v1).
  - Projection-name validation against documented vocabulary in `canonical-data-sources.md`. Production: `county-grouped-cities`. Extension points documented but not implemented; unknown projection name HALTs.
  - Nav-spec node presence and non-emptiness for the projection's input slice. For `county-grouped-cities`: non-empty `dropdown.groups[]` with at least one county-parent group OR non-empty `footer.columns[]` with county labels.
  - Props-driven projection-to-component compatibility: parse the target component's typed Props interface using `dev-build-astro`'s existing parser surface where reusable; only extract a narrow `_shared/` helper if no reusable primitive exists. HALT when the projection's output shape cannot be assigned to the Props interface. Component Props are the source of truth; no parallel `acceptedProjections` schema is introduced.

Gates 1–7 numerical HALT order is preserved. Update the `## Output` validation report template to include the Canonical Source Coherence section.

**Step 5 — Build-time derived datasets.** Update `dev-build-astro/subroutines/phases/content-extraction.md`. Add `Step 2.6: Derived Canonical Datasets` positioned after Step 1.6 (Verify Navigation Parity) and before Step 2 (Extract Content to JSON). Step 2.6 reuses the existing single-writer pre-pass block:

- Read `_vocabulary-manifest.json` from `composition_maps_path`. If zero entries have `source: "canonical"`, no-op + INFO log.
- For each `source: "canonical"` entry, dispatch on `projection` name to a deterministic projector. Production: `county-grouped-cities` (input slice: `dropdown.groups[]` filtered to county-parent groups OR `footer.columns[]` with county labels; output shape: typed against the consuming component's Props interface). Extension points `flat-link-list` and `category-grouped-services` are documented but not implemented — unknown projection names HALT.
- Write `src/data/shared/<projection>.json`.
- HALT `CANONICAL_DATASET_EMPTY` when any declared projection resolves to an empty dataset, with the offending projection name and a pointer to `canonical-data-sources.md`.

Update the `## Execution Model: Three-Phase Split` description (lines 56–63) to list Steps 2.5 + 1.6 + 2.6 together in the sequential pre-pass. Add a projection vocabulary quick-reference table in `dev-build-astro/libraries/content-separation-patterns.md` listing projection name → input slice (nav-spec field) → output shape (Props-aligned).

**Step 6 — Writer-side refusal.** Update `write-content/subroutines/prep/extract-unit-specs.md`. Add a sub-step that scans the unit-spec's `inputs.*` keys for structured enumeration fields whose name or shape duplicates a canonical entity set. **Sequencing constraint:** `extract-unit-specs` runs at `content-writing-prep` (phase 6 in the local-business blueprint, `local-business-website.md` line 38), well before `composition-maps` (phase 15) produces `_navigation-spec.json`. The refusal sources its canonical entity sets from the IA deliverable directly via `ia_path` (already a required input per the skill's frontmatter `inputs.required.ia_path`); the IA encodes city-county and service-category memberships through `arch-create-ia/subroutines/mapping/sab-service-areas.md` and `mapping/plb-locations.md`. Refuse only structured fields that duplicate canonical entities — for example, `citiesInCountyWithOfficeCleaning: []` or `servicesInCategory: []`. HALT `CANONICAL_SOURCE_VIOLATION` with the offending field name and a pointer to `canonical-data-sources.md`. Editorial framing fields (`seo.title`, `seo.description`, `voice.*`, `internal_links[]`, `target_word_count`, `usps`, `location_details.*`) remain writer-owned and unflagged. Free-text content is never scanned. Cross-reference the rule in `write-content/kit/contracts.md`.

**Step 7 — Coverage verifier extension.** Update `dev-build-astro/scripts/verify-composition-coverage.js`:

- **Forward check.** For each composition section with `dataSource`, require a corresponding `src/data/shared/<projection>.json` to exist. Missing dataset → strict-mode failure with explicit list.
- **Reverse check.** For each generated `src/data/shared/<projection>.json` whose projection name appears in the manifest's `source: "canonical"` entries, require at least one consuming composition section. Orphan derived dataset → strict-mode failure. Scope: declared canonical projection outputs only. `navigation.json` and other shared base artifacts under `src/data/shared/` are excluded.
- **Writer-content orphan-check exclusion.** Add canonical-source section keys to the existing `META_KEYS` set (lines 122–128) so the writer-content orphan rule does not flag them.

Update `dev-build-astro/verification-gates.json` to register the canonical-source coverage rule under `composition-coverage`.

**Step 8 — Contract-test fixtures.** Add seven fixtures alongside existing test fixtures for `design-create-compositions`, `dev-build-astro`, and `write-content`:

- (a) **County-grouped production.** Nav-spec with `dropdown.groups[]` county-parent grouping; composition section with `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" }`; matching component with Props shaped for county-grouped output. Composition validator passes; derived dataset writes; coverage verifier returns clean.
- (b) **Fixture-only second shape (`flat-link-list`).** A no-op shape projector exercised only by this fixture, not exposed as production behavior. Contract assertion: the dispatcher does not hard-code one shape. The projection is **not** added to `canonical-data-sources.md`'s production vocabulary; it lives only in the fixture's local projection-dispatch registry to keep the planning Decision's "one production projection" boundary intact.
- (c) **Degenerate (empty source).** Nav-spec with empty `dropdown.groups[]` referenced by a `dataSource` section. Build HALTs with `CANONICAL_DATASET_EMPTY` (Step 5) before any render.
- (d) **Props-mismatched.** Component Props shaped for a flat list bound to `dataSource: { projection: "county-grouped-cities" }`. Gate 8 HALTs at composition-validator time (Step 4d).
- (e) **`dataSource` section with missing generated dataset.** Composition section with `dataSource` but no corresponding `src/data/shared/<projection>.json`. Verifier forward check (Step 7) flags strict-mode failure.
- (f) **Orphan declared projection output.** Generated `src/data/shared/<projection>.json` produced from a declared section with no consuming composition section in the project. Verifier reverse check (Step 7) flags strict-mode failure.
- (g) **Writer structured-enumeration refusal.** Unit spec input includes a structured enumeration field duplicating a canonical IA entity set. `extract-unit-specs` HALTs with `CANONICAL_SOURCE_VIOLATION` (Step 6).

Fixture coverage boundary: `pass-county-grouped`, `fail-missing-dataset`, and `fail-orphan-dataset` invoke the production coverage script. `pass-flat-link-list`, `fail-empty-source`, `fail-props-mismatch`, and `fail-writer-enumeration` are agent-mediated; fixture harness exercises an inline reference implementation, not the production gate.

**Step 9 — Phase Contracts promotion (LAST atomic step).** Promote the four advisory rows added in Step 1 to blocking entries in each blueprint's `## Phase Contracts` → `### Blocking` table. Row shape (derived from existing PCC-LBW-9xx blocking-row examples on `local-business-website.md` lines 1093–1097): `produced_by: composition-maps`, `consumed_by: development-data-extraction`, `source_artifact: -`, `consumer_artifact: -`, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, `blocks_at_target: development-data-extraction`, `failure_code: <next sequential PCC-XXX-NNN>`, `evidence: .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. Meta-skill upkeep gate `meta-update-skill-subroutines` is recorded as the upkeep owner per planning Workstream 7. Promotion is gated on Steps 4 + 5 + 6 + 7 being landed and covered by the seven Step 8 fixtures within the documented production-vs-agent-mediated boundary (`verify-composition-coverage.js` returning clean against the production-path passing fixture and reporting the expected failure for fixtures (e) and (f); the remaining agent-mediated checks exercising inline reference implementations for Gate 8, Step 2.6, and Step 2.6b expectations). If any one of Steps 4–7 is deferred, Step 9 is deferred with it — the advisory rows from Step 1 stay advisory; no malformed-row finding fires because the advisory shape is itself valid. Run `bun run contracts:verify` after promotion; confirm `unknown-enforced-by`, `unknown-blocks-at-kind`, `enforced-by-mismatch`, `evidence-not-on-disk`, `evidence-predicate-fail`, `sibling-advisory-missing-issue-slug`, `sibling-advisory-missing-promotion-criterion` findings are absent (`.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`).

## Review Addendum

- Last review date: 2026-05-22
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-canonical-geo-source
- Summary: Clean re-check pass. Verified the six prior C-fix findings (one HIGH, one MEDIUM, four LOW) are resolved with concrete code/doc evidence; deterministic verifiers clean; main-checkout drift (`C-fix` index → `D-merge` filesystem) reconciled. Issue is merge-ready.

### Fix Checklist

- [x] No required fixes from this review pass.

### Prior Closed Fix Checklist

- [x] **HIGH — Step 8 fixture harness materially overstates production-path coverage.** Inspection of `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` shows three of seven fixtures genuinely invoke the production script via subprocess (`pass-county-grouped` lines 97–98, `fail-missing-dataset` lines 100–102, `fail-orphan-dataset` lines 104–106). The remaining four fixtures invoke inline harness-local re-implementations rather than the production gate/step they claim to prove: `fail-empty-source` calls `projectCountyGroupedCities` defined at lines 48–68; `fail-props-mismatch` calls `assertNoPropsMismatch` defined at lines 70–76; `fail-writer-enumeration` calls `detectCanonicalEnumeration` defined at lines 78–95; `pass-flat-link-list` reads the fixture JSON and inspects `canonical-data-sources.md` for a doc string (lines 126–130). The prior QA Reviewer Pass log entry that claimed these four were "upgraded to structured assertions instead of marker-only checks" is materially misleading — the assertions are programmatic but they observe re-implementations, not the production Gate 8 / Step 2.6 / Step 2.6b paths. The Step 9 atomic-promotion binding loop (planning Fork C) gates promotion on "Steps 4 + 5 + 6 + 7 being landed and proven by all seven Step 8 fixtures"; four of those seven prove only inline approximations that can drift from the LLM-mediated gate spec without the harness detecting drift. Required fix:
  - [x] Resolve the observability gap by either (a) marking the four LLM-mediated fixtures honestly in `.claude/docs/canonical-data-sources.md` and in this brief's Step 8 description as "agent-mediated; fixture harness exercises an inline reference implementation, not the production gate"; OR (b) extracting the four production gate mechanics (Gate 8 mutual-exclusion + Props-compat check, Step 2.6 projector dispatch, Step 2.6b canonical-enumeration scan) into shared Node.js helpers that both the LLM agent and the fixture harness invoke.
  - [x] Whichever path is chosen, rewrite this Review Addendum's prior QA Reviewer Pass log entry (in `## Addendum Log`) so the "upgraded to structured assertions" wording is replaced with an accurate characterization of which fixtures invoke production code vs. inline approximations.
  - [x] Re-run `bun run test:canonical-data-sources` and confirm clean.
- [x] **MEDIUM — Step 1 (advisory landing) was skipped; Steps 1 and 9 collapsed into a single blocking promotion.** No separate advisory-row landing happened. The four blueprint blocking rows were added directly without first being committed as advisory rows. Planning Fork C resolution required Steps 1 and 9 as atomic bookends ("advisory rows added FIRST, promoted to blocking LAST") so that a partial implementation could safely halt at advisory-state with `contracts:verify` still clean. End-state is consistent because Steps 4–7 did land, but the intermediate fallback state is not preserved in the git history. Required fix:
  - [x] Append an Addendum Log entry explicitly recording that Step 1's advisory-landing step was collapsed into Step 9's blocking promotion in execution, and that the atomic-promotion bookend per Fork C was therefore not observable as a separate intermediate commit.
- [x] **LOW (Codex prior finding, already-resolved-or-still-stale verification needed) — `content-extraction.md` `Sequential pre-pass` numbered item still names only Steps 2.5 and 1.6.** A new prose line above the numbered list ("The sequential pre-pass consists of Steps 2.5, 1.6, and 2.6.") was added, but the numbered list item 1 still reads "Sequential pre-pass (Steps 2.5 and 1.6 below)". Codex flagged this in the prior review pass and the brief carried it forward. Status confirmed by re-reading the diff: the numbered item itself was NOT updated, only the preamble. Required fix:
  - [x] Update `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` so the numbered `Sequential pre-pass` item itself lists Steps 2.5, 1.6, and 2.6 and names both shared outputs (`navigation.json` and canonical `src/data/shared/<projection>.json` datasets).
  - [x] Re-run `bun run test:canonical-data-sources` after the fix.
- [x] **LOW — Step 4a manifest-consumer grep finding not recorded in implementation Addendum Log.** The plan's sub-task 4a requires "Record finding in the implementation addendum log." The no-bump decision is documented in `composition-validator.md` Rules block ("`_vocabulary-manifest.json` remains `version: 2` unless a consumer hard-validates the `source` enum") and independently verified correct, but the explicit grep-was-run entry is absent from this brief's Addendum Log. Required fix:
  - [x] Append a one-line Addendum Log entry recording: grep over `_vocabulary-manifest.json` consumers found no hard validation of the `source` enum; `version: 2` retained.
- [x] **LOW — Step 6 IA subroutine references not named explicitly in `extract-unit-specs.md`.** Step 2.6b says "derive canonical entity sets from the IA at `ia_path`" but does not reference `arch-create-ia/subroutines/mapping/sab-service-areas.md` or `arch-create-ia/subroutines/mapping/plb-locations.md` as the entity-set sources. Both consultant positions and the plan call those subroutines out as the canonical authorities. Required fix:
  - [x] Add the two `arch-create-ia/subroutines/mapping/*.md` references inline in Step 2.6b so the agent running `extract-unit-specs` can locate the entity-set producers without re-deriving them.
- [x] **LOW — Step 7 META_KEYS extension not done as plan specified; alternate exclusion mechanism used.** The plan said "Add canonical-source section keys to the existing `META_KEYS` set (lines 122–128) so the writer-content orphan rule does not flag them." Implementation instead added a `hasCanonicalDataSource(section)` guard at line 742 of `verify-composition-coverage.js`. The end-state appears equivalent for canonical-source sections at the composition level, but the deviation should be acknowledged because the META_KEYS set is the documented exclusion surface and downstream readers will look there first. Required fix:
  - [x] Either extend META_KEYS as the plan specified (preferred for documented-surface fidelity), or add an inline comment at the `hasCanonicalDataSource` guard explaining that it is the canonical-source equivalent of the META_KEYS exclusion and pointing readers there.

### Verified

- [x] `bun run test:canonical-data-sources` - `[PASS] canonical dataSource fixtures verified`.
- [x] `bun run contracts:verify` - `contracts: ok`; only pre-existing `test-audit-backlink-portfolio` `outputs_written` warnings remain.
- [x] `bun run hooks:typecheck` - clean.
- [x] `node --check` on `verify-composition-coverage.js` and `verify-canonical-data-source-fixtures.js` - both OK.
- [x] `bun run skills:scan` - all skills compliant; no shape findings.
- [x] `git --no-pager diff --check` - no whitespace errors; CRLF notices only.

### Prior Verified

- [x] `bun run hooks:typecheck` — clean.
- [x] `bun run contracts:verify` — clean; only pre-existing `test-audit-backlink-portfolio` `outputs_written` malformed warnings, unrelated to this issue.
- [x] `bun run test:canonical-data-sources` — `[PASS] canonical dataSource fixtures verified` (note: the PASS reflects harness assertions on inline re-implementations for four of seven fixtures; see HIGH finding above).
- [x] `node --check` on `verify-composition-coverage.js` and `verify-canonical-data-source-fixtures.js` — both OK.
- [x] QA reviewer pass — no findings; broad legacy-regression checklist items left unchecked because no dedicated legacy composition/nav-shape fixtures were run.
- [x] Step 2 doc landing: `.claude/docs/canonical-data-sources.md` present (55 lines); `reference-index.md`, `framework-overview.md`, `llm-context.md` all updated.
- [x] Step 3 composition contract: `dataSource` added to both composition-v1 and template-composition-v1 schemas; mutual-exclusion documented as Validation Rule 13; SKILL.md Step 4 example shows a `dataSource` section.
- [x] Step 4 validator gates: Gate 4 items 5–6 extended to three-way alternatives; Gate 7 in-gate sequencing routes `dataSource` emission through Gate 8; Gate 8 carries all four blocking checks; Output template includes Canonical Source Coherence section.
- [x] Step 5 derived-dataset pre-pass: Step 2.6 positioned after Step 1.6, before Step 2; covers no-op zero-canonical, county-grouped-cities production projector, extension-point documentation, UNKNOWN_CANONICAL_PROJECTION HALT, CANONICAL_DATASET_EMPTY HALT, single-writer concurrency note; projection vocabulary table added in `content-separation-patterns.md`.
- [x] Step 6 writer-side refusal: Step 2.6b added; IA-sourced via `ia_path`; explicit "Do not read `_navigation-spec.json` here" rationale; CANONICAL_SOURCE_VIOLATION HALT; editorial framing fields allowlist; cross-reference in `write-content/kit/contracts.md`.
- [x] Step 7 verifier extension: forward check (lines 552–557 with strict-mode `process.exit(1)` at 1216); reverse check (lines 954–964) properly scoped to manifest entries with `source: "canonical"` so `navigation.json` and other shared base artifacts are excluded; `verification-gates.json` description updated.
- [x] Step 9 Phase Contracts blocking promotion: all four blueprints carry the blocking row with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, `blocks_at_target: development-data-extraction`, `evidence: .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, sequential failure codes (PCC-LBW-906, PCC-NBW-029, PCC-ECOM-029, PCC-LAND-025), and the `meta-update-skill-subroutines` upkeep-owner literal as a follow-up line.

## Regression Checklist

- [ ] Existing composition-v1 and template-composition-v1 sections without `dataSource` validate and build identically.
- [ ] `NAV_PARITY_DRIFT` (`content-extraction.md` Step 1.6) and `MISSING_NAV_SPEC` (`composition-validator.md` Gate 5) semantics unchanged.
- [ ] Existing `src/data/shared/navigation.json` output unchanged in shape and content.
- [x] `dev-build-astro` parallel page assembly unaffected; Step 2.6 runs in the existing single-writer pre-pass window before Step 2 batch extraction.
- [x] `composition-validator` Gates 1–7 numerical HALT order preserved (heading order for Gate 7 vs. Gate 8 unchanged for readability; only the in-gate `dataSource` emission within Gate 7 is gated by Gate 8's verdict).
- [x] No existing writer-template fields (`seo.*`, `voice.*`, `internal_links[]`, `target_word_count`, `usps`, `location_details.*`) flagged as canonical-source violations.
- [x] Free-text content is never scanned by the writer-side refusal.
- [x] `_vocabulary-manifest.json` consumers tolerate the new `source: "canonical"` enum value and per-entry `projection` field; schema-version bump (`version: 2` → `version: 3`) only if Step 4a grep finds a consumer that hard-validates the enum.
- [x] `navigation.json` and other shared base artifacts under `src/data/shared/` are not flagged by the new orphan-dataset rule (it scopes only to declared canonical projection outputs).
- [x] No new framework dependency, no rename of any existing skill, subroutine, schema field, or framework file.
- [x] Phase Contracts refresh literals present in this brief: `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, meta-skill upkeep gate `meta-update-skill-subroutines`.

## Rollout Notes

- This is a framework-level change applied to skill source files. No project-level migration is triggered automatically.
- The migration note in `canonical-data-sources.md` describes how an existing consumer retires writer-enumerated enumeration fields and adopts `dataSource`.
- Pair the rollout with sibling `P-draft-canonical-local-business-sections` once that issue's component designs land; the consuming components are the first real exerciser of the new contract.
- The fixture-only `flat-link-list` projection (Step 8 fixture (b)) stays out of `canonical-data-sources.md`'s production vocabulary. When a real consumer for a second projection arrives, that consumer's issue ships the production projection.

## Done Means

- All nine ordered steps landed or explicitly deferred with rationale recorded in `## Review Addendum`.
- `bun run hooks:typecheck` clean.
- `bun run contracts:verify` clean after Step 1 (advisory rows added) and after Step 9 (blocking promotion).
- `framework:verify` (or equivalent) clean after Step 7 (verifier extension registered) and Step 8 (all seven fixtures pass).
- Each of the seven Step 8 fixtures behaves as specified (four pass-clean, three HALT/fail-as-expected).
- `.claude/docs/reference-index.md` updated and re-audit-ready.
- Issue root promoted to `C-ready-canonical-geo-source` on implementation completion.
- Phase Contracts refresh done means: the four named blueprint files carry `composition-maps` / `development-data-extraction` blocking rows with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, and meta-skill upkeep gate `meta-update-skill-subroutines`.

## Addendum Log

- 2026-05-22: Claude check-issue re-check pass (LLM: Claude Opus 4.7 1M context) confirmed `D-merge-canonical-geo-source`. Verified prior HIGH fix (Step 8 fixture-boundary honestly documented in `.claude/docs/canonical-data-sources.md` lines 47-51 and in `verify-canonical-data-source-fixtures.js` semantics — three production-path fixtures via subprocess, four agent-mediated against inline reference implementations); MEDIUM fix (Step 1 advisory-landing collapse logged); LOW fixes verified in code (`content-extraction.md` line 60 numbered pre-pass item lists Steps 2.5, 1.6, 2.6 plus both shared outputs; `extract-unit-specs.md` line 182 names both `arch-create-ia/subroutines/mapping/sab-service-areas.md` and `mapping/plb-locations.md`; `verify-composition-coverage.js` lines 742-743 carry the META_KEYS-equivalence comment at the `hasCanonicalDataSource` guard; manifest-consumer grep result logged in prior Addendum Log entry). Deterministic verifiers all clean: `bun run test:canonical-data-sources` PASS, `bun run hooks:typecheck` clean, `bun run contracts:verify` ok (only pre-existing unrelated `test-audit-backlink-portfolio` warnings). Reconciled main-checkout drift (`C-fix` index → `D-merge` filesystem) via `git add -A` to single canonical root.
- 2026-05-22: Codex check pass (LLM: Codex GPT-5-based session) found no blocking findings after reviewing the canonical data-source implementation, repaired fixture-boundary documentation, reference-index rows, Phase Contracts rows, and deterministic verification. Routed issue to `D-merge-canonical-geo-source`. Residual gap: full `framework:verify` was not run; three broad legacy regression checklist items remain intentionally unchecked pending dedicated legacy composition/nav-shape fixtures.
- 2026-05-22: Codex repair pass documented the Step 8 fixture boundary: `pass-county-grouped`, `fail-missing-dataset`, and `fail-orphan-dataset` invoke the production coverage script; `pass-flat-link-list`, `fail-empty-source`, `fail-props-mismatch`, and `fail-writer-enumeration` are agent-mediated and exercise inline reference implementations, not production Gate 8, Step 2.6, or Step 2.6b agent procedures.
- 2026-05-22: Codex repair pass recorded that Step 1's advisory-landing step was collapsed into Step 9's blocking promotion during execution, so the Fork C atomic-promotion bookend was not observable as a separate intermediate commit.
- 2026-05-22: Codex repair pass grep over `_vocabulary-manifest.json` consumers found no hard validation of the `source` enum; `version: 2` retained.
- 2026-05-22: QA reviewer pass (subagent Ramanujan) found no remaining repair findings. It confirmed the broad legacy-regression checklist items should remain unchecked because this repair pass did not run dedicated legacy composition/nav-shape fixtures.
- 2026-05-22: Claude check-issue contract review pass refreshed `## Review Addendum` with one HIGH finding (Step 8 fixture harness distinguishes three production-path fixtures from four agent-mediated inline reference checks), one MEDIUM finding (Step 1 advisory-landing step collapsed into Step 9 in execution, bypassing the Fork C atomic-promotion bookend), three LOW findings (manifest-consumer grep paper-trail; Step 6 IA subroutine references not named in `extract-unit-specs.md`; Step 7 META_KEYS extension not done as planned — alternate `hasCanonicalDataSource` guard mechanism used instead). All deterministic verifiers clean (typecheck, contracts:verify, test:canonical-data-sources, node --check). Issue remains `C-fix-canonical-geo-source` to address the HIGH plus MEDIUM findings before merge.
- 2026-05-22: Codex check pass (LLM: Codex GPT-5-based session) routed the issue to `C-fix-canonical-geo-source` for stale `content-extraction.md` execution-model wording: the numbered pre-pass item still names only Steps 2.5 and 1.6 after Step 2.6 was added.
- Implementation brief seeded during issue ingestion from `issues/P-draft-canonical-geo-source.md`. Final ordered checklist will be derived from the synthesized `planning/plan.md`.
- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-22: Implementation synthesis pass rewrote `plan.md` as one coherent execution brief from the synthesized `planning/plan.md` plus both consultants' independent positions and rebuttal addendums. No unresolved decision forks. Adopted: Claude's nine-step ordering with Steps 1 + 9 as the Phase Contracts atomic bookends; Codex's refinement that Gate 7's `dataSource` entry emission is gated by Gate 8's verdict (heading order Gate 7 → Gate 8 preserved for readability, in-gate emission sequencing adjusted); Codex's seven-fixture set replacing Claude's four-fixture set to make every runtime piece independently observable; Claude's IA-source phase-ordering constraint for writer-side refusal; Claude's explicit `Step 2.6: Derived Canonical Datasets` naming; Claude's manifest-consumer grep-first mitigation (Step 4a) before any schema-version bump; Codex's rebuttal guardrails that the fixture-only second shape stays out of production vocabulary and that any shared Props-parser extraction is conditional on no reusable primitive existing.

## Framework Anchors

### Skills

- `.claude/skills/design-create-compositions/SKILL.md`, `kit/contracts.md`, `subroutines/finalize/composition-validator.md` — composition contract, Gates 4 / 7 / 8.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `libraries/content-separation-patterns.md` — `Step 2.6` and projection vocabulary table.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, `verification-gates.json` — two-sided coverage extension.
- `.claude/skills/dev-build-astro/kit/contracts.md` — typed-Props binding contract (Gate 8 source of truth).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `kit/contracts.md` — writer-side refusal.
- `.claude/skills/arch-create-ia/subroutines/mapping/sab-service-areas.md`, `mapping/plb-locations.md` — IA entity-set source for the writer-side refusal.

### Documentation

- `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md` — doc-table additions.
- `.claude/docs/canonical-data-sources.md` — new framework doc landed in this issue.
- `.claude/docs/validation.md` — references `verify-composition-coverage.js` gate; will reflect the canonical-source coverage extension.

### Workflow

- `.claude/workflow/scripts/contracts-verify.ts` — `CROSS_CHECK_MATRIX` validates the `enforced_by` / `blocks_at_kind` pairing used for Step 9's promotion.
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — no changes expected.

### Principles

- `.claude/skills/_principles/principles-dev.md` — "Read Before Write" and "Simplicity Is Maintainability" anchor the additive-only posture.

### Root Artifacts

- None.

## Doc/Code Tensions

None observed during the implementation grounding pass. Tensions captured during planning are tracked in `planning/plan.md`; none remain open.
