# Design: writers-write-full-unique-pages

## Binding decisions, verbatim

Copied from the chart `issues/chart/writer-follows-spec/`. Seed-decision Taken sections are copied whole; A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision: Tamdoma/tamdoma-framework#722 (forks/seed-decision-722.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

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

seed decision from Tamdoma/tamdoma-framework#722, taken at import on 2026-11-19, not asked, decided by ivanjuras

### 722 claim rule and length rule in the framework (forks/claim-rule.md, Taken)

A's pick under full autopilot, 2026-11-19 (seed decision #722; signposts 2a, 3a; operator values: function over form). Proposed final shape, pending the peers' check.

1. Locked T1, T2, T3 land verbatim. T3 also covers the `target_word_count` comment in `extract-unit-specs.md`.
2. T4 lands on framework fields. A record is a fact field under the spec's `inputs` or a `source_paths` file, and a `source_paths` file backs only what it is: a VOC quote backs that a customer said it, never a fact about this business, and a voice file backs tone. A record backs what it says and what follows from it for certain; an offer recorded for one office never holds for another office. Served place (decision 4): `inputs.primary_location` is the record that the business does this page's work there, and with `inputs.sibling_place.office` (town fork) it backs "from the <office> office". Place itself: state, the kind of place and the region's seasons and weather need no row; the county and everything else need an `inputs.area_facts` row or a record. A conditional about the reader's building is general knowledge and carries no frequency claim about the place.
3. T6 lands. No unit file restates the pre-T2 area rule in any form (location-page validation and the copies #721 D2 names); they point to § 5.
4. T9 lands in `write-review-copy/subroutines/lanes/website.md`, worded on `area_facts`, `primary_location`, `sibling_place` and `inputs.reviews`; claims are checked against writer-brief § 5. T10 lands. T8 is the #721 leaf's.
5. U1 recorded only (T1 still names the field). U2-U5 go to wireframe-brief-control's intake as findings. U6: `inputs.reviews` is the #720 leaf's, the sibling mark the town fork's, `pest_town_facts` goes to place-pages beside #719. U7 to place-pages. U8 recorded for the operator before the first design run on town pages. U9 recorded in forks/write-batch-budget.md. T11 and decision 6 are consumer-side.
6. Proof: one real write-batch run (needs N1) on a synthetic local project; its 18-section service spec has a multi-subject section with a low `word_ceiling`, trade topics with no record and one topic that needs a business fact no record holds. The reviewing seat reads: no section cut to its ceiling, trade knowledge written, the unbacked claim left out and named under Open.

Rejected: county on the free list (A, C; the seed tested only one county, and a wrong county is a false statement no gate sees); T4 verbatim (lets a competitor quote in `voc/research.md` back a business claim); T1-T3 only (the review lane and location-page undo it).

#### Correction 2026-11-19 (A's, after the combined rebuttal and check; Checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/claim-town-check-B.md`, `-C.md`, `-D.md`.)

Point 2: the served-place record backs "we do this work in <place>" only; the "from the <office> office" clause waits for #710's office value (C, D C3). Point 4: the review lane states it applies writer-brief § 5's record definition, not every business-folder file (B X5).

### 722 town pages are each their own page (forks/town-pages.md, Taken)

A's pick under full autopilot, 2026-11-19 (signpost 2a; decision 5). Proposed final shape, pending the peers' check.

1. Mark. `write-content/scripts/carry-wireframe-briefs.ts`, which already reads the page plan, writes `inputs.sibling_place: {place, office, parent_route}` on a spec whose page-plan entry has `page_role: geo_area` (place from `area`, office from `office`, parent from `parent.route`) or `page_role: city_service` (place and office from the office it serves, parent from the `page_role: service` entry with the same `services`). Other specs carry no `sibling_place`. `place` and `office` are display labels, never slugs; Open for the plan: which IA field gives the office's display label. `parent_route` is also in `inputs.internal_links`. Listed in `kit/contracts.md`.
2. Rule, writer-brief § 4, applying when the spec has `inputs.sibling_place`: T5's body without its Buffalo trigger. Shared material is a passage whose substance would be equally true on another town's page; it is at most two sentences per section plus what an `operator` topic requires, with a pointer to `parent_route`, and a topic covered that way is not an Open item. The page leads with its own material (`place`, `office`, its `area_facts`, its `reviews`). A customer quote appears only when it names this place or is in `inputs.reviews`. Nothing repeats across the pages of a batch. The page is as long as its own material.
3. One leaf with the claim rule (B): landing the loosened rule without the town rule makes sibling copies longer (pilot row 3). No blocked-by on the #721 leaf or the place-pages chart (signpost 6a). #703, #709, #710, #711 and #719 later deepen what a town page has, with no rewrite of this rule; the leaf states those as contracts for those charts.
4. Proof: the carry script's own CLI test on a hand page plan (geo_area and city_service marked, service, hub and office pages unmarked). The claim fork's real run carries a parent service spec and two sibling town specs with different `area_facts` and one assigned review each; the reviewing seat reads them side by side, records whether each is its own page and why, and may record a sentence-overlap count as evidence, never as the verdict.

Rejected: a route list in `page_brief.siblings` (A; the writer needs the place, office and parent, not the sibling list); a boolean (C; carries nothing the rule uses); prep instructions writing the mark (D; a model re-deriving identity a script already has); the route-suffix trigger and any similarity gate.
Standing dissent: B wants blocked-by on the #721 leaf because both edit § 4.

#### Correction 2026-11-19 (A's, after the combined rebuttal and check; Checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/claim-town-check-B.md`, `-C.md`, `-D.md`.)

Facts: the live Buffalo plan merges the service page into a `city_service` entry (`/bed-bugs`, `pages: [service/bed-bugs, city/buffalo/bed-bugs]`) and has no `page_role: service` entry for that service; pest-in-town entries are `city_service` with `office` and `area`; live `geo_area` entries carry no `office`, `area` or `parent` (B X1, C, D C1-C2; Buffalo `.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml:13-16,238-277`). Page-plan `office` is a slug, and `carry-wireframe-briefs.ts` has no input holding an office display label (C, D R1, C3).

Replaces point 1 and the proof hand plan in point 4:
1. The mark is `inputs.sibling_place: {parent_route}`. Its presence marks a town page. The place is the spec's existing display label `inputs.primary_location`. No office value: which office serves a route belongs to #710 (place-pages), which adds it to this field when it lands.
   - Marked: every `geo_area` entry, and every `city_service` entry whose `pages` holds no `service/<slug>` key. An entry whose `pages` holds `service/<slug>` is the subject's full page and is never marked.
   - `parent_route`: for `geo_area`, its `parent.route`; for `city_service`, the route whose `pages` holds `service/<slug>` for its service. A marked entry with no such parent stops the script with exit 1 naming the route and the IA rerun, never a guessed parent (signpost 7a).
   - The script adds a `parent_route` link to `inputs.internal_links` when absent, so § 7's real-links rule holds (B X2, C). Open for the plan: its anchor text source, which must be a render-ready IA label.
   - `inputs.sibling_place` joins the Step 2.6b allowlist and `kit/contracts.md`. The roles are local, so national and ecommerce specs never carry it (B X4).
2a. Batch repeat line: no passage, heading or question repeats across the pages of a batch, except the hero CTA line, the spec's internal link anchors and verbatim client-fact text (D C4).
3a. The leaf is blocked by the writers-write-the-spec-sections leaf (B X3). Its locked done-when needs a worker that writes all 16-18 spec sections, which only that leaf's section rule gives, and that leaf's D2 moves the old area rule into § 5, which this leaf then replaces. C's dissent (no consumed output) is answered by that fact.
4a. The hand page plan holds a merged service-and-city entry, a `city_service` town page, a `geo_area` page with a parent and one without (exit 1). The real-run specs carry no `inputs.reviews`, so the leaf does not wait on page-assigned-reviews.
Consequence recorded for the local-page-plan chart: Buffalo's live `geo_area` entries need `parent` before its prep passes this step.

#### Correction 2026-11-24 (A's, applying the accepted #844 pick; forks/town-pages.md correction 2026-11-24)

- Point 2: "with a pointer to `parent_route`" becomes "inside a sentence about the subject that carries the `parent_route` link"; copy never mentions pages, the site, lists or where to click.
- Point 2a: the batch repeat exception drops "the spec's internal link anchors"; it reads "except the hero CTA line and verbatim client-fact text".
- Point 1, Open for the plan on the added link's anchor text source: closed. The added link's `anchor_text` is the parent route's IA name (the page-plan entry's `name`, as the carry script's child-links rows already use), a hint, never the link text.

### Seed decision: Tamdoma/tamdoma-framework#844 (issues/chart/website-at-source/forks/seed-844.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

seed decision from Tamdoma/tamdoma-framework#844, taken at import on 2026-11-23, not asked, decided by ivanjuras

### #844 required links read as sentences (issues/chart/website-at-source/forks/page-copy.md, Taken 2a)

A's pick under full autopilot, 2026-11-23 (signposts 1a, 3a of the 2026-11-23 session; operator's "remove before adding"). 1a of that fork is the `h1-family-rule` leaf, not this leaf's.

