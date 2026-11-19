# Intake: writer-follows-spec

## Scope

Destination: every page type the framework plans gets a writer, each writer writes exactly the spec wireframe sections with only the hero fixed, and the reviews a business record assigns to a page reach that page. Proposed grouping (A, autopilot): one epic in framework, one issue per report.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#718
- GitHub: Tamdoma/tamdoma-framework#720
- GitHub: Tamdoma/tamdoma-framework#721
- Operator: door message 2026-11-19 (chart-issues arguments), mid-turn message 2026-11-19, late message 2026-11-19T01:23:02Z

## Source: Tamdoma/tamdoma-framework#718

# write-content prep halts with UNMAPPED_IA_PAGE on SECONDARY pages other than /privacy and /terms (/thank-you, /form-error)

Source: Tamdoma/tamdoma-framework#718
URL: https://github.com/Tamdoma/tamdoma-framework/issues/718

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19): settled, not open for redesign

Reached after consulting Fable 5.2 (high) and Gemini 4 Neon (high) with web research. Every page type the framework plans must have a writer, in every scope. Status pages (form confirmation, form error, 404, unsubscribe) get minimal copy from one standard.

Implement exactly this (two edits):
1. `write-content/scripts/map-unit-types.ts:66`: the CUSTOM rule becomes `types: ['CUSTOM', 'SECONDARY']`, scope All. At `:70` drop the manual `'SECONDARY'` from `PAGE_TYPES`. URL rules (`:45-51`) still bind `/privacy`, `/terms`, `/contact` and `/about` first. Every other SECONDARY row then maps to `custom-page` in every scope with no URL list, including careers (`arch-create-ia/kit/contracts.md:32`) and returns or shipping (`contracts.md:46`), which also fail today.
2. `write-content/subroutines/units/custom-page.md` Step 4 (about `:159-181`): add one "Status pages" block, applied when the section briefs ask the page to report an outcome:
   - All status pages: 40-80 words, no hook, no sales copy. The title tag and H1 state the outcome, because a form redirect loads a new page. `noindex` stays with the SEO plan.
   - Confirmation (e.g. `/thank-you`): H1 says the request arrived. What happens next and when, with a time only from a record (Buffalo Exterminators: `goals/conversion.md` "We'll call you within 15 minutes"). Phone number for an urgent need. One link onward.
   - Error (e.g. `/form-error`): H1 says the form did not send and the request did not reach the business. No blame, no codes. A link back to the form to retry. The phone number as the sure route.
   - Other (404, unsubscribe): what happened and one way forward.

No new unit subroutine, unit type or spec field. `custom-page` already writes from section briefs, already writes this site's no-keyword hub pages, and the IA contract already sends 404 pages there (`contracts.md:248`).

Research behind the standard: GOV.UK confirmation pages and problem-with-the-service pages (design-system.service.gov.uk), Scottish Government form submission results page (designsystem.gov.scot, 2024-02), Baymard order confirmation (2023-11), NN/g error message guidelines (2023-05), WCAG 2.2 SC 3.3.1, 3.3.3 and 3.3.7, Google Search Central block-indexing (noindex works only when robots.txt does not block the page), Formspark `_error` redirect docs. No sound 2024-2026 conversion study was found.

Rejected (do not reopen): a new `units/utility-page.md` (about 8 files to register for 60-word pages), a URL whitelist or `page_function` enum (breaks on every new status route), retyping the pages to CUSTOM (asks design for a bespoke layout), mapping SECONDARY to `legal-page`.

Done test: `map-unit-types.ts <ia> LOCAL` maps `/thank-you` and `/form-error` to `custom-page`. `/privacy` and `/terms` still map to `legal-page`. A NATIONAL plan with `/careers` and an ECOMMERCE plan with `/returns` map with no `UNMAPPED_IA_PAGE`.

## Observation

