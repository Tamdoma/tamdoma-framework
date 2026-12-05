# content-gaps notes, slot A

Written before reading B or C's notes. Framework HEAD 8db219ee4b, read 2026-12-03.

## Q1 · #1004 thank-you intents

Pick: thank_you and contact take no free `section_intents`. Prep stops writing them for those two kinds, the direction gate stops requiring them (`check-editorial-direction.ts:68-70`), `page-brief.ts:157` omits `section_intents` for them (reader_purpose and required_facts still flow), a stored entry for either kind is ignored, and both page-kind files drop the `direction.section_intents` splice line and its "steers the section plan" sentence. Reason: both files pin the page's whole content (thank_you: two duties; contact: invitation plus supplied business details) and carry the identical forbidden-claim paragraph (`page-kind-thank_you.md:22`, `page-kind-contact.md:23`). A free intent on a page with no editorial room can only restate a duty or contradict the rule. Removing it removes the class for both kinds. Cost: one more kind in the cut than the report shows, and no per-site section plan on contact.

Rejected:
- thank_you only: leaves the identical contact conflict for the next report (loop L1).
- Precedence line (page rule outranks direction): adds a rule beside the free choice, the stored contradiction stays in every brief and reviewers still flag it (B R2, C on D4).

Evidence: better-than-training, current source as cited above; intake #1004 (5 of 5 sites chose "confirm receipt").

Pitfalls:
- A legacy `editorial-direction.json` with a thank_you entry fails a strict schema: the reader ignores the key (no migration, signpost 5a).
- The cross-site intents equality check (`check-editorial-direction.ts:156-165`) iterates stored kinds: it must skip the removed kinds or legacy files collide on them.
- The direction-instructions agreement test (`test/direction-instructions.test.ts`) ties prep text to the schema: the leaf updates both from one rule.

Open question: does any page kind other than these two pin its content so fully that intents only conflict? A read of the other 13 page-kind files found none with a forbidden-claim rule.

## Q2 · #1006 research methods

Pick: one rule, applied to all 20 texts in place, ids kept. A `research_method` states how the site reasons over the published sources it cites (compares, cross-checks, restates, traces, weighs), and names no narrower kind of evidence a page would have to show (prices, fee schedules, rate guides, complaints, failure reports, agreements, terms, studies, data, documented cases or outcomes). Every text that names one is rewritten. Which texts break the rule is the implementer's model choice, recorded per id with its reason in the leaf's implementation report and read by the reviewer. Reason: every site cites published sources (frozen citations), and no narrower type is guaranteed on any site. Signpost 2a accepts the variety lost.

Rejected:
- A fixed id set (six or seven): a count, not a rule (B R5).
- A draw that reads citations: adds a gate and a judgment at plan time (signpost 1a).
- Dropping `research_method` from About and home: touches the persona schema, deployed snapshots and five page-kind files to remove a field whose only defect is its wording.

Evidence: better-than-training, `arch-define-entity/data/editorial-identities.json` (by my reading, at least ed-03, 04, 06, 08, 09, 11, 12, 13, 15, 16, 17, 18, 19 name a narrower type); `page-kind-about.md:19,39`; deployed-persona-keep in `network-plan.ts`.

Pitfalls:
- Deployed personas keep their old text (snapshot), so site-4 and site-5 restate their old methods on rewrite. Accepted under signpost 5a, stated in the leaf as unproven for deployed sites.
- Twenty rewritten texts drifting toward one sentence: the existing identity-repeat checks (if any) and the reviewer's reading; no similarity score.
- `assertIdentityPoolFits`: the pool size stays 20.

## Q3 · #1007 within-site repeats

Pick: the same floor-plus-judge split the cross-site lane uses, with the site condition removed. Floor: `repeatGroups` keeps a group when its entries sit on two or more pages, not two or more sites, and a pair qualifies when the pages differ. A verbatim normalized heading or opening sentence on two pages of one site emits a within-site finding with the same exemptions (section-root titles, bound passages, quotations, bare names), routed to the paragraphs repair lane. Judge: `cross-site-copy-rule.md` says "another page, on this site or another" instead of "another network site", so framing shapes such as site-5's shared prefix are judged. The bound is two, the definition of a repeat the cross-site floor already uses, so no invented threshold.

Rejected:
- Judge only: the judge already excused these as "within-site voice", and LESSONS `cross-site-repeat-fix-layer` says exact repeats go on the floor.
- Three or more pages: a bound with no named source (standing design model-choice line; under autopilot A's pick cannot supply one).
- Exemption by page kind: keeps site-4's reported provider-profile case (B R4). A heading a page-kind file mandates verbatim would be exempt by heading; I found none mandated.
- Porting #729's website repeated-passage check: different input shape (markdown vs copy-evidence), signpost 3a keeps them apart.

Evidence: better-than-training, `verify-network.ts:1481-1527`, `network-text/index.ts:1104-1123` (`sites.size < 2`), `verify.md:58`, `cross-site-copy-rule.md`; practitioner tier not reached (no outside source on satellite footprints searched); LESSONS 2026-10-29.

Pitfalls:
- Body sentences repeated within a site (beyond headings and openings) would also start emitting if the floor drops the site condition for every field. Open: limit the within-site floor to headings and the opening sentence, which the report names, or take every field. Every-field is the simpler rule but may block valid walks (loop B1).
- Repair churn: a within-site finding names every carrying page; the paragraphs lane rewrites all but one. Needs a stated keeper rule or the repair renames all.
