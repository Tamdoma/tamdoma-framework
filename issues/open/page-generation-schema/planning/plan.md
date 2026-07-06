# Planning Brief

Seed: `issues/open/page-generation-schema.md`
Issue root: `issues/open/page-generation-schema/`

## User Intent Snapshot

- **Requested change:** Harden the framework's content-generation pipeline so the two defect classes observed on a generated client site — (1) a privacy-disclaimer sentence emitted inside a narrative paragraphs array and rendered as a visible card, and (2) a category/eyebrow prefix duplicated into the hero H1 — cannot be produced by future generation passes, and are caught by an automated verification gate if they are.
- **Outcome sought:** Field-type purity and heading hygiene become enforced framework contracts: generation instructions forbid both defects, the shared section-shape vocabulary gives disclaimers a dedicated home, and a build-time gate with fixtures fails any batch that violates either rule.
- **Why this matters now:** The defect class is proven to span independent generation passes (two distinct client batches, different templates, wording variants) and per-template symptom filters demonstrably do not propagate — one sibling template rendered the disclaimer card live in production. Only a pipeline-level fix stops recurrence on every future generated site.
- **Constraints and exclusions:** Framework repo only. No edits to the client repo (`D:/Code/Mike/Above N Beyond Office Cleaning`) — its 27 defective data files and 2 page templates are remediated separately in that repo's own issue lifecycle. No content-inspection heuristic of the `startsWith('(')` form as the primary mechanism (proven false-positive-prone against phone-number copy). *(settled — operator-locked, grill round 1)*
- **Decision trigger:** Operator imported the client-authored seed into the framework repo and locked scope to framework hardening with contract + automated gate enforcement (grill round 1, 2026-07-06).

## Scope

Framework surfaces only, all in this repo:

1. **Shared section-shape vocabulary** — `.claude/skills/_shared/schemas/section-shape-contract.ts`: introduce a dedicated optional disclaimer surface so non-narrative legal/privacy text has a typed home instead of polluting narrative arrays. Exact placement (per-role field vs vocabulary-wide rule) is a planning fork. *(operator-question resolved to "contract + gate"; field placement unverified-against-live-surface until consultants weigh roles)*
2. **Writer-facing generation contracts** — `.claude/skills/write-content/kit/contracts.md` (and checklist/quickref surfaces as fits): two generation rules — disclaimer placement and bare-H1 hygiene. The contract already names hero H1 canonical sources per page kind (`write-content/kit/contracts.md:233`) and render-eligible field semantics (`:225`); the new rules extend that section family. *(settled)*
3. **Automated verification gate** — `dev-build-astro` gate family: a blocking check (extension of `scripts/verify-composition-coverage.js` or a sibling gate script) that rejects (a) disclaimer-class entries inside narrative paragraph/card arrays and (b) hero headings that begin with a duplicated category/eyebrow label. Registered in `verification-gates.json` with a fixture corpus per the established gate convention (cf. `verify-section-required-fields-fixtures.js`, `test/section-required-fields/`). *(settled — operator-locked enforcement depth)*

## Non-Goals

- No client-repo remediation: the 13 `service-area-combo` + 14 `service-area` defective JSON files and the two `[geoSlug].astro` templates are out of scope. *(settled — operator-locked)*
- No issue series: the seed's `### Issue Series Breakdown` (series_slug `combo-page-generation-schema`) is explicitly not materialized. *(settled — operator-locked; its phase-01 `files_disjoint` claim was also judged unsound for framework scope)*
- No porting or generalizing of the client's `startsWith('(')` filter workaround as the detection mechanism.
- No changes to eyebrow, breadcrumb, or meta-title contracts beyond the H1-duplication rule.
- No new skill; work lands inside existing skills' contract/gate surfaces.

## Deliverables

- Disclaimer-field addition (or equivalent typed rule) in `.claude/skills/_shared/schemas/section-shape-contract.ts`.
- Two generation rules + checklist entries in `write-content` contract surfaces.
- One blocking gate (new or extended) in `dev-build-astro` with fixture corpus and `verification-gates.json` registration.
- Reference-index and related-doc rows updated per merge-time doc convention.
- Passing `bun run hooks:typecheck` and the relevant fixture runners.

## Inputs Reviewed

- Seed report `issues/open/page-generation-schema.md` (imported; seed_path recorded in `state.yaml`).
- Operator grill round 1 answers (four locked decisions).
- Framework grounding surfaces listed under `## Grounding Anchors`.

## Findings

- The framework's shared section vocabulary (`section-shape-contract.ts`) has no disclaimer-class field on any role; narrative arrays (`shape_kind: 'paragraphs'`, card roles like `client-gallery`, `child-listing`) have nowhere to put legal text, which is exactly the gap the client batches fell into. *(settled — live surface read)*
- The client's `recentJobsites` section maps closest to the framework's `client-gallery` role ("H3 plus card-shaped project summaries", `section-shape-contract.ts:107`); the defect vocabulary translates from client field names to framework roles, not one-to-one. *(settled)*
- `write-content/kit/contracts.md:233` already pins hero H1 canonical sources per page kind — the H1-hygiene rule composes with an existing contract rather than inventing one. *(settled — live surface read)*
- `dev-build-astro` enforces content contracts through blocking gates with fixture corpora (`verification-gates.json`; e.g., `SECTION_FIELD_EMPTY` required-field HALTs, H1 meta-content gate). A disclaimer/H1-prefix gate follows an established extension point; no parallel mechanism is needed. *(settled — reference-index row confirmed against gate file listing)*
- The seed proves content inspection is brittle: a legitimate paragraph beginning `"(516) 517-4741 reaches a live person…"` would false-positive a `startsWith('(')` rule. Any gate predicate must be structural (e.g., fully-parenthesized whole-entry, or schema-driven) rather than prefix-sniffing. *(settled — seed evidence)*
- The framework's hero role uses `heading`; `headingLine1` is a composition-prop name (`dev-build-astro/kit/contracts.md:214`, `design-create-compositions` build docs). The H1 rule must be stated against the writer/extractor `heading` surface and the composition `headingLine1`/`headingLine2` prop family, or it misses one of the two paths. *(unverified-against-live-surface — composition-prop override path needs a consultant read of `subroutines/phases/content-extraction.md`)*

## Decision Framing

Real forks the consultants must resolve:

1. **Disclaimer field placement:** a per-role optional `disclaimer` field on card-projecting roles (`client-gallery`, `child-listing`, possibly `body-prose`) vs. a vocabulary-wide optional field defined once. Which placement keeps the contract minimal while covering the defect class?
2. **Gate host and predicate:** extend `verify-composition-coverage.js` (already walks section data) vs. a sibling gate script. And the detection predicate: structural fully-parenthesized-entry rule, disclaimer-lexicon match, presence-of-disclaimer-in-wrong-place schema check, or some combination — under the hard constraint that `startsWith('(')` alone is disqualified.
3. **H1 rule semantics:** data-driven duplication check (H1 begins with the eyebrow/category label value from the same page data) vs. pattern/lexicon constraint (reject known category-word prefixes). Data-driven avoids hardcoded service lists but requires the eyebrow value to be reachable at gate time.
4. **Where checklist entries live:** `write-content/kit/contracts.md` only, or also mirrored into the skill's quickref/templates so batch-generation invocations surface them.

Inherited operator-locked decisions (not re-opened): framework-only scope; single issue; contract + automated gate; framework-artifacts acceptance.

## Detailed Checklist

### Workstream A — Shared contract

- [ ] Decide fork 1 (field placement) in synthesis.
- [ ] Add the optional disclaimer surface to `.claude/skills/_shared/schemas/section-shape-contract.ts` with `required_fields` untouched (backwards compatible; existing projects unaffected).
- [ ] State the field-type purity rule where the vocabulary is documented for writers/extractors.
- [ ] `bun run hooks:typecheck` passes.

### Workstream B — Writer contracts

- [ ] Add disclaimer-placement rule to `write-content/kit/contracts.md` adjacent to the render-eligible-fields section (`:225`).
- [ ] Add H1-hygiene rule adjacent to the hero-H1 canonical-sources rule (`:233`): H1 is the bare canonical string; never prefixed with the eyebrow/category label.
- [ ] Add the two self-audit checklist entries to the generation checklist surface chosen in fork 4.

### Workstream C — Automated gate

- [ ] Decide forks 2 and 3 in synthesis.
- [ ] Implement the gate check(s) with HALT codes following the existing naming style (cf. `SECTION_FIELD_EMPTY`).
- [ ] Fixture corpus: disclaimer-in-array HALT, disclaimer-in-dedicated-field pass, fully-parenthesized-narrative edge case, phone-number-prefix legitimate-copy pass (the seed's `"(516) …"` case), H1-with-eyebrow-prefix HALT, bare-H1 pass.
- [ ] Register in `dev-build-astro/verification-gates.json` as blocking.
- [ ] Wire fixture runner into the framework verify convention used by sibling gates.

### Workstream D — Docs and hygiene

- [ ] Update `.claude/docs/reference-index.md` rows for touched surfaces.
- [ ] Update `.claude/docs/validation.md` if the gate registry convention requires a row there (consultants confirm).
- [ ] Regression: no existing fixture runner breaks; no existing role's `required_fields` change.

## Acceptance Criteria

- The shared section-shape contract exposes a typed disclaimer surface; no narrative array is the sanctioned home for legal/privacy text. *(framework artifact)*
- `write-content` contract text forbids both defect classes and the generation checklist carries both self-audit entries. *(framework artifact)*
- A blocking `dev-build-astro` gate HALTs on (a) disclaimer-class content inside narrative/card arrays and (b) eyebrow-duplicated H1 values, with a fixture corpus covering the pass/HALT cases above — including the phone-number false-positive guard. *(framework artifact)*
- All fixture runners and `bun run hooks:typecheck` pass. *(framework artifact)*
- Client-site remediation is explicitly absent from acceptance. *(settled — operator-locked)*

## Done Means

The framework repo contains contract text, checklist entries, and a passing blocking gate such that regenerating either client batch through the framework pipeline would fail verification instead of shipping a disclaimer card or a "Services "-prefixed H1.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md` (partial: Skills index lines 1–120; remaining sections not consulted this pass)
- `.claude/docs/llm-context.md` (lines 1–120)
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/write-content/kit/contracts.md` (targeted read: render-eligible fields, hero H1 canonical sources)
- `.claude/skills/dev-build-astro/kit/contracts.md` (targeted read: composition-prop `headingLine1` usage)
- `issues/.scripts/lifecycle.ts` (targeted read: config parser, state creators, CLI verbs)

## Doc/Code Tensions

- Seed vocabulary vs framework vocabulary: the seed asserts contracts against client-repo names (`recentJobsites.paragraphs`, `hero.headingLine1`, `service-area-combo` JSON schema). Framework equivalents resolve to section-shape roles (`client-gallery`/card-grid shapes, hero `heading`) and composition props (`headingLine1`). Resolved terms recorded in `## Findings`; the brief states all rules against framework surfaces. *(diverged, resolved)*
- Seed claim "no schema validation gate exists that would catch either defect" — confirmed at framework level: `section-shape-contract.ts` has no disclaimer field and no registered gate checks narrative-purity or H1-prefix duplication. *(confirmed)*
- Seed grounding anchors point at `D:/Code/Mike/...` paths that do not exist in this repo; they resolve to nothing here by design (client repo). Recorded as out-of-scope evidence, not framework contracts. *(diverged, expected)*

## Addendum Log

- 2026-07-06 — Imported from seed `issues/open/page-generation-schema.md` (operator referenced it by its embedded series slug `combo-page-generation-schema`; filename-derived slug used per 3-word rule). Planning grill round 1 ran: four operator answers locked framework-only scope, single issue (series breakdown set aside), contract + automated gate enforcement, framework-artifacts acceptance.