write-content prep (`prep/extract-unit-specs.md` Step 4) halted with `UNMAPPED_IA_PAGE` on `/thank-you` and `/form-error`: `map-unit-types.ts <ia> LOCAL` exits 1. Both are TYPE SECONDARY, `page_role: utility`, noindex Formspark redirect pages planned in the IA. No unit specs, links map or manifest were written.

## Location

`write-content` prep, `scripts/map-unit-types.ts` (URL_RULES `:45-51`, TYPE_RULES `:54-67`, PAGE_TYPES `:70`).

## Reproduction

Plan any SECONDARY page whose route is not `/privacy` or `/terms` (here `/thank-you`, `/form-error`), then run write-content prep or `bun map-unit-types.ts <ia_path> LOCAL`. Always fails. Seen in Buffalo Exterminators on 2026-11-19, log `logs/writing/write-content/2026-11-19-buffalo-content-writing-prep.md`.

## Expected behavior

Every SECONDARY page maps to a writer, and status pages get minimal, standard copy.

## Urgency

Blocks write-content prep for every site that plans a form confirmation, form error, 404 or other utility page. No workaround inside the framework short of dropping the pages from the IA.

## Suspected cause

Agent view, supported by the files read: SECONDARY is listed in `PAGE_TYPES` (`:70`) but has no TYPE rule. Only the URL rules give SECONDARY routes a writer, so they work as a whitelist of `/privacy` and `/terms`. No unit subroutine holds a standard for status pages.

Files read: `write-content/scripts/map-unit-types.ts`, `write-content/subroutines/units/{custom-page,legal-page,core-contact,commerce-functional}.md`, `write-content/subroutines/prep/extract-unit-specs.md`, `arch-create-ia/kit/contracts.md`. Installed copies under `.claude/skills` at release 33ddfafc, not the upstream source.

Not inspected: how prep fills `inputs.seo.keywords` for a no-keyword SECONDARY page (`custom-page.md:133` requires it). This project's no-keyword hub pages take the same path, but prep has not yet run on any of them.

Related reports: Tamdoma/tamdoma-framework#703 (commercial pages failed the same mapper with INDUSTRY; that half is decided there). Searched "UNMAPPED_IA_PAGE" and "thank-you SECONDARY", state all, limit 10: none covering.

## Source: Tamdoma/tamdoma-framework#720

# write-content prep never reads customers/google-reviews-by-page.md, so per-page assigned reviews never reach the writers

Source: Tamdoma/tamdoma-framework#720
URL: https://github.com/Tamdoma/tamdoma-framework/issues/720

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

The reviews `customers/google-reviews-by-page.md` assigns to a page appear on that page.

## Observation

The business record `customers/google-reviews-by-page.md` assigns real Google reviews to pages (6-12 per location page from the serving office, 3-6 per pest-by-town page, none repeated). write-content prep never reads it: 0 of 131 Buffalo Exterminators unit specs (2026-11-19) reference it, and nothing in `write-content` or `write-batch` names it. Writers get only `brand/voice.md` and `voc/research.md`, which mixes client, competitor and market quotes. Testimonial section briefs say only "sourced reviews".

## Location

`write-content` prep (`subroutines/prep/extract-unit-specs.md`, manifest `source_paths`). `write-content/SKILL.md:318` lists data categories `customers/testimonials` only. `_shared/business-data-discovery.md:32` lists only `customers/testimonials.md`.

## Reproduction

Add `customers/google-reviews-by-page.md` (created 2026-11-11 by admin-add-business-records, log `logs/administration/admin-add-business-records/2026-11-11-reviews-and-pest-evidence.md`), run prep, grep the specs and manifest for it.

## Expected behavior

See the operator decision above.

## Urgency

Medium: testimonial sections on every place and service page lose the operator's per-page review assignment, and writers may quote competitor or market quotes as if they were the client's. Workaround: none inside prep.

## Suspected cause

