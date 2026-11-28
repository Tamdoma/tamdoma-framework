# Seed decision #721

## Question

Tamdoma/tamdoma-framework#721: `## Operator decision (Ivan Juras, 2026-11-19)`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (2 edits, last 2026-11-19T00:47:28Z); permission admin; pull time 2026-11-19T01:05:22Z.

### Finding 2026-11-24 (A's, from the leaf review; slots/leaf-review-2-B.md D3)

Not blocking; the decision stands and is built as written. Fact: D4's custom-page sentence "A section whose brief asks for a line or link per child page gets framing copy only. Composition renders that list from the IA." Since the decision, place-pages #711 made `carry-wireframe-briefs.ts` write `section: child-links` rows into `inputs.internal_links`, and `arch-create-wireframe/libraries/section-patterns.md` `child-links` asks for one row per tagged link. D3's § 7 bullet places every `inputs.internal_links` entry in its `section`. Consequence if built alone: on a hub page the two rules disagree. Handling: writers-write-full-unique-pages, blocked by the leaf that lands D4, already carries the accepted #711 carve-out and extends it to this sentence; the window is the time between the two merges. Recorded in both leaf designs' Held disagreements and CHART.md `## Autopilot`. A colleague's decision holds until the operator next opens the door.

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

A page writer has exactly one fixed part: the hero, which holds the H1 (`inputs.seo.h1` word for word), the tagline (display line or hook), the value proposition and the CTA line. Every other section, up to the footer, is decided by the wireframing process and arrives as `inputs.sections` plus `sections.<id>.brief` and `inputs.page_brief`. The header and footer stay with the site layout (dev-build-astro BaseLayout) and are never writer sections.

Decided design. It was consulted with Fable 5.2 (high) and Gemini 4 Neon (high), and its local patch was reviewed by two Sonnet agents:

D1. State the section rule once, in `libraries/writer-brief.md` § 4. That file is already injected into every write-batch worker and targeted repair. The decision adds no new file, no injector change and no new check. The text applied locally:

> Write one section per `inputs.sections` id, in that order, and no other section. Open each with `<!-- section: {id} -->` on its own line, with the id exactly as the spec writes it. Each section does what its `sections.<id>.brief` says: it covers every `required_topics` entry, resolves what `resolution_brief` names, follows `heading_directive` when present, and stays within `word_ceiling` words when that is a number. Write nothing on `inputs.page_brief.prohibited_topics` and no section named in `prohibited_sections`. A unit's page-type rules add constraints. They never add, drop, rename or reorder a section.
>
> The first section is the hero (`hero` or `hero-*`). It is the only section with a fixed form: the H1, which is `inputs.seo.h1` word for word, then the hook (the display line), the value proposition and the CTA line (the button label), as `kit/contracts.md` § Render-Ready Field Contract defines them. The hero brief decides what those lines say. A `hero-minimal` hero holds the H1 and only what its brief asks for, such as a date or a phone number.
>
> A spec that arrives with `status: failed` is failed: log `unit_id: <reason>` and write nothing.

D2. Move the area-facts rule to writer-brief § 5, once. Today it has four copies: `service-page.md:254`, `location-page.md:184`, `core-homepage.md:136` and `core-contact.md:139`. Keep the input line `location-page.md:118` (`inputs.area_facts`), because `hooks/tests/research-route.test.ts:75-78` asserts it.

D3. Writer-brief § 7 bullets become "Section markers, the single H1 and the hero lines, per § 4" and "Real links only: place every `inputs.internal_links` entry, in the section its `section` names when it names one, linking to `href` when present, else `to_route`. Contact links (`tel:`, `mailto:`) come from the records."

D4. In each of the 17 unit files, the hero, section and link steps become one step:

> ### Step N: Write the Page
>
> Write the hero and every other section per `libraries/writer-brief.md` § 4, from `inputs.sections` and the section briefs, placing `inputs.internal_links` per § 7. This file adds no section and no heading.

