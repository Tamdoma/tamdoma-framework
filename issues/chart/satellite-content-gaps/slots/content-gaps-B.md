# Fork notes: content-gaps, slot B (2026-12-03)

Blind notes. Read: INTAKE.md, the fork's Question and Carries, map-merged.md, map-rebuttal-B.md, map-rebuttal-C.md, standing-design.md, LESSONS.md `cross-site-repeat-fix-layer`, and the source cited below at HEAD 8db219ee4b. Not read: any other slot file of this chart, the consumer repo. Paths are relative to `.claude/skills/` unless they start with another root.

Evidence tiers: **S** read in current source today. **R** stated by an unverified report in INTAKE.md. **I** my inference, not observed.

## Q1 · #1004 thank-you intents

### Pick

thank_you briefs carry no `direction` at all. Contact keeps its free intents.

- `write-satellite-content/scripts/page-brief.ts:153` already omits `direction` for one kind (`dilutor_choice`). thank_you joins that condition. The brief schema needs no change, because `direction` is an optional key and `section_intents` stays required inside it (`write-satellite-content/data/page-brief.schema.json:176-183`).
- `write-satellite-content/scripts/check-editorial-direction.ts:67-70` stops requiring an entry for thank_you.
- `write-satellite-content/subroutines/phases/prep.md:38` asks for intents for every page kind except thank_you.
- `write-satellite-content/subroutines/targeted/page-kind-thank_you.md` drops lines 10 and 20. Its two duties (lines 17-18) read only `editorial_identity.voice` and `topic_focus`, so the page loses no input it uses.
- The gate and the brief builder read the "kinds without direction" set from one exported definition in `scripts/editorial-direction.ts` (standing design: writer and checker share one rule definition).
- A stored legacy thank_you entry stays valid and unread. `DIRECTION_SCHEMA` allows any kind key (`editorial-direction.ts:26-33`), and the cross-site collision loop skips a kind when either side is undefined (`check-editorial-direction.ts:161`). No migration (signpost 5a).

Reason: the forbidden topic is the thank-you page's default subject. All five sites chose "confirm receipt" (R). The page has two fixed duties and is `noindex` (`page-kind-thank_you.md:24`), so a free section plan adds nothing the page-kind file does not already fix.

Cost: thank_you briefs lose `reader_purpose` and `required_facts`. Tests change: `test/direction-instructions.test.ts:46` and `:269` require the token `direction.` in every page-kind file, and `test/prepare-briefs.test.ts:2241-2256` expects `direction` on every brief. Both are false expectations for thank_you after the cut.

Contact is not the same class on current evidence. The identical silence paragraph (`page-kind-contact.md:23`) forbids one possible move, not the page's default one. Contact has legitimate free moves (who should write, what to include) and three duties that vary by `entity_intake` (`page-kind-contact.md:17-19`). No report shows a contact intent asking for a receipt or reply promise (R: the review log flagged thank_you only). Signpost 7a charts only a seen defect.

### Rejected

- **Precedence line (A, D4).** The page rule is already absolute ("never claim receipt", `page-kind-thank_you.md:22`) and all five writers followed it (R). The stored contradiction and the per-round review findings stay, because prep still writes the intent and `page-brief.ts:157` still copies it.
- **Keep `direction`, drop only `section_intents` for thank_you.** This makes `section_intents` optional in the brief schema for every kind. A weaker contract for 15 kinds to keep two fields thank_you does not use.
- **Contact in the same cut.** Removes legitimate variety from an indexed page with no observed defect.
- **A content check on intents.** Intent meaning is a model's choice (standing design, model-choice line). A keyword list for "arrived/received" is a proxy and grows.

### Evidence

