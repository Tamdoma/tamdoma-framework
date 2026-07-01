# Planning Brief

Seed report: `issues/open/P-draft-related-links-enforcement.md`
Issue root: `issues/open/related-links-enforcement/`
Status: Synthesized — awaiting operator approval to advance to implementation planning.

## User Intent Snapshot

- **Requested change**: Close the pipeline gap that lets a `related-links`-role section travel the full IA → write → extract → build pipeline and render an empty cross-link rail with no gate, no source obligation, and no writer-pattern enforcement.
- **Outcome sought**: The role's defining prop (`links[]`) is either reliably produced and enforced, deterministically gated when empty, or declared explicitly optional with the component suppressing the rail — no silent middle.
- **Why this matters now**: A consumer project shipped dead "Related …" sections across a whole page family; the hand-populated downstream fix sits below the writer→extraction boundary and will be overwritten by any content regeneration.
- **Constraints and exclusions**: Framework surfaces only. Consumer cross-link content and related-links component visual redesign stay out of scope. The seed's exclusion of other roles is operator-overridden: the same described-but-unenforced defining-prop pattern is audited across all roles inside this issue.
- **Decision trigger**: Settled by the operator in the planning grill (2026-07-01): mandatory non-empty `links[]` for present sections with conditional absence preserved; canonical-projection source; blocking rollout from day one; cross-role audit pulled into scope. Consultant debate (two independent positions, one rebuttal round, one operator-requested deeper round) is complete; this brief is the synthesized decision.

## Observed Symptom

Every section built from the canonical `related-links` role (`comp-block-related-link`) shipped with an empty `links[]` array. The component rendered heading and body prose, then an empty chip list. No build gate, extraction HALT, or content-quality check flagged the empty rail; pages passed verification and deployed with dead "Related …" sections.

## Expected Behavior

A canonical section role whose defining prop is a link list must not render nothing silently. Settled (planning grill, 2026-07-01): a present section's `links[]` is supplied by a canonical source and enforced by deterministic blocking gates on both lanes it can travel; pages with genuinely zero targets omit the section via the existing conditional-absence path. Optional-plus-render-time-suppression is rejected: an empty rail never legally renders, so no component change is needed.

## Violated Intent And Broken Systemic Contract

Each canonical section role carries a `writer_pattern` (how the writer authors it) and an `extractor_projection` (how extraction maps writer output into composition-data-v1 props); the component renders those props. For `related-links` the live contract reads "this role cross-links" but is honored as "this role may render nothing":

- `required_fields: []` — the defining `links[]` prop is optional; extraction and build gates accept a zero-link related-links section (`.claude/skills/_shared/schemas/section-shape-contract.ts:86`).
- `writer_pattern: 'H3 plus unordered list of links'` is advisory for the link-bearing part — a bullets-shaped body whose list items carry no links projects to `links: []` and passes.
- No bridge carries IA cross-link intent into the role's `links[]` source; inline `internal_links` (route+anchor pairs woven into prose) are a different mechanism.

## Scope

In scope (framework):

- The `related-links` role's shape contract: promote top-level `links` into `required_fields` while preserving `allows_absent_when` conditional absence (`.claude/skills/_shared/schemas/section-shape-contract.ts`, mirrored in `section-shape-contract.md`).
- The writer-lane blocking gate for a present `related-links`-role section shipping empty `links[]` (content-extraction Step 3c `SECTION_FIELD_EMPTY` plus the `verify-composition-coverage.js` build-time re-check).
- The canonical-lane blocking gate: Step 2.6 `CANONICAL_DATASET_EMPTY` at generation time plus a new build-time consumed-dataset emptiness check in `verify-composition-coverage.js` (today the build verifier checks dataset file existence only).
- The `links[]` source via a new canonical `dataSource` production projection `related-page-routes`, dispatched in content-extraction Step 2.6, deriving per-consuming-page link records from `_navigation-spec.json` — the writer never authors routes. The projection's input slice stays distinct from inline `internal_links`.
- A narrow composition-shape rule blocking `props` from supplying the dataSource-owned defining prop of a canonical section (starting with `links` on canonical `related-links`); writer-owned framing props (`eyebrow`, `headline`, `subhead`) stay legal.
- The `related-links` entry in the content-extraction Step 3.8 paragraphs-escalation list.
- A cross-role defining-prop audit (operator-added scope): every role in `section-shape-contract.ts` carries a verdict — real gap (same contract-plus-gate-plus-fixture treatment) or covered elsewhere (documented with evidence). Each non-`related-links` promotion is gated by a fixture falsification condition (see Decision).

