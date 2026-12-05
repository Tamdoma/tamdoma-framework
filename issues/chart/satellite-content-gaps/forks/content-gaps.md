# Content gaps: thank-you intents, research methods, within-site repeats

## Question

Three independent questions, one per report, presented together on one screen. Current source checked 2026-12-03 at framework HEAD 8db219ee4b: each defect is still present (signpost 7a carry).

### Q1 · #1004: how does a thank-you brief stop carrying an intent its page rule forbids?

Prep writes free `section_intents` for every page kind in the sitemap (`.claude/skills/write-satellite-content/subroutines/phases/prep.md:38`). The gate requires an entry for every kind (`scripts/check-editorial-direction.ts:68-70`), and `scripts/page-brief.ts:157` copies it into the brief through `requireIntentsFor` (`scripts/editorial-direction.ts:52-62`). `page-kind-thank_you.md:22` forbids any statement about whether a message is sent, received or answered. `page-kind-contact.md:23` holds the same paragraph word for word. Every page-kind file says "When inputs disagree, `direction` wins over `editorial_identity`" (thank_you line 20), which does not rank the page-kind rule.

Options on the table from the shared map: (B,C) thank_you takes no free `section_intents`: prep stops asking, the gate and brief stop requiring them, a stored legacy entry is ignored. (A, map D4) a precedence line saying page-kind rules outrank direction. Open: whether contact, which carries the identical forbidden-claim rule, belongs in the same cut.

### Q2 · #1006: which `research_method` texts change, and by what rule?

`.claude/skills/arch-define-entity/data/editorial-identities.json` holds 20 identities. The About and home pages state `research_method` as an identity statement (`page-kind-about.md:19`, `page-kind-home.md:19`). The draw does not read citations. Deployed personas are snapshot-kept (`arch-plan-satellite-network/scripts/network-plan.ts`, deployed-persona-keep D2(i)), and `assertIdentityPoolFits` refuses a pool smaller than the network's site count. Seen: ed-06 ("published price ranges and official fee schedules") and ed-15 ("documented complaints and failure reports") with no such evidence on the site.

Options on the table: rewrite the evidence-promising texts in place with all 20 ids kept (A,B,C). The set is open: six or seven by id (map), or a rule (B R5: "no method names a source type the frozen citations may lack", catching prices, fees, complaints, agreements, terms and "documented" cases or outcomes). Not yet weighed: dropping the method statement from pages, or a draw that reads citations (signpost 1a argues against the latter).

### Q3 · #1007: what reports headings and openings repeated across one site's own pages?

