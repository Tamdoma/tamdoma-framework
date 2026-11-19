# Opening map, writer-follows-spec, slot A

Evidence read 2026-11-19 at framework HEAD 1b553644e unless noted.

## Systemic view

One root: the writer's inputs and the writer's instructions are two contracts that drift. Prep hands each unit the wireframe sections (`write-content/subroutines/prep/extract-unit-specs.md`, f84bcd4d3), while 15 unit files keep their own fixed lists (#721); the mapper knows page types the IA plans only through a URL whitelist (#718, `write-content/scripts/map-unit-types.ts` URL_RULES/TYPE_RULES, SECONDARY only in `PAGE_TYPES`); a record that assigns content to pages has no path into the spec at all (#720, `_shared/business-data-discovery.md` lists only `customers/testimonials.md`; `extract-unit-specs.md` has no customers step; 0 hits for the record in write-content). The fix class: every per-page input travels in the unit spec, the writer writes only from the spec, and one rule text (writer-brief) states how.

## Forks

F1 (#720, open design). How do the reviews `customers/google-reviews-by-page.md` assigns to a page reach that page?
- F1a (pick) A prep step, beside Step 5b area facts: the prep model reads the record, matches each assignment label to a spec route (labels are page names, not routes: "Location page Alden", "Location page Buffalo office (/locations/buffalo-ny/)", "Pest-by-town page Mice - Niagara Falls"; Buffalo record, 516 lines, 2026-11-11) and follows the record's own stated assignment rules (its Purpose line: pools "for pages added later", no review on two location pages), then a script copies the chosen lines byte for byte into `inputs.reviews` of each spec (author, rating, quote, source) and refuses a quote that is not in the record. The match and its reason go into the prep log. Writer-brief: a testimonial section quotes only `inputs.reviews`, verbatim, and never presents a `voc/research.md` quote as the client's review. Discovery list and the SKILL data categories add the record. Reason: routes are fixed after the record is written (record 2026-11-11, IA redo 2026-11-18), so the label-to-route match is a judgment made where the plan exists; the script copy makes paraphrase impossible. Cost: one model step per prep.
- F1b Declare a route-keyed record shape in admin-add-business-records and let a script allocate. Cost: the record writer would need routes that do not exist yet when records are made, and the existing Buffalo record would need migrating.
- F1c Hand the whole record to the writer. Cost: every writer sees every review; "no review on two pages" becomes unenforceable.

F2 (#720). A page with no assignment and no pool for its subject gets no `inputs.reviews` and a DATA GAP warning; it is never filled from a sibling (signpost 2a, missing stays missing).

## Order and dependencies

- #718 edit 2 adds a "Status pages" block to custom-page Step 4; #721 D4 replaces that step in every unit file. #718 consumes #721's single "Write the Page" step, so #718's leaf is blocked-by #721's leaf. #721 D7 also removes the `inputs.seo.keywords` requirement that #718's intake left uninspected.
- #720 adds `inputs.reviews`; #721 D7 makes non-common fields used-when-present. #720 does not consume #721's output; no edge. Both edit writer-brief, resolved at rebase (signpost 6a).

## Proof

- #718: script stage only. `map-unit-types.ts` on hand plans (LOCAL /thank-you, /form-error; NATIONAL /careers; ECOMMERCE /returns). The status block is model text, read by the reviewing seat.
- #721: locked done-test needs one real model write (a page from `bed-bugs.yaml`, a hero-minimal legal page). That is a nested paid model launch: grant needed, bound 2 write-batch worker invocations. Rendered-worker checks are script (`_shared/scripts/inject-context.ts write-batch <handoff>`). Charting probe: render one worker on a hand handoff (free), and run `check-writing-pages.ts` on an existing page to observe its input contract.
- #720: script copy test (verbatim, refusal of a foreign quote) on a synthetic record; the label match is the model's recorded choice.

## Pitfalls

- P1 Hook tests that assert removed unit text (quickref, templates, fixed steps) go red; delete each false expectation with its reason (standing design). `hooks/tests/research-route.test.ts:75-78` asserts the kept `location-page.md` input line (#721 D2).
- P2 Write-batch worker size after #721 (up to 144 sections per worker, #721 Risk, unmeasured). Not a fact today; Off route with that reason; the first live batch measures it.
- P3 Real reviewer names in framework fixtures: synthetic records only (needs N6).
- P4 The Buffalo local patch diverges from landed text: reconciled at its next update (signpost 7a).

## Leaves

- issue `status-page-writer` / leaf `status-page-writer` (#718), blocked-by `writer-spec-sections`.
- issue `writer-spec-sections` / leaf `writer-spec-sections` (#721).
- issue `page-assigned-reviews` / leaf `page-assigned-reviews` (#720).
One epic `writer-follows-spec`.