Agent view: the business-data discovery list and the write-content data categories know only `customers/testimonials.md`, so a per-page review assignment record has no path into unit specs. Installed copy at release 33ddfafc.

Related reports: none found. Searched "google-reviews-by-page" and "reviews assigned page", state all, limit 8.

## Source: Tamdoma/tamdoma-framework#721

# write-content unit writers hard-code their own section lists instead of writing the spec's wireframe sections; only the hero should be fixed

Source: Tamdoma/tamdoma-framework#721
URL: https://github.com/Tamdoma/tamdoma-framework/issues/721

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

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

## Observation

15 of 17 write-content unit writers hard-code their own section list as "Step N: Write X Section" steps, while prep hands every unit the wireframe's sections. The writer gets two lists that disagree.

- `subroutines/units/service-page.md:171-257`: hero, service intro, process, benefits, FAQ, plus "Minimum 2 internal links".
- `location-page.md:150-220`: hero, location intro, services available, local trust, plus "Minimum 3 internal links".
- The same pattern in `core-about`, `core-contact`, `core-pricing`, `solution-page`, `industry-page`, `resource-page`, `case-study-page`, `product-page`, `category-page`, `buying-guide`, `comparison-page` and `commerce-functional`. `legal-page.md` names no section marker at all.
- `kit/quickref.md:78-144` ("Unit Templates") holds a second copy of the service and location lists, and it is injected into every write-batch worker (`_shared/scripts/context-build.ts:250-253`).
- Only `custom-page.md` (Step 4) and `core-homepage.md` (Step 2) write from `inputs.sections`. History: f84bcd4d3 (2026-11-17, "carry wireframe briefs, sections, H1 and lock links into write-content unit specs") updated only those two files. `service-page.md` last changed 2026-10-09.
- The rules already say the right thing: `libraries/writer-brief.md:38` ("One `<!-- section: id -->` marker per spec section, in spec order") and `kit/contracts.md:259`.

Live impact, Buffalo Exterminators prep (2026-11-19, 131 specs): 96 service-page and 27 location-page specs carry 14-18 wireframe sections each (for example `bed-bugs.yaml`, `alden.yaml`), but their writers say 4-5 fixed ones. `test-verify/scripts/check-writing-pages.ts` (`section-missing`) would catch this only after all 131 pages are written.

## Location

`.claude/skills/write-content/subroutines/units/*.md`, `kit/quickref.md`, `kit/templates.md`, `libraries/writer-brief.md`, `SKILL.md:391-393`.

## Reproduction

Run write-content prep on any local site with wireframes, render a write-batch worker (`bun .claude/skills/_shared/scripts/inject-context.ts write-batch <handoff>`), and compare the service-page steps with the spec's `inputs.sections`.

## Expected behavior

See the operator decision above.

## Urgency

High. Every local site's service and location pages are written to the wrong outline, and the error surfaces only at verify, after every batch has run. The workaround is a local patch: the six unit files used locally (service-page, location-page, custom-page, core-homepage, core-contact, legal-page), writer-brief § 4/5/7, the quickref deletion and the SKILL.md lines, applied in Tamdoma/buffalo-exterminators on 2026-11-19. After that patch, the hook tests touching these files pass (`bun test` 128 pass, 0 fail across research-route, website-writer-context, custom-page-registration, check-writing-pages and inject-context; a wider set of 18 files gave 734 pass), and `bun run hooks:typecheck` exits 0. The local edit stops the next `framework:update` until this lands.

## Suspected cause

Agent view, supported by the commit history: f84bcd4d3 moved the wireframe sections, briefs and H1 into unit specs, but updated only the two writers that already wrote from `inputs.sections`. The per-type fixed steps in the other 15 files and the quickref templates were never retired. No check compares writer instructions with spec sections before pages are written. Installed copy at release 33ddfafc, not the upstream source.

