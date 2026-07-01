# Implementation Plan

Status: Synthesized — awaiting operator approval to advance to `I-ready`.

## Inherited Intent Snapshot

- **Requested change**: Enforce the `related-links` role's defining `links[]` prop across the shape contract, both gate lanes, the canonical source path, and the composition props boundary, per the approved planning decision (`planning/plan.md` Decisions 1-7).
- **Execution outcome sought**: A present `related-links` section HALTs deterministically when its `links[]` is empty on either lane; `links[]` values originate from the new per-page `related-page-routes` canonical projection; the fixture-gated audit promotions (`cta`, `stats`, `child-listing`) ship with proof pairs or are overturned to covered-with-evidence.
- **Why this implementation matters now**: Consumer pages ship dead cross-link rails that silently pass every gate; downstream hand-fixes are overwritten by regeneration.
- **Constraints and exclusions**: Framework surfaces only; no consumer content, no component visual redesign, no per-item field vocabulary, no new HALT codes, no writer-carried routes, no props editorial-override lane.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. The writer-lane gate is config-only; all three new build checks share one insertion region; the projection follows the existing Step 2.6 registry pattern. No parallel machinery is introduced anywhere.
- **Execution trigger**: Operator approves this synthesis and advances the issue to `I-ready`.

## Implementation Scope

- `.claude/skills/_shared/schemas/section-shape-contract.ts` + `.md` mirror — `required_fields` promotions and the audit verdict table.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — consumed-dataset emptiness check, `related-page-routes` explicit-variant check, role-keyed dataSource-owned-props check.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — Step 2.6 projection entry, Step 3c carve-out sentence, Step 3.8 escalation-list addition.
- `.claude/docs/canonical-data-sources.md` — registry row, route-projection semantics, navigation-residency obligation, collision residual.
- `.claude/docs/validation.md`, `.claude/docs/reference-index.md` — behavior notes and touched-surface rows.
- Fixture trees `test/section-required-fields/` and `test/canonical-data-source-fixtures/` plus their runners; `package.json` (`framework:verify` wiring, operator-flagged).

## Non-Goals

Inherited from `planning/plan.md` `## Non-Goals` in full: no consumer cross-link content, no component redesign or empty-state suppression, no blanket re-gating of covered roles, no writer-authored route lists, no props editorial-override lane, no `child-listing` dataSource migration, no per-item required-field vocabulary, no new HALT codes. Additionally settled during implementation consultation: no general deep-shape dataset validator (the emptiness check parses for non-empty-top-level-array only), and no generic slug-disambiguation scheme (the variant same-stem collision is a scoped Step 2.6 HALT plus a registry sentence).

## Deliverables

- Contract promotions with fixture pairs: `related-links: ['links']` unconditionally; `cta: ['ctaText','ctaHref']`, `stats: ['stats']`, `child-listing: ['items']` under the fork-2 falsification gate, each staged as a severable row-level edit.
- Three verifier insertions in `verify-composition-coverage.js`: consumed-dataset non-empty-array check, `related-page-routes` explicit-variant requirement, `DATASOURCE_OWNED_DEFINING_PROPS` role-keyed props check firing on both per-section loops before the canonical `continue`.
- `related-page-routes` production projection: Step 2.6 entry, `canonical-data-sources.md` registry row, agent-mediated fixtures with a `projectRelatedPageRoutes` inline reference implementation.
- Procedure/doc alignment: Step 3.8 addition, Step 3c carve-out, two-lane gate model, audit verdict table, props-lane deferral record, `validation.md` paragraph, navigation-residency obligation.
- Full fixture matrix (writer-lane triples, canonical-lane failures, projection paths) green under both runners; `framework:verify` wiring for `test:canonical-data-sources` proposed to the operator.

## Judge Synthesis

Both consultants independently derived the same execution shape — top-level required fields on the existing `loadSectionRequiredFields`/`validateRequiredSectionFields` machinery with no role-specific checker; the canonical-lane fix inside `checkCanonicalDataset`; `related-page-routes` as a demand-driven Step 2.6 projection with mandatory per-page variants, the dropdown→mega-menu→footer resolution order, normalized-href self-exclusion, and family-of-one `CANONICAL_DATASET_EMPTY`; a route-free writer path; ownership-based props blocking preserving service-area-grid framing props; fixture-gated promotions; order contract+fixtures → verifier/procedure → docs. Codex's five lanes and Claude's six workstreams partition the same plan; this brief adopts Claude's E1-E6 ordering as the finer-grained cut.

Four points were contested and are resolved:

