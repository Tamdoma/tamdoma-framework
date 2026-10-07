# role-fields: final shape after operator answer (Round 14)

## Operator 2026-10-06 verbatim
"1 - I like the eyebrows on service pages, because we can make h1 titles small and make them eyebrows. Then the main headline can be something persuasive, and it can be something like h2 or something. That's my point. What I don't like is those eyebrows everywhere, because that screams AI designed this | 2a | 3a |"

## Research (read 2026-10-06)
- WHATWG HTML 4.3.7 hgroup: "The element may be used to group an h1–h6 element with one or more p elements containing content representing a subheading, alternative title, or tagline." So a persuasive line next to the H1 is a `p`, styled large, not an H2 (an H2 would start a new section in the outline).
- HEAD conflicts the answer must settle:
  - impeccable craft-floor.md:34 bans every eyebrow ("no brief earns it back").
  - write-content/kit/contracts.md:254-256: hero H1 is the bare canonical entity (service-page -> inputs.primary_service). This fits a small keyword H1 shown as the eyebrow.
  - Writer prep emits section eyebrows for client-gallery and service-area-grid framing (extract-unit-specs.md:200-226, templates.md:310-357), and the service-area-grid validator requires a framing eyebrow (composition-validator.md:233). These are the "eyebrows everywhere".
  - §G and hero required_fields demand an eyebrow on every listed page type (dev-build-astro kit/contracts.md:336-346, section-shape-contract.ts:126).

## Proposed shape
1. Hero pattern for service pages (operator):
   - The H1 is the bare keyword title (existing canonical source), rendered small in the eyebrow position.
   - The big visual headline is a persuasive line, a `p` styled as display text inside the hero heading group (hgroup), not an H2.
   - The writer owns both per page: H1 from the canonical source, persuasive headline as new writer copy. Composition props never hold them (they vary per page).
   - Component prop naming follows the approved component. The binding records which prop renders the H1 and which renders the persuasive line.
2. Eyebrow restraint (operator): no decorative section labels. Eyebrow-style labels appear only as the service hero's small H1. craft-floor.md:34 is amended to that single exception. Writer prep stops emitting section eyebrows for client-gallery and service-area-grid framing, and the service-area-grid framing no longer requires an eyebrow (composition-validator.md:233, canonical_section_props). Under the lens, extra eyebrows found in a design are an agent design finding, not a HALT.
3. Required fields (Round 14 1a kept): what the approved design shows is required, learned from the design before output. For service heroes built on this pattern: H1 (small) and persuasive headline required. §G table and role-wide eyebrow requirement replaced as in the merged round.
4. Q2 2a and Q3 3a as recommended (owner-sourced values, family literals for shared buttons, route bug to workflow-point-repairs).

## Open point for operator
Other detail pages with a keyword H1 (location, industry, solution): same small-H1 + persuasive headline pattern, or service pages only?

## Ask B
Check this shape once. Disagreements with evidence only: (a) the hgroup/p reading and any accessibility or SEO trap in a visually small H1, (b) every HEAD surface that must change for the restraint rule, missing ones, (c) whether the writer prep and unit-spec changes conflict with closed leaves, (d) anything that makes the open point not a real choice.

## B check applied (slots/role-fields-final-check-B.md F1-F7)
- F1: the full decorative-label ban was A's reading, not the operator's words. Restraint becomes an operator choice (Round 14b Q2), and page scope of the small-H1 pattern stays open (Q1).
- F2: hgroup is allowed, not mandatory. Font size never decides heading tags. A real subsection heading may be H2. No exact-wrapper HALT. The approved component must actually render the canonical title as H1.
- F3: functional checks on the small H1: real heading semantics, 4.5:1 contrast for small text, usable at 200% zoom (WCAG 1.4.3, 1.4.4). Google may pick the large persuasive line as the search title (title-link docs), so the H1 and persuasive line must be about the same page.
- F4: surfaces added: canonical-sections client-gallery.md:18-29,75 and service-area-grid.md:19-26,75,92, docs/canonical-data-sources.md:52-54, verify-canonical-section-coherence-fixtures.js:72-101, section-shape-contract.ts:119,125-129 and .md:53-55,65, section-contract.js:134-142, finalize coverage.md:70-78, hooks/tests/scan-section-shape-alignment.test.ts:101-105, block-map generator and block-map.json:363-375. A prop named eyebrow stays legal (it may render the H1).
- F5: finish-reviewer.md:30 and documenter.md:27 repeat the ban and change with craft-floor. routing.md:23 detector hits are interpreted against approved use (detect.mjs absent at HEAD, unverified).
- F6: H1 purity gate (section-contract.js:175,182-193,221-230, docs/validation.md:59) checks the bound H1's value, not prop names.
- F7: revises closed hero-subheadline design.md:14-16 (props override everything) for the two writer-owned hero values. Props never replace a missing writer line. page-composition.md:124-125 heading split keeps the approved treatment but takes words per page. Persuasive line source is a question (Round 14b Q3), with the existing writer hero (service-page.md:184-198: H1, emotional hook, value proposition, CTA line) as the base. Existing approved designs need a recorded decision (Round 14b Q4).
