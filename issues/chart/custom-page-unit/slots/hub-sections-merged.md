# Hub sections, merged notes (A, B), 2026-10-19

Sources: A in `../forks/hub-sections.md` `## Findings`; B in [hub-sections-B.md](hub-sections-B.md).

## Q1 Sections and title

- Title: prep emits the IA Page Name column verbatim as `inputs.page_title`, tree/emoji syntax stripped; never the slug or SEO title; missing name uses the existing render-ready refusal (A,B).
- 1a fixed custom-page structure, homepage precedent (A): `inputs.sections` null as for `core-homepage`; the unit's own outline is editorial only (hero with H1 = page_title, intro framing, sourced body, CTA), with no child-listing section because canonical listings stay in composition `dataSource`, so a landing page without children stays valid. No wireframe change. Reason: compositions for CUSTOM pages are bespoke and "layout emerges from content" (`arch-create-wireframe/kit/contracts.md`); Step 2.6 keys sections by `template-type`, and about, contact, pricing and shop-hub wireframes already share `CUSTOM`, so a TYPE-keyed lookup cannot pick one page's file; null sections avoid that collision. Cost: every hub shares one editorial outline; the ecommerce `shop-hub.md` sections are not used for `/shop/` copy.
- 1b wireframe producer covers each unclaimed CUSTOM page, manifest rows gain an exact `route`, prep joins by route, halt on missing or ambiguous binding (B). Reason: one structural authority; distinct hubs get distinct sections. Cost: second skill changed (arch-create-wireframe), existing projects must regenerate wireframes, an extra fresh wireframe-producer capture under a grant, and an ownership question (same leaf or prerequisite, B Q2).
- Rejected by both: TYPE-only lookup or guessing a file from a route basename (A,B); slug or SEO title as H1 (A,B).
- A rejects 1b: adds a producer change, a migration for in-flight projects and a second paid capture to fix a gap the homepage precedent already handles. B rejects 1a-like options (B O1, O2): writer choosing sections makes a second structural authority; one universal outline may not fit a gallery or landing page.

## Evidence

- better-than-training, `extract-unit-specs.md` `### Step 2.6`: `sections_by_type[template_type]` (A,B).
- better-than-training, `arch-create-wireframe/kit/contracts.md` `## Template-to-Wireframe Mapping`: homepage excluded, CUSTOM covered only for about, contact, pricing, shop hub (A,B); `Section Source Sidecar Contract` allows several rows per template type (B).
- better-than-training, `write-content/subroutines/units/core-homepage.md`: `inputs.sections` null with hardcoded structure (A).

## Pitfalls

- Writer invents listings or service claims: no child-listing section, sourced facts only (A); page-specific upstream sections with traceability (B).
- TYPE-key collision across CUSTOM wireframes: null sections (A) or route join (B).
- H1 from slug or SEO: page_title field, checked in the recapture where Page Name, SEO title and route differ (A,B).
