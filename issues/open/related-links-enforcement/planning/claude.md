# Position

The brief's settled direction is mechanically sound, and the existing machinery carries almost all of it. My position adds one structural insight the brief does not yet state explicitly: **enforcement runs in two disjoint lanes, and each lane needs its own gate pair.**

- **Writer lane** (`content_source`-bound sections): Step 3c fires `SECTION_FIELD_EMPTY` per `required_fields[]` after the composition-override merge (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:307-309`), and `validateRequiredSectionFields` re-checks the same contract at build time (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js:296-305`). Promoting top-level `links` plugs straight in: `normalizeRequiredFieldValue` flattens `[]` to an empty string (`verify-composition-coverage.js:289-294`).
- **Canonical lane** (`dataSource`-bound sections): these sections never produce a page-local structured entry — Step 3c and `validateRequiredSectionFields` never see them (`content-extraction.md:260`; a composition section declares exactly one content authority per `.claude/skills/design-create-compositions/kit/contracts.md:311`). Their extraction-time gate is `CANONICAL_DATASET_EMPTY` at Step 2.6 generation (`content-extraction.md:206`). At build time, however, the coverage script only verifies the dataset **file exists**, never that it is non-empty (`verify-composition-coverage.js:989-994`). Since the settled direction moves `related-links` onto the canonical lane, the promoted `links` required field alone would *not* satisfy the acceptance criterion "fails the build gate" for dataSource-fed sections. The build gate needs a small consumed-dataset emptiness check.

Stating the two-lane model up front matters because a synthesis that treats `required_fields` promotion as *the* fix would ship a gate that never runs on the very lane the operator chose as the source.

Second finding: `normalizeRequiredFieldValue` stringifies objects to `"[object Object]"` (non-empty), so per-item fields like `items[].href` are **not expressible** in the current required-fields vocabulary (`verify-composition-coverage.js:289-294`). This bounds what the cross-role audit can fix with the smallest safe change and is why the seed's original `links[].label`/`links[].href` form was infeasible — confirming the brief's resolved term `links`.

Third finding, for the audit discriminator: the dangerous silent path is *content that matches the declared `shape_kind` yet projects an empty defining prop*. Plain shape mismatch already HALTs for present sections (`content-extraction.md:299`), and Step 3.8 escalates collapsed detection for `list-items`, `faq`, `stats`, `process-steps`, `client-gallery`, `service-area-grid` (`content-extraction.md:314`). A role is a real gap only when shape-conformant content can still yield an empty defining prop — which is true for `related-links`, `cta`, and (narrowly) `stats` and `child-listing`, and structurally false for the collection roles whose detection guarantees one record per detected unit.

# Recommended Direction

## 1. Contract promotion (W1)

Promote top-level `links` into `required_fields` for `related-links` in `.claude/skills/_shared/schemas/section-shape-contract.ts:86`, preserving `allows_absent_when`. Mirror in `section-shape-contract.md`. No gate-registry change needed — `SECTION_REQUIRED_FIELDS_BY_ROLE` is loaded from the contract (`verify-composition-coverage.js:273`).

## 2. Projection design (W3) — new production projection `related-page-routes`

- **Name**: `related-page-routes`. Do not promote `flat-link-list`: it is a shape-dispatch proof with no relationship or self-exclusion semantics (`.claude/docs/canonical-data-sources.md:58`); overloading it would smuggle new meaning into an existing fixture contract. A new registry row follows the established `*-routes` naming family (`canonical-data-sources.md:36-37`).
- **Variant is mandatory**: `related-page-routes--<page-route-slug>`; a bare `default` HALTs `CANONICAL_VARIANT_UNKNOWN`. Self-exclusion is inherently per-consumer-page, so a shared default file has no coherent meaning. Derive `<page-route-slug>` from the full route path kebab-joined (`/services/plumbing/` → `services-plumbing`) so cross-family leaf-slug collisions are impossible; the value passes the existing kebab-case variant validation (`verify-composition-coverage.js:334-335`).
- **Input slice and relationship rule** (deterministic resolution order against `navigation-spec-v1`, `.claude/skills/design-create-compositions/kit/contracts.md:220-295`):
  1. the dropdown `groups[]` group containing the page's href → siblings = that group's `items[]` minus self;
  2. else the mega-menu `categories[]` category containing the href → same rule;
  3. else the `footer.columns[]` column containing the href → same rule;
  4. else the page is not navigation-resident → `HALT: CANONICAL_VARIANT_UNKNOWN` (the deterministic signal that this page may not carry a dataSource-fed related-links section).
