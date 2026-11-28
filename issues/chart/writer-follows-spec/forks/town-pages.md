# #722 town pages are each their own page

## Question

Q1. Decision 5 locks the outcome ("Town pages are whatever they need to be, as long as each one is unique and distinguished from its siblings") and the done-when "Each town page is clearly its own page next to its siblings". What marks a page as one of several sibling place pages in a framework spec, which stage writes that mark, and what does the writer rule say?
Q2. Does this leaf depend on the place-pages chart (#709 per-sibling section sets, #710 per-route office, #711 tree parent, #719 area-fact caps), or land alone?
Q3. How is the town outcome proven without a similarity number (standing design's model-choice line)?

### Carries

Lock: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-722.md` (decision 5, done-when). The local rule T5 and the pilot table are in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/INTAKE.md` "Source: Tamdoma/tamdoma-framework#722". Spec fields today: `inputs.primary_location`, `inputs.page_brief.stem`, `inputs.area_facts`, parent lock links in `inputs.internal_links` (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` template). Signposts `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/signposts.md` (2a identity written once by the stage that knows it).

## Findings

Notes `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/claim-town-{A,B,C,D}.md`, merged in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/claim-town-merged.md` section town-pages. Fixture: `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml:20-27,243-270` (geo_area carries `office`, `area`, `parent.route`; city_service carries `services` and `parent.route` = office landing).

## Taken

A's pick under full autopilot, 2026-11-19 (signpost 2a; decision 5). Proposed final shape, pending the peers' check.

1. Mark. `write-content/scripts/carry-wireframe-briefs.ts`, which already reads the page plan, writes `inputs.sibling_place: {place, office, parent_route}` on a spec whose page-plan entry has `page_role: geo_area` (place from `area`, office from `office`, parent from `parent.route`) or `page_role: city_service` (place and office from the office it serves, parent from the `page_role: service` entry with the same `services`). Other specs carry no `sibling_place`. `place` and `office` are display labels, never slugs; Open for the plan: which IA field gives the office's display label. `parent_route` is also in `inputs.internal_links`. Listed in `kit/contracts.md`.
2. Rule, writer-brief § 4, applying when the spec has `inputs.sibling_place`: T5's body without its Buffalo trigger. Shared material is a passage whose substance would be equally true on another town's page; it is at most two sentences per section plus what an `operator` topic requires, with a pointer to `parent_route`, and a topic covered that way is not an Open item. The page leads with its own material (`place`, `office`, its `area_facts`, its `reviews`). A customer quote appears only when it names this place or is in `inputs.reviews`. Nothing repeats across the pages of a batch. The page is as long as its own material.
3. One leaf with the claim rule (B): landing the loosened rule without the town rule makes sibling copies longer (pilot row 3). No blocked-by on the #721 leaf or the place-pages chart (signpost 6a). #703, #709, #710, #711 and #719 later deepen what a town page has, with no rewrite of this rule; the leaf states those as contracts for those charts.
4. Proof: the carry script's own CLI test on a hand page plan (geo_area and city_service marked, service, hub and office pages unmarked). The claim fork's real run carries a parent service spec and two sibling town specs with different `area_facts` and one assigned review each; the reviewing seat reads them side by side, records whether each is its own page and why, and may record a sentence-overlap count as evidence, never as the verdict.

Rejected: a route list in `page_brief.siblings` (A; the writer needs the place, office and parent, not the sibling list); a boolean (C; carries nothing the rule uses); prep instructions writing the mark (D; a model re-deriving identity a script already has); the route-suffix trigger and any similarity gate.
Standing dissent: B wants blocked-by on the #721 leaf because both edit § 4.

### Correction 2026-11-19 (A's, after the combined rebuttal and check; Checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/claim-town-check-B.md`, `-C.md`, `-D.md`.)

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

### Correction 2026-11-24 (A's, applying the accepted website-at-source #844 pick: `issues/chart/website-at-source/forks/page-copy.md` Taken 2a and its correction 2026-11-23, B J2-J4, C D1)

- Point 2: "with a pointer to `parent_route`" becomes "inside a sentence about the subject that carries the `parent_route` link"; copy never mentions pages, the site, lists or where to click (writer-brief § 7 link rule, #844).
- Point 2a: the batch repeat exception drops "the spec's internal link anchors"; it reads "except the hero CTA line and verbatim client-fact text".
- Point 1, Open for the plan on the added link's anchor text source: closed. The added link's `anchor_text` is the parent route's IA name, a hint, never the link text.

### Correction 2026-11-24 (A's, after the leaf review before handoff; slots/leaf-review-2-B.md D1, D2; slots/leaf-review-2-C.md §2)

Facts at framework 11baee480a: `page_role: geo_service` (one service in one geo area, `ia-plan.ts` role table, `SERVICE-AREA-COMBO`, mapped to `service-page`) was added after this pick. Its `parent.route` is the office landing page (`geoProblems`), it holds no `pages`, and `check-page-plan` requires a city-service route for its service. Every plan `parent` is a `gbp_landing_page`, and no check fixes a city page under its service row in the tree, so neither `parent.route` nor `tree_parent` reliably names the subject's full page (B, C).

- Point 1 marked list adds every `geo_service` entry. Its `parent_route` is the route whose `pages` hold `service/<slug>` for its `services` entry, the same lookup as `city_service`; no such route stops the script with exit 1 naming the route.
- Point 1's added link: after the carry pass the spec holds one `inputs.internal_links` row to `parent_route` with no `section`, so § 4's shared-material sentence can carry it. A `child-links` row to the same route, tagged `section: child-links`, stays as well (C). Open for the plan: the order inside `carrySpec`.
- Point 4a proof: the script's tests live in `hooks/tests/ia-spine.test.ts` stage 8. `[clt-c1]` expects one link row on `/ants/buffalo-ny`, a `city_service` page the mark now adds the `/ants` link to, so that expectation is updated with its reason (B). The hand plan adds a `geo_service` entry.
Rejected: `tree_parent` or `parent.route` as the parent source (no check ties either to the service page).