Risk to note: writing all sections makes a service page about 16-18 sections long. Buffalo batches 5-14 hold 8 service units each, 128-144 sections and up to about 14,600 summed `word_ceiling` words in one worker (`write-content/SKILL.md:181`, `write-batch/SKILL.md:67`). This is not measured yet.

Related reports: #617 (closed: ecommerce pages have no `hero` section, a hero-id assumption), #711 (parent pages linking their children, related to the custom-page child-list rule), #187 (closed: service copy quality). Searched "unit writers fixed sections" and "service-page.md sections", state all, limit 8: none covering.

## Source: operator door message 2026-11-19

Door start message (2026-11-19, A's terminal t1xr, chart-issues arguments), verbatim:

I just pulled another series of issues. You will use 3 consultants: Slot B will be Claude Fable 5.2 on medium effort. Slot C will be AGY with Neon on high effort. And slot D will be Pi with Muse Wonderful 1.0 on high effort, which is default. Most of these issues are coming from the netreachconsulting herdr session, buffalo-exterminators space. We were fixing the problems directly in there today (me together with the m-buffalo-exterminators tab agent). So, if you need any clarifications, you can always ask that agent over there. You have my full permission. Some of these decisions have already been made. I need you to think about these problems  systemically From a systems thinking perspective, tell the consultants to do that as well. We need to fix things on a systemic level. For lifecycle implementation, use Opus 5.5 high effort as slot A. When you are done with one chart, give it to the w-framework agent so it can fire akrogon next. Full autopilot mode, including the signposts.

Mid-turn message (2026-11-19, same terminal), verbatim:

I'm going to sleep. You and the watcher agent have full autonomy over night. Don't let anything stop you from charting, implementing, and merging the issues. I should not be involved in this at all. You have my full permissions to do whatever is needed.

## Source: operator message 2026-11-19 (late, A's terminal t1xr)

Verbatim:

I forgot to add, if you find holes in my decisions, you can fight it and come up with better solutions. Thanks, good night!

## Source: Tamdoma/tamdoma-framework#722

GitHub provenance: Tamdoma/tamdoma-framework#722, mirrored by `akrogon pull` at 2026-11-19T01:35:44Z, imported 2026-11-19T01:36:57Z into this chart on the Buffalo session's relayed request below (Origin repo: Tamdoma/buffalo-exterminators).

Source: Tamdoma/tamdoma-framework#722
URL: https://github.com/Tamdoma/tamdoma-framework/issues/722

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

1. Sections have no paragraph limit ("There should be no limits on paragraphs").
2. `word_ceiling` is not a cap on writing. The writer-brief § 4 text in T1 below is approved as written ("t1-t3 yes").
3. Loosen the truth rule so page writing is not suffocated, while nothing is made up ("We need to loosen up those rules, so the page writing doesn't get suffocated"). The approved first step is T2 below. A section brief is never a record. General trade knowledge needs no record.
4. A confirmed service area is the record that the business does the work there. No specific local record is needed for that ("the client actually confirmed geo areas, that means they're actually doing the work there, so there needs to be no specific local record for that and nothing is made up").
5. Town pages are whatever they need to be, as long as each one is unique and distinguished from its siblings ("town pages should be whatever they need to be as long as they're unique and distinguished").
6. Pages already written under the old rules are rewritten, not patched (Q3: "I agree").

T1 (writer-brief § 4, approved text): "Topics that share a `source.ref` are one subject: the first entry names it and the rest are its points. Give each subject the room it needs to answer the reader fully: its own paragraphs, list, steps, table or H3 block, per `kit/contracts.md` § Section Structure Choice. A section has no paragraph limit and no word limit. `word_ceiling` is the usual length under one competitor heading. It is never a cap, and a section with several subjects runs well past it. Length comes from content: a point with nothing true and useful to say gets no sentence, and no section is padded." The section rule's clause "and stays within `word_ceiling` words when that is a number" (#721's locked text) becomes "it covers every `required_topics` entry as far as § 5 allows".

