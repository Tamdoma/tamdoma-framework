# Planning Brief

Seed: `issues/open/audience-language-boundary.md`
Issue root: `issues/open/audience-language-boundary/`

## User Intent Snapshot

- **Requested change:** Add an audience-register boundary to `write-content`: an audience-translation rule in `prep/extract-unit-specs` so internal-positioning USPs are restated as customer-visible benefit statements before entering unit specs, plus a framework-owned deterministic meta-jargon guard on renderable writer output.
- **Outcome sought:** Customer-facing prose contains only customer-audience language. Framework methodology vocabulary (SEO, AEO, E-E-A-T, CRO, SERP, conversion funnel) either never reaches unit writers as renderable key-message material or is deterministically rejected before the writer deliverable is accepted.
- **Why this matters now:** A live consumer site shipped the About-page sentence "The web experience is built transparent and SEO/AEO-first" — internal wedge language that passed content QA, extraction, and every development verification gate, and was first detected by the end client. The failure is probabilistic per writer (one writer echoed, one translated, identical input), so it ships intermittently and silently.
- **Constraints and exclusions:** No app-local cleanup in the reporting consumer project. No general tone/quality rewrite of `write-content`. No vocabulary changes to business-analysis skills — internal deliverables keep speaking in SEO/AEO terms; the boundary belongs at prep and writer output.
- **Decision trigger:** Planning is done when gate placement, blocklist shape/ownership, override mechanism, and untranslatable-USP handling are decided and both consultants' positions plus rebuttals are synthesized into one execution direction.

## Scope

- `write-content/subroutines/prep/extract-unit-specs.md` — Step 2 (USP extraction) and Step 3 spec templates (local `inputs.business.usps`, national `inputs.brand.usps`): add the audience-translation obligation at the prep boundary.
- A new framework-owned deterministic meta-jargon guard on renderable writer prose, with a stable failure code, following the section-content-purity gate precedent (`SECTION_DISCLAIMER_IN_NARRATIVE` in `dev-build-astro`).
- Layering contract: `voice.vocabulary.avoid` (write-content kit contract, voice application rule 4) stays unchanged as the project-brand layer on top of the framework blocklist.
- Override mechanism (operator-locked): terms declared in the project's existing `voice.vocabulary.use` list exempt those exact terms from the framework blocklist — no new project-level surface; a client whose actual business is SEO services declares "SEO" there.
- Blocklist shape (operator-locked): a framework-owned data file the guard reads, extendable by framework maintainers without editing guard logic.
- Guard coverage (operator-locked): page body prose plus customer-visible SEO title and meta description.

## Non-Goals

- App-local cleanup in the reporting consumer project (already-corrected live copy; stale upstream writing deliverables).
- Any general tone or quality rewrite of `write-content`.
- Vocabulary changes to business-analysis skills; analysis deliverables keep their internal SEO/AEO register.
- Silent heuristics for override behavior — overrides must be explicit and declared.

## Deliverables

1. Audience-translation rule in `prep/extract-unit-specs.md`: USPs restated as customer-visible benefit statements when emitted into unit specs; internal positioning/methodology vocabulary must not pass through verbatim; untranslatable USPs handled per the decided mechanism.
2. Framework-owned meta-jargon guard: fixed blocklist (SEO, AEO, E-E-A-T, CRO, SERP, conversion funnel, and similar) enforced deterministically on renderable writer prose with a stable failure code naming the term, the deliverable, and the owning contract.
3. Declared override mechanism design and implementation surface.
4. Contract documentation updates in the owning skill surfaces so the layering (framework blocklist under `voice.vocabulary.avoid`) is recorded.

## Inputs Reviewed

- Seed report: `issues/open/audience-language-boundary.md` (imported; recorded as lifecycle `seed_path`).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Steps 2, 3, templates, HALT precedents (`MISSING_BUSINESS_DATA`, `CANONICAL_SOURCE_VIOLATION`, `RENDER_READY_SOURCE_VIOLATION`), Step 6.5 non-halting DATA GAPS scan.
- `.claude/skills/write-content/kit/contracts.md` — unit spec input contract (`inputs.voice.vocabulary.avoid`, max 10), Brand Voice Application Rules 1–5.
- `.claude/skills/test-content-quality/` — no audience-register, jargon, or vocabulary validation present.
- `.claude/skills/dev-build-astro/verification-gates.json` and section-content-purity test fixtures — existing wrong-register-in-prose gate precedent.
- `.claude/docs/reference-index.md` — grounding index rows for the above surfaces.