1. **Props-rule keying (Claude's rebuttal, accepted by Codex's rebuttal).** Codex's position placed the block "inside the composition coverage verifier as a dataSource ownership rule"; keyed on `dataSource` presence it misses the writer lane entirely — Step 3c runs after the Step 3b override merge "so approved composition `props` can satisfy required fields" (`content-extraction.md:302,307-309`), so a writer-lane `related-links` section with hand-authored `props.links` would satisfy the promoted gate at extraction and pass `validateRequiredSectionFields` at build. **Resolved: the check keys on declared role via `declaredSectionRoles` (`verify-composition-coverage.js:280-287`), fires on both loops before the canonical `continue`, and `content-extraction.md:309` gains the carve-out sentence.** This matches planning Decision 5's "canonical *section*" wording.
2. **Projection fixture coverage (Claude's rebuttal; Codex's checklist omission).** Codex registered the projection in procedure and registry but carried no projection-fixture item and named no harness. **Resolved: carry E3's agent-mediated fixtures with a `projectRelatedPageRoutes` inline reference covering populated/self-exclusion/family-of-one/non-resident, mirroring `projectCountyGroupedCities` (`verify-canonical-data-source-fixtures.js:52-72`) per the documented harness boundary (`canonical-data-sources.md:63-67`).**
3. **Verifier placement and sweep gaps (accepted by Codex's rebuttal).** `checkCanonicalDataset` is the single shared canonical insertion point (`verify-composition-coverage.js:969-998`); the `framework:verify` aggregate omits `test:canonical-data-sources` while including `test:section-required-fields` (`package.json:33,54`); parse failure of a consumed dataset counts as a violation, not a throw. **Resolved: all three land in E2/E6, the wiring as an operator-flagged one-liner.**
4. **Bounding (Codex's rebuttal, adopted).** The emptiness check stays a non-empty-top-level-array parse — no deep-shape validation; the same-stem collision HALT stays scoped to `related-page-routes` variant derivation in Step 2.6, covered by the projection fixtures — no generic disambiguation scheme. The explicit-variant build check is kept (Codex called it partially self-healing; three lines buy the precise message over a misleading missing-file one).

Codex's stale-plan hazard (two conflicting authorities on disk) is discharged by this rewrite. Both simpler alternatives (sever all promotions preemptively) were declined for the same reason: the operator's audit-all mandate stands and the fork-2 gate already bounds the risk; severability remains available at approval per planning Decision 7. No unresolved fork remains.

## Risks

1. **Day-one blocking on the audit promotions HALTs existing consumer regenerations** shipping empty `ctaHref` or `items`. Mitigation: E1 stages each promotion as a severable row-level edit; the operator may sever at approval (planning Decision 7).
2. **`stats` empty-HALT fixture may be unconstructible** from shape-conformant content (empty markdown table likely trips `SECTION_SHAPE_MISMATCH` first). Expected-path outcome: the fork-2 gate overturns the verdict to covered-with-evidence and no contract diff ships for `stats`.
3. **Skipping the Step 3c carve-out leaves contradicting doc sentences** (props can satisfy required fields vs props cannot supply `links`). The E4 edit is mandatory.
4. **Variant same-stem collision residual**: two routes kebab-joining to one `<page-route-slug>`. Scoped Step 2.6 HALT plus registry sentence; no disambiguation scheme.
5. **Per-page fan-out grows the shared-dataset count**; stale variants are already caught by the orphan-dataset check (`verify-composition-coverage.js:1466-1482`) — keep `fail-orphan-dataset` green to prove the synergy.
6. **Unparseable dataset files**: the emptiness check records a violation in the existing message family on JSON parse failure; it must not throw.

## Ordered Execution Structure

### E1 — Contract promotion + writer-lane fixtures (no verifier code)

- [x] Promote `related-links: ['links']` in `.claude/skills/_shared/schemas/section-shape-contract.ts`, preserving `allows_absent_when`; mirror in `section-shape-contract.md`.
- [x] Stage `cta: ['ctaText','ctaHref']`, `stats: ['stats']`, `child-listing: ['items']` as separable edits, each in the same change as its populated-pass/empty-HALT fixture pair; an unconstructible empty-HALT fixture (must assert `field: []` — `normalizeRequiredFieldValue` flattens arrays; an array of empty objects stringifies non-empty, `verify-composition-coverage.js:289-294`) overturns that verdict to covered-with-evidence and ships no contract diff for that role.
- [x] Add to `test/section-required-fields/`: `pass-custom-related-links-populated`, `fail-custom-related-links-empty` (entry `links: []`, expect `SECTION_FIELD_EMPTY:<page>/<id>:related-links:links`), `pass-custom-related-links-conditional-absent`, plus one pass/HALT pair per surviving promoted role — `fixture.json` clones of `fail-custom-hero-empty` (`verify-section-required-fields-fixtures.js:29-45`).
- [x] Green `bun run test:section-required-fields`.

### E2 — Verifier insertions (one region, both branches covered)

- [x] In `checkCanonicalDataset` after the existence check (`verify-composition-coverage.js:993-997`): parse the dataset file; record a violation in the existing `dataSource projection ...` family when it does not parse to a non-empty top-level array (parse failure counts as a violation; no deep-shape validation).
- [x] In the same function: record a violation when `related-page-routes` resolves with variant `default` (the projection is per-consuming-page by contract).
- [x] Add `DATASOURCE_OWNED_DEFINING_PROPS = { 'related-links': ['links'] }` and a role-keyed check via `declaredSectionRoles` (`:280-287`), called from both per-section loops *before* the `checkCanonicalDataset` `continue` (`:1070-1073`, `:1269`), recording a violation when `section.props` supplies an owned prop for a matching declared role — writer-bound and dataSource-bound alike; framing props unaffected.
- [x] Extend `test/canonical-data-source-fixtures/` with `fail-empty-dataset` (exists-but-`[]`) and `fail-props-owned-links` subprocess fixtures; assert both in `verify-canonical-data-source-fixtures.js`; green `bun run test:canonical-data-sources`.

### E3 — Canonical projection (source path)

- [x] Add `related-page-routes` as production projection entry 6 in `content-extraction.md` Step 2.6, format-matching entries 3-5: source `_navigation-spec.json`; mandatory `--<page-route-slug>` variant with the derivation rule stated once precisely (full route path, slashes stripped, segments kebab-joined: `/services/plumbing/` → `services-plumbing`); bare/absent variant → `HALT: CANONICAL_VARIANT_UNKNOWN`; container resolution order dropdown `groups[]` → mega-menu `categories[]` → `footer.columns[]` → not-resident → `CANONICAL_VARIANT_UNKNOWN`; exact normalized-href self-exclusion; navigation order preserved; `isFeatured` pass-through; output `src/data/shared/related-page-routes--<page-route-slug>.json`, shape `Array<{id, slug, label, href, isFeatured?}>`; family-of-one after self-exclusion → `HALT: CANONICAL_DATASET_EMPTY` naming the page that must move to conditional absence; demand-driven generation; same-stem collision across declaring pages → HALT at generation.
- [x] Add the registry row and a Route Projections paragraph in `canonical-data-sources.md` (variant-mandatory divergence from other projections; collision residual sentence).
- [x] Add agent-mediated fixtures with a `projectRelatedPageRoutes` inline reference implementation covering populated / self-exclusion / family-of-one / non-resident, mirroring `projectCountyGroupedCities` (`verify-canonical-data-source-fixtures.js:52-72`) per the documented harness boundary (`canonical-data-sources.md:63-67`).

### E4 — Procedure and doc alignment

- [x] Add `related-links` to the Step 3.8 escalation role list (`content-extraction.md:314`; already in `CANONICAL_ATOM_ROLES`, `verify-composition-coverage.js:258-270` — procedure-text edit only).
- [x] Add the Step 3c carve-out sentence at `content-extraction.md:309`: composition `props` cannot satisfy a dataSource-owned defining prop.
- [x] Record the two-lane gate model and the full audit verdict table (fixed vs covered-with-evidence, residuals, any overturned verdicts) in `section-shape-contract.md`; record the props-override-lane deferral there.
- [x] Add a short paragraph to `validation.md` under the build-gate layer for the new behaviors (dataset emptiness, props blocking — existing message families, no new codes).

### E5 — IA bridge doc

- [x] Document the navigation-residency obligation in `canonical-data-sources.md` and the registry row: a page declaring a dataSource-fed `related-links` section must resolve to a navigation container; `CANONICAL_VARIANT_UNKNOWN`/`CANONICAL_DATASET_EMPTY` name pages that must use conditional absence instead. Document the full path IA/navigation → Step 2.6 projection → component `links` props.

### E6 — Verification sweep

- [x] `bun run hooks:typecheck`; `bun run test:section-required-fields`; `bun run test:canonical-data-sources`; `bun .claude/hooks/tests/test-scan-section-shape-alignment.ts` (non-ripple expected: the test builds synthetic vocabulary with `required_fields: []` literals, `test-scan-section-shape-alignment.ts:7,50-58`).
- [x] Propose the one-line `framework:verify` addition of `test:canonical-data-sources` to the operator (`package.json:33,54`) — without it the new canonical fixtures never run in the aggregate sweep.
- [x] Refresh touched-surface rows in `reference-index.md` at merge time.

## Review Addendum

None yet.

## Regression Checklist

- [x] Hero required-field behavior unchanged (`required_fields: ['heading']` exemplar).
- [x] `allows_absent_when` conditional-absence INFO-skip unchanged; a present-but-empty section is the only HALT case.
- [x] Media-manifest `IMAGE_PROP_*` HALTs, `county-grouped-cities`/`service-family-routes`/`location-family-routes` projections, and existing canonical-dataset HALTs unchanged.
- [x] Service-area-grid writer-owned framing `props` (`eyebrow`, `headline`, `subhead`) stay legal on dataSource sections.
- [x] N:1 `content_source` slicing unchanged.
- [x] `fail-orphan-dataset` stays green (stale per-page variants caught by the existing orphan check).
- [x] `internal_links[]` allowlist in `extract-unit-specs.md` untouched; no writer-carried route fields.

## Rollout Notes

Blocking from day one on every promoted role — no WARN variant, no migration window (planning Decision 7 / operator-locked). The `cta`/`stats`/`child-listing` promotions are severable by the operator at approval; E1 stages them as row-level reverts. First consumer regeneration after merge may HALT on previously-silent empty sections — that is the intended behavior, and the HALT messages name the page and field to fix or move to conditional absence.

## Done Means

Both lanes gate a present-but-empty `related-links` section (writer lane `SECTION_FIELD_EMPTY`, canonical lane `CANONICAL_DATASET_EMPTY` at generation plus the build-time emptiness check); `links[]` values come only from the per-page `related-page-routes` projection (`props` cannot supply them on either lane); every audit promotion shipped with its fixture pair or was overturned with evidence; all runners green; contract, gates, fixtures, and docs say the same thing.

## Grounding Anchors

- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/docs/canonical-data-sources.md`
- `.claude/docs/validation.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/hooks/tests/test-scan-section-shape-alignment.ts`
- `package.json`

## Doc/Code Tensions

- **Confirmed (implementation synthesis pass)**: `checkCanonicalDataset`'s dataset check is existence-only (`verify-composition-coverage.js:993-997`), and its truthy return `continue`s past required-field validation on both branches — the two new canonical build checks land inside it.
- **Confirmed (implementation synthesis pass)**: Step 3c states composition `props` can satisfy required fields after the Step 3b override merge (`content-extraction.md:302,307-309`) — the live sentence the props-blocking rule contradicts; the E4 carve-out resolves the contradiction on paper.
- **Confirmed (implementation synthesis pass)**: `framework:verify` includes `test:section-required-fields` but omits `test:canonical-data-sources` (`package.json:33,54`).
- **Inherited from planning** (see `planning/plan.md` `## Doc/Code Tensions`): top-level `links` is the only enforceable vocabulary (`normalizeRequiredFieldValue` bounds); the registry does not yet define full-route-slug variant identity or container priority order — E3 defines both.

## Addendum Log

- 2026-07-01: Scaffold created during consult-issue seed import; awaiting planning approval.
- 2026-07-01: Implementation synthesis: both independent positions plus both rebuttal addendums merged; role-keyed props rule with Step 3c carve-out, projection fixture harness, verifier insertion points, wiring/parse/collision sweep items, and Codex's bounding constraints adopted; `checkCanonicalDataset`, Step 3b/3c, and the `framework:verify` aggregate re-confirmed against live surfaces during the pass. No unresolved forks; awaiting operator approval to `I-ready`.
- 2026-07-02: QA reviewer pass complete: all E1-E6 items and all regression items verified against the worktree diffs and fixtures; typecheck, both fixture runners, alignment test (7/7), N:1 runner, and image-prop runner green; service-area-grid framing props proven legal by ad-hoc verifier run. Five implementer deviations judged acceptable (third subprocess fixture `variant-mandatory-negative` closes a plan gap; navigation-residency landed as a Route Projections paragraph plus registry row; reference-index refreshed in-worktree instead of at merge; `framework:verify` wiring applied and operator-flagged — vetoable at check; fork-2 overturned nothing, `stats` extraction-lane residual recorded). Residual observations for check phase: no fixture for the JSON-parse-failure emptiness path or for writer-bound `props.links`, and no fixture invokes `checkDataSourceOwnedProps` on the template branch — all beyond the plan's fixture contract.