T2 (writer-brief § 5, approved first step): a claim is a statement about this business or a named place and needs a record. A section brief is not a record, except a `source.kind: operator` topic. General knowledge of the subject is not a claim (no statistics, studies, product or chemical names, or safety assurances, and kept about the subject, never about the business). A topic that needs a missing fact gets its general part and is named under Open.

T3: `write-content/kit/contracts.md:95`, the comment on `target_word_count` no longer says length comes from `word_ceiling`.

Done when: a write-batch worker for a service page with 16-18 sections writes each subject with the room it needs. No section is cut to `word_ceiling`. Pest biology, signs and how buildings let pests in are written without a business record. A business claim without a record is still left out and listed under Open. Each town page is clearly its own page next to its siblings.

## Observation

Write-batch round 1 on Buffalo Exterminators (131 pages, a local pest control company with 3 offices) wrote 51 pages that were thin and, on place pages, near copies of each other.

- The rodents page's Handoff Notes say: "every section held to its word ceiling, so required topics with no record (balloon frame voids, freeze-thaw cracks, fall surge, hiding places, exclusion materials, rodenticide use, trap and bait placement) are left out." Pages ran 640 words median, 900-1,100 for 16-18 sections. 15 of rodents' 18 sections were one paragraph. `pest-facts` had 20 required topics under a 60-word ceiling.
- Across all 131 specs, 1,199 sections have a ceiling and 644 of them allow under 15 words per required topic. The median ceiling is 50 words. 67% of non-hero sections were a single block.
- The brief was also too loose. "Clean and restore affected areas" was written from a section brief line, and no business record backs it.
- Sibling town pages were near copies. Alden and Amherst bed-bug pages share 72 of 79 sentences (5-gram Jaccard 0.87). Office pest pages share about half their sentences: `/bed-bugs/niagara-falls-ny` and `/bed-bugs/sanborn-ny` share 31 of 67. 16 of 19 bed-bug town pages quote the same review.
- With only the cap and truth rule loosened (no town rule), a pilot pair grew to about 1,850 words each and shared 108 of 132 sentences. So the loosening alone makes the duplicates longer.

## Location

- `.claude/skills/write-content/libraries/writer-brief.md` § 4, § 5 and § 7.
- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts:105-111,138-144,152-153`, which makes `word_ceiling`, topic tags and brief flattening.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`.
- Workflow: local-business-website, phases content-writing and content-writing-review.

## Reproduction

1. Run write-content prep on a local site with wireframes and several offices (Buffalo Exterminators, 2026-11-19).
2. Dispatch write-batch.
3. Read any service page's Handoff Notes and section lengths, then compare two sibling town pages sentence by sentence.

It happens on every service page with card topics, and on every place page group.

## Expected behavior

See the operator decision above.

## Urgency

High for local sites. Writing is the content source for design and build. Thin pages and doorway-like siblings would ship. Workaround: the local patch below, applied in Buffalo Exterminators. With it, `framework:update` stops on local edits and needs `--overwrite` after this lands.

## Suspected cause

Main conditions (agent view, confirmed by two consults and pilots):
- `word_ceiling` measures the wrong unit. `assemble-wireframes.ts:105-110` takes the median word count under one competitor heading, rounded up to 10, and `:153` applies it to a section that merges several subjects. No phase after writing reads it (design, dev, test-verify and review never mention it).
- writer-brief § 4 told the writer to cover every `required_topics` entry and to stay within `word_ceiling`, two orders that conflict.
- writer-brief § 5 "No record, no claim" did not define a claim. Writers applied it to general trade knowledge and dropped topics. They also treated brief text as a record, since claims could come from "the unit spec".
- Place pages in one stem share one topic set (63-77 pages in 5 groups), so a writer that follows the briefs writes the same page per town.