`verify-network.ts:1481-1527` turns `repeatGroups` (`_shared/libraries/network-text/index.ts:1104-1123`) into findings. `repeatGroups` keeps a group only when its entries span two or more sites (`sites.size < 2`), so a heading on eight pages of one site never emits. `subroutines/shared/cross-site-copy-rule.md` covers only "another network site". `verify.md:58` gives the judge cross-site framing only. LESSONS.md `cross-site-repeat-fix-layer` (2026-10-29): exact repeats belong on the deterministic floor, since judge-only grew the repair loop from 39 to 101 entries (#505). Website repeated-passage check (#729) sits in the write-content lane on markdown input.

Options on the table: (A, map D5) widen the judge rule to within-site framing, with repeat groups handed over as evidence. (B) a floor flagging a heading or opening carried by three or more pages of one site, routed to the paragraphs repair lane. (C) floor plus widened judge, provider profiles exempt by page kind. Open: the floor's repeat bound (standing design: a script decides only what has one right answer; a bound needs a named source), whether openings are exact sentences or a framing shape (the site-5 case is a shared prefix "Patients in Houma, Louisiana and the surrounding Terrebonne area ask ..."), and whether exemptions go by heading or by page kind (B R4).

### Carries

- Signposts (A's, Full autopilot, forks/signposts.md): 1a fix the earliest producer, a downstream check only as a deterministic floor over evidence verify already records (#1007), no new model veto layer or growing prompt-clause list. 2a truth is a hard rule, variety yields (smaller identity pool accepted). 3a one implementation where job and input shape match, apart where the input shape differs (satellite copy-evidence.json vs website markdown). 5a no migration layer, fixes apply on next run or rewrite, existing persona ids not invalidated. 7a chart only where current source still has the defect.
- Shared map carries (walk-exits/CHART.md `## Map`): #1004 drops free thank_you intents (B,C over A, D4). #1007 floor vs judge open (B R3, C R4 vs A D5), with no exemption by page kind (B R4). #1006 set chosen by a rule, not a count (B R5).
- Operator, 2026-12-03 door message, session-wide: "Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."
- Related: issues/chart/walk-exits/slots/map-merged.md, map-rebuttal-B.md, map-rebuttal-C.md.

## Findings

Full returns: slots/content-gaps-A.md, -B.md, -C.md, merged in slots/content-gaps-merged.md, rebuttals content-gaps-rebuttal-B.md and -C.md, final shape content-gaps-final-shape.md with checks content-gaps-final-check-B.md and -C.md.

Research:
- operator-repo artifact (observed) · `MDConsultingNY/360wellness-v2` main, `seo/satellite-network/360wellness-houma-la-2026-12/site-{1..5}/04-content/editorial-direction.json`, read by A through `gh api` 2026-12-03 (copies in direct/consumer/) · contact intents ask what happens after sending on sites 3, 4, 5 (site-1 leans on it); site-5 `question_detail` "finish with the follow-up question a patient is likely to ask next" and site-4's four `provider_review` moves match the reported repeated headings; site-5 `required_facts` "The questions come from patients in Houma, Louisiana and the surrounding Terrebonne area." matches the 23-page opening; site-5 "price the answer" and site-4 "documented complaints" carry ed-06 and ed-15 into intents · moved contact into Q1 (B changed position), extended Q2 to neighbour fields (B partly, C), added the producer sentence to Q3 (A,B,C).
- better-than-training · current framework source at 8db219ee4b, read 2026-12-03 by A, B, C (citations in the slot files) · each defect still present (signpost 7a) · set the options.
- better-than-training · `learnings/LESSONS.md:189` (2026-10-29, cross-site-repeat-fix-layer) · exact repeats belong on the floor · rejected judge-only for Q3.
- `_shared/scripts/site-draws.ts:611-622` (B): a frozen citation holds url, title, publisher and no source kind · supplied Q2's rule source.
- Practitioner tier not reached: no outside source searched; the questions are about this repo's own mechanism.

Agreements: precedence line rejected (A,B,C); all 20 identity ids kept in order (A,B,C); Q3 floor bound is two pages, the cross-site floor's own definition of a repeat (A,B,C); no page-kind exemption (A,B,C); #729 website check kept apart under signpost 3a (A,B,C); no word-match or similarity test on identity texts (A,B,C after C withdrew).

Standing dissent after the round: C would put exact body sentences on the within-site floor (headings and `role === 'body-sentence'`), and C prefers a keeper by URL depth then slug among writable pages.

Final-check corrections adopted (B,C): name the identity rule's home file (`arch-define-entity/SKILL.md` Purpose, where the pool is described); `select-identity.test.ts:74` and `:75` fixture copies and the `site_reason frames` test (`:209-228`) stay green or are updated as fixtures; `verify-network.test.ts` same-site heading case (`'## House style'`) is a false expectation; the within-site grouping counts distinct pages and emits at most one finding per non-keeper page; the "A markdown heading or" exemption clause is live (`pageMarks`, `network-text/index.ts:566-568,837`) and stays; the producer sentence folds into the single writer bullet (`cross-site-copy-rule.test.ts` pins one writer bullet); the floor's repair bound references the shared round bound, never a per-page limit (`cross-site-copy-rule.test.ts:89-90`); adding `bareNameNorms` to headings also stops cross-site provider-name heading findings, consistent with the rule file's bare-name line.

## Taken

A's picks under Full autopilot, 2026-12-03. Not operator words.

### Q1 · 1a

thank_you and contact briefs carry no `direction` block. They join the existing `dilutor_choice` skip (`page-brief.ts:153`). One exported kind set in `editorial-direction.ts` feeds prep.md's Editorial direction step (no intents asked for these kinds), the gate's missing-kind loop and cross-site collision loop (both skip the set), `page-brief.ts`, and `projectDirectionPages` (`prepare-briefs.ts:611-619`, including its sitemap seed) so required-fact landability ignores these pages. Stored entries for these kinds stay schema-valid and unread (no migration, signpost 5a). `page-kind-thank_you.md` and `page-kind-contact.md` drop the `direction.section_intents` splice line and the section-plan and precedence sentence. `kit/quickref.md:34`, `verification-gates.json:23` and `write-review-copy/subroutines/lanes/satellite.md:11` change in the same diff. Tests that pin direction on every brief, the `direction.` token in every page-kind file or the contact byte baselines are updated as false expectations with reasons.

Reason: both kinds pin their content and forbid saying what happens to a message; the consumer files show the free intents asking for exactly that on both kinds (signpost 1a). Removing the block reuses an existing branch and keeps the brief schema strict (B). Rejected: 1b section_intents-only (loosens the brief schema for all 15 kinds); 1c thank_you only (contact defect observed); precedence line (stored contradiction stays). Dissent: none standing.

### Q2 · 2a

One rule over every identity field a page states (`site_reason`, `topic_focus`, `research_method`, `voice`): the text says how the site treats the sources it cites and names no kind of source, record or figure the site would have to show. Subject matter such as cost or pricing stays allowed; promised evidence (price ranges, fee schedules, complaint records, documented cases, line-item breakdowns, "shows its math") goes. All 20 ids keep their order; only text in `arch-define-entity/data/editorial-identities.json` changes. The rule is written once in `arch-define-entity/SKILL.md` Purpose, where the pool is described. The implementer records a verdict and reason per id and field in the implementation report; the reviewing seat reads it; no word-match or similarity test. Existing pins stay green: `BANNED_PATTERNS`, `selection_ids_pinned_across_rewrite`, `site_reason frames`; fixture copies at `select-identity.test.ts:74-75` are updated. Deployed snapshot personas keep their old text (signpost 5a), stated in the leaf as a limit.

Reason: a citation records no source kind, so no named kind is known true when the identity is drawn; the consumer files show `site_reason` and `topic_focus` producing intents like "price the answer", so a method-only rewrite leaves the producer (signposts 1a, 2a). Rejected: 2b method only; 2c a fixed id set; dropping the statement from pages; retiring the field; a draw that reads citations; deleting ids. Dissent: none standing (B would leave `voice` to the reviewer unless it names a record, which the rule already covers).

### Q3 · 3a

1. Floor: a new function in `_shared/libraries/network-text` reads the same collected entries and normalizer and groups exact normalized `heading` entries of content-lane pages by site across two or more distinct pages. `repeatGroups` and `gate.ts` code stay unchanged. Keeper: a non-carrier (read-only) page if present, else the first entry in collection (manifest) order. Each other carrier page gets one `within_site_heading_repeat` finding (kind `paragraphs`, remedy: rename the heading from this page's own subject, naming the kept page), added to `finding-records.ts`, listed in `repair-paragraphs.md`, emitted by `verify-network.ts`. Heading exemptions: section-root titles plus bare business names (`network-text/index.ts:854` gains `bareNameNorms`). No exemption by page kind. The "A markdown heading or" exempt clause stays.
2. Judge: `cross-site-copy-rule.md` Rule reads "another page, on this site or another network site"; `verify.md` Purpose and Judge step follow. Finding code `cross_site_copy_review` kept.
3. Producer: the single writer bullet of `cross-site-copy-rule.md` Rule also states that a section intent or required fact is a move to make, never wording to reuse as a heading or opening. Not copied into prep.md.
4. The leaf states which gate reruns after a copy-review edit, and that floor repairs fall under the shared round bound, never a per-page limit.

Reason: exact repeats go on the floor (LESSONS cross-site-repeat-fix-layer, signpost 1a); two pages is the existing definition of a repeat; shapes stay the judge's call; the consumer files show the intents and required facts are the producers. Rejected: 3b exact body sentences (no reported case, table and fact cells may block walks, signpost 7a); 3c judge only; a floor at three; a prefix or similarity floor; prefix summary; sharing #729's code. Dissent standing: C on body sentences and on keeper order by URL depth then slug.

### Split (A)

One standalone issue `satellite-content-gaps` in framework, three independent leaves, no blocked-by, disjoint files (B, C final checks): brief-direction-kinds (#1004), identity-text-truth (#1006), within-site-repeats (#1007).

Correction 2026-12-03 (A's, Full autopilot): the split becomes three standalone issues with one leaf each, so each report has its own completion owner and every leaf under that owner carries its identity (shapes.md, handoff sources rule): thank-you-intents/brief-direction-kinds (#1004), identity-truth/identity-text-truth (#1006), within-site-repeats/within-site-heading-floor (#1007). The leaf for #1007 is renamed within-site-heading-floor. No blocked-by, files disjoint.