2a. #844 joins writer-follows-spec's `writers-write-full-unique-pages` draft (#722) before its handoff, as that chart accepted the place-pages carve-out: the same leaf adds one rule to `writer-brief.md` § 7 (links sit on the words that name their subject inside a sentence about the service or place; `anchor_text` is a hint, never the link text; copy never mentions pages, the site, lists or where to click; one link is a sentence, never a table, while a section whose brief asks for a list of links stays a list), rewords #722's own "points to the parent page for the rest" line to a sentence about the subject, deletes the 14 per-unit link steps and minimums left on HEAD (11 "Insert links" steps, `location-page.md` Step 8 and its own-line links, the `custom-page.md` and `core-homepage.md` placement lines), and rewords the `kit/templates.md` "Canonical Service Area Grid Framing" subheads that talk about the site. `Tamdoma/tamdoma-framework#844` goes into that leaf's `sources`. Reason: Buffalo verified the fix on the #721/#722 brief, a HEAD leaf would be partly undone by #722, a leaf here cannot be `blocked-by` an unhanded draft, and #721's pending paid proof re-records the same writer session.
Rejected: a leaf here against HEAD (C, A's blind pick: #722 reverses it); a leaf here blocked by #722 (no leaf to resolve until that chart hands off); porting the `meta_page_copy` regex; a lone-line or `anchor_text`-equality script; renaming `anchor_text`; a rule copy in write-review-copy.
Out: item 12's lone bottom section from town pages reusing the home section list (B K7, no fork here owns it).
Standing dissent (C): #844 should stay a leaf in this chart, blocked by #722, to keep its scope visible.

Correction 2026-11-23 (A, after the leaf review slots/leaf-review-B.md and -C.md):
- 2a rule adds the placement clause: place every `inputs.internal_links` entry, in its `section` when named, at `href` else `to_route` (B J1).
- 2a in the `writers-write-full-unique-pages` draft, applied by the door before writer-follows-spec's handoff: a dated correction in writer-follows-spec `forks/town-pages.md` rewords "with a pointer to `parent_route`" to a sentence about the subject (B J2); the spec's internal link anchors leave the batch repeat exception (B J3, C D1); the open question on the parent link's anchor text source closes as the IA name, a hint (B J4, C D1); owned surfaces add the 11 national and ecommerce unit files, `core-homepage.md` and `kit/templates.md`, and the design says the `client-voice-spine/ecommerce` writer recordings go stale in content with no re-record (B J5); `#844` joins `sources`, and this fork's Taken and its standing dissent are copied into the design (C D1).

### Refresh 2026-11-24 (A's, before handoff, framework 11baee480a)

Facts at HEAD that change how the decisions above apply. The decisions stand.

- writer-brief § 5 now holds the "Area rows tie to the page topic (lock #724)" paragraph (4e938c3674, 6031fe1b67, 9197799f26). T2 and point 2's record definition replace § 5's opening "No record, no claim" paragraph and the area-row use rule the writers-write-the-spec-sections leaf moves there; the #724 paragraph stays unchanged beside them, and the review lane's #724 tie-or-remove rows stay.
- `carry-wireframe-briefs.ts` now reads the stamped page plan (`readStampedPlan`, 5a5b8299f7), adds a `rel: parent` lock link from `parent.route`, writes `child-links` rows from each entry's `tree_parent` (0be5910486, ba09596eaf) and writes `inputs.office_type`. The `sibling_place` mark extends that same pass. The added parent link's `anchor_text` is the parent entry's `name`, as the child-links rows already use.
- Prep's cross-page repeat decision moved to content-writing-verify (e0ac81fba6). Point 2a's batch repeat line is a writer instruction; the verify step's repeat check is unchanged by this leaf.

### 722 town pages, correction 2026-11-24 (forks/town-pages.md, A's, after the leaf review before handoff)

Facts at framework 11baee480a: `page_role: geo_service` (one service in one geo area, `ia-plan.ts` role table, `SERVICE-AREA-COMBO`, mapped to `service-page`) was added after this pick. Its `parent.route` is the office landing page (`geoProblems`), it holds no `pages`, and `check-page-plan` requires a city-service route for its service. Every plan `parent` is a `gbp_landing_page`, and no check fixes a city page under its service row in the tree, so neither `parent.route` nor `tree_parent` reliably names the subject's full page (B, C).

- Point 1 marked list adds every `geo_service` entry. Its `parent_route` is the route whose `pages` hold `service/<slug>` for its `services` entry, the same lookup as `city_service`; no such route stops the script with exit 1 naming the route.
- Point 1's added link: after the carry pass the spec holds one `inputs.internal_links` row to `parent_route` with no `section`, so § 4's shared-material sentence can carry it. A `child-links` row to the same route, tagged `section: child-links`, stays as well (C). Open for the plan: the order inside `carrySpec`.
- Point 4a proof: the script's tests live in `hooks/tests/ia-spine.test.ts` stage 8. `[clt-c1]` expects one link row on `/ants/buffalo-ny`, a `city_service` page the mark now adds the `/ants` link to, so that expectation is updated with its reason (B). The hand plan adds a `geo_service` entry.
Rejected: `tree_parent` or `parent.route` as the parent source (no check ties either to the service page).

### Leaf-review correction 2026-11-24 (A's; slots/leaf-review-2-B.md D4-D6, slots/leaf-review-2-C.md §1, §3)

- #844 in unit files: writers-write-the-spec-sections D4 already turns every unit's hero, section and link steps into one step and deletes the minimum counts, and its D3 already puts the placement clause in § 7. This leaf removes any per-unit link step, link minimum or own-line link placeholder still left at its base, and its #844 § 7 rule replaces D3's links bullet so the placement clause is stated once (B D4, C).
- The `child-links` carve-out also covers `write-content/SKILL.md`'s subroutine catalog row for `units/custom-page` ("Never enumerates child pages.") and #721 D4's custom-page sentence "A section whose brief asks for a line or link per child page gets framing copy only" (B D3, D6, C).
- Recordings: no existing recording is re-recorded. Both website fixture plans hold no `geo_area`, `geo_service` or `city_service` entry, so `recording-driver-inputs.test.ts`'s re-carry stays byte-equal; replays run no model. The grant covers only the leaf's own case (B D5).
- Proof surfaces: the new case in `capture-website.ts`, its synthetic inputs under `.claude/hooks/tests/fixtures/client-voice-spine/`, and its replay in `.claude/hooks/tests/client-voice-spine.test.ts` are owned (C).

### Operator decision (Ivan Juras, 2026-11-25): town pages accept recapture 3

Picked O1 from implementation/report.md "check.fix 2". The committed recording, recapture 3 (f03b780bd5), meets C3 and the content-writing-verify gate. review-B's remaining Handed to A items, F1 (town pages do not name the kept-out timing under Open) and F2 (Chatham repeats shared points), are Nits, not Fixes. No more paid recaptures for this leaf. The writer-brief repairs b8eb9dff41 and 336387bf41 remain the rule text only if the committed recording still passes against them. Otherwise revert them to the recapture 3 brief. Not chosen: O2 (town pages get their own material: the owner folder row dropped at allocate-area-facts.ts:89-90) stays open for a later chart. O3 (narrow C3) was also not chosen.

### Exclusions

- From seed #721 and forks/writer-spec-lock-findings.md, this leaf owns nothing: the section rule, G1-G3 and T8 land in writers-write-the-spec-sections, which this leaf is blocked by.
- forks/review-assignment.md: `inputs.reviews` is produced by page-assigned-reviews; this leaf words § 4's quote rule and the review lane on it used-when-present and does not wait on it.
- forks/status-page-order.md belongs to status-pages-get-a-writer.
- forks/write-batch-budget.md is Off route; U9 is recorded there.
- Decision 6 (rewrite old pages) and T11 are consumer-side.

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the mark is mechanical (page-plan role and keys, one right answer) and is proven by the carry script's own CLI test with a deliberate break, and a missing parent stops loud (signpost 7a). Everything about the writing is the model's choice: the reviewing seat reads one real write-batch run, recorded once under the grant as a committed client-voice-spine case, and records whether each section got its room, whether trade knowledge was written, whether the unbacked claim was left out and named under Open, and whether each town page is its own page and why. A shared-sentence count may be computed as evidence, never as the verdict (signpost 3a, seed decision 5 names no number). No script checks claims. The run is one capture invocation. Its prep, write and verify sessions run in order in one scratch consumer because each reads the workspace the one before wrote, and that workspace is the shared resource that forces the order.

## Held disagreements

- not a decision, the decision stands. Against seed decision #721 D4's custom-page sentence (framing copy only for a child-page section). Fact: `carry-wireframe-briefs.ts` writes `section: child-links` rows. Evidence: forks/seed-decision-721.md Finding 2026-11-24. Consequence: this leaf's carve-out ends the disagreement once it lands. Raised by B, 2026-11-24. State: unanswered; built as written.
- not a decision, the decision stands. Against website-at-source page-copy.md 2a (A's pick under autopilot). Fact: #844's sentence rule is folded into this leaf. Evidence: page-copy.md Taken 2a, standing dissent (C). Consequence: #844's scope is visible only as criterion 8 of this leaf. Raised by C, 2026-11-23. State: unanswered (A's pick stands under autopilot).

## Leaf architecture

Sources: Tamdoma/tamdoma-framework#722, Tamdoma/tamdoma-framework#844.


Owned surfaces: `.claude/skills/write-content/libraries/writer-brief.md` § 4 (T1 subject paragraph, town-page rule), § 5 (T2 claim rule, record definition, served place, place itself), § 7 (T6 names); `.claude/skills/write-content/subroutines/units/location-page.md` and every unit file that restates the pre-T2 area rule (point to § 5); `.claude/skills/write-content/kit/contracts.md` (`target_word_count` comment, T3; `inputs.sibling_place`; the `child-links` carve-out in the child-page ban, accepted from place-pages forks/child-links.md correction after the leaf review, 2026-11-19), `subroutines/units/custom-page.md` (the same carve-out); the prep spec template comment in `subroutines/prep/extract-unit-specs.md` and its Step 2.6b allowlist; `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` and its tests in `.claude/hooks/tests/ia-spine.test.ts` stage 8 (`[clt-c1]` updated with its reason); `.claude/skills/write-content/SKILL.md` subroutine catalog row for `units/custom-page` (carve-out); `.claude/skills/write-review-copy/subroutines/lanes/website.md` (T9: claims against § 5, loaded fields); `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` (T10 length line); for #844: writer-brief § 7 (link rule, replacing writers-write-the-spec-sections' D3 links bullet), any per-unit link step, minimum or own-line link placeholder left in `subroutines/units/` after writers-write-the-spec-sections, and the `kit/templates.md` "Canonical Service Area Grid Framing" subheads; a client-voice-spine website capture case with the sibling pair in `capture-website.ts`, its synthetic inputs, its committed recording and its replay in `.claude/hooks/tests/client-voice-spine.test.ts`.

Interfaces: `inputs.sibling_place: {parent_route: <route>}`. Marked: `page_role: geo_area` (parent from `parent.route`), every `page_role: geo_service`, and `page_role: city_service` whose `pages` hold no `service/<slug>` (for both: the route whose `pages` hold `service/<slug>` for its `services` entry). A marked entry with no parent: exit 1 naming the route and the IA rerun. After the pass the spec holds one `inputs.internal_links` row to the parent route with no `section`; a `child-links` row to the same route stays. Place is the spec's existing `inputs.primary_location`; no office value (#710 adds it to this field later).

State changes and consumers: `carry-wireframe-briefs.ts` is run by prep Step 5c; a new exit 1 on Buffalo-shaped plans with parentless `geo_area` entries halts prep there (recorded for local-page-plan). The internal-links list it adds to is read by § 7 and by the review lane's link checks; The added link's `anchor_text` is the parent route's page-plan `name`, a hint (#844 correction). Prep Step 2.6b's `CANONICAL_SOURCE_VIOLATION` check reads the allowlist this leaf extends. The write-batch render (`_shared/scripts/inject-context.ts`) carries writer-brief to every worker, so every render changes; No existing recording is re-recorded; the website, ecommerce, local, review and verify recordings go stale in content only (#844 B J5; leaf-review correction 2026-11-24).

Blocked by writers-write-the-spec-sections: consumes its § 4 section rule (every spec section written) and its § 5 placement of the area rule, which this leaf replaces.

Exclusions: T8 hero-minimal exemptions (writers-write-the-spec-sections); `inputs.reviews` production (page-assigned-reviews); `pest_town_facts`, per-sibling section sets and per-route office (place-pages chart); U1-U5 (wireframe-brief-control intake); the press-release library (outside writer-brief's website scope); pages already written (decision 6, consumer-side rewrite).
