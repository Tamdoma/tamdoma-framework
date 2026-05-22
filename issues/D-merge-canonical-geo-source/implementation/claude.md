# Position

The planning synthesis is closed and the eight workstreams resolve into a deterministic execution order that the seed `implementation/plan.md` currently leaves as `Pending finalization at planning-synthesis time.` Translating the workstreams into ordered steps surfaces three real binding constraints that the brief's anticipated order (steps 1-6) does not yet enforce:

1. **Phase Contracts advisory rows must land FIRST and promotion to blocking must land LAST in the same implementation pass** — this is the atomic-promotion binding loop adopted in `planning/plan.md` `## Judge Synthesis` Fork C. The brief's anticipated order leaves Phase Contracts off the ordered list and only carries a literal-preservation regression item. That misses the binding loop.
2. **Composition `kit/contracts.md` must precede `composition-validator.md` Gate 8 work** because Gate 8 cites the new `dataSource` field shape; and `composition-validator.md` must precede `dev-build-astro/content-extraction.md` because the derived-dataset pre-pass dispatches off `_vocabulary-manifest.json` rows that Gate 7 must already emit for `dataSource` sections.
3. **`verify-composition-coverage.js` extension must precede contract-test fixtures** because the fixtures' acceptance proof is the verifier returning clean — fixtures cannot prove the runtime pieces work without the verifier already doing the two-sided cross-check.

The brief's anticipated order also conflates `composition-validator.md` Gate 8 with Gate 4 / Gate 7 extensions. Gate 4 currently HALTs when a CUSTOM section lacks `content_source` or a template content section lacks `content_mapping` (`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`, Gate 4 items 5-6). Adding `dataSource` as a third valid alternative requires extending Gate 4 — not just adding Gate 8. Gate 7 emits `_vocabulary-manifest.json` and must be extended to iterate `dataSource` sections so the manifest carries them (the planning brief's Workstream 2 line "Extend `_vocabulary-manifest.json` so `dataSource` sections are visible to downstream skills" — that surface is Gate 7's emission, not a separate file).

# Recommended Direction

Land the eight workstreams as nine ordered execution steps. Steps 1 and 9 are the atomic Phase Contracts pair; Steps 2-8 are the runtime pieces in dependency order.

**Step 1 — Phase Contracts advisory rows (FIRST atomic step).** Add four advisory rows under the `## Phase Contracts` → `### Advisory` table in each of the four named blueprints: `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`. The Advisory table is currently empty in each (`local-business-website.md` lines 1099-1103). Row shape: `produced_by: composition-maps`, `consumed_by: development-data-extraction`, `reason_blocking_not_owned: owner created by issue P-draft-canonical-geo-source. Promotion criterion: Runtime owner lands when dataSource validation, derived-dataset generation, and writer-side canonical-source refusal are implemented and covered by the build/composition verification lane.` Run `bun run contracts:verify` after the four rows are added; confirm no malformed-row findings (`.claude/workflow/scripts/contracts-verify.ts`).

**Step 2 — Doc landing.** Create `.claude/docs/canonical-data-sources.md` with: the rule statement, the current canonical source (`navigation-spec-v1` only, citing `.claude/skills/design-create-compositions/kit/contracts.md` `navigation-spec-v1` definition), the initial production projection (`county-grouped-cities`), the documented extension points (`flat-link-list`, `category-grouped-services`) marked as not-yet-implemented, a worked example showing a composition section with `dataSource` plus the matching component Props, and the migration note. Add the row to `.claude/docs/reference-index.md` under `## Documentation`. Add a Quick Reference row in `.claude/docs/framework-overview.md`. Add a Key Rules bullet in `.claude/docs/llm-context.md`. Steps 3-7 reference this doc by path, so it must exist before they ship.

**Step 3 — Composition contract.** Update `.claude/skills/design-create-compositions/kit/contracts.md`: add the optional `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "<projection-name>" }` field to the composition-v1 section schema (after the existing optional fields list, around lines 70-79) and to the template-composition-v1 content-area section schema. Document the mutual-exclusion rule: composition-v1 sections accept exactly one of `content_source` or `dataSource`; template-composition-v1 content-area sections accept exactly one of `content_mapping` or `dataSource`. Add the field to the `## Validation Rules` numbered list. Update `.claude/skills/design-create-compositions/SKILL.md` Step 4 example to show one section using `dataSource` instead of `content_source`.

