# Seed decision #707

## Question

Tamdoma/tamdoma-framework#707: `## Operator decision (Ivan Juras, 2026-11-19): settled, not open for redesign`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (4 edits, last 2026-11-18T23:10:10Z); permission admin; pull time 2026-11-19T01:05:22Z.

- Finding 2026-11-19 (B map F4, C map LF2): item 6 keyed on the meta-mapping `primary_keyword` passes this issue's own failure whenever the model writes the read query into both that column and the title tag. The gate then sees the words and stays silent.
- Reading 2026-11-19 (A's, D LF1, B rebuttal): item 2 writes the place once. The operator's example `Bed Bug Exterminator - Lockport, NY - Call Us Today!` for the cell "bed bug exterminator lockport" shows that the place words of the keyword form the place segment: `City, ST` for a city, and the area or region name otherwise. The other reading repeats the place.
- Reading 2026-11-19 (A's, C LF2): item 4 removes the 60-character title tag failure wherever it lives, including `on-page-elements-guide.md` and `meta-content-coverage.md` META_TITLE_OVERCAP and their tests. The named lines are examples, not the full list.

- Finding 2026-11-24 (not blocking, slots/seo-leaf-review-C.md point 1.1, slots/seo-leaf-review-B.md): item 1's line ranges are 2026-11-19 positions. Since then 373b2c3d55 reduced each `### H1 (P4)` to a pointer at `on-page-elements-guide.md`, and 992da587b4 added custom-page outcome-page rules in `meta-tag-generation.md`. Deleting the ranges as written would drop both. A's reading under autopilot: delete the title tag rule copies by content and keep the H1 pointers and outcome-page rules. The other reading is deleting the cited ranges as written. The decision itself is unchanged.

## Taken

## Operator decision (Ivan Juras, 2026-11-19): settled, not open for redesign

This decision supersedes the title-tag part of "Expected behavior" below. The example title tag there ("Amherst Bed Bug Exterminator, Gone in 1-2 Treatments | Buffalo Exterminators") is the old loose style and no longer applies. Reached after consulting Fable 5.2 (high) and Gemini 4 Neon (high) with web research: Google Search Central title links, Zyppy 80,959-title study, Ahrefs rewrite studies, SearchPilot and SplitSignal split tests, Whitespark.

Terms: "title tag" is the HTML `<title>`. "H1" is the main on-page heading. Never say "title" alone.

Implement exactly this:
0. **Separator rule, every title tag on every page of every website type:** segments are joined by ` - ` (hyphen with one space each side). Never `|`, `:`, `•` or brackets. State it as its own rule line in `on-page-elements-guide.md` and apply it in every scope subroutine and template that shows a title tag example.
1. **One title tag rule, all scopes**, stated once in `test-audit-technical-seo/libraries/on-page-elements-guide.md:127-130` (bound to all three planning subroutines at `SKILL.md:226-237`). Each scope subroutine keeps only its slot values. Delete the copies at `subroutines/planning/meta-tag-generation.md:144-151,173-177`, `national-meta-tag-generation.md:146-153,177-179,203`, `ecommerce-meta-tag-generation.md:146-153,178-180,207` and `kit/planning-meta-mapping-template.md:75-80`.
2. **Commercial pages: strict.** `[IA keyword words in keyword order] - [City, ST] - [ending]`, separator ` - ` (hyphen with spaces, not `|`).
   - Local commercial (home/office landing, service, service-in-location, geo, commercial and industry hubs): place is `City, ST`, written once, never twice. The ending is one site-wide short call to action, e.g. `Bed Bug Exterminator - Lockport, NY - Call Us Today!`.
   - National commercial (service, solution, industry, comparison, pricing): no place, ending is the brand.
   - Ecommerce product: product name first, no price, no category name, ending is the store. Category and collection: category keyword, ending is the store.
3. **Non-commercial pages** (about, contact, blog or guide, legal, functional), all scopes: loose, `[page name or headline] - [Brand]`.
4. **Length:** no length limit. Put everything that matters (keyword and place) in the first 50 characters. The ending may run past that, and truncation is acceptable. Remove the 60-character title tag failure (`test-verify/scripts/meta-plan-summary.js:7,23`, `test-verify/subroutines/verify/meta-content-coverage.md:74`) for title tags. Description caps are unchanged.
5. **H1: loose.** Aimed at the audience and persuasion. Contains every IA keyword word with the same meaning, in any order and word form. A two-letter state code is optional in the H1. Never claim what no business record backs. Operator examples are examples, not templates. H1 quality is model judgment, with no script check.
6. **One script check only**, in the existing planning gate `test-audit-technical-seo/scripts/check-seo-plan.ts` (repair loop at `SKILL.md:446`): when `primary_keyword` is not `-`, every keyword word appears in the title tag, ignoring case and punctuation. Skip `-` rows. Order, separator, `City, ST` form, ending and place-twice stay model judgment. A dry run on the Buffalo Exterminators meta-mapping (126 keyword pages) gave 0 false faults. It catches this issue's failure, a title tag naming the wrong place.
7. Prerequisite: the keyword source fix in this issue. `primary_keyword` is the IA keyword cell, not the read query.

Rejected (do not reopen): an H1 keyword check (90 of 126 false faults on live data), a place-twice check, a pixel estimate, a fixed character range or minimum, a brand tail for local sites, and the `|` separator. The last was rejected on operator choice after the Zyppy finding that pipes are rewritten about twice as often as dashes.

seed decision from Tamdoma/tamdoma-framework#707, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Correction 2026-11-19 (A's, under the operator's grant of 2026-11-19T01:23:02Z "if you find holes in my decisions, you can fight it")

Item 6: the check takes the keyword from the page plan entry's `keyword` for the route (`check-seo-plan.ts` already loads the plan), not from the column the model writes. It skips routes whose plan keyword is `-`. A row fails when its `primary_keyword` differs from that keyword, or when a word of it is missing from the title tag. It is still one check in the same gate. Reason: the finding above. Everything else in items 0 to 7 is unchanged.
