# Design: writers-write-the-spec-sections

## Binding decisions, verbatim

Copied from the chart `issues/chart/writer-follows-spec/`. Seed-decision Taken sections are copied whole; A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #721 (forks/seed-decision-721.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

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

#### Gaps found in review, part of the same fix
- G1. `test-verify/scripts/check-writing-pages.ts:276` tests the H1 only when a marker is literally `hero`. 15 of 131 live pages start with `hero-centered` or `hero-minimal` and get no H1 check. Nothing compares the H1 with `inputs.seo.h1`. Match `^hero(-|$)` and compare.
- G2. `kit/contracts.md:322-359` ("Required Sections (All Pages)", "Section Markers") still shows `service-intro` and `faq` as the page shape, and `:374` points batch workers to `kit/templates.md`, which they cannot read.
- G3. `kit/contracts.md` legal required-inputs and "Legal Pages" structural requirements do not list `seo.h1` or `sections`.

#### Rejected
- Pasting `custom-page.md` Step 4 into all 17 files: that makes 17 copies of one rule, which is how they drifted, and the pasted example hard-codes `<!-- section: hero -->`.
- A new shared kit file or subroutine plus a `context-build.ts` change: writer-brief is already injected everywhere.
- Collapsing the 17 unit files into one: it touches `batch.units`, `context_loading`, variants, the catalog and tests, with no behaviour gain.
- A test or lint that scans unit files for "Write X Section" steps: once the steps are gone it tests wording only, and `check-writing-pages.ts` already catches missing, unknown and out-of-order sections.

Done when: a rendered write-batch worker for a service, location, legal and contact unit holds no fixed section list, no hard-coded section id and no minimum link count. A page written from `bed-bugs.yaml` carries all 18 spec sections in order and passes `check-writing-pages.ts`. A `hero-minimal` legal page has an H1 and the date, with no hook or CTA.

seed decision from Tamdoma/tamdoma-framework#721, taken at import on 2026-11-19, not asked, decided by ivanjuras

#### Correction 2026-11-19 (A's, under the operator's late message "if you find holes in my decisions, you can fight it and come up with better solutions")

The text above stays as taken. The corrections A made, with their facts and consequences, are in forks/writer-spec-lock-findings.md Taken points 1-3 (core-contact field names, `word_ceiling` never a cap, "as far as § 5 allows"). Everything else in the decision binds as written.

### 721 findings against the lock (forks/writer-spec-lock-findings.md, Taken)

A's pick under full autopilot, 2026-11-19 (signposts 2a, 4a; operator late message allows fighting holes in decisions). Corrections to the #721 lock, each A's under that message, each with the fact and consequence above:

1. core-contact copies phone, email, address and hours as written from `inputs.phone`, `inputs.email`, `inputs.address` and `inputs.hours`, the names its Input already lists, all used-when-present. Built as written, every framework contact unit would require `inputs.offices` and `inputs.conversion`, which no framework prep writes.
2. D1's "and stays within `word_ceiling` words when that is a number" is replaced by the operator-approved local sentences: a section has no paragraph limit and no word limit; `word_ceiling` is the usual length under one competitor heading, never a cap, and a section with several subjects runs past it. Built as written, a 30-word ceiling over 12 required links cannot be met.
3. D1 says "covers every `required_topics` entry as far as § 5 allows", as applied locally. The rest of the local § 5 rewrite stays with #712 and the Buffalo agent's coming seed; the town-page block stays with the place-pages chart.
4. Locked done-test reading: "all 18 spec sections" is met by a synthetic spec shaped like Buffalo's service specs with 18 sections (Buffalo service specs carry 6, 16 or 18). No client text enters the framework.
5. G1: a page whose spec has a `^hero(-|$)` first section and no `inputs.seo.h1`, or whose H1 differs from it, gets a `structure` finding on that page. It never throws. The fixtures gain `seo.h1`.
6. D5 deletes by heading, then checks no live pointer names a removed heading. D6 is anchored by text (now `SKILL.md:318-320`). G1 and the legal Step 2 land in one leaf. The rendered-worker criterion is read by the reviewing seat, never a grep gate.
7. Proof: script tests for G1; rendered workers for service, location, legal and contact units read by the reviewer; one bounded real write-batch run on the synthetic service spec and a `hero-minimal` legal spec (needs N1).