## Non-Goals

- Authoring the specific cross-link content for any consumer project (already applied downstream in the originating project).
- Redesigning the related-links component's visual treatment (no empty-state suppression enters scope either — the settled contract never renders an empty rail).
- A blanket same-fix for every role regardless of existing coverage: the cross-role audit fixes real gaps and documents already-covered roles with evidence; roles enforced through other machinery are not double-gated.
- Writer-authored route lists for the rail (rejected fork: the writer-carried cross-link map would collide with the `CANONICAL_SOURCE_VIOLATION` doctrine).
- A composition `props` editorial-override lane for canonical `links[]` (deferred by both consultants: defining it means designing precedence between canonical data and hand-authored props, with no motivating failure; the deferral is made durable by the props-blocking rule instead of a doc sentence).
- Migrating `child-listing` onto the canonical `dataSource` lane (flagged doctrine candidate, `canonical-data-sources.md:71`; a future issue).
- New required-field vocabulary for per-item fields (`items[].href` etc.) — not expressible in the current normalizer; documented residual.
- New HALT codes. Every gate in this plan reuses `SECTION_FIELD_EMPTY`, `CANONICAL_DATASET_EMPTY`, `CANONICAL_VARIANT_UNKNOWN`, or the existing `dataSource projection ...` build-violation message family.

## Deliverables

- Updated role definitions in `.claude/skills/_shared/schemas/section-shape-contract.ts` plus its markdown mirror: `related-links: ['links']` plus the audit-driven promotions (`cta: ['ctaText','ctaHref']`, `stats: ['stats']`, `child-listing: ['items']`), each landing with its fixture pair; conditional absence preserved everywhere.
- Writer-lane gate live on both check surfaces (extraction Step 3c HALT and the composition-coverage build re-check), blocking from day one.
- Canonical-lane gate completed: build-time consumed-dataset emptiness check added beside the existing existence check in `verify-composition-coverage.js`.
- The `related-page-routes` canonical projection: Step 2.6 dispatch, mandatory per-consuming-page variant, registry entry in `canonical-data-sources.md`, with tests.
- The props-blocking composition-shape rule (dataSource-owned defining props cannot arrive via `props`).
- `related-links` added to the Step 3.8 paragraphs-escalation list.
- Fixtures: populated pass; present-but-empty HALT; conditional-absent skip; projection populated/self-exclusion/family-of-one/non-resident paths; exists-but-empty dataset build failure; per-promoted-role pass/HALT pairs.
- Cross-role audit record in the shape-contract docs: per-role verdict with evidence, including overturned-verdict handling.
- Docs stating the two-lane gate model (which gate guards which lane), that `links[]` is required for present sections, and that its values originate from the canonical projection.

## Inputs Reviewed

- Seed report `issues/open/P-draft-related-links-enforcement.md` (imported; recorded as `seed_path` in `state.yaml`).
- Grounding index `.claude/docs/reference-index.md` (partial: Skills section plus targeted rows for the writer/extraction/gate surfaces).
- Configured docs `.claude/docs/llm-context.md`; live surfaces listed under `## Grounding Anchors`.
- Both consultant positions plus both rebuttal addendums and the operator-requested deeper-debate round (`planning/claude.md`, `planning/codex.md`).