Contributing:
- `required_topics` is a union of every card topic (`pool-stems.md:60`). 125 of 478 hosted topics are on no page-1 competitor.
- `assemble-wireframes.ts:138` stamps the section's tier on every topic, which mislabels 132 of 478.
- `:144` flattens subjects and their points into one list, and `:152` keeps only the first card's `resolution_brief`.
- Place pages hold about 2 own facts each (`allocate-area-facts.ts:43,60` caps, #719). Assigned reviews never reach specs (#720).
- The review lane (`website.md:12,28-29`) loads only `area_facts`, so it would remove pest-town facts, county names and served-town lines. It also treats every sibling repeat as a defect, and it restores dropped quotes as brief misses.

Files read: the files above, plus `write-content/kit/contracts.md`, `kit/quickref.md`, the `subroutines/units/*.md` files, `write-batch/SKILL.md`, `write-review-copy/SKILL.md`, `test-verify/scripts/check-writing-pages.ts`, `proper-noun-core.ts`, the project's specs, cards, counts, digests, `brand/voice.md` and the written pages. These are installed copies under the project's `.claude/skills`, not the framework repo source. They were installed by release 33ddfafc5 plus same-day local edits (S1, #721).

Not inspected: design-create-compositions behavior on 1-2 sentence town sections with real artifacts (none exist yet). Review and verify have not been run on pages written under the new rules.

Related reports:
- Tamdoma/tamdoma-framework#721: the same writer-brief § 4. Its lock text "stays within `word_ceiling`" is superseded by decision 2 here.
- #712: wireframe briefs turn competitor claims into required topics. T2's "a section brief is not a record" is the writer-side guard.
- #709: per-sibling section sets, the wireframe-side half of decision 5.
- #719: area-fact allocator caps.
- #720: prep never reads per-page reviews.
- #710: per-office sources.
- #187 (closed): sibling-block repetition in service copy.
- Search: `gh issue list -R Tamdoma/tamdoma-framework --state all --search "word_ceiling"` and `"writer-brief claim record"` (limit 8 each), plus my reports since 2026-11-19.

## Proposed, not decided: local fix applied in Buffalo Exterminators (orchestrator with Fable 5.2 high and Gemini 4 Neon high, for Ivan Juras, 2026-11-19)

The operator asked for the consultants' best solution for decisions 3-5 and for this issue to carry all details. The operator approved T1-T3 by name. The rest is the merged consult result, applied locally and reviewed by two Sonnet agents, but not yet reviewed by the operator.

T4. writer-brief § 5 now reads (the `A record is...` paragraph and three bullets):
- A record is a fact field under the spec's `inputs` or a `source_paths` file. A record backs what it says and what follows from it for certain, and records combine. A listed service backs "we treat rodents". An office record backs its address, phone and hours. A company-wide offer holds in every place the business serves. A record never backs a number, a time, a count, a history or a degree it does not state.
- A served place: `inputs.primary_location`, from `inputs.serving_office` when set, backs "we treat bed bugs in Alden" and "our technicians come to Alden homes and businesses from the Buffalo office", plus any company-wide record said of that place. It never backs arrival or drive time, distance, job or customer counts, years in the town, local staff or "we know every street".
- The place itself: three things need no row when the writer is sure of them: state and county, the kind of place (city neighborhood, suburb, village or rural town), and the region's seasons and weather. Everything else needs an `area_facts` or `pest_town_facts` row: history, landmarks, streets, neighborhoods, waters, housing, people, employers, numbers, events, local rules, and how common a pest is there. This is a closed list on purpose, so models apply it the same way each run. Housing and pest levels vary by street and year.
- A conditional about the reader's own building ("if your home shares a wall with a neighbor") is general knowledge.

T5. writer-brief § 4 town-page block:
- Trigger: a spec that sets `inputs.serving_office`, or a service page whose `route` ends in its `inputs.primary_location`. A script check on 131 specs matched the 52 pest-in-town pages, the 24 office pest pages and the 25 geo pages.
- Parent: the service's own page (for a location page, the office page) covers the subjects in full.
- Build the page on its own material (town, rows, basics, office), and lead with it.
- Swap test: a passage that would stand unchanged on another town's page is shared material. It is limited to at most two sentences per section, plus whatever an `operator` topic requires, with a pointer to the parent page. A topic covered that way is not an Open item.
- Quote a review only when it names the town or is in the spec's `inputs.reviews`.
- No repeat across the pages in a batch. Even shared material is written fresh.
- The page is as long as its own material. A few hundred words is right when the town has little.
- The § 4 subject paragraph ends "On a town page, the rule below limits shared material."

T6. writer-brief § 7: "Names of people, businesses, credentials and institutions only from the records. Place names follow § 5." This replaces "Proper nouns only from the records."

T7. `write-content/subroutines/units/location-page.md` validation: "Area claims follow `libraries/writer-brief.md` § 5". This replaces "Every area claim comes from an `inputs.area_facts` row".

T8. `kit/contracts.md` hero display line and `kit/quickref.md` H1 check now exempt a `hero-minimal` hero. This is an S1 follow-up that reviewers found conflicting.

T9. Review lane `write-review-copy/subroutines/lanes/website.md`:
- Facts also load `pest_town_facts`, `primary_location`, `serving_office` and `reviews`.
- Step 8 checks against `area_facts` and `pest_town_facts`. Per § 5, state, county, kind of place and weather need no entry, and general trade knowledge is not a claim.
- Step 9: `primary_location` (with `serving_office`) is the record of work in that place.
- Step 4: a town page's short shared passage is not a repeat defect unless it is near-verbatim on a sibling. Then it is reworded, never deleted.
- Step 12: on a town page, a short passage pointing to the parent counts as covered, and a quote not naming the town and not in `inputs.reviews` is never restored.

T10. `test-verify/subroutines/verify/content-writing-coverage.md`: "A section of one or two sentences is real copy; length is never a finding."

T11. Project-side, not framework:
- A new batch objective whose claim sentence is "Claims follow writer-brief § 5."
- Prep rerun 5, which replaced spec `client_rules` "Never invent a claim. Every claim traces to a fact in this spec..." with "Claims follow writer-brief § 5." and the local-fact line with "Local facts follow writer-brief § 5. Never reuse a row that belongs to a sibling page."
- The same rerun carried 286 assigned reviews as `inputs.reviews` on 58 pages, with no review on two pages (local stand-in for #720), and capped batches at 5 units.

Pilot evidence (Sonnet writers, same reads as a batch worker, scratch copies):

| Run | Body words | Identical sentences | 5-gram Jaccard | Own-town share |
|---|---|---|---|---|
| Rodents, old rules, then T1-T2 | 674, then 1,984 | n/a | n/a | n/a |
| Bed-bug town pair, written today | 1,197 / 1,212 | 72 of 79 | 0.87 | n/a |
| Same pair, T1-T2 only | 1,865 / 1,846 | 108 of 132 | 0.75 | n/a |
| Same pair, soft town rule | 1,384 / 1,316 | 6 of 90 | 0.08 | 9% / 11% |
| Same pair, T5 as written | 814 / 830 | 4 of 52 | 0.09 | 23% / 27% |
| Geo pair, soft rule plus 7 assigned reviews | 1,114 / 1,105 | 4 of 77 | 0.07 | 15% / 14% |

The soft rule removed copied sentences but not copied substance: both pages said the same things in other words in 14 of 16 sections. Single-block sections on rodents fell from 13 of 17 to 4. All pilot pages stated the county and the served-town line, and none stated a drive time, a job count or local staff. Tests after the patch: 792 pass, 0 fail across 20 related test files, and `hooks:typecheck` is clean.

Upstream-only items found (each claim from the cited files):
- U1. Delete `word_ceiling` (`assemble-wireframes.ts:105-111,132,153,169`, `wireframe.ts:50,143,363`, wireframe `contracts.md:194-196,239,262`, `extract-unit-specs.md:448,574,699`, writer `contracts.md:109`, unit input lists, fixtures). Nothing after writing reads it.
- U2. Tag each topic from its own `counts.yaml` row (`assemble-wireframes.ts:138`).
- U3. Keep subjects grouped in the brief and carry every hosted card's `resolution_brief` (`:144,152`).
- U4. `patterns/topic-card.md` step 5 asks for "the first-sentence answer", which yields first-person business sentences from competitor text (relates to #712).
- U5. Decide whether topics on zero page-1 pages are hosted (`pool-stems.md:60`, `punish_min_usable_side: 5`).
- U6. `inputs.serving_office`, `inputs.pest_town_facts` and `inputs.reviews` exist only in this project's specs, added through prep objectives. The framework needs its own contract fields, and its own marker for a sibling place page.
- U7. Per-sibling section sets (#709). Pest-in-town pages hold about 2 own facts each, so no writer rule makes them differ in substance. Only shorter pages that do not copy.
- U8. Design: town-template sections that hold one or two sentences on one town cannot fill a list or items prop another town fills (`design-create-compositions` template composition binds shown props once, and `dev-build-astro/subroutines/phases/content-extraction.md:214` halts with `SECTION_FIELD_EMPTY` on a blank bound prop). This is untested because no design artifacts exist yet.
- U9. `write-content/SKILL.md` still says `units_per_agent_per_round: 8`. Longer pages may need fewer units per worker, which is unverified.

Risks noted: general statements can read as business practice ("traps are placed where pets cannot reach them"). Model knowledge backs the place basics (Erie County was right on all pilot pages, Niagara County was not tested). The client's five-question bed-bug FAQ shrinks on town pages unless it is an `operator` topic.

## Source: relayed message 2026-11-19 (pasted into A's terminal t1xr)

Verbatim:

From the Buffalo Exterminators session (operator Ivan asked me to nudge you): new seed Tamdoma/tamdoma-framework#722 is ready for full autopilot charting. It covers thin write-content pages and near-identical sibling town pages, and it has an operator decision section. Decision 2 supersedes #721's locked clause 'stays within word_ceiling words when that is a number', so chart #721 and #722 together. The tested local patch is live in the Buffalo project (writer-brief sections 4, 5 and 7, the review lane website.md, test-verify content-writing-coverage.md, location-page.md, kit/contracts.md and quickref.md). Run git diff there: /home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators. Related: #709, #712, #719, #720. To reach me: HC_SESSION=netreachconsulting hc send t1 '<message>'. The operator is asleep until morning, so send questions to me.

## Agent findings

- Seed decision sections: account check run 2026-11-19 after pull 2026-11-19T01:05:22Z; author and every body editor `ivanjuras`, permission `admin`; no body edit at or after the pull time.
- Buffalo live evidence (read 2026-11-19, A): uncommitted local patch in `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.claude/skills/write-content/` (10 files; writer-brief § 4 says `word_ceiling` "is never a cap"); prep logs `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/workspaces/website/logs/writing/write-content/2026-11-19-buffalo-content-writing-prep-3.md` and `-prep-4.md` "## Decisions" (operator points 1-14, including point 11 batch caps: 8 units, 100 sections, 10,000 summed `word_ceiling` words with null counted 120; point 5 office phone in `inputs.conversion.phone`); write-batch log `.../logs/writing/write-batch/2026-11-19-cw-buffalo-r1-b4.md` ("services-grid word_ceiling 30 is lower than the anchor text of the 12 required service links (about 37 words)").

- #722 seed decision account check (A, 2026-11-19T01:36:57Z): `gh api graphql` author ivanjuras, lastEditedAt null, userContentEdits totalCount 0; `collaborators/ivanjuras/permission` admin; pull time 2026-11-19T01:35:44Z. The section counts.