- S: `page-brief.ts:153-158`, `editorial-direction.ts:26-33,52-62`, `check-editorial-direction.ts:67-70,158-164`, `prep.md:38`, `page-kind-thank_you.md:10,17-24`, `page-kind-contact.md:17-23`, `page-brief.schema.json:176-183`, `test/direction-instructions.test.ts:46`.
- R: five thank-you intents asking for receipt confirmation, reviewer flags on every site (INTAKE #1004 Observation).
- I: contact intents on that network are clean. Not checked.

### Pitfalls

- A contact intent can still ask for a reply promise. Removed by: the check in "Unasked question" below. If it finds one, contact joins the cut.
- `kit/quickref.md:34` and `write-review-copy/subroutines/lanes/satellite.md:11` speak of the brief's `direction` as always present. Removed by: grep `direction` across the skill's kit and the review lane in the same diff.
- A test pinning "every kind has intents". Removed by: rewrite as a false expectation with its reason.

### Unasked question

Do the five stored `editorial-direction.json` files carry a contact intent about what happens after sending (reply, response, hearing back)? One grep in the consumer network decides whether contact is in the class.

## Q2 · #1006 research_method texts

### Pick

Rule: **a `research_method` says what the writer does with the sources a page cites. It names no kind of source, record or figure the site would have to hold.** Test per text: is the sentence still true for a site whose citations are any set of pages?

The source of the rule is the citation contract. A frozen citation is `url`, `title`, `publisher` (`_shared/scripts/site-draws.ts:611-622`). No field records a source kind, so no method that names a kind can be known true at the draw. A narrower list ("prices, fees, complaints") is a likelihood guess. It would pass "official rules" or "regional data" on a network that cites neither.

Applied to `arch-define-entity/data/editorial-identities.json`:

| id | verdict | words that fail |
|---|---|---|
| ed-01 | change | official rules, independent checklists |
| ed-02 | change | official instructions and requirement lists, what practitioners publish |
| ed-03 | change | fee schedules, agreement terms, consumer complaint records |
| ed-04 | change | documented outcomes and care schedules |
| ed-05 | change | primary documents |
| ed-06 | change | price ranges, official fee schedules, "reconstructs realistic totals" |
| ed-07 | change | professional bodies, official guidance |
| ed-08 | change | offer terms, independent studies |
| ed-09 | change | regional data, independent local reporting |
| ed-10 | stay | none |
| ed-11 | change | sample agreements and terms |
| ed-12 | change | documented complex cases |
| ed-13 | change | safety data, official requirements |
| ed-14 | stay | none |
| ed-15 | change | documented complaints and failure reports |
| ed-16 | change | published pricing, independent sources |
| ed-17 | change | documented cases |
| ed-18 | change | independent standards, documented evidence |
| ed-19 | change | rate guides and cost databases, "explains the spread" |
| ed-20 | change | published standards, professional guidance |

18 change, 2 stay, all 20 ids kept. Each rewrite keeps the handling half of the sentence and drops the source half. Example shapes, wording left to the leaf's writer: ed-15 "Works backward from a failure to the earliest sign a reader could have caught." ed-01 "Checks each source against the others and says where they disagree."

The About and home pages keep stating the method. After the rewrite the statement is a description of how the pages are written, and it is true because every brief carries the method as a writer input (`write-satellite-content/scripts/page-brief.ts:150`). `page-kind-about.md:19` and `page-kind-home.md:19` do not change.

Cost: 18 text edits in one JSON file. The methods read more alike, which signpost 2a accepts. My map rebuttal R5 named a shorter set, and the rule applied in full is wider than that.

### Rejected

- **A fixed set of six or seven ids.** No rule produces it. It leaves ed-04, ed-12, ed-17 ("documented cases") and the "official" methods, which fail the same way ed-15 did.
- **Drop the method statement from pages, keep the texts.** The text still reaches every brief and still shapes the intents prep writes. INTAKE #1006 reports "documented complaints" in site-4's `editorial-direction.json` and briefs (R). The writer is still steered toward evidence the site lacks.
- **Drop the statement and rewrite.** Two cuts for one defect. After the rewrite the statement is true.
- **A draw that reads citations.** Citations carry no kind field, so the draw would need a model to classify sources. That is a new judgment layer (signpost 1a), and it shrinks the pool per network against `assertIdentityPoolFits` (`arch-plan-satellite-network/scripts/network-plan.ts:1101`).
- **A gate comparing the About page with the site's pages.** A downstream model veto (signpost 1a, loop B1).

### Evidence

- S: the 20 texts read today. Citation shape `site-draws.ts:611-622`. Method in every brief `page-brief.ts:150`. About and home identity lines `page-kind-about.md:19`, `page-kind-home.md:19`. Pool size refusal `network-plan.ts:1101`. Snapshot keep `network-plan.ts:1104-1106`.
- R: ed-06 and ed-15 published with no matching evidence (INTAKE #1006 Observation).
- I: the handling-only texts stay distinct enough across 20 ids. Unproven until written.

### Pitfalls

- Deployed sites keep the old text. A snapshot-kept persona is staged from the snapshot, "so pool or naming-rule edits cannot move a deployed persona" (`network-plan.ts:1104-1106`). The fix reaches new draws only. On the reported network a rewrite of site-4 or site-5 restores the old method. Removed by: nothing inside signpost 5a. The chart states it as an accepted limit, or the operator answers the unasked question below.
- A test holding an identity text as a literal: `arch-define-entity/test/select-identity.test.ts:75` carries the ed-03 sentence. Removed by: the leaf checks whether it compares against the pool and proves an existing network's draw is unchanged (ids and order untouched).
- The set drifting back to source words in a later edit. Removed by: the rule written once beside the pool, in the place the pool's other authoring rules live. No script check, since "names a source kind" is a model's reading.

### Unasked questions

- `topic_focus` promises content the same way. ed-06: "Line-item cost breakdowns, hidden fees, and where quotes diverge from final bills". ed-19: "Pricing mechanics". The About page states `topic_focus` as an identity statement too (`page-kind-about.md:19`). A site with no price on any page still says it covers cost breakdowns. Is that in this fork, or left until reported? My view: a topic can be covered without figures, so it is a weaker claim than a method. I would leave it out and record it.
- Should the two deployed sites of the reported network get the corrected method on their next rewrite? That needs an operator-run step outside the leaf, since 5a forbids a migration layer.

## Q3 · #1007 within-site repeats

### Pick

Two parts, split the way the cross-site lane is already split (`write-satellite-content/subroutines/phases/verify.md:58`).

**Floor: exact headings.** Two pages of one site carrying the same normalized heading is a finding on the carrier page.

- Bound: any repeat, meaning two pages. No number is chosen. The source is the report's expected behavior, "reports repeated headings and opening frames within one site, as it already does across sites" (R, INTAKE #1007), and the cross-site floor's own bound, which is any repeat across two sites (`_shared/libraries/network-text/index.ts:1116`). A bound of three has no named source, so under the standing design a consultant or the door cannot supply it.
- Identity: `normalizeSentence` equality, as today (`index.ts:850-855`). One right answer.
- Scope: `field: 'heading'` entries from page bodies only, same site, different page. Not body sentences, not titles, labels or chrome. A page's planned title and its nav label match by design, so widening the whole grouping to same-site pairs would flood.
- Exemptions: by heading only. The existing one stays: section-root display titles (`index.ts:854`). No page-kind file mandates a heading text (grep of `subroutines/targeted/page-kind-*.md` today), so no new exemption exists to write. No exemption by page kind: the report lists site-4's five provider profiles sharing six H2s as a defect (R).
- Place: `repeatGroups` (`index.ts:1104-1123`) and `hasPair` (`index.ts:1135-1136`), which today require a different `siteId`. One grouping serves verify and the render gate.
- Repair: one new record in `write-satellite-content/scripts/finding-records.ts` beside line 57, kind `paragraphs`, remedy "rewrite the named heading from this page's own subject". It is listed in `subroutines/targeted/repair-paragraphs.md:19`. The emit branch at `scripts/verify-network.ts:1506-1508` picks the code by whether the peers are the same site.
- Keeper: the first page in manifest order keeps its heading, the rest are flagged. Eight pages then make seven repairs, and a deployed read-only page is always the keeper because only writable pages are carriers (`index.ts:1125-1133`).

**Judge: opening and framing shapes.** `subroutines/shared/cross-site-copy-rule.md` Rule line 1 and 2 widen from "another network site" to "another page, on this site or another network site". `verify.md:35` and `:58` follow. The judge already reads every page's `opening_paragraph` and `heading_sequence` per site (`verify-network.ts:1455-1465`), so it needs no new evidence. The site-5 case is a shared prefix with different endings. A script can match it only with a word count or a similarity score, which the standing design gives to the model.

Reason: the judge saw the repeats and left them as "within-site voice" (R) because its rule says cross-site. The exact part belongs on the floor (LESSONS `cross-site-repeat-fix-layer`, `learnings/LESSONS.md:189`). The shape part has no one right answer.

Cost: one grouping condition, one finding record, one emit branch, one rule file edit, two lines of verify.md. On the next verify run of a writable network every existing within-site heading repeat becomes a repair. The report's last manual round renamed 51 headings on 35 pages (R), so the first run on an old draft is large.

#729 is not the same job under signpost 3a. `test-verify/scripts/find-repeated-passages.ts:1-5` reads website markdown through a manifest, compares sentences of 12 or more words within one `page_type`, never compares headings, and hands candidates to a model with an exit code that "never reports them". Different input shape, different unit, different authority. Keep apart.

### Rejected

- **Judge only (A, D5).** Repeats the measured failure: heading repeats sent only to the judge grew the repair loop from 39 to 101 entries (`LESSONS.md:189`). Signpost 1a names #1007 as a deterministic floor.
- **Floor at three or more pages (my map position).** The number has no source. I withdraw it.
- **Floor for openings by shared prefix.** Needs a prefix length. No source for it.
- **Floor for within-site body sentences.** No report shows it. Signpost 7a.
- **Exempt provider profiles (C).** Keeps a reported defect.
- **A separate pass over copy-evidence.json in verify-network.ts.** A second grouping beside `repeatGroups`, and the render gate would not share the rule.
- **Share code with #729.** See above.

### Evidence

- S: `index.ts:1104-1123,1125-1143,850-855`, `verify-network.ts:1455-1465,1481-1527`, `finding-records.ts:57-59`, `verify.md:35,49,58,92`, `cross-site-copy-rule.md` Rule, `find-repeated-passages.ts:1-18`, `_shared/libraries/network-text/gate.ts:140`, `dev-render-satellite/scripts/render-sites.ts:641`, `LESSONS.md:189` (2026-10-29).
- R: the five sites' repeated headings, the judge's "within-site voice" disposition, three review rounds (INTAKE #1007 Observation).
- I: the repeated headings come from `section_intents`. See the unasked question.

### Pitfalls

- The render gate inherits the rule. `render-sites.ts:641` blocks on any repeat group, and `gate.ts:242,290` print groups in cross-site terms. Removed by: the leaf reads both printers and proves a site with a within-site heading repeat is blocked with a message naming the two pages.
- Repair storm on the first run. Removed by: the keeper rule, and the repair writer naming each heading from its own page's subject. The copy cycle bound of two rounds (`verify.md:92`) covers judge repairs only. The leaf states whether floor repairs can loop and what stops them.
- Conventional short headings ("Sources") flagged across a site. Removed by: nothing new. The cross-site floor already refuses the same heading on two sites, so writers already cannot lean on a stock label.
- The widened judge grows its finding list. Removed by: the floor taking every exact case first, and the existing two-round bound.
- The finding code `cross_site_copy_review` now also names within-site findings. Removed by: accept the name, no rename, since stored verdicts carry it (signpost 5a).
- Tests pinning "same-site repeats never emit". Removed by: rewrite as false expectations with the reason.

### Unasked question

Are the repeated headings the stored intents? `page-brief.ts:157` copies one kind's `section_intents` list into every brief of that kind, and each page-kind file says the list "steer[s] the section plan" (`page-kind-thank_you.md:10`, same line in every kind). Six intents for `provider_review` would give five profiles the same six H2s, which is the site-4 case (I). Check: compare site-1's intents with "Questions to put to your technician". If they match, the earliest producer is the writer turning an intent into a heading, and the widened rule file should say an intent is a move and never a heading. That is one sentence in the single rule source, with the floor behind it.
