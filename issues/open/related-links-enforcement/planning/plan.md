# Planning Brief

Seed report: `issues/open/P-draft-related-links-enforcement.md`
Issue root: `issues/open/related-links-enforcement/`

## User Intent Snapshot

- **Requested change**: Close the pipeline gap that lets a `related-links`-role section travel the full IA → write → extract → build pipeline and render an empty cross-link rail with no gate, no source obligation, and no writer-pattern enforcement.
- **Outcome sought**: The role's defining prop (`links[]`) is either reliably produced and enforced, deterministically gated when empty, or declared explicitly optional with the component suppressing the rail — no silent middle.
- **Why this matters now**: A consumer project shipped dead "Related …" sections across a whole page family; the hand-populated downstream fix sits below the writer→extraction boundary and will be overwritten by any content regeneration.
- **Constraints and exclusions**: Framework surfaces only. Consumer cross-link content and related-links component visual redesign stay out of scope. The seed's exclusion of other roles is operator-overridden: the same described-but-unenforced defining-prop pattern is audited across all roles inside this issue.
- **Decision trigger**: Settled by the operator in the planning grill (2026-07-01): mandatory non-empty `links[]` for present sections with conditional absence preserved; canonical-projection source; blocking rollout from day one; cross-role audit pulled into scope. Consultants now argue mechanism detail and audit findings, not contract direction.

## Observed Symptom

Every section built from the canonical `related-links` role (`comp-block-related-link`) shipped with an empty `links[]` array. The component rendered heading and body prose, then an empty chip list. No build gate, extraction HALT, or content-quality check flagged the empty rail; pages passed verification and deployed with dead "Related …" sections.

## Expected Behavior

A canonical section role whose defining prop is a link list must not render nothing silently. One of:

1. The pipeline supplies and enforces the defining prop (writer emits the declared link-list pattern from a real cross-link source; extraction projects at least the intended links).
2. The empty case is caught by a deterministic gate with a clear code.
3. The role is explicitly optional and the component suppresses the rail when empty.

Settled (planning grill, 2026-07-01): outcomes 1 and 2 combined — a present section's `links[]` is supplied by a canonical source and enforced by a deterministic blocking gate; pages with genuinely zero targets omit the section via the existing conditional-absence path. Outcome 3 (optional plus render-time suppression) is rejected: an empty rail never legally renders, so no component change is needed.

## Violated Intent And Broken Systemic Contract

Each canonical section role carries a `writer_pattern` (how the writer authors it) and an `extractor_projection` (how extraction maps writer output into composition-data-v1 props); the component renders those props. For `related-links` the live contract reads "this role cross-links" but is honored as "this role may render nothing":

- `required_fields: []` — the defining `links[]` prop is optional; extraction and build gates accept a zero-link related-links section (`.claude/skills/_shared/schemas/section-shape-contract.ts:86`).
- `writer_pattern: 'H3 plus unordered list of links'` is advisory for the link-bearing part — a bullets-shaped body whose list items carry no links projects to `links: []` and passes.
- No bridge carries IA cross-link intent into the role's `links[]` source; inline `internal_links` (route+anchor pairs woven into prose) are a different mechanism.

## Scope

In scope (framework):