- **Self-exclusion**: exact normalized-href match (the same normalization already used for route keys). Preserve navigation order; pass `isFeatured` through.
- **Output**: `src/data/shared/related-page-routes--<page-route-slug>.json`, shape `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>` — identical to the existing route-projection element and compliant with the route-inventories-only constraint (`canonical-data-sources.md:43-49`).
- **Emptiness semantics**: family-of-one after self-exclusion → `HALT: CANONICAL_DATASET_EMPTY` at Step 2.6. This is the correct interaction with conditional absence: the HALT names the page whose composition must *omit* the section (the existing conditional-absence path), rather than silently rendering an empty rail. No new HALT codes anywhere.
- **Dispatch**: new numbered production projection in Step 2.6 (`content-extraction.md:180-208`), registered in the `canonical-data-sources.md` Production Projections table.

## 3. Build-gate symmetry (W2)

Add a consumed-dataset emptiness check to `verify-composition-coverage.js`: when a composition section's `dataSource` resolves to a dataset file, the parsed array must be non-empty (violation message in the existing `dataSource projection ...` family). Without this, the canonical lane has extraction-time protection but no build-time re-check — asymmetric with the writer lane and short of the acceptance criteria. This is ~10 lines beside the existing existence check (`verify-composition-coverage.js:989-994`).

## 4. Step 3.8 escalation list

Add `related-links` to the deterministic paragraphs-escalation list (`content-extraction.md:314`). It is the only bullets-shaped structured role absent from the list, and during any transition window where a consumer project still binds `related-links` via `content_source`, an all-prose body should escalate exactly as `list-items` does. One-token change, no new machinery.

## 5. Composition `props` override lane for editorial exceptions

**Defer.** The override merge (Step 3b) runs only on the writer lane; on a dataSource section, `props`-as-content-authority is undefined behavior today, and defining it means designing precedence between canonical data and hand-authored props — real design work with no motivating failure. The observed defect is *absence* of links, not inability to hand-curate. Record the deferral in docs so it is a decision, not an oversight.

## 6. Cross-role audit verdicts (W1)

Discriminator: can shape-conformant content project an empty defining prop with no other machinery catching it?

| Role | Verdict | Evidence / smallest safe fix |
|---|---|---|
| `hero` | Already enforced | `required_fields: ['heading']` (`section-shape-contract.ts:126`) — the exemplar; no change. |
| `related-links` | **Real gap** | This issue: promote `links`; canonical projection source; escalation-list entry. |
| `cta` | **Real gap** | A card-shaped paragraph without a CTA line detects as `cards` and projects empty `ctaText`/`ctaHref`; role absent from the 3.8 list. Promote `ctaText` and `ctaHref` (strings; both defining — a CTA without target or label is a dead conversion section). Step 3c runs after override merge, so composition-props-supplied CTAs still pass (`content-extraction.md:307-309`). |
| `stats` | **Real gap (narrow)** | A header-only markdown table projects `stats: []` while the table shape passes; escalation list covers only the prose case. Promote `stats`. |
| `child-listing` | **Real gap (partially expressible)** | Empty listing: promote `items`. Per-item dead links (`items[].href` empty) are not expressible in the current normalizer vocabulary (`verify-composition-coverage.js:289-294`) — document as a residual, do not build new vocabulary this pass. Note doctrine tension: child listings are navigation-resident inventories and a future candidate for the `dataSource` migration path (`canonical-data-sources.md:71`), out of scope here. |
| `list-items` | Covered | Bullets detection yields one item record per bullet — empty `items` is unreachable through shape-conformant content; prose collapse escalates via 3.8 membership (`content-extraction.md:314`). Document. |
| `faq` | Covered | Same structure: qa-pairs detection guarantees pairs; 3.8 member. Document. |
| `process-steps` | Covered | Ordered-list detection guarantees steps; 3.8 member. Document. |
| `callout` | Covered | `quote-attribution` detection requires a blockquote, so `quote` is non-empty whenever the shape check passes; plain mismatch HALT covers the rest (`content-extraction.md:299`). Not a 3.8 member — record as a documented residual for the collapsed-detection edge, no change. |
| `body-prose`, `section-intro` | Covered by design | Defining prop is free prose; emptiness is governed by `UNRESOLVED_CONTENT_SOURCE`, `COMPOSITION_IGNORED`, and coverage thresholds (`content-extraction.md:310-313,326-335`). Promoting `blocks`/`body` here would be the blanket fix the non-goals reject. Document. |
| `client-gallery` | Covered elsewhere | Defining `images[]` enforced by `IMAGE_PROP_*` HALT ownership (`.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`); `allows_absent_when` is already mediaSource-conditioned (`section-shape-contract.ts:110`). Document with evidence, no double gate. |
| `service-area-grid` | Covered elsewhere | Canonical-lane role; `CANONICAL_DATASET_EMPTY` guards generation (`content-extraction.md:206`). Document with evidence, no double gate. |