**Step 4 — Composition validator gates.** Update `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` in three places:

- **Gate 4 (Structural Validation) extension.** Change item 5 ("Verify every section in CUSTOM compositions has `content_source` or `content_mapping`") to "Verify every section in CUSTOM compositions has exactly one of `content_source`, `content_mapping`, or `dataSource`." Apply the equivalent change to item 6 for template compositions. HALT semantics preserved when none is present.
- **Gate 7 (Vocabulary Manifest Emission) extension.** Iterate `dataSource` sections in addition to `content_source` / `content_mapping` sections. Emit manifest entries with `source: "canonical"` and an additional `projection: "<name>"` field on the entry. The existing `version: 2` schema is additive-extended (no bump unless downstream parsers hard-validate the `source` enum — see Risks below).
- **Gate 8 (Canonical Source Coherence) — new gate, after Gate 7.** Four blocking checks:
  - Mutual-exclusion confirmation: HALT if a section has both `dataSource` and `content_source` (composition-v1) or both `dataSource` and `content_mapping` (template-composition-v1).
  - Projection-name validation against documented vocabulary in `.claude/docs/canonical-data-sources.md`. Production vocabulary is `county-grouped-cities`; extension points are documented but not implemented; unknown projection name HALTs.
  - Nav-spec node presence and non-emptiness for the projection's input slice. For `county-grouped-cities`, require non-empty `dropdown.groups[]` with at least one county-parent group OR non-empty `footer.columns[]` with county labels (`.claude/skills/design-create-compositions/kit/contracts.md` `navigation-spec-v1` Desktop Item Types and footer columns).
  - Props-driven projection-to-component compatibility: parse the target component's typed Props interface (the same parser surface `dev-build-astro` uses for typed data generation per `.claude/skills/dev-build-astro/kit/contracts.md`) and HALT when the projection's output shape cannot be assigned to the Props interface. Component Props are the source of truth; no parallel `acceptedProjections` schema is introduced.

Gates 1-7 HALT order is preserved.

**Step 5 — Build-time derived datasets.** Update `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`. Add a new **Step 2.6: Derived Canonical Datasets** sub-step positioned after Step 1.6 (Verify Navigation Parity) and before Step 2 (Extract Content to JSON). The current Step 2.5 + Step 1.6 are the existing single-writer pre-pass that writes `src/data/shared/navigation.json` (`content-extraction.md` lines 95-168, including the explicit Concurrency note at line 168). Step 2.6 reuses that same single-writer block:

