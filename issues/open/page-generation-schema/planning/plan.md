# Planning Brief

Seed: `issues/open/page-generation-schema.md`
Issue root: `issues/open/page-generation-schema/`
Status: Synthesized — awaiting operator approval to advance to implementation planning.

## User Intent Snapshot

- **Requested change:** Harden the framework's content-generation pipeline so the two defect classes observed on a generated client site — (1) a privacy-disclaimer sentence emitted inside a narrative paragraphs array and rendered as a visible card, and (2) a category/eyebrow prefix duplicated into the hero H1 — cannot be produced by future generation passes, and are caught by an automated verification gate if they are.
- **Outcome sought:** Field-type purity and heading hygiene become enforced framework contracts: generation instructions forbid both defects, the shared section-shape vocabulary gives disclaimers a dedicated home, and a build-time gate with fixtures fails any batch that violates either rule.
- **Why this matters now:** The defect class is proven to span independent generation passes (two distinct client batches, different templates, wording variants) and per-template symptom filters demonstrably do not propagate — one sibling template rendered the disclaimer card live in production. Only a pipeline-level fix stops recurrence on every future generated site.
- **Constraints and exclusions:** Framework repo only. No edits to the client repo (`D:/Code/Mike/Above N Beyond Office Cleaning`). No content-inspection heuristic of the `startsWith('(')` form as the primary mechanism. No single-token lexicon matching anywhere in the gate predicate (extends the operator lock by consultant agreement: token-level matching is the same false-positive class as prefix-sniffing). *(settled — operator-locked, grill round 1; token extension settled in rebuttal rounds)*
- **Decision trigger:** Operator imported the client-authored seed into the framework repo and locked scope to framework hardening with contract + automated gate enforcement (grill round 1, 2026-07-06). Both consultants converged after two rebuttal rounds; synthesis finalized without a user fork.

## Scope

Framework surfaces only, all in this repo:

1. **Shared section-shape vocabulary** — `.claude/skills/_shared/schemas/section-shape-contract.ts` plus its markdown mirror `.claude/skills/_shared/schemas/section-shape-contract.md`: role-local optional `disclaimer` field on the two proven card-projection roles, entered in both `fields` and `component_props`, with `required_fields` untouched. *(settled — synthesis decision 1)*
2. **Writer-facing generation contracts** — `.claude/skills/write-content/kit/contracts.md`: two generation rules (disclaimer placement, bare-H1 hygiene) beside the existing render-eligible-fields section (`:225`) and hero-H1 canonical-sources rule (`:233`); concise self-audit pointers in `kit/quickref.md` and `kit/templates.md`. *(settled — synthesis decision 4)*
3. **Automated verification gate** — extend `verify-composition-coverage.js` through a new helper in `scripts/lib/composition/section-contract.js` beside `validateRequiredSectionFields`, called from both the custom-JSON and template-JSON data-entry paths; fixture corpus and runner per the sibling-gate convention. *(settled — synthesis decision 2)*

## Non-Goals

