# Seeded Framework Issue

## User Intent Snapshot

Operator report: internal strategy jargon leaks unfiltered from business-analysis USPs into customer-facing website copy. An end client reviewing a live consumer site flagged the About page sentence "The web experience is built transparent and SEO/AEO-first." The operator asked for the defect to be reported as a portable framework issue: no audience-translation step exists in unit-spec generation, and no framework-owned meta-jargon guard exists on writer output.

## Observed Symptom

- A business-analysis deliverable recorded a USP in internal competitive-positioning language: "SEO/AEO-first, transparent web" (framed explicitly against competitors — internal "wedge" language).
- The `write-content` prep subroutine `prep/extract-unit-specs` copied that USP verbatim into `inputs.business.usps` of the About and homepage unit specs.
- The About unit writer rendered the USP into customer-facing prose nearly verbatim: "The web experience is built transparent and SEO/AEO-first."
- The homepage unit writer, given the **identical** USP in its spec, translated it into customer language (visible incl./excl. VAT prices, live stock status) with no jargon. Same contract input, divergent handling — the outcome is writer's-choice.
- The sentence survived content QA, content extraction, and every development verification gate, deployed to the live site, and was first detected by the end client.

## Expected Behavior

Customer-facing prose contains only customer-audience language. Internal positioning vocabulary — which is largely the framework's own methodology vocabulary (SEO, AEO, E-E-A-T, CRO, SERP, conversion funnel) — either never reaches unit writers as renderable key-message material, or is deterministically rejected before the writer deliverable is accepted.

## Violated Framework Intent

- `prep/extract-unit-specs` states its purpose: unit specs are complete and deterministic "so unit writers don't re-interpret upstream artifacts." Prep is the designated interpretation boundary between business analysis and writing. Forwarding USPs verbatim delegates the internal-to-customer register translation to each unit writer — exactly the per-writer re-interpretation prep exists to remove — and the translation happens non-deterministically.
- The framework's validation philosophy is deterministic verification gates for known content failure classes (existing precedent: the section content purity gate that HALTs on disclaimer-text-in-narrative, `SECTION_DISCLAIMER_IN_NARRATIVE`, and the markdown-leak gate on built output). Audience-register purity is a known failure class with zero gate coverage at any pipeline stage.

## Why This Is Framework-Owned

- The framework injects the hazard: business-analysis outputs are authored in the framework's own SEO/AEO methodology vocabulary. That is correct for internal deliverables — but the framework then pipes those deliverables into writer briefs without a register boundary.
- The only existing defense is `voice.vocabulary.avoid` — a max-10-word, per-project, client-supplied brand-voice list (write-content kit contract, voice application rule 4). No consumer's brand-voice list can be expected to enumerate the framework's internal trade terms; the defense is misassigned to the consumer.
- The fix lives entirely in framework surfaces (a prep-subroutine rule plus a deterministic vocabulary guard). No consumer-app internals are required to implement or verify it.

## Broken Systemic Contract

The smallest broken contract: `write-content/subroutines/prep/extract-unit-specs.md` Step 2 ("extract... USPs") plus the Step 3 spec templates transfer business-analysis USPs into writer briefs **verbatim, with no audience-translation obligation**, across all three scope templates (local `inputs.business.usps`, national and ecommerce `inputs.brand.usps`). Simultaneously, `write-content/kit/contracts.md` makes project brand voice the only vocabulary filter on writer prose. The combined effect: internal-audience language is contractually delivered to writers as key-message input for customer-facing pages, and no deterministic check exists on the output side.

## Scope Of The Framework Problem

- Affects every scope's unit-spec template, and therefore every consumer project that runs `write-content` from business-analysis inputs.
- The failure is probabilistic per unit writer (observed: one writer translated, one echoed, from identical input), so it ships intermittently and silently — the worst trust profile, since the typical first detector is the end client on a live site.
- The leak class is broader than the observed phrase: any internal-analysis register forwarded as renderable input (competitor wedges, strategy bets, channel plans) can surface in customer prose through the same unguarded path.