## Findings

- `prep/extract-unit-specs.md` states its purpose as producing complete deterministic specs "so unit writers don't re-interpret upstream artifacts"; forwarding USPs verbatim delegates internal-to-customer register translation to each writer non-deterministically — exactly the re-interpretation prep exists to remove.
- The local template carries `inputs.business.usps` and the national template carries `inputs.brand.usps` verbatim from business data. The ecommerce template's `brand` block carries only `name` — no `usps` field (see Doc/Code Tensions).
- `voice.vocabulary.avoid` is a prose-application rule (voice rule 4), not a deterministic gate, and is a max-10-word client-supplied list; it cannot be expected to enumerate the framework's own trade terms.
- Prep already has established HALT vocabulary and a non-halting warning channel (Step 6.5 DATA GAPS), so both hard-fail and flag-and-continue mechanisms have in-file precedent.
- The framework's deterministic gate precedent for wrong-register text in customer prose exists in `dev-build-astro` (section content purity, markdown-leak), so a jargon guard extends an established failure-class pattern rather than inventing a new one.

## Decision Framing

One fork remains open for the consultant debate; the operator locked the rest during the planning grill round.

1. **Gate placement (open — operator delegated to consultants):** prep-side output check, writer-side validation subroutine, `test-content-quality`, `dev-build-astro` verification gates, or a layered combination. Where does the deterministic rejection live so the failure is caught before deploy and attributed to the owning contract?

Operator-locked decisions (settled; consultants do not re-open):

2. **Blocklist shape and ownership:** framework-owned data file the guard reads; framework maintainers extend it without editing guard logic.
3. **Override mechanism:** terms declared in the project's existing `voice.vocabulary.use` exempt those exact terms from the framework blocklist; no new project-level field.
4. **Untranslatable-USP handling at prep:** non-halting flag via the existing Step 6.5 DATA GAPS channel; the USP is excluded from renderable fields and the run continues.
5. **Guard coverage:** body prose plus customer-visible SEO title and meta description.
6. **Ecommerce template divergence:** cover-if-present — the translation rule applies to any renderable USP field wherever it exists (local, national, core pages in any scope); no `usps` field is added to the ecommerce `brand` block.

## Detailed Checklist

### Workstream A: Prep audience-translation rule

- [ ] Add the audience-translation obligation to `prep/extract-unit-specs.md` Step 2/Step 3: USPs emitted into `inputs.business.usps` / `inputs.brand.usps` must be customer-visible benefit statements.
- [ ] Implement untranslatable-USP handling as a non-halting DATA GAPS entry (Step 6.5 channel): USP excluded from renderable fields, run continues, operator sees the gap before batch dispatch.
- [ ] Keep spec determinism: same inputs must still produce same specs.
- [ ] Apply the rule cover-if-present across templates: any renderable USP field in local, national, or core-page specs; do not add a `usps` field to the ecommerce `brand` block.

### Workstream B: Meta-jargon guard

- [ ] Decide gate placement per Decision Framing fork 1 (the only open fork).
- [ ] Author the framework-owned blocklist data file with the initial terms (SEO, AEO, E-E-A-T, CRO, SERP, conversion funnel, and similar); guard reads it at run time.
- [ ] Specify the stable failure code and failure message contents: term, deliverable, owning contract.
- [ ] Implement the override: exact terms present in the project's `voice.vocabulary.use` are exempt from the framework blocklist; no silent heuristics, no new project surface.
- [ ] Enforce coverage on body prose plus SEO title and meta description.
- [ ] Follow the section-content-purity gate pattern for structure, fixtures, and failure-code conventions.

### Workstream C: Layering and contracts

- [ ] Record the layering contract: framework blocklist beneath unchanged `voice.vocabulary.avoid`.
- [ ] Update owning contract docs (`write-content/kit/contracts.md` and/or gate-owner surfaces) to name the new guard and its failure code.

### Verification and regression