## Findings

- The role definition confirms the seed verbatim: `shape_kind: 'bullets'`, `fields: ['links[].label', 'links[].href', 'blocks[].shape']`, `required_fields: []`, `component_props: ['links', 'blocks']`, `allows_absent_when: 'conditional composition section is absent'` (`section-shape-contract.ts:83-91`).
- **Enforcement runs in two disjoint lanes** (both consultants independently; code path confirmed): a `dataSource`-bound section is consumed by `checkCanonicalDataset`, whose truthy return hits `continue` in the per-section loop *before* the required-field path runs, on both the custom and template branches (`verify-composition-coverage.js:969-998,1070-1073,1269`). Promoting `required_fields` therefore never fires on the canonical lane — the very lane the operator chose as the source. Each lane needs its own gate pair.
- Writer-lane machinery exists end to end for roles that declare required fields: content-extraction Step 3c HALTs `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` after the composition-override merge (`content-extraction.md:307-309`), and `validateRequiredSectionFields` re-checks the same contract at build time (`verify-composition-coverage.js:296-305`). Promoting a field plugs into existing machinery — `SECTION_REQUIRED_FIELDS_BY_ROLE` is loaded from the contract (`verify-composition-coverage.js:273`).
- Canonical-lane machinery is asymmetric today: Step 2.6 HALTs `CANONICAL_DATASET_EMPTY` at generation (`content-extraction.md:206`), but the build verifier only checks that the generated dataset **file exists**, never that it is non-empty (`verify-composition-coverage.js:989-997`).
- `normalizeRequiredFieldValue` (`verify-composition-coverage.js:289-294`) recursively flattens arrays, so a **top-level `links` entry** is mechanically enforceable today (`[]` normalizes to empty), while the seed's bracketed form `links[].label` would resolve `entry['links[].label']` → undefined and misfire. Objects stringify to `"[object Object]"` (non-empty), so per-item fields are **not expressible** in the current vocabulary — this bounds the audit's smallest safe fix.
- Extraction is not entirely gate-free for this role: Mode A Step 3 HALTs `SECTION_SHAPE_MISMATCH` on shape-level divergence (`content-extraction.md:299`). The surviving silent path is *shape-conformant content projecting an empty defining prop* — a bullets-shaped body with linkless items projects `links: []` and passes. `related-links` is also absent from the Step 3.8 paragraphs-escalation list (`content-extraction.md:314`) although it is already in the verifier's `CANONICAL_ATOM_ROLES` set (`verify-composition-coverage.js:258-270`) — the 3.8 addition is a procedure-level fix, not a vocabulary fix.
- The framework already owns a route-list primitive: canonical `dataSource` projections (Step 2.6) emit exactly link-record-shaped arrays (`Array<{id, slug, label, href}>`) with a `CANONICAL_DATASET_EMPTY` HALT; the fixture-only `flat-link-list` projection is a documented extension point but carries no relationship or self-exclusion semantics (`.claude/docs/canonical-data-sources.md:58,67`).
- Self-exclusion is inherently per-consuming-page: under a shared (non-per-page) dataset design, a family-of-one page's rail is empty while the shared file is non-empty, so `CANONICAL_DATASET_EMPTY` can never fire for that page at generation time. Only a per-consuming-page addressable projection lets the existing HALT name the exact page that must switch to conditional absence.
- Framework doctrine pushes route inventories away from writer authoring: "Navigation-resident inventories render through composition `dataSource` and derived canonical datasets, not writer-authored entity enumeration" (`llm-context.md`), and `extract-unit-specs.md` Step 2.6b HALTs `CANONICAL_SOURCE_VIOLATION` on structured route-shaped enumerations in unit specs (writer-owned `internal_links[]` is allowlisted).
- Writer-side `internal_links` are route+anchor pairs for inline prose only (`extract-unit-specs.md:331-335`); no related-section obligation exists.
- `related-links` appears in the composition-side canonical role vocabulary (`design-create-compositions/kit/contracts.md:204`, `subroutines/build/template-composition.md:87`) and in the section-shape-alignment hook test fixtures (`.claude/hooks/tests/test-scan-section-shape-alignment.ts`) — contract edits ripple to those surfaces.