Net contract diff: four roles gain required fields (`related-links: ['links']`, `cta: ['ctaText','ctaHref']`, `stats: ['stats']`, `child-listing: ['items']`); eight roles get documented verdicts; `hero` unchanged.

# Risks

- **`cta`/`stats`/`child-listing` promotions are day-one blocking for every consumer regeneration**, not just `related-links`. This is the operator's chosen posture extended by the operator's own audit mandate, but the blast radius is wider than the seed's originating failure. Mitigation: the promoted fields are all always-broken-when-empty, and fixtures must include a populated-pass case per promoted role so the fix is demonstrably non-spurious.
- **Two-lane blindness**: if the synthesis or implementation treats `SECTION_FIELD_EMPTY` as covering dataSource-fed sections, the shipped gate silently misses the chosen source lane. The docs deliverable must state which gate guards which lane.
- **Per-page variant proliferation**: one `related-page-routes--*.json` per consuming page. Bounded by the number of pages whose compositions include the role; the single-writer Step 2.6 pre-pass already owns this write window (`content-extraction.md:208`). Acceptable, but the registry row should state the fan-out expectation.
- **Variant-slug derivation**: full-path kebab avoids collisions but diverges from existing single-segment variant slugs (`--plumbing`); the registry entry must define the derivation rule precisely or two surfaces will derive differently.
- **3.8 semantics ambiguity**: the relationship between the plain Step 3 mismatch HALT and the 3.8 escalation (collapsed ≤1-unit detection) is under-documented; adding `related-links` to the list is safe, but implementation should not *rely* on 3.8 as the primary gate — the required-field check is.
- **Hook fixture ripple**: contract edits touch `.claude/hooks/tests/test-scan-section-shape-alignment.ts` fixtures; typecheck plus that runner must be in the verification set.

# Simpler Alternative

Skip the new projection. Reuse the existing `service-family-routes`/`location-family-routes` datasets, do self-exclusion at page-assembly data wiring, and rely on the promoted `links` required field (writer lane) plus the new dataset-emptiness build check.

Rejected because: self-exclusion at wiring time is a per-page rule living in generated page code, exactly the kind of render-adjacent derivation the route-projection doctrine exists to avoid (`canonical-data-sources.md:43-49`); there is no extraction-time HALT for the family-of-one page (the failure surfaces only at build, later and less legibly); and it silently narrows the rail to service/location families when the IA's related-group notion (dropdown groups, mega-menu categories, footer columns) is broader. The per-page-variant projection costs one dispatch case and one registry row, and buys deterministic generation-time failure with existing HALT codes.

A second legitimate simplification — audit-verdicts-only, promoting nothing beyond `related-links` — is closed off by the operator's audit-all-fix-real-gaps mandate; I list it only to note the `cta`/`stats`/`child-listing` promotions are severable if the operator wants to narrow blast radius at synthesis.

# Checklist

- [ ] W1: promote `links` (`related-links`), `ctaText`+`ctaHref` (`cta`), `stats` (`stats`), `items` (`child-listing`) in `section-shape-contract.ts`; mirror in `section-shape-contract.md` with the audit verdict table.
- [ ] W1: re-run `.claude/hooks/tests/test-scan-section-shape-alignment.ts`; adjust alignment fixtures only if required.
- [ ] W2: fixture-confirm Step 3c `SECTION_FIELD_EMPTY` on empty `links[]` via `test/section-required-fields/` + `verify-section-required-fields-fixtures.js`; add cases for each newly promoted role (populated pass + empty HALT).
- [ ] W2: add the consumed-dataset emptiness check to `verify-composition-coverage.js` beside the existence check; extend `test/canonical-data-source-fixtures/` with an exists-but-empty case.
- [ ] W2: add `related-links` to the Step 3.8 escalation list in `content-extraction.md`.
- [ ] W3: implement `related-page-routes` dispatch in Step 2.6 with mandatory `<page-route-slug>` variant, resolution order (dropdown group → mega-menu category → footer column → HALT), normalized-href self-exclusion, route-inventory output shape.
- [ ] W3: record the deferral of the composition `props` editorial-override lane in docs.
- [ ] W4: document the IA obligation — a page carrying a dataSource-fed `related-links` section must be navigation-resident; `CANONICAL_VARIANT_UNKNOWN`/`CANONICAL_DATASET_EMPTY` name the pages that must instead use conditional absence.
- [ ] W5: projection fixtures — populated pass, self-exclusion, family-of-one → `CANONICAL_DATASET_EMPTY`, non-resident page → `CANONICAL_VARIANT_UNKNOWN`.
- [ ] W5: preservation — hero behavior, `allows_absent_when` INFO-skip, media-manifest and canonical-dataset HALTs, N:1 slicing; `bun run hooks:typecheck` + touched fixture runners.
- [ ] W6: register `related-page-routes` in `canonical-data-sources.md` (Production Projections + fan-out note + variant-derivation rule); update `validation.md`; state the two-lane gate model (which code guards which lane) in the role's contract docs; refresh `reference-index.md` rows at merge time.