## Recommended Direction

1. **Audience-translation rule at prep.** In `prep/extract-unit-specs`, require USPs to be restated as customer-visible benefit statements when emitted into unit specs; internal positioning/methodology vocabulary must not pass through verbatim. Prep is already the single-read interpretation point, so this adds no new pipeline stage.
2. **Framework-owned meta-jargon guard on writer output.** A small fixed blocklist (SEO, AEO, E-E-A-T, CRO, SERP, conversion funnel, and similar) enforced deterministically on renderable writer prose with a stable failure code — following the existing section-content-purity gate pattern, which already establishes "wrong-register text in customer prose" as a gated failure class.
3. **Layering, not replacement.** `voice.vocabulary.avoid` stays as the project-brand layer on top of the framework blocklist.

Gate placement (prep-side, writer-side validation subroutine, `test-content-quality`, or a combination) is a consult-issue decision; this report stops before that planning.

## Acceptance Criteria

- A unit spec generated from business data containing method-jargon USPs carries customer-language key messages (or explicitly flags untranslatable ones); the internal phrasing never appears verbatim in a renderable spec field for a customer-facing page.
- A writer deliverable containing blocklisted meta-jargon in renderable prose fails deterministically, with a failure message naming the term, the deliverable, and the owning contract.
- Existing consumer projects' `voice.vocabulary.avoid` behavior is unchanged.
- Legitimate uses survive: a client whose actual business is SEO services must be able to say "SEO" in customer prose — the guard needs an explicit, declared override mechanism (design at consult time), not silent heuristics.

## Constraints And Exclusions

- App-local cleanup in the reporting consumer project (the already-corrected live copy; stale upstream writing deliverables) is excluded from this issue's scope.
- No general tone/quality rewrite of `write-content`; the issue is the audience-register boundary only.
- No vocabulary changes to business-analysis skills — internal deliverables should keep speaking in SEO/AEO terms; the boundary belongs at prep and writer output, not at analysis.

## Sanitized Evidence Summary

- During an e-commerce consumer build, a business-analysis USP written as internal competitive positioning ("SEO/AEO-first, transparent web") was copied verbatim by `prep/extract-unit-specs` into `inputs.business.usps` of the About and homepage unit specs.
- The About writer rendered it into live customer prose; the homepage writer translated the identical input into customer benefits. Same contract, divergent outcomes — demonstrating the missing determinism, not a one-off writer error.
- The sentence passed content QA, extraction, and all development verification gates, deployed, and was first flagged by the end client during live-site review.

## Framework Context Anchors

### Skills

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — verbatim USP transfer (Step 2, Step 3 templates for all three scopes); stated purpose "unit writers don't re-interpret upstream artifacts"
- `.claude/skills/write-content/kit/contracts.md` — voice contract; `vocabulary.avoid` max 10 project-supplied words; voice application rule 4 as the only vocabulary filter
- `.claude/skills/test-content-quality/` — inspected: no audience-register or jargon validation exists
- `.claude/skills/dev-build-astro/` — section content purity gate (`SECTION_DISCLAIMER_IN_NARRATIVE`) and markdown-leak gate, cited via the reference index as the existing wrong-register-in-prose gate precedent

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`

### Workflow

- `.claude/workflow/orchestrator.md` — activation presence check only

### Principles

- None consulted.

### Root Artifacts

- None.

## Doc/Code Tensions

- The reporting operator's phrase "write-content vocabulary validation" resolved against live surfaces to: there is **no validation gate** — vocabulary avoidance is a prose-application rule (`kit/contracts.md`, voice rule 4), not a deterministic verification gate. Resolved term recorded: the recommended meta-jargon guard would be a **new** deterministic verification gate, not a modification of an existing one.
- Otherwise: none observed.