- Read `_vocabulary-manifest.json` from `composition_maps_path`. If zero entries have `source: "canonical"`, no-op + INFO log.
- For each `source: "canonical"` entry, dispatch on `projection` name to a deterministic projector. Production: `county-grouped-cities` (input slice: `dropdown.groups[]` filtered to county-parent groups OR `footer.columns[]` with county labels; output shape: typed against the consuming component's Props interface). Extension points `flat-link-list` and `category-grouped-services` are documented but not implemented — unknown projection names HALT.
- Write `src/data/shared/<projection>.json`.
- HALT `CANONICAL_DATASET_EMPTY` when any declared projection resolves to an empty dataset, with the offending projection name and a pointer to `canonical-data-sources.md`.

Add a quick-reference table in `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` listing projection name → input slice (nav-spec field) → output shape (Props-aligned).

**Step 6 — Writer-side refusal.** Update `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`. Add a new sub-step that scans the unit-spec's `inputs.*` keys for structured enumeration fields whose name or shape duplicates a canonical entity set. **Sequencing constraint:** `extract-unit-specs` runs at `content-writing-prep` (phase 6 in the local-business blueprint, `local-business-website.md` line 38), well before `composition-maps` (phase 15) produces `_navigation-spec.json`. The refusal therefore sources its canonical entity sets from the IA deliverable directly via `ia_path` (the IA tree encodes city-county membership through `arch-create-ia/subroutines/mapping/sab-service-areas.md` and `arch-create-ia/subroutines/mapping/plb-locations.md`), not from `_navigation-spec.json`. Refuse only structured fields that duplicate canonical entities — for example, `citiesInCountyWithOfficeCleaning: []` or `servicesInCategory: []`. HALT `CANONICAL_SOURCE_VIOLATION` with the offending field name and a pointer to `canonical-data-sources.md`. Editorial framing fields (`seo.title`, `seo.description`, `voice.*`, `internal_links[]`, `target_word_count`, `usps`, `location_details.*`) remain writer-owned and unflagged. Free-text content is never scanned. Cross-reference the rule in `.claude/skills/write-content/kit/contracts.md`.

**Step 7 — Coverage verifier extension.** Update `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`:

- **Forward check.** For each composition section with `dataSource`, require a corresponding `src/data/shared/<projection>.json` to exist. Missing dataset → strict-mode failure with explicit list.
- **Reverse check.** For each generated `src/data/shared/<projection>.json` whose projection name appears in the manifest's `source: "canonical"` entries, require at least one consuming composition section. Orphan derived dataset → strict-mode failure. Scope: declared canonical projection outputs only. `navigation.json` and other shared base artifacts under `src/data/shared/` are excluded.
- **Writer-content orphan-check exclusion.** Canonical-source sections must not be flagged by the existing orphan-key detection (`verify-composition-coverage.js` lines 122-128 `META_KEYS` set and the orphan-detection rule listed in the file header). Add canonical-source section keys to the meta-exclusion set so the writer-content orphan rule does not flag them.

Update `.claude/skills/dev-build-astro/verification-gates.json` to register the canonical-source coverage rule under `composition-coverage`.

**Step 8 — Contract-test fixtures.** Add four fixtures alongside existing test fixtures for the affected skills:

- **County-grouped production fixture.** Nav-spec with `dropdown.groups[]` county-parent grouping; composition section with `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" }`; matching component with Props shaped for county-grouped output. Composition validator passes; derived dataset writes; coverage verifier returns clean.
- **Second-shape fixture.** A `flat-link-list` projection fixture (fixture-only, not production) that proves the projector dispatcher accepts a second shape. Implementation is a no-op shape transform; the contract assertion is that the dispatcher does not hard-code one shape.
- **Degenerate fixture.** Nav-spec with an empty `dropdown.groups[]` referenced by a `dataSource` section. Build HALTs with `CANONICAL_DATASET_EMPTY` (Step 5) before any render.
- **Props-mismatched fixture.** Component Props shaped for a flat list bound to `dataSource: { projection: "county-grouped-cities" }`. Gate 8 HALTs at composition-validator time (Step 4).

**Step 9 — Phase Contracts promotion (LAST atomic step).** Promote the four advisory rows added in Step 1 to blocking entries in each blueprint's `## Phase Contracts` → `### Blocking` table. Row shape, derived from the planning brief Workstream 7 and from existing PCC-LBW-9xx blocking-row examples on `local-business-website.md` lines 1093-1097: `produced_by: composition-maps`, `consumed_by: development-data-extraction`, `source_artifact: -`, `consumer_artifact: -`, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, `blocks_at_target: development-data-extraction`, `failure_code: <next sequential PCC-XXX-NNN>`, `evidence: .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. Meta-skill upkeep gate `meta-update-skill-subroutines` is recorded as the upkeep owner per planning Workstream 7. Promotion is gated on Steps 4 + 5 + 6 + 7 being landed and proven by Step 8 fixtures (`verify-composition-coverage.js` returning clean against all four fixtures). If any one of Steps 4-7 is deferred, Step 9 is deferred with it — the advisory rows from Step 1 stay advisory; no malformed-row finding fires because the advisory shape is itself valid. Run `bun run contracts:verify` after promotion; confirm `unknown-enforced-by`, `unknown-blocks-at-kind`, `enforced-by-mismatch`, `evidence-not-on-disk`, `evidence-predicate-fail`, `sibling-advisory-missing-issue-slug`, `sibling-advisory-missing-promotion-criterion` findings are absent (`.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`).

# Risks

- **Gate 4 extension breaks legacy structural validation.** Gate 4 currently HALTs on missing `content_source` for CUSTOM sections and missing `content_mapping` for templates. The extended rule HALTs only when a section has NONE of the three options. Mitigation: include a Step 4 fixture pair — one section with each individual variant (`content_source` alone; `content_mapping` alone; `dataSource` alone). Verify all three pass and a fourth section with two-of-three HALTs at Gate 8.

- **`_vocabulary-manifest.json` schema extension may be backward-incompatible.** Current schema (`composition-validator.md` Gate 7, schema `version: 2`) has `sections.<key>.source` as a string. Adding the new value `"canonical"` and a new per-entry `projection: "<name>"` field is additive. Risk: a downstream parser may hard-validate the `source` enum and reject `"canonical"`. Mitigation: grep for `_vocabulary-manifest.json` consumers (`verify-composition-coverage.js` line ~199, where `vocabularyManifest.sections[sectionKey]` is read; `dev-build-astro` typed-data binding via Props in `kit/contracts.md`). If any consumer hard-validates the enum, bump to `version: 3` and gate strict-mode behavior on the schema version. The implementation step should grep first, bump only if needed.

- **Props-driven compatibility check requires parsing TypeScript Props interfaces from composition-validator.** Gate 8's fourth check parses component Props. `dev-build-astro/kit/contracts.md` already documents this lane. Risk: the Props-parser primitive is currently owned by `dev-build-astro` and not exposed to `composition-validator`. Mitigation: extract the Props-parsing primitive into `_shared/` (preferred) or expose it via `dev-build-astro/scripts/` and invoke from `composition-validator`. The planning brief is explicit that Props remain the typed source of truth, so no parallel hand-authored schema is introduced.

- **Step 5 derived-dataset pre-pass runs on projects without any `dataSource` sections.** The existing Step 2.5 navigation pre-pass already runs unconditionally when `composition_maps_path` is provided. Step 2.6 should follow the same pattern: read `_vocabulary-manifest.json` and no-op + INFO log when zero `source: "canonical"` entries exist. Mitigation: explicit early-return at Step 2.6 entry; documented as a `## Validation` item in `content-extraction.md`.

- **Writer-side refusal entity-set source must come from IA, not `_navigation-spec.json`.** `extract-unit-specs` runs at `content-writing-prep` (phase 6 in the local-business blueprint, `local-business-website.md` line 38), well before `composition-maps` (phase 15) produces `_navigation-spec.json`. Sourcing entity sets from `_navigation-spec.json` would be a phase-ordering violation. Mitigation: source from the IA deliverable at `ia_path` (already a required input on `extract-unit-specs`, per its frontmatter `inputs.required.ia_path`). The IA already encodes city-county and service-category memberships through `arch-create-ia/subroutines/mapping/sab-service-areas.md` and `mapping/plb-locations.md`.

- **Step 9 promotion gated on Step 8 fixtures.** If any fixture fails, Step 9 holds. Mitigation: the implementation phase fixes the failure in this same pass — do not defer to a check-issue C-fix loop. Advisory rows added at Step 1 are themselves valid and pass `contracts:verify` independent of the runtime pieces.

- **Sub-step naming collision in `content-extraction.md`.** The current step numbering reads `Step 1 → Step 2.5 → Step 1.6 → Step 2 → Step 3 → Step 4 → Step 5 → Step 6`. Adding `Step 2.6` is consistent with the existing pre-pass naming convention. Mitigation: keep the new sub-step name `Step 2.6: Derived Canonical Datasets` to match the `2.5 → 1.6` pre-pass numbering style; update the `## Execution Model: Three-Phase Split` description (lines 56-63) to list Steps 2.5 + 1.6 + 2.6 together in the sequential pre-pass.

# Simpler Alternative

Defer Step 8 contract-test fixtures to the check-issue phase. Land Steps 1-7, then promote at Step 9 based on no-op build evidence rather than fixture evidence. **Reject.** The Phase Contracts promotion in Step 9 binds the framework to `verify-composition-coverage.js`'s verdict. Without Step 8 fixtures exercising the four contract surfaces (production projection, second-shape dispatcher, empty-source HALT, Props-mismatch HALT), promotion happens against an unproven verifier. The check-issue phase's job is to find what the implementation phase missed, not to do work the implementation skipped. Skip-fixtures would weaken the atomic-promotion binding loop the planning synthesis adopted (Fork C resolution).

A second simpler alternative is to defer Step 9 promotion entirely and ship only advisory rows from Step 1. **Also reject.** The planning brief is explicit that the rows are advisory because no runtime owner exists yet (`reason_blocking_not_owned` text). Once Steps 4-7 ship in this pass, a runtime owner exists, and leaving the rows advisory contradicts the binding loop the planning synthesis adopted. The framework would carry rows that say "blocking criterion met but row still advisory" — a self-contradictory state that future `contracts:verify` runs would surface as drift.

# Checklist

## Step 1 — Phase Contracts advisory rows (FIRST)

- [ ] Add advisory row to `.claude/workspaces/website/blueprints/local-business-website.md` under `### Advisory` (currently empty, lines 1099-1103).
- [ ] Add advisory row to `.claude/workspaces/website/blueprints/national-brand-website.md` under `### Advisory`.
- [ ] Add advisory row to `.claude/workspaces/website/blueprints/ecommerce-website.md` under `### Advisory`.
- [ ] Add advisory row to `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` under `### Advisory`.
- [ ] Each row: `produced_by: composition-maps`, `consumed_by: development-data-extraction`, `reason_blocking_not_owned` carries the exact reason text from planning Workstream 7.
- [ ] Run `bun run contracts:verify`; confirm no malformed-row findings.

## Step 2 — Doc landing

- [ ] Create `.claude/docs/canonical-data-sources.md` (rule, canonical source `navigation-spec-v1`, initial projection `county-grouped-cities`, extension points `flat-link-list` + `category-grouped-services` noted as documented-not-implemented, worked example, migration note).
- [ ] Add row to `.claude/docs/reference-index.md` under `## Documentation`.
- [ ] Add Quick Reference row to `.claude/docs/framework-overview.md`.
- [ ] Add Key Rules bullet to `.claude/docs/llm-context.md`.

## Step 3 — Composition contract

- [ ] Add optional `dataSource: { kind, source, projection }` field to composition-v1 section schema in `.claude/skills/design-create-compositions/kit/contracts.md` (Required/Optional Fields per section, around lines 64-79).
- [ ] Add same field to template-composition-v1 content-area section schema.
- [ ] Document mutual exclusion in `## Validation Rules` list.
- [ ] Update `.claude/skills/design-create-compositions/SKILL.md` Step 4 example to show one section using `dataSource`.

## Step 4 — Composition validator

- [ ] Extend Gate 4 (Structural Validation) items 5 and 6: accept `dataSource` alongside `content_source` and `content_mapping`.
- [ ] Extend Gate 7 (Vocabulary Manifest Emission): iterate `dataSource` sections; emit manifest entries with `source: "canonical"` and `projection: "<name>"`.
- [ ] Add Gate 8 (Canonical Source Coherence) after Gate 7. Four blocking checks:
  - [ ] Mutual exclusion: HALT on both `dataSource` and `content_source` (composition-v1) or `dataSource` and `content_mapping` (template-composition-v1).
  - [ ] Projection-name validation: HALT on unknown projection name.
  - [ ] Nav-spec node presence + non-emptiness for the projection's input slice.
  - [ ] Props-driven projection-to-component compatibility against the target component's typed Props.
- [ ] Update `## Output` validation report template to include the Canonical Source Coherence section.
- [ ] Confirm Gates 1-7 HALT order is preserved.

## Step 5 — Build-time derived datasets

- [ ] Add new "Step 2.6: Derived Canonical Datasets" to `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, positioned after Step 1.6 and before Step 2.
- [ ] Step reads `_vocabulary-manifest.json`; iterates `source: "canonical"` entries.
- [ ] Initial production projection `county-grouped-cities` implemented; `flat-link-list` and `category-grouped-services` documented as extension points.
- [ ] Output file pattern `src/data/shared/<projection>.json`.
- [ ] HALT `CANONICAL_DATASET_EMPTY` on empty resolution.
- [ ] Marked single-writer pre-pass; reuses the existing concurrency note at line 168.
- [ ] No-op + INFO log when zero `source: "canonical"` entries exist.
- [ ] Update `Execution Model: Three-Phase Split` description (lines 56-63) to list Step 2.6 in the sequential pre-pass.
- [ ] Add projection vocabulary table in `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md`.

## Step 6 — Writer-side refusal

- [ ] Update `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` to source IA navigation entity sets from the IA deliverable at `ia_path` (cities-in-counties from `mapping/sab-service-areas` or `mapping/plb-locations`; services-in-categories and industries-in-categories from the IA tree grouping).
- [ ] Scan unit-spec's `inputs.*` structured fields for enumeration shapes that duplicate the canonical entity sets.
- [ ] HALT `CANONICAL_SOURCE_VIOLATION` with offending field name and pointer to `canonical-data-sources.md`.
- [ ] Editorial framing fields (`seo.*`, `voice.*`, `internal_links[]`, `target_word_count`, `usps`, `location_details.*`) remain unflagged.
- [ ] Free-text content is never scanned.
- [ ] Cross-reference the rule in `.claude/skills/write-content/kit/contracts.md`.

## Step 7 — Coverage verifier

- [ ] Extend `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` with forward check: every `dataSource` section requires a `src/data/shared/<projection>.json`.
- [ ] Extend with reverse check: every `src/data/shared/<projection>.json` produced from a declared section requires at least one consuming composition section.
- [ ] Scope the orphan-dataset rule to declared canonical projection outputs only. `navigation.json` excluded.
- [ ] Add canonical-source section keys to the existing writer-content orphan-key exclusion path.
- [ ] Update `.claude/skills/dev-build-astro/verification-gates.json` to register the rule under `composition-coverage`.

## Step 8 — Contract-test fixtures

- [ ] County-grouped production fixture (composition validator passes, derived dataset writes, verifier clean).
- [ ] Second-shape fixture (`flat-link-list`) proving dispatcher accepts a second shape.
- [ ] Degenerate fixture (empty nav node) confirms `CANONICAL_DATASET_EMPTY` HALT path.
- [ ] Props-mismatched fixture confirms Gate 8 HALT path.
- [ ] Fixtures placed alongside existing test fixtures for `design-create-compositions`, `dev-build-astro`, `write-content` per host-codebase fixture conventions.

## Step 9 — Phase Contracts promotion (LAST)

- [ ] Promote each of the four advisory rows added at Step 1 to the `### Blocking` table.
- [ ] Row shape: `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, `blocks_at_target: development-data-extraction`, `evidence: .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, sequential `failure_code` per blueprint.
- [ ] Meta-skill upkeep gate recorded as `meta-update-skill-subroutines` per planning Workstream 7.
- [ ] Promotion gated on Steps 4 + 5 + 6 + 7 landed and proven by Step 8 fixtures.
- [ ] Run `bun run contracts:verify` after promotion; confirm `unknown-enforced-by`, `unknown-blocks-at-kind`, `enforced-by-mismatch`, `evidence-not-on-disk`, `evidence-predicate-fail`, `sibling-advisory-missing-issue-slug`, `sibling-advisory-missing-promotion-criterion` findings are absent.

## Regression preservation

- [ ] Existing composition-v1 and template-composition-v1 sections without `dataSource` validate and build identically.
- [ ] `NAV_PARITY_DRIFT` (`content-extraction.md` Step 1.6) and `MISSING_NAV_SPEC` (`composition-validator.md` Gate 5) semantics unchanged.
- [ ] Existing `src/data/shared/navigation.json` output unchanged in shape and content.
- [ ] `dev-build-astro` parallel page assembly unaffected; Step 2.6 runs in the existing single-writer pre-pass window before Step 2 batch extraction.
- [ ] No existing writer-template fields (`seo.*`, `voice.*`, `internal_links[]`, `target_word_count`, `usps`, `location_details.*`) flagged as canonical-source violations.
- [ ] `composition-validator` Gates 1-7 HALT order preserved.
- [ ] `_vocabulary-manifest.json` consumers tolerate the new `source: "canonical"` enum value and per-entry `projection` field; schema-version bump only if a consumer hard-validates the enum.
- [ ] `navigation.json` and other shared base artifacts under `src/data/shared/` are not flagged by the new orphan-dataset rule.

## Verification

- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run contracts:verify` clean after Step 1 (advisory rows added) and after Step 9 (blocking promotion).
- [ ] `framework:verify` (or equivalent) clean after Step 7 (verifier extension registered).
- [ ] All four Step 8 fixtures pass.

## Rebuttal Addendum

Both positions converge on most of the implementation shape: refresh stale brief at synthesis time, doc-first ordering, additive `dataSource` field with no schema bump, extend `_vocabulary-manifest.json` in place (no parallel registry), one production projection (`county-grouped-cities`) plus fixture-only extensibility proof, structured-field writer refusal targeting enumeration shapes (not free text), atomic Phase Contracts promotion gated on runtime pieces. Three real sharpenings from Codex; four sharpenings Claude holds.

**Endorsements.**

1. **Refresh `implementation/plan.md` at synthesis time before execution.** Codex's Risk #1 and checklist item 1 correctly flag that the current implementation brief is stale — it still contains "Pending finalization once planning synthesis closes the four open forks" placeholders across `## Implementation Scope`, `## Deliverables`, and `## Ordered Execution Structure`, and its `## Execution Trigger` references `I-ready-canonical-geo-source` while the issue is currently `I-draft-canonical-geo-source` (which is a future-state reference but compounds the staleness signal). Implementation synthesis must rewrite the brief from the synthesized `planning/plan.md` before any code change ships. Both consultants' positions are independent synthesis inputs, so the rewrite happens at the synthesis pass — not now. Endorse.

2. **Gate 8 must run before `_vocabulary-manifest.json` emission of `dataSource` entries.** Codex's Step 3 — "validate `dataSource` coherence before accepting or writing a successful `_vocabulary-manifest.json` entry for that section" — is a real correctness sharpening over Claude's Step 4 ordering (Gate 8 after Gate 7). The risk Codex implicitly identifies: if the validator exits abnormally between Gate 7's manifest write and Gate 8's coherence check, the manifest on disk carries incoherent `dataSource` entries that downstream skills then consume. Adopt: Gate 7 (Vocabulary Manifest Emission) iterates writer-backed sections first; Gate 8 (Canonical Source Coherence) validates `dataSource` sections; Gate 7 then emits `dataSource` entries only for sections that passed Gate 8. Mechanically this is a single in-gate sequencing rule, not a renumbering — Gates 1-7 numerical order is preserved, but the `dataSource`-entry emission within Gate 7 is gated by Gate 8's verdict. Claude's Step 4 spec should be amended to say: "Gate 7 emits writer-backed entries first; Gate 8 runs next; Gate 7's `dataSource` entry emission happens after Gate 8 validates each section." Endorse with this mechanical refinement.

3. **Fixture set expansion from four to seven fixtures.** Codex's Step 8 lists seven fixtures where Claude's lists four. The three additions Codex adds are load-bearing:
   - **`dataSource` section with missing generated dataset** — proves the verifier's forward check (Step 7) actually fires. Without this fixture, the forward-check code path is unexercised.
   - **Generated declared projection with no consuming composition section** — proves the verifier's reverse check (Step 7) actually fires. Without this fixture, the orphan-dataset rule is asserted but never tested against the orphan case.
   - **Writer structured-enumeration refusal** — proves Step 6's `CANONICAL_SOURCE_VIOLATION` HALT path actually fires when a unit-spec asks the writer to enumerate canonical entities. Without this fixture, the refusal is policy text in `extract-unit-specs.md` without runtime proof.

   Claude's four-fixture set (production county-grouped, second-shape dispatcher, empty-source `CANONICAL_DATASET_EMPTY`, Props mismatch) covers Gate 8 (Step 4) and the build-time empty HALT (Step 5) but does not cover Steps 6 or 7's failure paths. Codex is right that the atomic-promotion binding loop (Step 9) cannot honestly bind to "all runtime pieces proven" without fixtures for every runtime piece. Adopt the seven-fixture set; update Step 8 of Claude's checklist to include the three additions.

4. **Gate 8 vs. `verify-composition-coverage.js` enforcement-strength asymmetry.** Codex's Risk #2 names a real framework property Claude's position elides: `composition-validator.md` is a skill instruction surface (LLM-mediated enforcement — the agent running `design-create-compositions` must comply with the markdown gate text); `verify-composition-coverage.js` is a deterministic Node.js script (script-mediated enforcement that runs the same way regardless of agent). The contract holds because both layers run: Gate 8 catches `dataSource` violations early at composition-time; the coverage script catches what Gate 8 missed at build-time. The Props-compatibility check lives solely at composition-time because the coverage script does not parse component Props — its enforcement is therefore observable only through the Props-mismatched fixture (Step 8). Codex's framing — "make every critical Gate 8 promise observable through fixtures or the build coverage script" — is the right correctness test. Endorse and carry into Claude's Risks section as an explicit risk-mitigation pair.

**Sharpenings and divergences.**

5. **Atomic-promotion binding loop made explicit as Steps 1 and 9.** Codex's Step 9 carries the same content as Claude's Steps 1 + 9 paired ("add four advisory rows... run `contracts:verify`... promote to blocking only after runtime pieces"), but Codex packs it into a single late ordered step. Claude's split into Steps 1 and 9 makes the binding loop visible in the ordered sequence: the implementer cannot defer Step 1 because it is the first step, and cannot defer Step 9 because it is the last gating step. A single combined late step invites interpretation as "do the runtime pieces first, then do Phase Contracts at the end" — which loses the FIRST-step semantics of advisory-row addition. The planning brief's Fork C resolution names the atomic-promotion shape explicitly as "first ordered step add advisory rows, last ordered step promote atomically." Hold Claude's Step 1 + Step 9 framing; recommend synthesis adopt the split.

6. **Phase-ordering constraint for writer-side refusal.** Codex's Step 7 says "compare structured unit-spec fields against IA/navigation-derived entity sets" — it acknowledges IA as a source but does not name the sequencing constraint that makes IA the *only* available source. `extract-unit-specs` runs at `content-writing-prep` (phase 6 in `local-business-website.md` line 38), well before `composition-maps` (phase 15) produces `_navigation-spec.json`. Sourcing from `_navigation-spec.json` is not a stylistic preference — it is a phase-ordering violation. Claude's Step 6 spec calls out the constraint and names the IA subroutines (`mapping/sab-service-areas`, `mapping/plb-locations`) that produce the entity-set data at the phase where `extract-unit-specs` runs. Hold this sharpening; synthesis should carry it into the merged Step 6.

7. **Sub-step naming `Step 2.6` in `content-extraction.md`.** Codex's Step 5 says "after nav-spec extraction/parity and before page-parallel extraction" — semantically correct but lexically ambiguous. The current numbering on `content-extraction.md` is `Step 1 → Step 2.5 → Step 1.6 → Step 2 → ...` (`content-extraction.md` lines 79-170). Naming the new sub-step `Step 2.6: Derived Canonical Datasets` matches the existing pre-pass naming convention and pins the position unambiguously. The `## Execution Model: Three-Phase Split` description (lines 56-63) lists the pre-pass steps explicitly and must be updated to include the new one. Hold this sharpening as an execution-grade naming detail.

8. **`_vocabulary-manifest.json` schema-extension backward-compatibility risk.** Codex's Risks section does not name this risk; Claude's does. Adding the new `source: "canonical"` enum value and per-entry `projection: "<name>"` field is additive against the current `version: 2` schema, but any downstream parser that hard-validates the `source` enum will reject `"canonical"`. The mitigation is a grep pass over `_vocabulary-manifest.json` consumers (`verify-composition-coverage.js` line ~199, `dev-build-astro` typed-data binding) followed by a schema-version bump to `version: 3` only if a consumer hard-validates the enum. Hold this risk; synthesis should carry it into the merged Risks section.

**Net stance into synthesis.**

Claude accepts Codex's three substantive sharpenings — refresh brief at synthesis time, Gate 8 gates `dataSource` emission inside Gate 7, expand fixtures from four to seven — and the framing of Gate 8 vs. coverage-script enforcement-strength asymmetry. Claude holds the four sharpenings Codex's position does not name: Steps 1 + 9 split for atomic-promotion binding loop visibility; phase-ordering constraint that forces writer refusal to source from IA not `_navigation-spec.json`; explicit `Step 2.6` naming in `content-extraction.md`; `_vocabulary-manifest.json` schema-extension grep-first-bump-only-if-needed mitigation. The merged execution plan is nine ordered steps with Phase Contracts atomic bookends, Gate 8 firing inside Gate 7's emission loop, seven contract-test fixtures, and the writer-side refusal sourcing entity sets from IA at the phase where `extract-unit-specs` actually runs.

## Addendum Log

- 2026-05-22: Initial independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md` (inherited decision context), and live host-codebase surfaces (`composition-validator.md`, `design-create-compositions/kit/contracts.md`, `dev-build-astro/subroutines/phases/content-extraction.md`, `dev-build-astro/scripts/verify-composition-coverage.js`, `write-content/subroutines/prep/extract-unit-specs.md`, `workspaces/website/blueprints/local-business-website.md`). Translated the eight planning workstreams into nine ordered execution steps with Phase Contracts atomic-promotion binding (Steps 1 and 9). No peer file read.
- 2026-05-22: Claude implementation rebuttal addendum written against Codex's independent implementation position only. Endorsed Codex on brief-refresh at synthesis time, Gate 8 firing inside Gate 7's emission loop, fixture-set expansion to seven fixtures, and the Gate 8 vs. coverage-script enforcement-strength asymmetry framing. Held on Steps 1 + 9 split for atomic-promotion visibility, writer-refusal phase-ordering IA-source constraint, `Step 2.6` naming, and `_vocabulary-manifest.json` schema-extension mitigation. Did not read Codex's rebuttal addendum.