## Rebuttal Addendum

Written against Codex's independent position only; Codex's rebuttal addendum was not read.

**Where we independently converge — treat as settled for synthesis.** Both positions independently derived the same load-bearing findings: enforcement runs in two lanes and the build verifier checks dataset file existence only, so `required_fields` promotion alone never fires on the operator-chosen canonical lane; the enforceable vocabulary is top-level `links`, not the seed's bracketed forms; `related-links` joins the Step 3.8 escalation list; the projection is a new production `dataSource` projection with empty-dataset failure at both Step 2.6 generation and a new build-time consumed-dataset parse. I verified Codex's one claim I had not independently checked: `related-links` is already in the verifier's `CANONICAL_ATOM_ROLES` set, so the 3.8 addition is indeed a procedure-level fix, not a vocabulary fix (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js:258-270`). Two consultants reaching this from disjoint reads is strong evidence; synthesis should not relitigate these.

**Gap 1 — Codex leaves every open projection-design decision unresolved.** The brief explicitly hands consultants the projection name, input slice, relationship rule, self-exclusion, output shape, and the emptiness-versus-conditional-absence interaction (`issues/open/related-links-enforcement/planning/plan.md`, Decision Framing). Codex's item 4 restates the requirements ("backed by explicit relationship data or an explicit projection-variant map, exclude the current route") without choosing any of them. The under-specification is not neutral: it leaves a shared-dataset design on the table, and under a shared dataset the family-of-one case is undetectable at generation time — self-exclusion is inherently per-consuming-page, so a shared file is non-empty while a given page's rail is empty, and `CANONICAL_DATASET_EMPTY` at Step 2.6 can never fire for that page (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:180-208`). Only a mandatory per-page variant makes the existing HALT name the exact page that must switch to conditional absence, which is the reconciliation W3 demands. Synthesis should adopt a concrete per-page-variant design — my `related-page-routes--<page-route-slug>` proposal or an equivalent — rather than carry Codex's abstraction into the execution brief. Codex's own risk entry (Step 2.6 must read explicit relationships, not guess from route strings) is satisfied by my resolution order over `navigation-spec-v1` containers: dropdown group, then mega-menu category, then footer column (`.claude/skills/design-create-compositions/kit/contracts.md:220-295`).

**Concession — Codex's props-blocking rule is the durable form of my deferral; adopt it narrowly.** I deferred designing a composition `props` editorial-override lane; Codex proposes a validation rule that route-inventory props such as `links` cannot be supplied through `props` on canonical dataSource-owned sections. These are compatible, and Codex's is better: blocking makes the deferral durable in a gate instead of a doc sentence, and it operationalizes the exactly-one-content-authority rule that is currently advisory for this combination (`.claude/skills/design-create-compositions/kit/contracts.md:311`). I concede the rule — with one narrowing: scope it to the defining props of dataSource-bound sections (for this issue, `links` on `related-links`) as a composition-shape check in `verify-composition-coverage.js`, not an open-ended "route-inventory props" taxonomy, which would force the audit to define route-likeness per role and grow the blast radius beyond the mandate.

**Gap 2 — the audit deliverable is verdicts, not a classification method.** Codex's item 7 gives the right first split (source ownership: content-source roles get `required_fields`; dataSource/mediaSource roles get source-specific enforcement or documentation) but names zero roles, while the brief lists per-role verdicts as the open item (`issues/open/related-links-enforcement/planning/plan.md`, Decision Framing). Codex's method and my discriminator (can shape-conformant content still project an empty defining prop?) compose cleanly — my verdict table already conforms to Codex's split: `client-gallery` mediaSource-enforced, `service-area-grid` dataSource-enforced, `body-prose`/`section-intro` intentionally framing-only, four content-source roles promoted (`.claude/skills/_shared/schemas/section-shape-contract.ts:83-91,126`). Synthesis should carry my table as the verdict record and cite Codex's split as the confirming classification frame; Codex's checklist item "audit all roles" would otherwise re-run work my position already delivered.

**Minor.** Codex's simpler alternative honestly concedes it fails the operator-locked source decision, matching my rejection of the reuse-existing-projections route; neither simplification survives, and synthesis can note both were considered and rejected for the same reason.

---

Deeper-debate round (operator-requested): response to Codex's rebuttal addendum.

**Codex's new mechanism claim verified.** Codex names `checkCanonicalDataset` as the reason dataSource sections bypass required-field validation; confirmed — a truthy return hits `continue` in the per-section loop before the required-field path runs, on both the custom and template branches (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js:969,1070-1073,1269`). This upgrades the two-lane model from a shared reading of the procedure docs to a named code path; synthesis should cite it.