- [ ] A spec generated from method-jargon USPs carries customer-language key messages; internal phrasing never appears verbatim in a renderable spec field for a customer-facing page.
- [ ] A writer deliverable containing blocklisted meta-jargon in renderable prose fails deterministically with the specified message.
- [ ] Existing `voice.vocabulary.avoid` behavior is byte-for-byte unchanged for existing consumer projects.
- [ ] A declared override lets a legitimate-use project (SEO-services client) pass the guard for the declared term only.
- [ ] Existing prep HALT codes and the DATA GAPS scan behave unchanged for non-USP fields.

## Acceptance Criteria

- A unit spec generated from business data containing method-jargon USPs carries customer-language key messages (or explicitly flags untranslatable ones); the internal phrasing never appears verbatim in a renderable spec field for a customer-facing page.
- A writer deliverable containing blocklisted meta-jargon in renderable prose fails deterministically, with a failure message naming the term, the deliverable, and the owning contract.
- Existing consumer projects' `voice.vocabulary.avoid` behavior is unchanged.
- Legitimate uses survive via the declared override — a term listed in the project's `voice.vocabulary.use` (e.g., "SEO" for an SEO-services client) passes the guard for that exact term only; no silent heuristics.
- SEO title and meta description are covered by the guard alongside body prose; blocklisted jargon in either fails the same way.
- An untranslatable USP surfaces as a DATA GAPS warning and never enters a renderable spec field.

## Done Means

Internal methodology vocabulary can no longer travel from business-analysis USPs into deployed customer prose: prep restates it at the boundary, and a deterministic framework-owned guard rejects any leak that reaches writer output, while project brand-voice behavior and legitimate declared uses are preserved.

## Grounding Anchors

- `.claude/docs/reference-index.md` - grounding index rows consulted for write-content, test-content-quality, and dev-build-astro surfaces.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - live contract for USP transfer, spec templates, HALT and DATA GAPS precedents.
- `.claude/skills/write-content/kit/contracts.md` - voice contract and vocabulary.avoid application rule.
- `.claude/skills/test-content-quality/` - confirmed absence of any audience-register or vocabulary validation.
- `.claude/skills/dev-build-astro/verification-gates.json` - section-content-purity gate precedent (`SECTION_DISCLAIMER_IN_NARRATIVE`).

## Doc/Code Tensions

- Seed asserts verbatim USP transfer across "all three scope templates (local `inputs.business.usps`, national and ecommerce `inputs.brand.usps`)". Live surface diverges for ecommerce: the ecommerce template's `brand` block carries only `name`, with no `usps` field (`extract-unit-specs.md`, Ecommerce Scope Spec Template). The observed incident (About/homepage in an ecommerce build) flowed through core-page specs carrying `inputs.business.usps`. Resolved by operator lock during the grill round: cover-if-present; no `usps` field is added to the ecommerce template.
- Inherited seed tension re-confirmed: "write-content vocabulary validation" does not exist as a gate; `vocabulary.avoid` is a prose-application rule (`kit/contracts.md`, voice rule 4). The recommended meta-jargon guard is a new deterministic verification gate.
- `SECTION_DISCLAIMER_IN_NARRATIVE` precedent confirmed live in `dev-build-astro/verification-gates.json` and its test fixtures.
- `test-content-quality` absence claim confirmed: no matches for jargon/register/audience/vocabulary anywhere in the skill.
- The brief groups SEO title and meta description with renderable writer output, but live development extraction treats `meta-mapping.md` as the absolute authority for final `data.meta.title` and `data.meta.description`, overriding writer or composition values. Resolved for planning by treating the unit spec's `inputs.seo` values as the quality gate's prep-time snapshot of that upstream source; the plan does not claim writer markdown owns final metadata (`extract-unit-specs.md`, Step 2.5/Step 3; `dev-build-astro/subroutines/phases/content-extraction.md`, Step 2.7/Step 2 precedence).

## Addendum Log

- 2026-07-11: Issue imported from portable seed `issues/open/audience-language-boundary.md` via consult-issue portable seed import flow.
- 2026-07-11: Planning grill round 1 — operator locked blocklist shape (framework data file), override (via `voice.vocabulary.use`), untranslatable-USP handling (DATA GAPS flag), guard coverage (body + SEO meta), and ecommerce divergence (cover-if-present); gate placement delegated to consultants.
