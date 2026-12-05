# content-gaps merged notes

Sources: content-gaps-A.md, content-gaps-B.md, content-gaps-C.md. Framework HEAD 8db219ee4b, 2026-12-03.

## New evidence after the blind notes (A)

A read the reported network's stored direction files from GitHub, `MDConsultingNY/360wellness-v2` main, `seo/satellite-network/360wellness-houma-la-2026-12/site-{1..5}/04-content/editorial-direction.json`, 2026-12-03 (copies in `../direct/consumer/`). Tier: operator-repo artifact, observed.

- Contact intents: site-3 "explain how a correction request is handled", site-4 "say how a report is checked before a page changes", site-5 "explain how submitted questions are chosen", site-1 "say what kind of message the journal can answer". `page-kind-contact.md:23` forbids promising "what happens after". Three of five contact intents ask for it, one more leans on it. This answers B's unasked question: contact is in the class.
- Intents become headings: site-5 `question_detail` intent "finish with the follow-up question a patient is likely to ask next" matches the reported "The question patients ask next" (15 pages) and "The follow-up question" (7). site-4 `provider_review` carries four fixed moves for all five profiles, matching the reported six shared H2s. This answers B's and C's Q3 unasked questions: one intent list per kind is copied into every brief of that kind (`page-brief.ts:157`), and writers turn moves into identical headings.
- Required facts become openings: site-5 `required_facts` = "The questions come from patients in Houma, Louisiana and the surrounding Terrebonne area." The reported opening on 23 of 32 pages is "Patients in Houma, Louisiana and the surrounding Terrebonne area ask ...".
- #1006 leaks into intents: site-4 `provider_review` "set out the documented complaints, ratings and credentials" (ed-15), site-5 `question_detail` "price the answer" (ed-06).

## Q1 · #1004

- **thank_you and contact carry no free intents (A,C).** Both pin their content and hold the identical forbidden-claim paragraph. Consumer evidence above shows contact intents asking what happens after sending. Cost: one more kind than the report.
- **thank_you only, contact keeps intents (B).** Reason: contact has legitimate free moves and no observed defect. Overtaken by the consumer evidence (A).
- **Form: drop the whole `direction` for these kinds, joining the existing `dilutor_choice` branch at `page-brief.ts:153` (B).** No brief-schema change, `section_intents` stays required inside `direction` (`page-brief.schema.json:176-183`). Cost: the kinds lose `reader_purpose` and `required_facts`, which their duties do not read (`page-kind-thank_you.md:17-18`).
- **Form: drop only `section_intents`, loosen `direction.required` in the brief schema (A,C).** Keeps reader_purpose and required_facts. Cost: a weaker brief contract for every kind (B).
- **Precedence line (none now).** Rejected by A,B,C: the stored contradiction stays.
- **Keyword check on intents (none).** Rejected by B,C: a model's choice.

Evidence: `prep.md:38`, `editorial-direction.ts:26-33,52-62`, `check-editorial-direction.ts:67-70,154-167`, `page-brief.ts:153-159`, `page-brief.schema.json:176-195` (A,B,C). Consumer intents above (A).

Pitfalls and their removals:
- Legacy stored entries collide or fail: the gate's missing-kind loop and the cross-site collision loop both skip the kinds (A,C); B notes `:161` already skips a kind undefined on either side.
- One kind set read by gate, brief builder and prep text, exported from `editorial-direction.ts` (B,C; standing design single definition).
- Tests: `direction-instructions.test.ts:46,267-270` requires the `direction.` token in every page-kind file; `prepare-briefs.test.ts:2241-2256` expects `direction` on every brief; byte baselines `test/fixtures/page-brief-baseline/site-{1,3}/contact.json` (B,C). Rewrite as false expectations with reasons.
- Stale docs: `kit/quickref.md:34`, `verification-gates.json:23`, `write-review-copy/subroutines/lanes/satellite.md:11` (B,C; LESSONS `input-removal-stale-kit-docs`).
- Required-fact landability (`DIRECTION_UNLANDABLE_FACT`) counts planned pages: pages of a kind with no direction should not count (A, open for the plan).

Open: C's Q1 extra question, whether every page-kind file's precedence sentence should say "within this page kind's rules" (C).

## Q2 · #1006

- **One rule, all texts in place, all 20 ids kept (A,B,C).** Rule wording: a method says what the writer does with the sources a page cites and names no kind of source, record or figure the site would have to show (B, A close). C's rule lists the banned classes explicitly (prices, complaints and cases, contracts, unguaranteed official or local corpora, empirical actions). Source of the rule: a frozen citation carries `url`, `title`, `publisher` and no kind field (`_shared/scripts/site-draws.ts:611-622`) (B), so no named kind is known true at the draw.
- **Applied:** B 18 change (ed-10, ed-14 stay). C 19 change (ed-14 stays; ed-10 "Tests each suggestion" claims hands-on testing). A 13+ by its first reading. Per-id verdicts are a model reading: the leaf's implementer records each id's verdict and reason, the reviewer reads it (A).
- **Drop the method statement from pages (none).** Rejected by A,B,C: prep and briefs still carry the text (site-4 intents above).
- **Retire the field (C weighed).** Rejected as higher churn: brief schema, contract, 14 baselines, still needs the JSON rewrite (C).
- **Draw reads citations (none).** Rejected by A,B,C: citations have no kind field, needs a classifier, can starve `assertIdentityPoolFits`.
- **Delete ids (none).** Rejected (C): pool shrinks below site counts and draws shift.
- **Neighbour fields: `topic_focus`, `site_reason`, `voice` (B,C raised).** ed-06 topic_focus "Line-item cost breakdowns, hidden fees, and where quotes diverge from final bills", ed-11 "quotes the paperwork", ed-19 "Pricing mechanics", ed-03 "fee structures". The About page states topic_focus and voice beside the method (`page-kind-about.md:19`). B: a topic can be covered without figures, leave out and record. C: audit under the same rule.

