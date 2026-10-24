# Hub sections

## Question

Q1. Where does a `custom-page` unit get its section list and display title when the site's wireframes have no CUSTOM hub wireframe (local and national wireframe tables cover CUSTOM only for about, contact, pricing; ecommerce has `shop-hub.md`)?

### Carries

- Lock [hub-unit](hub-unit.md) `## Taken`: 1a custom-page unit, 2a UNMAPPED_IA_PAGE halt, 3a mapping script plus one happy recapture.
- B rebuttal R5 (`../slots/hub-unit-rebuttal-B.md`): wireframes stay the structural authority; keep the existing `MISSING_INPUT: wireframes_path` refusal.

## Findings

- `extract-unit-specs.md` `### Step 2.6`: sections come from wireframe files keyed by frontmatter `template-type`; halts only when `wireframes_path` is absent (A).
- `arch-create-wireframe/kit/contracts.md` `## Template-to-Wireframe Mapping`: homepage excluded ("layout emerges from content and design direction"); local/national CUSTOM rows only about, contact, pricing; ecommerce `CUSTOM (shop hub)` → `shop-hub.md` (A).
- `units/core-homepage.md`: `inputs.sections` is null and the unit uses a hardcoded structure (A).
- IA line format carries a display name: `Page Name | /url/ | TYPE | pageType | "keyword"` (`architecture-template-*.md`) (A).

Merged notes: [slots/hub-sections-merged.md](../slots/hub-sections-merged.md); B rebuttal: [slots/hub-sections-rebuttal-B.md](../slots/hub-sections-rebuttal-B.md).

## Taken

A's pick under autopilot, 2026-10-19, not operator words: `1a`.

- Structural ownership change, locked explicitly (B rebuttal 1): for pages mapped to `custom-page`, prep emits `inputs.sections: null` as for `core-homepage`, and the custom-page unit owns a fixed editorial outline: hero (H1 = `inputs.page_title`), intro framing, sourced body, CTA, plus an overview framing section (headline and intro copy only) emitted only when the IA tree shows child pages under the page's route; child entities always come from composition `dataSource` (B rebuttal 2 adopted). No arch-create-wireframe change; CUSTOM wireframes (about, contact, pricing, shop-hub) are not read for custom-page units.
- Title: prep emits the IA Page Name column verbatim as `inputs.page_title`, tree and emoji syntax stripped; never the slug or SEO title; a missing name uses the existing render-ready refusal (A,B).
- Proof addition to hub-unit 3a: the single happy recapture adds two CUSTOM rows to the fixture IA, one hub with a child page and one childless page whose Page Name, SEO title and route differ; the recorded artifacts show H1 = Page Name for both, the overview framing section only on the hub, and no enumerated child entities in writer output.
- Reason: homepage precedent, CUSTOM compositions are bespoke from content, avoids the existing TYPE-key collision among CUSTOM wireframes, one skill changed, no wireframe migration for in-flight projects, one paid capture.
- Rejected: 1b per-hub wireframes with route binding (second skill, migration, second paid capture).
- Standing dissent (B): prefers 1b; the homepage exclusion is explicit, not a general CUSTOM rule, and `/shop/` copy now ignores supplied `shop-hub.md` sections.