Rejected: landing D1 verbatim (fact 2); copying the local § 5 rewrite now (C; another issue's design); a required-input throw for `seo.h1` (one legacy spec would stop findings for every page).
Standing dissent: D wants "a section brief is not a record" in § 4 too (X7); answered by point 3, which removes the conflict without moving #712's definition.

#### Correction 2026-11-19 (A's, after the final-shape check and seed #722; Final-shape checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/final-check-B.md`, `-C.md`, `-D.md` (brief `final-check-brief-<X>.md`).)

- Point 1 becomes: core-contact copies phone numbers from `inputs.offices` (written by prep from `facts/gbp-profiles.yaml`, owned by the status-pages leaf), and email, address and hours from `inputs.email`, `inputs.address` and `inputs.hours`, used when present. `inputs.conversion` is dropped: the framework has no record shape for it (B X5, D D4).
- Points 2 and 3 are now the operator's, by seed decision #722 decision 2 (`forks/seed-decision-722.md`): the D1 clause "and stays within `word_ceiling` words when that is a number" becomes "it covers every `required_topics` entry as far as § 5 allows". This leaf lands that clause. The T1 subject paragraph, § 5 (T2) and the `word_ceiling` comments land in the #722 leaf (`forks/claim-rule.md`).
- Point 5 addition: the retired-rules expectation that a slug-derived H1 gives no finding is superseded by G1 and flips on purpose, with its reason (D D6, C). G1 compares the H1 only when the hero marker is present; a missing hero marker stays the existing section-missing finding (C).
- Added: `kit/contracts.md`'s hero display-line rule exempts a `hero-minimal` hero, so the locked `hero-minimal` legal page needs no hook (#722 T8).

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

### Refresh 2026-11-24 (A's, before handoff, framework 11baee480a)

Facts at HEAD that change how the decisions above apply. The decisions stand.

- Line anchors moved; every anchor above is read by its text. D6's two lines are now `SKILL.md:320` and `:322`. G1's literal-`hero` H1 test is now `check-writing-pages.ts:285`, and sections are split by `page-sections` (efd4f43814), which also flags a heading-only section as blank. G2's "Required Sections (All Pages)" and "Section Markers" blocks are `kit/contracts.md:328-358`, and its templates pointer is `:380`.
- `inputs.offices` landed with status-pages-get-a-writer (3470d74128): prep's "Office phones (all scopes)" paragraph in `subroutines/prep/extract-unit-specs.md` Step 2 writes `inputs.offices` on `custom-page` units only. Under forks/writer-spec-lock-findings.md's correction after the #718 leaf review, this leaf, landing second, widens that one paragraph to `core-contact` units too and lists the field in core-contact's Input; no second copy of the instruction is written.
- writer-brief § 5 now holds the "Area rows tie to the page topic (lock #724)" paragraph (4e938c3674). D2 moves the four unit copies of the area-row use rule (`service-page.md`, `location-page.md`, `core-homepage.md`, `core-contact.md`) into § 5 beside it and leaves the #724 paragraph unchanged. `location-page.md`'s "[Area facts ... per writer-brief § 5]" placeholder goes with D4's section lists.
- `core-homepage.md` Step 2 and `custom-page.md` Step 4 already write one section per `inputs.sections` id but still say "at most `word_ceiling` words"; D4's single step replaces both.
- D4's "Display-line mapping" paragraphs sit in `industry-page.md`, `service-page.md`, `solution-page.md`, `custom-page.md` and `location-page.md`.

### Correction 2026-11-24 (A's, after the leaf review before handoff; slots/leaf-review-2-B.md, slots/leaf-review-2-C.md)

- D5: `kit/templates.md` keeps only Reusable Blocks, so its `## Section Marker Reference` block, which hard-codes `hero` with an H2 and `service-intro`, goes with the skeletons (C).
- D4 in `custom-page.md`: the merged **Status pages.** block stays under the single Write the Page step, and its precedence clause names the hero form in writer-brief § 4 instead of "the hero template and display-line mapping above" (C).
- Proof surfaces: the new case in `capture-website.ts` (its `CASES` list and runner), its synthetic inputs under `.claude/hooks/tests/fixtures/client-voice-spine/`, and its replay in `.claude/hooks/tests/client-voice-spine.test.ts` are owned (C).
- Recordings: no existing recording is re-recorded. Tests replay recordings without a model; the three `check-writing-pages.ts` replays (website `happy` and `review/website/after`) start every page with `hero` and match `seo.h1` (B dry run, 24 + 6 pages). Website happy, refine, repair, rewrite, `review/website`, `verify/website`, the ecommerce cases and `local/` go stale in content only. The grant covers only the leaf's own case, and re-recording `happy` would force four more captures under `client-voice-spine.test.ts` stage 6 `(e)` (B D5, C).

### Exclusions

- forks/claim-rule.md and forks/town-pages.md belong to writers-write-full-unique-pages, which lands T1's subject paragraph, § 5 and the town-page rule after this leaf; from seed #722 this leaf lands only decision 2's clause swap in the section rule and T8 (hero-minimal exemptions).
- forks/status-page-order.md: status-pages-get-a-writer has merged; this leaf only widens its prep paragraph to `core-contact` units (refresh above).
- forks/review-assignment.md belongs to page-assigned-reviews.
- forks/write-batch-budget.md is Off route; the real run records words per unit as evidence only.

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: G1 is mechanical with one right answer (verbatim H1 against `inputs.seo.h1`) and is proven by the checker's own CLI test with deliberate breaks; the retired-rules expectation it contradicts is deleted with its reason. Whether a worker writes the spec's sections well is the model's choice: the locked done test is read by the reviewing seat on the rendered workers and on one real write-batch run, recorded once under the grant as a committed client-voice-spine case, replayed by the spine test, never hand-patched. The run is one capture invocation. Its prep, write and verify sessions run in order in one scratch consumer because each reads the workspace the one before wrote, and that workspace is the shared resource that forces the order. No text scan stands in for the render reading. Fixtures are synthetic, shaped like Buffalo's `bed-bugs.yaml`, with no client text.

## Held disagreements

- not a decision, the decision stands. Against seed decision #721 D4's custom-page sentence "A section whose brief asks for a line or link per child page gets framing copy only." Fact: `carry-wireframe-briefs.ts` now writes `section: child-links` rows and D3's § 7 bullet places every `inputs.internal_links` entry in its `section`. Evidence: `arch-create-wireframe/libraries/section-patterns.md` `child-links`; forks/seed-decision-721.md Finding 2026-11-24. Consequence: until writers-write-full-unique-pages lands its `child-links` carve-out over this sentence, a hub page gets two rules that disagree. Raised by B, 2026-11-24. State: unanswered; built as written.

## Leaf architecture

Owned surfaces: `.claude/skills/write-content/libraries/writer-brief.md` § 4 section rule (D1, with the clause swap from seed decision #722 decision 2), § 7 (D3); the 17 files under `.claude/skills/write-content/subroutines/units/` (D2, D4, D7); `.claude/skills/write-content/kit/quickref.md` and `kit/templates.md` (D5, by heading); `.claude/skills/write-content/SKILL.md` (D6, anchored by text, now near `:318-320`); `.claude/skills/write-content/kit/contracts.md` (G2, G3, hero-minimal display-line exemption); `.claude/skills/test-verify/scripts/check-writing-pages.ts` (G1) and its fixtures and CLI test; the "Office phones (all scopes)" paragraph in `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 2 (widened to `core-contact` units); a new client-voice-spine website capture case in `capture-website.ts`, its synthetic inputs, its committed recording and its replay in `.claude/hooks/tests/client-voice-spine.test.ts`.

Interfaces: G1 matches the first section id `^hero(-|$)`, compares its `# ` H1 with `inputs.seo.h1` verbatim, and reports a `structure` finding on that page when they differ or `inputs.seo.h1` is missing; it compares only when the hero marker is present (a missing marker stays the existing section-missing finding) and never throws for it. `readSpec` reads `inputs.seo.h1` beside `inputs.sections`.

State changes and consumers: `.claude/skills/_shared/scripts/context-build.ts` injects `kit/quickref.md` into every rendered worker, so D5 changes every render. Hook tests that pin removed unit text are false expectations and are deleted or flipped with their reason: the retired-rules expectation that a slug-derived H1 gives no finding flips under G1; `research-route.test.ts` pins location-page's `inputs.area_facts` input line, which D2 keeps; `custom-page-registration.test.ts` pins prep "Step 4: Determine Unit Types" and quickref scope trees, which must survive D5. The three `check-writing-pages` fixtures gain `seo.h1`. Recordings under `.claude/hooks/tests/fixtures/client-voice-spine/` were made under the old instructions; none is re-recorded (correction 2026-11-24).

Proof run: one new capture case in `capture-website.ts` (synthetic project: an 18-section service spec shaped like Buffalo's `bed-bugs.yaml` and a `hero-minimal` legal spec, no client text), recorded once by a real run under the grant, replayed by the spine test, then `check-writing-pages.ts` over both pages.

Exclusions: the T1 subject paragraph, § 5 claim rule and town-page rule (writers-write-full-unique-pages leaf); the "Area rows tie to the page topic (lock #724)" paragraph (kept unchanged); the Status pages block (merged with status-pages-get-a-writer); write-batch batch sizing (Off route).
