# Opening map, chart writer-follows-spec, slot B

Read 2026-11-19: INTAKE.md, forks/ (three locks, signposts Taken and Needs), destination source under `.claude/skills/` at HEAD, the Buffalo record and that repo's uncommitted diff. "Buffalo" paths are under `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/`. Blind: no other slot map read.

## 0. Shared root

Unit specs are written by a model from prose (`write-content/subroutines/prep/extract-unit-specs.md`), with four scripts for the parts that must be exact (`write-content/scripts/`: map-unit-types, allocate-area-facts, carry-wireframe-briefs, check-purchase-facts). Anything not carried by a script or named in the spec contract is either dropped (#720) or invented per project. Buffalo prep log 2026-11-19 (`.spec/workspaces/website/logs/writing/write-content/2026-11-19-buffalo-content-writing-prep-2.md`, Decision 5) lists eleven spec fields added "beyond the contract", among them `conversion`, `offices` and `section` on a link. Two locks lean on those fields (F5, F6).

## 1. Open forks

F1. #720 record shape: who turns a review's page label into a route?
- Facts. The record is a standard `## Facts` bullet list (`admin-add-business-records/SKILL.md:78`). Buffalo's has 520 lines and 55 distinct labels: 30 `Location page <Town>` (only one carries a route), 4 `Pest-by-town page <Pest> - <Town>`, 16 `Pool <Pest>`, and 5 note lines (Purpose, Gaps, two "Do not quote", "Same person on two profiles"). Each row is `<label>: <reviewer>, <stars>, <age>, <note>: "<quote>" (source: ...)`.
- O1 (pick) the framework declares the shape: an assigned row's label is the page route, a pool row's label is `Pool <service slug>`, notes use a `Note:` label. admin-add-business-records states it once, and one parser in `write-content/scripts/` reads it. Reason: the route is the only key a script can match without guessing, and page-plan routes are the approved identity. Cost: Buffalo's record must be relabelled in the consumer repo (outside the chart, signpost 7a), and an IA redo that moves a route halts prep until the record is fixed.
- O2 a model maps "Alden" or "Sanborn office" to routes at prep. Cost: a silent wrong match puts a review on the wrong town page, and no gate can see it.
- O3 key by place and service names resolved through page-plan `area` and `office`. Cost: depends on fields the local-page-plan chart has not landed, and name matching still needs alias rules.

F2. #720 carriage: rows in the spec, or a path the writer reads?
- O1 (pick) a script copies the page's rows into `inputs.reviews[]` (reviewer, stars, quote, source), as `allocate-area-facts.ts` does for `area_facts[]`. Add `reviews[]` to the allowed list in prep Step 2.6b. Reason: the batch worker reads only `source_paths` (`write-batch/SKILL.md:73`), and a path gives every worker all 520 lines and lets it quote another page's review. Cost: one script, one contract paragraph, one Step 2.6b word.
- O2 add the file to `source_paths` (the voc pattern, `extract-unit-specs.md:158`). Cost: the assignment is not enforced, which is the reported defect.

F3. #720 a page with no assigned review, and a route the plan lacks.
- O1 (pick) no row means `inputs.reviews: []` and the writer behaves as today. An assigned route missing from the page plan halts prep with the route named. A pool label that matches no service halts too. Reason: an absent assignment is a valid state (Buffalo "Gaps": tick and mosquito pages have none), and a wrong key is not.
- O2 halt on any reviews-section page with no rows. Cost: blocks every site without the record.

F4. #720 pools. The lock covers reviews "assigned to a page". Pools assign to a service, "for pages added later" (record Purpose line).
- Fact: 48 of 52 Buffalo pest-in-town pages and all 12 service pages have no page row. Supply cannot give each page its own: 27 bed bug reviews for 25 bed bug town pages at 3-6 each, 4 cockroach reviews in all.
- O1 (pick) this chart carries page rows only. Pool allocation is recorded as a separate report for the place-pages chart, next to #719, because it is the same allocator question (quota, no repeat, exhaustion). Cost: most Buffalo pest pages gain nothing from this leaf.
- O2 the same script allocates pools best-first with no repeat. Cost: a design the lock does not cover, built on supply that runs out.
- Also unowned: `customers/google-reviews-by-service.md` (Buffalo, 2026-11-10) has the same gap and no lock. Report it, do not build it.

F5. #720 writer rule: where do carried reviews go?
- O1 (pick) one sentence in writer-brief § 2: when `inputs.reviews` has rows, every row is quoted word for word, once, in the section whose brief asks for reviews, and no other customer quote stands in that section. Reason: section ids are evidence-derived, so no script can name the section. Cost: a model rule, which write-review-copy already backs ("a sourced quote the brief says to build on, dropped, is a brief miss", `write-review-copy/SKILL.md:123`).
- O2 prep tags a section id per row. Cost: prep has to guess which section is the reviews one.

F6. #718 and #721 inside `custom-page.md` Step 4.
- Fact: #721 D4 replaces Step 4 and Step 5 with one step and a keep-list for custom-page (the child-page rule). The Buffalo diff shows that exact result. #718 edit 2 adds a "Status pages" block to the same step. The keep-list does not name it.
- O1 (pick) #721 lands first and #718 adds its block under the new "Write the Page" step as a page-type constraint. Reason: the block constrains, it adds no section, so it fits D1's "a unit's page-type rules add constraints". Cost: #718 waits for #721.
- O2 #718 first. Cost: #721 then has to carry a block its lock does not list.

F7. #718 "no hook" against #721's fixed hero.
- O1 (pick) the status block says the page's hero is written as `hero-minimal` form (H1 plus what the brief asks) whatever the hero id is. Cost: one clause. O2 rely on wireframing to always emit `hero-minimal`. Buffalo does (stem `secondary-form`, `wireframes/briefs/secondary-form.yaml`), but nothing forces it.

## 2. Findings against locks (facts, with consequence if built as written)

L1. #721 D4 core-contact rule names `inputs.offices` and `inputs.conversion` and says "List both in Input". Neither field exists in framework prep or contracts (grep 2026-11-19: 0 hits in `extract-unit-specs.md`, `kit/contracts.md`, `core-contact.md`). They are Buffalo-only fields (section 0). Consequence: every framework contact unit would require two inputs no prep writes, and under D7 fail on them. Smallest repair inside the lock's intent: name the fields framework prep does write for phone, address and hours, or mark both used-when-present.
L2. #718 status block asks for a phone number and a response time "only from a record". The custom-page spec carries neither (`extract-unit-specs.md` § Custom Page Fields: `page_title` and `has_child_pages` only), and the lock adds no spec field. Consequence: writer-brief § 5 makes the writer leave both out, so a confirmation page says only that the request arrived. Acceptable if the block says "when the spec carries it". A done-criterion must not require the phone.
L3. #718 done test passes at the mapper only. Prep then still needs a wireframe stem and a meta-mapping H1 for the route (`carry-wireframe-briefs.ts`: `ROUTE_STEM_MISSING`, `H1_MISSING`). Buffalo has both for `/thank-you` (`meta-mapping.md:189`), so the full path works there. The leaf should prove the carry step too, not only the mapper.
L4. #718 edit 1 flips an existing test: `hooks/tests/map-unit-types.test.ts:163-173` asserts that `/careers` and `/help` SECONDARY rows are refused. It must change in the same leaf.
L5. #721 D1 keeps "covers every `required_topics` entry". Until #712 lands (another chart), a competitor claim in a required topic is an order to write it, and `writer-brief.md:27` allows claims from "the unit spec". No change asked here. The #712 leaf must edit the text this chart lands.
L6. #721 G1 changes `check-writing-pages.ts:276` to match `^hero(-|$)` and compare the H1 with `inputs.seo.h1`. A `hero-minimal` legal page then needs an H1 in the hero, which today's `legal-page.md` does not write (no marker at all). D4's legal Step 2 covers it. Both must land in one leaf or legal pages go red.

## 3. Practitioner questions

P1. Which field does a framework contact page copy phone and hours from today (L1)? Read `core-contact.md` Input before writing D4's sentence.
P2. Do reviewer names pass `proper-noun-source`? `check-writing-pages.ts:116-122` builds the allowlist from a proper-noun evidence path, not from spec inputs. If `inputs.reviews` names are not in that evidence, every page with reviews fails verify. Probe before fixing the shape.
P3. Does any composition or build step expect testimonials from a canonical source? `docs/canonical-data-sources.md` has no testimonial row (grep, 0 hits), so the writer's markdown is the source. Confirm with one composition contract read.
P4. Which of the 17 unit files differ from the 6 Buffalo patched? The Buffalo diff covers service, location, custom, homepage, contact and legal (10 files, 65 insertions, 315 deletions). The other 11 have no reviewed text and carry the scope-specific rules D4 lists (product, commerce-functional).
P5. What do hook tests pin? `custom-page-registration.test.ts` pins prep "Step 4: Determine Unit Types" only. `research-route.test.ts:75-78` pins `location-page.md` `inputs.area_facts`. `context-build.ts:250-253` injects `kit/quickref.md`, so D5's deletion changes every rendered worker.
P6. Does a mid-run project survive? Specs written before this chart keep working, because the new writer text reads only fields prep already carries since f84bcd4d3 (2026-11-17). A project whose specs predate that commit has no `inputs.sections` and must rerun prep. State it in the leaf, no fallback (signposts Account).
P7. Review rows hold personal names in client copy. One Buffalo line bans a review for a street address. A `Note:` row is prose a script cannot apply, so the record's assigned rows must already exclude such reviews.

## 4. Pitfalls over the lifetime

T1. Rule copies drift again. Removed by: D1 text lives only in writer-brief § 4, and the done-criterion is on the rendered worker (no section id other than the spec's), not on the unit file wording.
T2. Batch size. Service pages go from about 5 to 14-18 sections, and Buffalo batches hold 8 units (prep log: "17 batches of up to 8 units"), about 14,600 summed `word_ceiling` words per worker (#721 intake, not measured). Removed by: one measured service batch as a probe in the #721 leaf, and if it fails, a smaller batch setting, not a writer change.
T3. A status page is detected by brief wording ("report an outcome"). A brief that words it differently gets sales copy. Removed by: the model's recorded choice in the log (status form used: yes or no, and why). No enum (lock rejects one).
T4. Review reuse across pages. Removed by: the parser halts when one reviewer and quote pair is assigned to two routes. That is the record's own stated rule ("no review appears on two location pages").
T5. Stale routes after an IA redo. Removed by: F3 halt naming the route.
T6. `inputs.reviews` becomes one more ad-hoc field unless the spec contract lists it. Removed by: the contract paragraph in `kit/contracts.md` and the Step 2.6b allowed list, same leaf.
T7. Required-input lists (D7) cut too far or not enough. Removed by: a done-criterion per unit type that a spec holding only the D7 fields validates, proven on one hand spec per type.
T8. Deleting `kit/templates.md` lines by number (D5) is unsafe if HEAD differs from release 33ddfafc. Removed by: the leaf deletes by heading (the per-type skeletons), keeps Reusable Blocks, and checks nothing else references the removed headings.
T9. SECONDARY now always maps, so a mistyped row (a service typed SECONDARY) gets a custom page silently. Accepted: the IA checkpoint owns types, and #703's refusal covers unmapped types. No new guard.

## 5. Proof per leaf

| Leaf | Script or model | Cheapest catching test | Paid model run |
|---|---|---|---|
| mapper (#718 edit 1) | script | `map-unit-types.test.ts`: LOCAL `/thank-you` and `/form-error` map to `custom-page`, `/privacy` to `legal-page`, NATIONAL `/careers` and ECOMMERCE `/returns` map with no `UNMAPPED_IA_PAGE`. Flip lines 163-173. | no |
| status block (#718 edit 2) | model | Render a custom-page worker and assert the block text is present. Behaviour (40-80 words, no hook) needs one written unit from a hand spec with a `secondary-form` style brief. | yes, 1 unit, optional. The lock's done test is the mapper only. |
| writer rule (#721) | model text, plus script for G1 | Render write-batch workers for service, location, legal and contact units and assert no fixed section id, no "Minimum N", no quickref templates. `check-writing-pages` test: `hero-minimal` page with and without H1, and H1 differing from `inputs.seo.h1`. | yes. The lock's "page written from `bed-bugs.yaml` carries all 18 sections" and the `hero-minimal` legal page need 2 written units. Use a synthetic 18-section spec (no client text), covered by Needs N1. |
| reviews carry (#720) | script | Unit test on the parser and carry: assigned route gets its rows, unassigned gets `[]`, unknown route halts, duplicate assignment halts, note rows ignored. Synthetic names and text (Needs N6). | no for carry. The writer sentence (F5) is proven by render only, or by 1 written unit, optional. |

## 6. Proposed leaves

1. `writer-spec-sections` (#721). D1-D7 and G1-G3 across writer-brief, 17 unit files, quickref, templates, SKILL.md, `kit/contracts.md`, `check-writing-pages.ts`. Includes the L1 repair and the T2 probe. One leaf: D4 and G1 cannot land apart (L6). Blocked by: none.
2. `secondary-page-mapper` (#718 edit 1). `map-unit-types.ts`, its test, plus the carry-step proof (L3). Blocked by: none.
3. `status-page-copy` (#718 edit 2). The block under custom-page's new single step, with F7 and L2 wording. Blocked by: 1 (it edits the step leaf 1 creates).
4. `page-reviews-carry` (#720). Record shape in admin-add-business-records and `_shared/business-data-discovery.md:32`, parser and carry script, Step 2.6b, spec contract, writer-brief § 2 sentence (F1-F5). Blocked by: 1 (writer-brief is rewritten there).

Reported, not built here: review pools and `google-reviews-by-service.md` (F4), for the place-pages chart or a new seed.