## Judge Synthesis

Both consultants, from disjoint reads, independently derived the same load-bearing mechanics — treated as settled, not relitigated: the two-lane enforcement model with the `checkCanonicalDataset` bypass as its named code path; top-level `links` as the only enforceable vocabulary; `related-links` joining the Step 3.8 escalation list; a **new** production projection rather than promoting fixture-only `flat-link-list`; empty-dataset illegality at both Step 2.6 generation and a new build-time consumed-dataset parse; deferring the `props` editorial-override lane while blocking `props` from supplying the dataSource-owned defining prop (Codex proposed the block, Claude narrowed it to defining props of dataSource-bound sections, Codex accepted the narrowing — framing props stay legal).

Three forks survived to synthesis and are resolved here:

1. **Projection design specificity.** Claude specified the full concrete design (`related-page-routes--<page-route-slug>`, container resolution order, normalized-href self-exclusion, family-of-one HALT); Codex agreed with the requirement but argued the docs do not yet prove the full-route-slug variant identity or the container priority order as framework invariants, and asked synthesis to lock the invariant rather than the first encoding. **Resolved: lock the invariant as the planning decision — related-links requires a per-consuming-page addressable route projection so self-exclusion and family-of-one emptiness resolve during Step 2.6 generation and the HALT names the exact page — and adopt Claude's concrete design as the plan-of-record binding default.** Implementation may substitute an equivalent per-consumer encoding only if it demonstrably fits the projection registry and fixtures more cleanly, preserves the invariant verbatim, and records the deviation in the implementation plan's review addendum. This keeps the execution brief concrete (Codex's abstraction alone would carry an unresolved design into implementation) while honoring the one genuinely unproven detail Codex identified.
2. **Audit verdicts: planning decisions vs implementation-time candidates.** Claude delivered a per-role verdict table and argued verdicts are this phase's open item; Codex argued non-`related-links` promotions rest on parser behavior the consulted surfaces do not prove alone and should be fixture-proven audit outputs. **Resolved: the verdicts are planning decisions, and Codex's evidence bar becomes a mandatory falsification gate.** Each promotion beyond `related-links` lands only together with its populated-pass/empty-HALT fixture pair; if the empty-HALT fixture cannot be constructed from shape-conformant content for a promoted role, that verdict is overturned during implementation, the role is re-recorded as covered-with-evidence in the audit record, and no contract diff ships for it. This keeps classification in planning (where both consultants did the grounding) without letting an unproven promotion ship — the operator's audit-all-fix-real-gaps mandate satisfied by evidence, not assumption.
3. **`child-listing` promotion vs migration hesitation.** Codex flagged that `child-listing` may belong on the canonical route-inventory migration path; Claude showed the promotion is forward-compatible: required fields fire only on the writer lane, and a later `dataSource` migration routes the role through the `checkCanonicalDataset` bypass, making the promoted field inert, not wrong (`verify-composition-coverage.js:1070-1073`). **Resolved: promote `items` now (under the fork-2 fixture gate), document the per-item `href` residual, and leave the migration to a future issue.**

Both simpler alternatives were rejected for the same reason: each fails the operator-locked canonical-projection source decision (Claude's reuse-existing-family-datasets variant additionally loses the generation-time HALT; Codex's writer-lane-only variant concedes it leaves the chosen source lane unenforced).

One wording correction adopted from Codex's rebuttal: `CANONICAL_DATASET_EMPTY` for this projection is the signal that a *declared* present dataSource-fed section is illegal for that page and must move to conditional absence — **not** an obligation to generate empty projection files for pages that already omit the section. Variant generation is demand-driven: variants exist only for pages whose compositions declare the section.

## Decision

1. **Contract**: promote top-level `links` into `required_fields` for `related-links` in `section-shape-contract.ts`, preserving `allows_absent_when`; mirror in `section-shape-contract.md`.
2. **Writer-lane gate**: existing machinery — Step 3c `SECTION_FIELD_EMPTY` plus `validateRequiredSectionFields` — activates via the promotion; blocking from day one, no WARN variant. `related-links` joins the Step 3.8 paragraphs-escalation list.
3. **Canonical-lane gate**: add a consumed-dataset emptiness check to `verify-composition-coverage.js` beside the existing existence check (existing `dataSource projection ...` message family); Step 2.6 `CANONICAL_DATASET_EMPTY` remains the generation-time HALT. Docs must state which gate guards which lane.
4. **Source**: new production projection `related-page-routes`, dispatched in Step 2.6. Mandatory per-consuming-page variant `related-page-routes--<page-route-slug>` (full route path kebab-joined: `/services/plumbing/` → `services-plumbing`); bare `default` HALTs `CANONICAL_VARIANT_UNKNOWN`. Relationship rule resolves against `navigation-spec-v1` containers in deterministic order: dropdown `groups[]` → mega-menu `categories[]` → `footer.columns[]` → not navigation-resident → `CANONICAL_VARIANT_UNKNOWN`. Self-exclusion by exact normalized-href match; navigation order preserved; `isFeatured` passed through. Output `src/data/shared/related-page-routes--<page-route-slug>.json`, shape `Array<{id, slug, label, href, isFeatured?}>`. Family-of-one after self-exclusion → `CANONICAL_DATASET_EMPTY`, naming the page that must move to conditional absence. Generation is demand-driven. *Locked invariant*: per-consuming-page addressability with generation-time emptiness resolution; equivalent encodings permitted only under the fork-1 deviation rule.
5. **Props ownership**: block `props` from supplying the dataSource-owned defining prop of a canonical section (composition-shape check in `verify-composition-coverage.js`, starting with `links` on canonical `related-links`); writer-owned framing props stay legal. The broad editorial-override lane is deferred and the deferral recorded in docs.
6. **Cross-role audit verdicts** (fixture-gated per fork 2): promote `cta: ['ctaText','ctaHref']`, `stats: ['stats']`, `child-listing: ['items']`; record covered verdicts with evidence for `hero` (exemplar, `required_fields: ['heading']`), `list-items`/`faq`/`process-steps` (detection guarantees records; 3.8 members), `callout` (blockquote detection guarantees `quote`; collapsed-detection edge documented as residual), `body-prose`/`section-intro` (framing-only by design; emptiness governed by coverage machinery), `client-gallery` (mediaSource `IMAGE_PROP_*` ownership), `service-area-grid` (canonical lane, `CANONICAL_DATASET_EMPTY`). Per-item field residuals documented, not gated.
7. **Rollout**: blocking from day one on every promoted role; the `cta`/`stats`/`child-listing` promotions are severable by the operator at approval time if blast-radius narrowing is wanted.

## Detailed Checklist

### W1 — Shape contract

- [ ] Promote top-level `links` into the `related-links` role's `required_fields` in `.claude/skills/_shared/schemas/section-shape-contract.ts`, preserving `allows_absent_when`.
- [ ] Apply the audit promotions under the fixture falsification gate: `cta: ['ctaText','ctaHref']`, `stats: ['stats']`, `child-listing: ['items']` — each in the same change as its populated-pass/empty-HALT fixture pair; an unconstructible empty-HALT fixture overturns that verdict to covered-with-evidence and ships no contract diff for that role.
- [ ] Record the full per-role audit verdict table (fixed vs covered, with evidence and residuals) in `section-shape-contract.md`.
- [ ] Mirror every contract change in `.claude/skills/_shared/schemas/section-shape-contract.md` (migration note included).
- [ ] Re-run `.claude/hooks/tests/test-scan-section-shape-alignment.ts`; adjust fixtures under `.claude/hooks/scripts/fixtures/section-shape-alignment/` only if the contract shape change requires it.

### W2 — Deterministic gates (both lanes)

- [ ] Fixture-confirm content-extraction Step 3c fires `SECTION_FIELD_EMPTY:<page>/<sectionId>:related-links:links` on an empty projected `links[]` (array-emptiness path via `normalizeRequiredFieldValue`); blocking, no WARN variant.
- [ ] Fixture-confirm `verify-composition-coverage.js` re-checks the same at build time; add the `related-links` case to `test/section-required-fields/` fixtures and `verify-section-required-fields-fixtures.js`; add cases for each promoted audit role (populated pass + empty HALT).
- [ ] Add the consumed-dataset emptiness check to `verify-composition-coverage.js` beside the existence check (`:989-997`): a resolved dataset file must parse to a non-empty array; extend `test/canonical-data-source-fixtures/` with an exists-but-empty case.
- [ ] Add `related-links` to the Step 3.8 paragraphs-escalation list in `content-extraction.md` (procedure-level; the required-field check remains the primary gate).
- [ ] Add the props-blocking composition-shape rule: `props` may not supply the dataSource-owned defining prop of a canonical section (start with `links` on canonical `related-links`); framing props unaffected; fixture for the violation.
- [ ] Confirm the conditional-absent path still INFO-skips (zero-target pages omit the section; a present-but-empty section is the only HALT case).

### W3 — Canonical projection (source path)

- [ ] Implement `related-page-routes` dispatch in content-extraction Step 2.6: mandatory `--<page-route-slug>` variant (full-path kebab derivation, defined precisely in the registry entry), container resolution order dropdown group → mega-menu category → footer column → `CANONICAL_VARIANT_UNKNOWN`, exact normalized-href self-exclusion, navigation order preserved, `isFeatured` pass-through, output `src/data/shared/related-page-routes--<page-route-slug>.json` with the route-inventory record shape.
- [ ] Demand-driven generation only: variants generated for pages whose compositions declare the section; family-of-one after self-exclusion HALTs `CANONICAL_DATASET_EMPTY` naming the page that must move to conditional absence. No new HALT codes.
- [ ] Keep the new source distinct from inline `internal_links` in vocabulary and file surfaces; no writer-carried route fields (no `extract-unit-specs.md` Step 2.6b allowlist changes).
- [ ] Record the props-override-lane deferral in docs as a decision (the props-blocking rule is its durable form).

### W4 — IA bridge

- [ ] Verify `_navigation-spec.json` (navigation-spec-v1 containers) reliably carries the group/category/column memberships the resolution order consumes; document the IA obligation: a page carrying a dataSource-fed `related-links` section must be navigation-resident, and `CANONICAL_VARIANT_UNKNOWN`/`CANONICAL_DATASET_EMPTY` name the pages that must instead use conditional absence.
- [ ] Document the full target path: IA/navigation → Step 2.6 `related-page-routes` projection → component `links` props.

### W5 — Fixtures and verification

- [ ] Fixture: populated related-links section passes extraction and build gates (writer lane and canonical lane variants).
- [ ] Fixture: present-but-empty (prose-only or linkless-bullets) related-links section HALTs `SECTION_FIELD_EMPTY`.
- [ ] Fixture: conditional-absent related-links section keeps the INFO-skip pass.
- [ ] Projection fixtures: populated pass; self-exclusion; family-of-one → `CANONICAL_DATASET_EMPTY`; non-navigation-resident page → `CANONICAL_VARIANT_UNKNOWN`.
- [ ] Build-gate fixture: dataset exists-but-empty fails the new emptiness check.
- [ ] Props-blocking fixture: composition supplying `props.links` on a canonical related-links section fails.
- [ ] Per-promoted-role fixture pairs (`cta`, `stats`, `child-listing`) — the falsification gate for each verdict.
- [ ] Preservation: hero required-field behavior, conditional-absent INFO-skip (`allows_absent_when`), covered-elsewhere roles' machinery (media-manifest `IMAGE_PROP_*` HALTs, canonical-dataset HALTs), service-area-grid framing `props` lane, and N:1 `content_source` slicing all unchanged.
- [ ] Run `bun run hooks:typecheck` and the touched fixture runners (`verify-section-required-fields-fixtures.js`, canonical dataSource fixture runner, section-shape alignment test).

### W6 — Docs

- [ ] State the two-lane gate model in the role's contract docs: which gate guards which lane (`SECTION_FIELD_EMPTY` + build re-check on the writer lane; `CANONICAL_DATASET_EMPTY` + build emptiness check on the canonical lane), and that `links[]` is required for present sections with values originating from the canonical projection.
- [ ] Register `related-page-routes` in `.claude/docs/canonical-data-sources.md` Production Projections: variant-derivation rule stated precisely, per-page fan-out expectation, resolution order, demand-driven generation, zero-target semantics.
- [ ] Update `.claude/docs/validation.md` for the new build-check behaviors (dataset emptiness, props-blocking) — existing message families, no new codes.
- [ ] Record the cross-role audit verdicts (fixed vs covered-with-evidence, residuals, any overturned verdicts) in the shape-contract docs.
- [ ] Add/refresh touched-surface rows in `.claude/docs/reference-index.md` at merge time.

## Acceptance Criteria

- A present `related-links`-role section with empty `links[]` HALTs deterministically at extraction and fails the build gate **on both lanes**: writer lane via `SECTION_FIELD_EMPTY`, canonical lane via `CANONICAL_DATASET_EMPTY` at generation plus the build-time consumed-dataset emptiness check — blocking from day one, never silently shipped.
- A page with genuinely zero related targets resolves to conditional absence (section omitted, INFO-skip) — an empty rail never renders; the family-of-one HALT names that page.
- `links[]` has a defined, tested canonical-projection source (`related-page-routes`, per-consuming-page addressable) from structured navigation data; the writer authors no routes; `props` cannot supply the dataSource-owned defining prop.
- Fixtures cover: populated pass; present-but-empty HALT; conditional-absent pass; projection populated/self-exclusion/family-of-one/non-resident paths; exists-but-empty dataset build failure; props-blocking violation.
- Every role in `section-shape-contract.ts` has an audit verdict recorded with evidence; each promotion beyond `related-links` shipped with its fixture pair or was overturned and re-recorded as covered.
- Docs and the role's shape contract state unambiguously the two-lane gate model, that `links[]` is required for present sections, and where its values originate.
- Preservation: hero gate behavior, `allows_absent_when` semantics, existing media-manifest and canonical-dataset HALTs, service-area-grid framing `props`, and N:1 slicing are regression-free.

## Constraints And Exclusions

- Excludes authoring the specific cross-link content for any consumer project; in the originating project that content is already applied downstream and would not survive a content-pipeline regeneration — which is the motivation, not the scope.
- Excludes redesigning the related-links component's visual treatment (including empty-state suppression, which the settled contract makes unnecessary).
- The seed's exclusion of other section roles is operator-overridden (planning grill, 2026-07-01): the cross-role defining-prop audit is in scope as audit-all-fix-real-gaps, executed under the fixture falsification gate. Roles whose defining props are already enforced by other machinery are documented, not re-gated.
- Excludes writer-authored route lists as a `links[]` source in any form, and excludes `props` as a source for dataSource-owned defining props.
- Enforcement ships blocking from day one; no WARN-first migration window. The `cta`/`stats`/`child-listing` promotions are severable at operator approval if narrower blast radius is wanted.

## Done Means

No section role can silently render an empty defining prop: `related-links` gets its `links[]` from the per-page `related-page-routes` canonical projection and HALTs when present-but-empty on either lane (conditional absence stays legal and the HALT names the page that needs it), every other role carries a fixture-backed audit verdict — same fix or documented existing coverage — and the contract, gates, fixtures, and docs all say the same thing.

## Grounding Anchors

- `.claude/docs/reference-index.md` (grounding index; partial read)
- `.claude/docs/llm-context.md`
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/docs/canonical-data-sources.md` (targeted read: projection registry and migration rule)
- `.claude/skills/design-create-compositions/kit/contracts.md` (targeted read: role vocabulary, navigation-spec-v1 containers, content-authority rule)
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` (targeted read: role vocabulary)

## Doc/Code Tensions

- **Confirmed**: the `related-links` role declares link-centric `writer_pattern`/`extractor_projection` yet sets `required_fields: []` (`section-shape-contract.ts:83-91`) — the seed's central claim holds against the live surface.
- **Confirmed**: no gate inspects the role's defining prop — Step 3c and `validateRequiredSectionFields` only iterate `required_fields`, which is empty for this role (`verify-composition-coverage.js:296-305`).
- **Confirmed (synthesis pass)**: `checkCanonicalDataset` returns truthy into a `continue` before the required-field path on both composition branches, and its dataset check is existence-only (`verify-composition-coverage.js:969-998,1070-1073,1269`) — the two-lane model and the build-gate asymmetry are code facts, not readings.
- **Diverged (seed narrower than live)**: the seed says "nothing verifies the writer produced the pattern"; live Mode A Step 3 does HALT `SECTION_SHAPE_MISMATCH` on shape-level divergence. The surviving silent path is shape-conformant content projecting an empty defining prop; also `related-links` is absent from the Step 3.8 escalation list while already present in the verifier's `CANONICAL_ATOM_ROLES` set. Resolved term: the gap is *defining-prop emptiness plus escalation-list omission*, not total absence of shape enforcement.
- **Diverged (seed mechanics infeasible as written)**: promoting `links[].label`/`links[].href` verbatim into `required_fields` would misfire (`entry['links[].label']` is undefined; objects stringify non-empty in `normalizeRequiredFieldValue`); the enforceable vocabulary is top-level `links`. Per-item integrity is a documented residual.
- **Tension (doctrine vs. seed direction #3)**: the seed's IA→writer bridge implies a writer-carried route list, but `llm-context.md` and `canonical-data-sources.md` push route inventories through canonical `dataSource` projections, and `extract-unit-specs.md` Step 2.6b HALTs structured route enumerations in unit specs. The canonical-projection decision avoids the collision entirely.
- **Tension (docs under-specify the new design)**: `canonical-data-sources.md` and `contracts.md` support variants, link-record shapes, and empty-slice HALTs but do not yet establish full-route-slug variant identity or a navigation-container priority order as invariants — this plan defines both; the registry entry must state the derivation rule precisely so two surfaces cannot derive differently.

## Addendum Log

- 2026-07-01: Issue imported from seed `issues/open/P-draft-related-links-enforcement.md` via consult-issue portable-seed import; grounding anchors re-resolved against live surfaces; brief seeded at `P-draft`.
- 2026-07-01: Planning grill round (operator-answered): contract mandatory-with-conditional-absence, source canonical projection, rollout blocking day one, cross-role audit pulled into scope overriding the seed exclusion; brief sharpened in place.
- 2026-07-01: Planning synthesis: both independent positions, both rebuttal addendums, and the operator-requested deeper round merged; two-lane gate model, `related-page-routes` per-page projection (locked invariant + plan-of-record design), fixture-gated audit promotions, and the narrow props-blocking rule adopted; `checkCanonicalDataset` bypass re-confirmed against the live verifier during synthesis.