- No client-repo remediation: the 13 `service-area-combo` + 14 `service-area` defective JSON files and the two `[geoSlug].astro` templates are out of scope. *(settled — operator-locked)*
- No issue series: the seed's `### Issue Series Breakdown` (series_slug `combo-page-generation-schema`) is explicitly not materialized. *(settled — operator-locked)*
- No porting of the client's `startsWith('(')` filter workaround; no single-token disclaimer lexicon; no hardcoded service/category word lists (including the literal `Services ` prefix — withdrawn during rebuttals).
- No changes to eyebrow, breadcrumb, or meta-title contracts beyond the H1-duplication rule.
- No new skill, no new gate registration (the existing composition-coverage registration is reused), no `required_fields` changes, no vocabulary-wide optional-field primitive (the live contract is role-local; `section-shape-contract.ts` has no global field lane).
- No `disclaimer` field on `hero`, `stats`, `faq`, `related-links`, `cta`, `callout`, `list-items`, `process-steps`, or `service-area-grid` in this issue; `body-prose` and `section-intro` get an explicit implementation-time eligibility verdict instead of a silent skip (see Decision).

## Deliverables

- Optional `disclaimer` in `fields` + `component_props` for `client-gallery` and `child-listing` in `section-shape-contract.ts`, mirrored in `section-shape-contract.md`, with the field-type purity rule stated once beside the vocabulary.
- Two generation rules + self-audit pointers across `write-content` contract/quickref/template surfaces.
- `validateSectionContentPurity` (or equivalently narrow name) helper in `scripts/lib/composition/section-contract.js`, wired into `verify-composition-coverage.js` on both custom and template JSON paths, emitting `SECTION_DISCLAIMER_IN_NARRATIVE:<page>/<sectionId>:<role>:<fieldPath>` and `HERO_H1_EYEBROW_DUPLICATION:<page>/<sectionId>:<fieldPath>`.
- Fixture corpus + runner (`scripts/verify-section-content-purity-fixtures.js` naming family) with `package.json` script and `framework:verify` wiring.
- Reference-index rows updated for every touched surface; `validation.md` row if the gate description changes.
- Passing `bun run hooks:typecheck` and all fixture runners.

## Inputs Reviewed

- Seed report `issues/open/page-generation-schema.md` (seed_path in `state.yaml`).
- Operator grill round 1 answers (four locked decisions).
- Both consultant independent positions plus two rebuttal rounds each (`planning/claude.md`, `planning/codex.md`).
- Framework grounding surfaces under `## Grounding Anchors`.

## Findings

- The section-shape vocabulary is strictly role-local — 13 roles, each declaring its own `fields`, `required_fields`, `component_props`; no global optional-field primitive exists, so any disclaimer home must be added per role. *(settled — live surface re-read at synthesis)*
- No role carries a disclaimer-class field today; card-projection roles (`client-gallery` `section-shape-contract.ts:103`, `child-listing` `:93`) and paragraph roles (`body-prose` `:3`, `section-intro` `:33`) all lack a sanctioned home for legal text. *(settled)*
- A field present in `fields` but absent from `component_props` never reaches the component render lane, defeating the dedicated-home purpose — the field must enter both arrays. *(settled — both consultants, confirmed against role structure)*
- `scripts/lib/composition/section-contract.js` exports `validateRequiredSectionFields` (`:103`, `:114`) — the established helper layer for section-data validation invoked by `verify-composition-coverage.js`; the purity check extends this layer rather than adding a walker. *(settled — live surface re-read at synthesis)*
- `verify-composition-coverage.js` has separate custom-JSON, template-JSON, and TS-heuristic paths; fixtures must cover both JSON paths, and any residual TS-module inspection limitation must be named explicitly rather than implied covered. *(settled — Codex live read)*
- `write-content/kit/contracts.md:233` pins hero H1 canonical sources per page kind; `:225` defines render-eligible field semantics — both new rules compose with this existing section family. *(settled)*
- `write-content/kit/quickref.md` self-describes as the default behavior surface and `templates.md` carries the page-heading skeleton — both are active generation inputs, so concise self-audit pointers there are contract-consistent, not passive duplication. *(settled — Codex live read, round 2)*
- Composition props (`headingLine1`, `headingLine2`, `eyebrow`) are merged into structured entries before data write (`dev-build-astro/subroutines/phases/content-extraction.md` per both consultants), so the H1 check can compare assembled values at the data stage. *(unverified-against-live-surface — neither consultant pasted the merge-point line; carried as residual risk R1 below)*
- `verify-h1-meta-content.js` sees rendered HTML only (count/empty/duplicate); it cannot know a label was duplicated, so it is the wrong host for the duplication rule. *(settled — Codex live read)*
- The seed's `"(516) 517-4741 reaches a live person…"` paragraph proves prefix-sniffing false-positives; single tokens (`shared`, `policy`, `SMS`) false-positive on ordinary cleaning-site narrative the same way. *(settled — seed evidence + rebuttal-round agreement)*

## Judge Synthesis

Both consultants landed on the same skeleton independently: reuse the three existing extension points (shared vocabulary, write-content contracts, composition-coverage gate); no new mechanism class. The rebuttal rounds resolved every fork:

- **Field placement** began as an apparent fork ("vocabulary-wide" vs per-role) that round 2 exposed as a framing collision — Claude's mechanics were always two-role. Merged as role-local per the live contract's shape, with Claude's `component_props` + markdown-mirror concessions and Codex's eligibility-verdict requirement for the paragraph roles elevated to a blocking planning requirement (Codex round 2 condition, accepted).
- **Predicate** merged through mutual concession: Claude withdrew its client-derived phrase list; Codex withdrew single-token matching. Neither original predicate survives alone — the merged composite (structural rule + framework-owned multi-word phrase set, no single tokens) is stricter than either and clears both proven false-positive classes.
- **H1 semantics** merged to data-driven-only after Claude withdrew the literal `Services ` fallback as the same maintenance trap it had accused the seed's regex of; Codex's boundary-handling and silent-pass-when-no-label semantics adopted.
- **Checklist placement** merged to Claude's original layout after Codex's live quickref read grounded the previously unverified "active input" claim — an example of the rebuttal round converting an assertion into evidence rather than a compromise.

Host-codebase fit was the tiebreaker throughout: every merged decision lands on a surface that already owns the concern. No consultant position was privileged by authorship; where both were wrong (Claude's phrase list, Codex's tokens), both were discarded.

## Decision

1. **Disclaimer home (fork 1 — merged):** Add optional `disclaimer` to `fields` and `component_props` of `client-gallery` and `child-listing` only; `required_fields` unchanged everywhere; mirror in `section-shape-contract.md`; state the purity rule once beside the vocabulary. **Blocking requirement:** implementation must record an explicit eligibility verdict for `body-prose` and `section-intro` — add `disclaimer` if a component render lane can carry it, or record the concrete reason it cannot. A silent skip of the paragraph roles fails the check phase.
2. **Gate host and predicate (fork 2 — merged):** Extend `verify-composition-coverage.js` via a `validateSectionContentPurity`-style helper in `scripts/lib/composition/section-contract.js`, called from both custom-JSON and template-JSON paths. Predicate: inspect complete string values on narrative/card field paths only; HALT when an entry is (a) a fully-parenthesized whole entry, or (b) contains a phrase from a framework-owned multi-word legal/privacy set (`privacy policy`, `opt out`, `personal information`, `written permission` as the seed set — owned by the gate's fixtures/contract, extendable). Hard constraint: no signal in the set may be a single token. The same text in `entry.disclaimer` passes. HALT codes: `SECTION_DISCLAIMER_IN_NARRATIVE:<page>/<sectionId>:<role>:<fieldPath>`.
3. **H1 rule (fork 3 — merged):** Data-driven only. Compare H1 candidate values (`heading`, composition-derived `headingLine1` [+ `headingLine2` concatenation], any documented H1 prop found at implementation) against same-entry label fields (`eyebrow`, `category`, `serviceCategory`, composition-prop labels), case-insensitive, with deterministic punctuation/colon/dash/space boundary handling. No hardcoded word lists of any kind. Pages with no label field pass silently. HALT code: `HERO_H1_EYEBROW_DUPLICATION:<page>/<sectionId>:<fieldPath>`.
4. **Contract/checklist placement (fork 4 — merged):** Full rules live once in `write-content/kit/contracts.md` (disclaimer rule beside `:225`, H1 rule beside `:233`); `quickref.md` and `templates.md` carry concise self-audit pointers citing the contract lines.
5. **Registration and wiring:** The existing composition-coverage blocking registration in `verification-gates.json` is reused; update its description text only if the responsibility wording changes. New fixture runner gets a `package.json` script wired into `framework:verify` following the `test:section-required-fields` pattern.

Residual risks the check phase inherits:

- **R1 (highest):** Composition-prop H1 reachability at gate time is *unverified-against-live-surface*. Implementation's first step is a confirming read of `dev-build-astro/subroutines/phases/content-extraction.md` (and the extraction code path) to locate where the assembled heading value is inspectable. If composition props turn out not to be merged before data write, decision 3 needs a second inspection point (composition JSON), not a weaker predicate.
- **R2:** TS-heuristic verifier path may not support deterministic inspection for the new checks; implementation must name the limitation explicitly in the gate docs rather than imply coverage.
- **R3:** The purity rule text lives in three places (shared schema doc, write-content contract, gate HALT message); check phase must diff the three statements for semantic drift.
- **R4:** A legitimate fully-parenthesized narrative aside would HALT; accepted — the HALT message names the `disclaimer` field and the remediation is moving genuine narrative out of parentheses; a fixture documents the behavior.

## Detailed Checklist

### Workstream A — Shared contract

- [ ] Add optional `disclaimer` to `client-gallery` (`section-shape-contract.ts:103`) and `child-listing` (`:93`): both `fields` and `component_props`; `required_fields` untouched.
- [ ] Mirror the change in `.claude/skills/_shared/schemas/section-shape-contract.md`.
- [ ] State the field-type purity rule once beside the vocabulary: narrative arrays carry only narrative; legal/privacy sentences go in `disclaimer`.
- [ ] Record the eligibility verdict for `body-prose` and `section-intro` (add, or rule out with the component-render-lane reason) in the implementation plan and final artifacts.
- [ ] `bun run hooks:typecheck` passes.

### Workstream B — Writer contracts

- [ ] `write-content/kit/contracts.md`: disclaimer-placement rule beside the render-eligible-fields section (`:225`) — legal/privacy copy must not appear in `blocks[].content`, `items[].description`, card summaries, or paragraph arrays; only in `disclaimer` on an eligible role.
- [ ] `write-content/kit/contracts.md`: H1-hygiene rule beside the hero-H1 canonical-sources rule (`:233`) — H1 is the bare canonical entity/title string, never prefixed by category, service-family, eyebrow, breadcrumb, route-family, or section-label text.
- [ ] `write-content/kit/quickref.md` and `kit/templates.md`: concise self-audit pointers citing the contract lines (no full-rule duplication).

### Workstream C — Automated gate

- [ ] New helper (`validateSectionContentPurity` or equivalently narrow name) in `scripts/lib/composition/section-contract.js` beside `validateRequiredSectionFields` (`:103`).
- [ ] Wire the helper into both custom-JSON and template-JSON data-entry paths of `verify-composition-coverage.js`.
- [ ] Implement decision-2 predicate (structural + multi-word phrase set; no single tokens) and decision-3 predicate (data-driven label comparison with boundary handling; silent pass when no label).
- [ ] **First implementation step:** confirm composition-prop merge point via `content-extraction.md` and the extraction code (resolves R1); adjust the H1 inspection point if props are not merged pre-write.
- [ ] HALT codes `SECTION_DISCLAIMER_IN_NARRATIVE:<page>/<sectionId>:<role>:<fieldPath>` and `HERO_H1_EYEBROW_DUPLICATION:<page>/<sectionId>:<fieldPath>`.
- [ ] Fixture corpus: disclaimer-in-array HALT (custom path); same text in `entry.disclaimer` pass; phone-number-prefix `"(516) …"` pass (required); fully-parenthesized narrative HALT; non-parenthetical multi-word-phrase disclaimer HALT (required); eyebrow-prefixed H1 HALT; bare-H1-with-separate-label pass; no-label-field silent pass; at least one template-JSON-path fixture for each new check.
- [ ] Fixture runner per `verify-section-required-fields-fixtures.js` convention; `package.json` script; `framework:verify` wiring.
- [ ] Name any residual TS-heuristic-path limitation explicitly (resolves R2).

### Workstream D — Docs and hygiene

- [ ] `.claude/docs/reference-index.md` rows for every touched surface (gate script, helper lib, fixture runner, section-shape contract, write-content contract).
- [ ] `verification-gates.json` description update only if the composition-coverage responsibility text changes; `.claude/docs/validation.md` row likewise.
- [ ] Regression: existing gate fixtures pass unchanged; no `required_fields` change anywhere; `bun run test:section-required-fields` passes.
- [ ] Check-phase drift diff of the three purity-rule statements (resolves R3).

## Acceptance Criteria

- `section-shape-contract.ts` + `.md` expose optional `disclaimer` on `client-gallery` and `child-listing` in `fields` and `component_props`, `required_fields` unchanged, and the eligibility verdict for `body-prose`/`section-intro` is recorded. *(framework artifact)*
- `write-content` contract text forbids both defect classes at `:225`/`:233` families, with self-audit pointers in quickref and templates. *(framework artifact)*
- The composition-coverage gate HALTs on (a) disclaimer-class content in narrative/card arrays via the structural + multi-word-phrase composite (no single tokens, no prefix-sniffing) and (b) label-duplicated H1 values via data-driven comparison, with the fixture corpus above passing — including the phone-number pass and the non-parenthetical disclaimer HALT. *(framework artifact)*
- Both custom-JSON and template-JSON verifier paths are fixture-covered; any TS-path limitation is named. *(framework artifact)*
- All fixture runners and `bun run hooks:typecheck` pass. *(framework artifact)*
- Client-site remediation is explicitly absent from acceptance. *(settled — operator-locked)*

## Done Means

The framework repo contains contract text, checklist entries, and a passing blocking gate such that regenerating either client batch through the framework pipeline would fail verification instead of shipping a disclaimer card or a label-prefixed H1.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md` (partial: Skills index lines 1–120)
- `.claude/docs/llm-context.md` (lines 1–120)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (full re-read at synthesis)
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (targeted read: helper exports)
- `.claude/skills/write-content/kit/contracts.md` (targeted read: render-eligible fields, hero H1 canonical sources)
- `.claude/skills/dev-build-astro/kit/contracts.md` (targeted read: composition-prop `headingLine1` usage)
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- Seed vocabulary vs framework vocabulary: seed asserts contracts against client-repo names (`recentJobsites.paragraphs`, `hero.headingLine1`, `service-area-combo` JSON schema); framework equivalents resolve to section-shape roles (`client-gallery`/card shapes, hero `heading`) and composition props. All rules in this brief are stated against framework surfaces. *(diverged, resolved)*
- Seed claim "no schema validation gate exists that would catch either defect" — confirmed at framework level. *(confirmed)*
- Seed grounding anchors pointing at `D:/Code/Mike/...` resolve to nothing here by design (client repo). *(diverged, expected)*
- Planning-fork phrasing "vocabulary-wide field" vs live contract: the vocabulary has no global optional-field primitive (confirmed by full `section-shape-contract.ts` re-read at synthesis); synthesis language is role-local throughout. *(confirmed, terminology resolved)*
- Consultant citation `client-gallery` at `section-shape-contract.ts:107` refers to the `writer_pattern` line; the role entry opens at `:103`. Corrected in this brief. *(confirmed, minor)*

## Addendum Log

- 2026-07-06 — Imported from seed `issues/open/page-generation-schema.md`. Planning grill round 1 ran: four operator answers locked framework-only scope, single issue, contract + automated gate enforcement, framework-artifacts acceptance.
- 2026-07-06 — Both independent positions and rebuttal addendums written; operator authorized a round-2 rebuttal exchange; state advanced to P-synth.
- 2026-07-06 — Planning synthesis: all four forks merged (role-local two-role disclaimer field + mandatory prose-role eligibility verdicts; structural + multi-word-phrase predicate with no single tokens; data-driven H1; contracts.md authority with quickref/template pointers; existing gate registration reused). No user fork remains. R1 composition-prop reachability carried as the top residual risk.