**Accepted: Codex's zero-target wording fix.** Codex is right that `CANONICAL_DATASET_EMPTY` must be described as the signal that a *declared* dataSource-fed section is illegal for that page and must move to conditional absence — not as an obligation to generate empty projection files for pages that already omit the section. My per-page-variant design intended demand-driven generation (variants exist only for pages whose compositions declare the section), but my position's wording did not state it; synthesis should adopt Codex's formulation so nobody implements eager per-page fan-out (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:180-208`).

**Pushback: the audit verdicts are a planning deliverable, not implementation-time candidates.** Codex's main objection — carry my cross-role table as a "candidate audit matrix with expected likely outcomes" rather than a contract diff — concedes the discriminator but defers the decision. Its executable three-part test (shape-conformant content can project an empty defining prop; no dataSource/mediaSource lane already owns emptiness; the failure is expressible as a top-level `required_fields` entry) is exactly the test each of my table rows already applied and cited. The brief lists per-role audit verdicts as the open consultant item for *this phase*; downgrading verdicts to likely outcomes moves the classification decision into implementation, where the implementer re-litigates planning without the grounding both consultants just did (`issues/open/related-links-enforcement/planning/plan.md`, Decision Framing). The right merge keeps the decision in planning and adds Codex's proof obligation as a falsification condition: each promotion lands only with its populated-pass/empty-HALT fixture pair (already my W2/W5 checklist items), and if the empty-projection fixture cannot be constructed for a promoted role, that verdict is overturned and the role is re-recorded as covered — an explicit, checkable exit rather than a reopened question.

**Pushback (narrow): `child-listing` promotion is forward-compatible with the migration Codex gestures at.** Codex suggests `child-listing` may belong on the canonical route-inventory migration path rather than on content-source required fields. I flagged the same doctrine tension and scoped the migration out (`.claude/docs/canonical-data-sources.md:71`). But the possibility of a future migration is not a reason to withhold the promotion now: a `required_fields` entry only fires on the writer lane, and if the role later moves to `dataSource`, its sections bypass the required-field path entirely via `checkCanonicalDataset` — the promoted field becomes inert on the canonical lane, not wrong (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js:1070-1073`). Promote `items` now, keep the per-item `href` residual documented, and let the migration be its own issue.

**Converged and closed.** Codex's rebuttal independently endorses `related-page-routes` over promoting `flat-link-list` and asks that synthesis record the exact relationship rule, variant derivation, self-exclusion, and zero-target behavior — my position already specifies all four, so the Gap-1 fork from my first-round rebuttal is closed. On composition `props`, both sides now agree: defer the editorial-override lane, keep route-inventory fields canonical-source-owned; my first-round concession stands — enforce the ownership with the narrow composition-shape check rather than a doc sentence.

## Addendum Log

- 2026-07-01: Scaffold created during consult-issue seed import; grill pass ran in place of the initial Claude position per the planning grill gate.
- 2026-07-01: Independent Claude planning position written from `planning/plan.md` and live surfaces (`section-shape-contract.ts`, `content-extraction.md`, `verify-composition-coverage.js`, `canonical-data-sources.md`, `design-create-compositions/kit/contracts.md`, `llm-context.md`) without reading `codex.md`.
- 2026-07-01: Claude rebuttal addendum written against Codex's independent position (`codex.md` position sections only; Codex's rebuttal addendum not read); `CANONICAL_ATOM_ROLES` claim verified against `verify-composition-coverage.js`.
- 2026-07-01: Operator-requested deeper-debate round appended: response to Codex's rebuttal addendum; `checkCanonicalDataset` bypass claim verified against `verify-composition-coverage.js`.