- The `related-links` role's shape contract: promote top-level `links` into `required_fields` while preserving `allows_absent_when` conditional absence (`.claude/skills/_shared/schemas/section-shape-contract.ts`, mirrored in `section-shape-contract.md`).
- The deterministic blocking gate for a present `related-links`-role section shipping empty `links[]` (content-extraction Step 3c `SECTION_FIELD_EMPTY` plus the `verify-composition-coverage.js` build-time re-check).
- The `links[]` source via a canonical `dataSource` projection: a new production projection dispatched in content-extraction Step 2.6, deriving link records from structured IA/navigation data — the writer never authors routes. The IA/navigation data slice the projection consumes stays distinct from inline `internal_links`.
- A cross-role defining-prop audit (operator-added scope, overriding the seed's exclusion): every role in `section-shape-contract.ts` is checked for the described-but-unenforced defining-prop shape; roles with the same real gap get the same treatment, and roles whose defining props are already enforced by other machinery (media-manifest `IMAGE_PROP_*` HALTs, canonical-dataset `CANONICAL_DATASET_EMPTY`, …) are documented as covered with evidence.

## Non-Goals

- Authoring the specific cross-link content for any consumer project (already applied downstream in the originating project).
- Redesigning the related-links component's visual treatment (no empty-state suppression enters scope either — the settled contract never renders an empty rail).
- A blanket same-fix for every role regardless of existing coverage: the cross-role audit fixes real gaps and documents already-covered roles with evidence; roles enforced through other machinery are not double-gated.
- Writer-authored route lists for the rail (rejected fork: the writer-carried cross-link map would collide with the `CANONICAL_SOURCE_VIOLATION` doctrine).

## Deliverables

- Updated `related-links` role definition in `.claude/skills/_shared/schemas/section-shape-contract.ts` plus its markdown mirror (`links` promoted to `required_fields`, conditional absence preserved).
- The blocking empty-`links[]` gate live on both check surfaces (extraction Step 3c HALT and the composition-coverage build gate), from day one.
- A canonical `dataSource` projection supplying `links[]` from structured IA/navigation data, dispatched in content-extraction Step 2.6, with tests.
- Fixtures: populated pass; present-but-empty flagged; conditional-absent skip preserved.
- Cross-role audit record: per-role verdict (real gap fixed vs. covered elsewhere, with evidence), plus the same contract/gate/fixture treatment applied to each real-gap role.
- Docs stating unambiguously that `links[]` is required for present sections and that its values originate from the canonical projection.

## Inputs Reviewed

- Seed report `issues/open/P-draft-related-links-enforcement.md` (imported; recorded as `seed_path` in `state.yaml`).
- Grounding index `.claude/docs/reference-index.md` (partial: Skills section plus targeted rows for the writer/extraction/gate surfaces).
- Configured docs `.claude/docs/llm-context.md`; live surfaces listed under `## Grounding Anchors`.

## Findings

- The role definition confirms the seed verbatim: `shape_kind: 'bullets'`, `fields: ['links[].label', 'links[].href', 'blocks[].shape']`, `required_fields: []`, `component_props: ['links', 'blocks']`, `allows_absent_when: 'conditional composition section is absent'` (`section-shape-contract.ts:83-91`).
- Required-field enforcement already exists end to end for roles that declare it: content-extraction Step 3c HALTs `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>`, and `verify-composition-coverage.js` re-checks the same contract at build time (`validateRequiredSectionFields`, lines 296-304). Promoting a field for `related-links` plugs into existing machinery — no new gate registry entry is required.
- `normalizeRequiredFieldValue` (`verify-composition-coverage.js:289-294`) recursively flattens arrays, so a **top-level `links` entry** in `required_fields` is mechanically enforceable today (`[]` normalizes to empty). The seed's bracketed form `links[].label` would resolve `entry['links[].label']` → undefined and misfire; the enforceable vocabulary is `links`.
- Extraction is not entirely gate-free for this role: Mode A Step 3 HALTs `SECTION_SHAPE_MISMATCH` when the projected shape mismatches the declared role. The surviving silent path is narrower than the seed implies: a bullets-shaped body whose list items are plain text projects to `links: []` and passes. Additionally, the Step 8 deterministic paragraphs-escalation list (`list-items`, `faq`, `stats`, `process-steps`, `client-gallery`, `service-area-grid`) **excludes `related-links`** (`content-extraction.md`, Step 3.8).
- The framework already owns a route-list primitive: canonical `dataSource` projections (Step 2.6) emit exactly link-record-shaped arrays (`Array<{id, slug, label, href}>`) with a `CANONICAL_DATASET_EMPTY` HALT, and a fixture-only `flat-link-list` projection is a documented extension point (`.claude/docs/canonical-data-sources.md:58,67`).
- Framework doctrine pushes route inventories away from writer authoring: "Navigation-resident inventories render through composition `dataSource` and derived canonical datasets, not writer-authored entity enumeration" (`llm-context.md`), and `extract-unit-specs.md` Step 2.6b HALTs `CANONICAL_SOURCE_VIOLATION` on structured route-shaped enumerations in unit specs (writer-owned `internal_links[]` is allowlisted; a new related-links target field would need explicit allowlisting).
- Writer-side `internal_links` are route+anchor pairs for inline prose only (`extract-unit-specs.md:331-335`, Step 6 `internal-links.yaml`); no related-section obligation exists.
- `related-links` appears in the composition-side canonical role vocabulary (`design-create-compositions/kit/contracts.md:204`, `subroutines/build/template-composition.md:87`) and in the section-shape-alignment hook test fixtures (`.claude/hooks/tests/test-scan-section-shape-alignment.ts`) — contract edits ripple to those surfaces.

## Recommended Direction

Direction is operator-settled (planning grill, 2026-07-01); consultants refine mechanism, not direction:

1. Promote top-level `links` into the `related-links` role's `required_fields` so a present section with empty `links[]` HALTs `SECTION_FIELD_EMPTY` during content-extraction Step 3c and fails the composition-coverage build gate — blocking from day one, no WARN interim.
2. Supply `links[]` through a canonical `dataSource` projection dispatched in content-extraction Step 2.6, derived from structured IA/navigation data (the fixture-only `flat-link-list` slot is the documented extension point to grow from). The writer never authors routes; hybrid refinements (e.g., composition `props` override for editorial exceptions) are open to consultant debate.
3. Preserve the conditional-absence escape (`allows_absent_when`): pages with genuinely zero related targets omit the section from their composition and keep the existing INFO-skip path. An empty rail never renders.
4. Audit every role in `section-shape-contract.ts` for the same described-but-unenforced defining-prop shape; apply the same contract-plus-gate treatment to roles with a real gap, and record covered-elsewhere verdicts with evidence for the rest.

## Decision Framing

Operator-locked decisions (planning grill, 2026-07-01) — settled, not re-opened by consultants:

- **Contract semantics**: mandatory — a present `related-links` section with empty `links[]` HALTs; zero-target pages use conditional absence; optional-plus-suppression rejected.
- **Source of `links[]`**: canonical `dataSource` projection from structured IA/navigation data; writer-authored route lists rejected.
- **Rollout posture**: blocking from day one; no WARN-first window.
- **Cross-role pattern**: pulled into this issue as an audit-all-fix-real-gaps workstream (seed exclusion overridden by the operator).

Open for consultant positions:

- Projection design: projection name, `_navigation-spec.json` input slice, relationship rule (siblings-in-family, parent/child, variants), self-route exclusion, output file shape, and how `CANONICAL_DATASET_EMPTY` semantics interact with conditional absence for legitimately zero-target pages.
- Whether a composition `props` override lane for editorial exceptions ships in this pass or is deferred.
- Whether `related-links` also joins the Step 3.8 paragraphs-escalation list.
- Per-role audit verdicts: which roles have a real gap vs. existing coverage, and the smallest safe per-role fix.
- Gate placement detail beyond the default required-fields machinery, only if the audit surfaces a role the existing machinery cannot express.

## Detailed Checklist

### W0 — Contract decision (operator gate)

- [x] Record the settled fork answers in this brief (planning grill, 2026-07-01: mandatory contract with conditional absence, canonical projection source, blocking rollout, cross-role audit in scope).

### W1 — Shape contract

- [ ] Promote top-level `links` into the `related-links` role's `required_fields` in `.claude/skills/_shared/schemas/section-shape-contract.ts`, preserving `allows_absent_when`.
- [ ] Audit every other role in the contract for the described-but-unenforced defining-prop shape; promote defining required fields for real-gap roles and record covered-elsewhere verdicts with evidence for the rest.
- [ ] Mirror every contract change in `.claude/skills/_shared/schemas/section-shape-contract.md` (migration note included).
- [ ] Re-run `.claude/hooks/tests/test-scan-section-shape-alignment.ts` and adjust fixtures under `.claude/hooks/scripts/fixtures/section-shape-alignment/` only if the contract shape change requires it.

### W2 — Deterministic gate

- [ ] Confirm content-extraction Step 3c fires `SECTION_FIELD_EMPTY:<page>/<sectionId>:related-links:links` on an empty projected `links[]` (array-emptiness path via `normalizeRequiredFieldValue`); blocking from day one, no WARN variant.
- [ ] Confirm `verify-composition-coverage.js` re-checks the same at build time; add the `related-links` case to `test/section-required-fields/` fixtures and `verify-section-required-fields-fixtures.js`.
- [ ] Confirm the conditional-absent path still INFO-skips (zero-target pages omit the section; a present-but-empty section is the only HALT case).
- [ ] Evaluate adding `related-links` to the Step 3.8 paragraphs-escalation list so an all-prose body escalates deterministically (open consultant item).
- [ ] Extend the same gate coverage to each real-gap role identified by the W1 audit.

### W3 — Writer→extraction source path

- [ ] Design and implement the canonical `dataSource` projection for related links: projection name, `_navigation-spec.json` input slice, relationship rule, self-route exclusion, and `src/data/shared/` output shape, dispatched in content-extraction Step 2.6.
- [ ] Define how projection emptiness interacts with the contract: a legitimately zero-target page must resolve to conditional absence, not a rendered empty rail and not a spurious `CANONICAL_DATASET_EMPTY` HALT.
- [ ] Keep the new source distinct from inline `internal_links` in both vocabulary and file surfaces; no writer-carried route fields (no Step 2.6b allowlist changes).
- [ ] Decide (consultants) whether a composition `props` override lane for editorial exceptions ships in this pass.

### W4 — IA bridge

- [ ] Verify the structured IA/navigation data (`_navigation-spec.json`) reliably carries the relationships the projection consumes; specify any IA-side obligation needed so the projection's input slice is guaranteed for pages whose compositions include the role.
- [ ] Document where the targets originate and how they reach the section's `links[]` (IA/navigation → Step 2.6 projection → component props).

### W5 — Fixtures and verification

- [ ] Fixture: populated related-links section passes extraction and build gates.
- [ ] Fixture: present-but-empty (prose-only or linkless-bullets) related-links section HALTs with `SECTION_FIELD_EMPTY`.
- [ ] Fixture: conditional-absent related-links section keeps the INFO-skip pass (the legal zero-target path).
- [ ] Fixture coverage for the canonical projection: populated dataset, self-route exclusion, and the zero-target resolution path.
- [ ] Fixtures for each real-gap role fixed by the W1 audit, mirroring the pass/flagged pair.
- [ ] Preservation: hero required-field behavior, conditional-absent INFO-skip (`allows_absent_when`), covered-elsewhere roles' existing machinery (media-manifest HALTs, canonical-dataset HALTs), and N:1 `content_source` slicing all unchanged.
- [ ] Run `bun run hooks:typecheck` and the touched fixture runners.

### W6 — Docs

- [ ] State in the role's shape contract and relevant docs that `links[]` is required for present sections and originates from the canonical projection.
- [ ] Register the new projection in `.claude/docs/canonical-data-sources.md` (it moves the `flat-link-list`-style slot from fixture-only to production or adds a sibling); update `.claude/docs/validation.md` for gate-code changes.
- [ ] Record the cross-role audit verdicts (fixed vs. covered-elsewhere, with evidence) in the shape-contract docs.
- [ ] Add/refresh the touched-surface rows in `.claude/docs/reference-index.md` at merge time.

## Acceptance Criteria

- A present `related-links`-role section with empty `links[]` HALTs deterministically with a clear code at extraction and fails the build gate — blocking from day one, never silently shipped.
- A page with genuinely zero related targets resolves to conditional absence (section omitted, INFO-skip) — an empty rail never renders.
- `links[]` has a defined, tested canonical-projection source from structured IA/navigation data; the writer authors no routes.
- Fixtures cover: populated pass; present-but-empty HALT; conditional-absent pass; projection populated/self-exclusion/zero-target paths.
- Every role in `section-shape-contract.ts` has an audit verdict: same-gap roles carry the same contract-plus-gate-plus-fixture treatment; covered-elsewhere roles are documented with evidence and not double-gated.
- Docs and the role's shape contract state unambiguously that `links[]` is required for present sections and where its values originate.
- Preservation: hero gate behavior, `allows_absent_when` semantics, existing media-manifest and canonical-dataset HALTs, and N:1 slicing are regression-free.

## Constraints And Exclusions

- Excludes authoring the specific cross-link content for any consumer project; in the originating project that content is already applied downstream and would not survive a content-pipeline regeneration — which is the motivation, not the scope.
- Excludes redesigning the related-links component's visual treatment (including empty-state suppression, which the settled contract makes unnecessary).
- The seed's exclusion of other section roles is operator-overridden (planning grill, 2026-07-01): the cross-role defining-prop audit is in scope as audit-all-fix-real-gaps. Roles whose defining props are already enforced by other machinery are documented, not re-gated.
- Excludes writer-authored route lists as a `links[]` source in any form.
- Enforcement ships blocking from day one; no WARN-first migration window.

## Done Means

No section role can silently render an empty defining prop: `related-links` gets its `links[]` from a canonical projection and HALTs when present-but-empty (conditional absence stays legal), every other role carries an audited verdict — same fix or documented existing coverage — and the contract, gates, fixtures, and docs all say the same thing.

## Grounding Anchors

- `.claude/docs/reference-index.md` (grounding index; partial read)
- `.claude/docs/llm-context.md`
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/docs/canonical-data-sources.md` (targeted read: projection registry and migration rule)
- `.claude/skills/design-create-compositions/kit/contracts.md` (targeted read: role vocabulary)
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` (targeted read: role vocabulary)

## Doc/Code Tensions

- **Confirmed**: the `related-links` role declares link-centric `writer_pattern`/`extractor_projection` yet sets `required_fields: []` (`section-shape-contract.ts:83-91`) — the seed's central claim holds against the live surface.
- **Confirmed**: no gate inspects the role's defining prop — Step 3c and `validateRequiredSectionFields` only iterate `required_fields`, which is empty for this role.
- **Diverged (seed narrower than live)**: the seed says "nothing verifies the writer produced the pattern"; live Mode A Step 3 does HALT `SECTION_SHAPE_MISMATCH` on shape-level divergence. The surviving silent path is a bullets-shaped body with linkless items projecting `links: []`; also `related-links` is absent from the Step 3.8 paragraphs-escalation list. Resolved term: the gap is *defining-prop emptiness plus escalation-list omission*, not total absence of shape enforcement.
- **Diverged (seed mechanics infeasible as written)**: promoting `links[].label`/`links[].href` verbatim into `required_fields` would misfire (`entry['links[].label']` is undefined in `validateRequiredSectionFields`); the live normalizer supports a top-level `links` entry. Resolved term: promote `links`.
- **Tension (doctrine vs. seed direction #3)**: the seed's IA→writer bridge implies a writer-carried route list, but `llm-context.md` and `canonical-data-sources.md` push route inventories through canonical `dataSource` projections, and `extract-unit-specs.md` Step 2.6b HALTs structured route enumerations in unit specs. Any writer-owned related-targets field needs explicit allowlisting; the canonical-projection fork avoids the collision entirely.

## Addendum Log

- 2026-07-01: Issue imported from seed `issues/open/P-draft-related-links-enforcement.md` via consult-issue portable-seed import; grounding anchors re-resolved against live surfaces; brief seeded at `P-draft`.
- 2026-07-01: Planning grill round (operator-answered): contract mandatory-with-conditional-absence, source canonical projection, rollout blocking day one, cross-role audit pulled into scope overriding the seed exclusion; brief sharpened in place.
