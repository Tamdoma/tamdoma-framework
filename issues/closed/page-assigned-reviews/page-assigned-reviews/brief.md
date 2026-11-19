# Brief: page-assigned-reviews

## What

The reviews `customers/google-reviews-by-page.md` assigns to a page reach that page. `admin-add-business-records` declares the record's shape once: a label starting with `/` is the page's route and a `Pool <service>` label is the author's reserve, both with the body `<reviewer>, <stars> stars: "<quote>" (source: <source>)`; a `Note:` row is free text, including do-not-quote lines. A new script in `write-content/scripts/`, run by a new prep step after Step 5c, copies each route's rows byte for byte into that spec's `inputs.reviews[]`. writer-brief § 2 tells the writer to quote every carried review word for word, once, in the section whose brief asks for reviews or testimonials, and to quote none and name them under Open when no section asks. `check-writing-pages.ts` and `proper-noun-core.ts` leave the page's own carried quotes and reviewer text out of the proper-noun scan, and the website review lane keeps carried quotes byte-identical.

## Why

The record assigns reviews to pages, but no prep step reads it, so writers quote nothing from it or present `voc/research.md` quotes as client reviews (Tamdoma/tamdoma-framework#720).

## Done-criteria

1. Locked outcome (#720): a review the record assigns to a route appears in that route's spec `inputs.reviews` byte for byte with reviewer, stars and source, and on no other spec. Proven by the script's own CLI test on a synthetic record and synthetic specs: assigned rows land on their route, pool and note rows land nowhere, a page with no rows and a run with no record both give `inputs.reviews: []`, an unrecognised label, a route or pool row whose body does not match, or a route no spec under the spec folder has stops the step with exit 1 naming the label and the record path to edit by hand, and a Rewrite Mode run checks labels against every spec while writing only the selected ones.
2. A carried quote is the record's exact bytes: one deliberate one-character change in the copy turns the CLI test red.
3. Prep runs the step after Step 5c and halts with the script's error text on exit 1, and allows `inputs.reviews` in Step 2.6b; `kit/contracts.md` lists the field; `_shared/business-data-discovery.md` and `write-content/SKILL.md`'s customer data categories list the record as read by the reviews script only, never copied by prep; `admin-add-business-records` states the row shape. Read by the reviewing seat.
4. writer-brief § 2 states the review rule, and a rendered write-batch worker for a location unit carries it. Read by the reviewing seat on the render.
5. `check-writing-pages.ts` passes, with no `MISSING_INPUT` stop, a page whose only titled name or "at <Name> Studio" affiliation sits inside its carried review quote or reviewer text, on a site with no proper-noun evidence records; with an evidence folder that lacks the name, the same surface outside the carried text gets a `proper-noun-source` finding; a spec with no `inputs.reviews` key is scanned whole. Proven by the checker's own CLI test on synthetic fixtures, with one deliberate break turning it red.
6. The website review lane (`write-review-copy/subroutines/lanes/website.md`) lists carried review quotes among the text it keeps byte-identical. Read by the reviewing seat.
7. Every review name and text in committed fixtures is synthetic.