Evidence: `editorial-identities.json` (all 20 read by A,B,C), `page-brief.ts:150`, `page-kind-about.md:19,39`, `page-kind-home.md:19`, `network-plan.ts:1101,1104-1106`, `generate-persona.ts:553-577`, `select-identity.test.ts:75,80-121,166-178`, `search-pools-citations.md:27,36`.

Pitfalls and their removals:
- Deployed personas keep old text by snapshot; site-4 and site-5 restate the old method on rewrite. Accepted under signpost 5a, stated as a limit (A,B,C).
- Draw drift: edit text only, ids and order unchanged, `selection_ids_pinned_across_rewrite` stays green untouched (C).
- `BANNED_PATTERNS` in `select-identity.test.ts:80-121` still pass on new texts (C).
- `select-identity.test.ts:75` copies the old ed-03 text (B,C).
- Rewrites converging on one sentence: reviewer reading, no similarity score (A); C proposes a first-3-word distinctness check, which is a text match on authored data, see differences.
- The rule written once beside the pool where its other authoring rules live (B).

## Q3 · #1007

- **Floor plus widened judge, the cross-site split with the site condition removed (A,B,C).**
- **Floor bound: two pages of one site, the definition of a repeat the cross-site floor uses (A,B,C).** Three or more has no named source (B withdrew it).
- **Floor scope: exact normalized headings only (B).** Headings and exact body sentences (C). A left it open.
- **Floor place: widen `repeatGroups` and `hasPair` so one grouping serves verify and the render gate (B).** A separate within-site grouping consumed by verify only, leaving `repeatGroups` and `gate.ts` consumers unchanged (C): `gate.ts:242-252,293` print and judge groups in cross-site terms and would mis-halt.
- **Keeper: one page keeps the text, the others are flagged (A,B,C).** B: first in manifest order. C: non-carrier first, then shallowest `url_path`, then slug. Read-only pages are never carriers (`index.ts:1125-1133`) (B,C).
- **Exemptions by heading, never by page kind (A,B,C).** No page-kind file mandates heading text (B,C). Section-root titles stay exempt. Add bare business names to heading exemptions (`index.ts:854` lacks `bareNameNorms`), so `## <Provider>` on a list and its profile does not flag (C). Narrow the stale "A markdown heading or" clause in `cross-site-copy-rule.md` Exempt matches (C).
- **Judge: `cross-site-copy-rule.md` Rule widens to "another page, on this site or another network site"; `verify.md:35,58` follow (A,B,C).** The judge already reads per-page `opening_paragraph` and `heading_sequence` (B,C).
- **Producer sentence (B, now backed by A's consumer evidence):** the rule file, which writers read (`kit/quickref.md:44`), says an intent is a move and never a heading. A extends the same sentence to required facts and openings.
- **Prefix evidence summary in copy-evidence.json (C, optional, non-blocking).**
- **Repair: new paragraphs-lane code(s) in `finding-records.ts` beside `:57`, listed in `repair-paragraphs.md:19`; judge findings keep `cross_site_copy_review` (no rename, signpost 5a) (B,C).**
- **#729 kept apart under signpost 3a (A,B,C):** markdown via manifest, strips headings, one `page_type`, fuzzy non-blocking candidates (`find-repeated-passages.ts:1-5,74,124-125`).

Rejected by all: judge only (LESSONS `cross-site-repeat-fix-layer`, 39 to 101), a floor at three, a prefix-length or similarity floor for openings, exemption by page kind, sharing #729's code.

Evidence: `network-text/index.ts:627,813-856,1104-1143`, `gate.ts:140,242-252,290-304`, `verify-network.ts:1452-1527,2165-2272,2640-2678`, `finding-records.ts:57-59`, `verify.md:35,49,53-58,92`, `cross-site-copy-rule.md`, `repair-paragraphs.md:19`, `render-sites.ts:641`, `LESSONS.md:189`.

Pitfalls and their removals:
- Render-gate consumers changing behavior: either they are proven to block a within-site repeat with a message naming both pages (B), or they stay untouched because the grouping is separate (C).
- First-run repair volume on old drafts (51 headings on 35 pages in the report): keeper rule plus each repair naming the heading from its own page's subject (B,C).
- Floor repair loops: the leaf states what bounds them (B).
- Tests pinning "same-site repeats never emit": false expectations (B).

## Where the slots differ

1. Q1 contact in the cut: A,C in; B out on no evidence. Consumer evidence now shows the defect on contact.
2. Q1 form: whole `direction` off (B) vs `section_intents` off with a looser brief schema (A,C).
3. Q2 neighbour fields: leave and record (B) vs same rule over topic_focus, site_reason, voice (C).
4. Q2 C's distinctness check on the 20 texts (first-3-word) vs reviewer reading only (A).
5. Q3 floor scope: headings only (B) vs headings and exact body sentences (C).
6. Q3 floor place: widened `repeatGroups` shared with the render gate (B) vs separate grouping for verify only (C).
7. Q3 keeper order: manifest order (B) vs url depth then slug (C).
8. Q3 producer sentence in the rule file (B, A) vs not raised (C beyond its unasked question), and C's optional prefix summary.