Under that step, keep only the real page-type constraints:
- legal: verbatim `legal_source` and the `privacy_context` rules. Add a Step 2 that puts the H1 in the hero and the legal text in the remaining spec sections. A section brief's topics win over the Step 2b topic list, and `inputs.privacy_context` is the record a brief names.
- core-contact: "Phone numbers, email, addresses and hours are copied as written from `inputs.offices` and `inputs.conversion`." List both in Input.
- custom-page: keep the child-page rule, plus "A section whose brief asks for a line or link per child page gets framing copy only. Composition renders that list from the IA."
- product-page: the purchase-fact rule (`:248`) and the variant canonical rule (`:313-316`).
- commerce-functional: cover the `inputs.page_function` items from `kit/contracts.md` § Commerce Functional Pages inside the spec's sections.

Delete:
- the fixed section lists and heading templates
- the shape hints, topic prompts and minimum counts (links, metrics, picks)
- the repeated "Render-ready interpolation rule" and "Display-line mapping" paragraphs (`contracts.md:285-303` already states them)
- the developer-guidance blocks in page bodies (`product-page.md:266-278,319-329`, `category-page.md:218-242`)
- the `kit/templates.md` skeleton input lines

In Validation, keep "H1 equals `inputs.seo.h1` verbatim" and "One section per `inputs.sections` id, in order".

D5. Delete `kit/quickref.md:78-144`. In `kit/templates.md`, delete lines 7-192 and 356-724, which hold the fixed per-type skeletons, and keep the Reusable Blocks.

D6. `SKILL.md:391-393`: change "skeletons" to "structure examples", and "Required sections per page type" to "One section per `inputs.sections` id, in spec order".

D7. Required inputs. The per-unit required lists and "Required fields check" blocks should require only:
- the common fields (`seo.title`, `seo.h1`, `business.name`, `voice`, `sections`, `sections.<id>.brief`, `page_brief`, `internal_links`)
- each type's display-label or constraint field (`primary_service`, `primary_location`, `page_title` + `has_child_pages`, `business_address` + `contact_email` + `effective_date`, `product_name` + `purchase_facts`, and so on)

Fields that fed only the removed fixed sections become used-when-present: `business.usps`, `team.people`, `location_details.services`, `features`, `pricing_tiers` and similar. Otherwise a unit fails for a fact no section asks for. Today `service-page.md:140-153` omits `seo.h1` and `page_brief`.

### Gaps found in review, part of the same fix
- G1. `test-verify/scripts/check-writing-pages.ts:276` tests the H1 only when a marker is literally `hero`. 15 of 131 live pages start with `hero-centered` or `hero-minimal` and get no H1 check. Nothing compares the H1 with `inputs.seo.h1`. Match `^hero(-|$)` and compare.
- G2. `kit/contracts.md:322-359` ("Required Sections (All Pages)", "Section Markers") still shows `service-intro` and `faq` as the page shape, and `:374` points batch workers to `kit/templates.md`, which they cannot read.
- G3. `kit/contracts.md` legal required-inputs and "Legal Pages" structural requirements do not list `seo.h1` or `sections`.

### Rejected
- Pasting `custom-page.md` Step 4 into all 17 files: that makes 17 copies of one rule, which is how they drifted, and the pasted example hard-codes `<!-- section: hero -->`.
- A new shared kit file or subroutine plus a `context-build.ts` change: writer-brief is already injected everywhere.
- Collapsing the 17 unit files into one: it touches `batch.units`, `context_loading`, variants, the catalog and tests, with no behaviour gain.
- A test or lint that scans unit files for "Write X Section" steps: once the steps are gone it tests wording only, and `check-writing-pages.ts` already catches missing, unknown and out-of-order sections.

Done when: a rendered write-batch worker for a service, location, legal and contact unit holds no fixed section list, no hard-coded section id and no minimum link count. A page written from `bed-bugs.yaml` carries all 18 spec sections in order and passes `check-writing-pages.ts`. A `hero-minimal` legal page has an H1 and the date, with no hook or CTA.

seed decision from Tamdoma/tamdoma-framework#721, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Correction 2026-11-19 (A's, under the operator's late message "if you find holes in my decisions, you can fight it and come up with better solutions")

The text above stays as taken. The corrections A made, with their facts and consequences, are in forks/writer-spec-lock-findings.md Taken points 1-3 (core-contact field names, `word_ceiling` never a cap, "as far as § 5 allows"). Everything else in the decision binds as written.
