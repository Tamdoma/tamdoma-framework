# Merged map

Batch `map`, 2026-12-15. Labels i4, j0, p0, v5. Tags say who raised a point, nothing more. Order carries no weight. Short names: MD = `issues/chart/sources/cold-outreach/business-lead-list-research.md`, PDF = `slots/sources/lead-sourcing-report.txt`, Playbook = `issues/chart/sources/cold-outreach/cold-email-offer-selection-playbook.md`, Spec = `slots/sources/manyreach-v2.json`. Framework paths are relative to the repo root.

## 1. Lead-list research

- L1. Build on MD, use PDF for ideas only. PDF saw no real file and counted nothing. [i4 j0 p0 v5]
- L2. No untouched paid export was seen by anyone. Public third-party copies matched MD's headers: Apollo 75 and 67 columns, Hunter 24, UpLead 44. Seller samples matched: LeadsPlease 18 columns with no email, Sales.co 7 and 9 masked, Bookyourdata 40, Outscraper semicolon and not UTF-8. [i4 j0 v5]
- L3. Client use in writing: Lead Notebook terms section 11 allows client campaigns. Scrap.io allows passing data on, but its data comes from Google Maps. Coldlytics and Bookyourdata contradict themselves. Others are for the buyer. [i4 j0 p0 v5]
- L4. LocalProspects reads Google Maps and grants no client right (https://localprospects.ai/terms, read 2026-12-15). [v5 p0]
- L5. BounceBan bars unsolicited email (https://bounceban.com/tos). ZeroBounce does too and one product sends a probe email. Bouncer demands opt-in and bars harvested addresses (https://www.usebouncer.com/anti-spam-policy/). [i4 j0 p0 v5, Bouncer i4]
- L6. MillionVerifier's terms allow third-party addresses. One outside test on 594 addresses caught 62.3% of bad ones with it, 84.5% with Hunter, 88.6% with Clearout (https://xamsor.com/blog/tools-verify-email-address/). Half the test set was bad on purpose, so it ranks checkers and predicts nothing for us. [i4 j0]
- L7. Addresses on servers that accept everything bounced 5.4% of 717, verified ones 1.75% of 8,733 (https://exponentialadvisory.io/insights/outbound-data-report-q4-2026). [i4 j0 v5]
- L8. Overture release 2026-11-18.0, confidence 0.80 or more, open, US: medical spas 22,614 places and 14,753 with email, dental 128,626 and 69,355, plumbers 29,293 and 7,734. One map reran the query and got the same numbers. The old `categories` field is gone, use `taxonomy.primary`. [i4 j0 p0 v5]
- L9. The listed address was on the business's page for 13 of 50 spas, 6 of 50 dentists, 6 of 50 plumbers. 87 of 150 sites were readable. Nobody ran a mailbox check on this data. [i4 j0 p0 v5]
- L10. Connecticut's company register is free and carries an email: 59 spas, 957 dental, 1,068 plumbing active. Most boards carry none. [i4 j0 v5]
- L11. ManyReach API v2: header `X-API-Key`, 100 rows per call in its MCP docs while the spec states no maximum, omitted fields keep old values, `""` clears names and company, `sendingActive`, `sendingStatus` and `notes` are accepted and ignored in bulk, contact check creates the contact. 60 calls a minute observed. [i4 j0 v5]
- L12. ManyReach has a lead search with a free preview. PDF is wrong. Where its data comes from is not published. [i4 j0 p0 v5]
- L13. ManyReach's normal terms bar sending promotional mail for a third party. Agencies need separate terms and one sub-account per client (https://www.manyreach.com/terms-of-service section 3.1). Matters only with a client as sender. [i4 j0]
- L14. ManyReach's sending policy does not authorise unsolicited bulk commercial email. Google Workspace's use policy bans unsolicited mass email (https://workspace.google.com/terms/use_policy/). The operator stated they may send. No written answer is on file. [i4 j0]
- L15. An EU company stays under EU privacy law when it writes to US people, with notice of the address source by the first message. No ruling was found on whether Croatia's own email law reaches US receivers. [i4 j0 p0 v5]
- L16. Only California's general privacy law covers business contacts, above $26,625,000 revenue or other size tests. [i4 j0 v5]
- L17. 5 MB website upload limit: unconfirmed. One map opened both screenshots and saw no limit. Nothing may rest on it. [j0 i4]
- L18. The FTC guide page loaded for one reader and not for others the same day. Cite 15 U.S.C. 7704. [i4 j0 v5]
- L19. Manycrawl syncs to its cloud by default and has no API. Not part of the build. [i4 j0 v5]
- L20. Still open: mailbox pass rate of open data, quality of ManyReach's checker, finder data origin, a real paid export, cost per usable business, national list quality. [i4 j0 v5]

## 2. Destination and scope

- S1. Destination, A's wording after reading all four: the operator picks a business type and a list, reads and approves the emails, and the framework sends exactly that text through ManyReach. Every reply ends with a label, an answer and, when asked, a working stop. One blueprint serves local receivers and one serves national receivers. [i4 j0 p0 v5]
- S2. Out: a customer database, landing pages, phone, LinkedIn, ads, scraping Google Maps, buying domains by script, answers sent without a person. [i4 j0 v5]
- S3. Live sending outside the US stays held until a country is signed off. [i4 p0]

## 3. Framework shape, checked by A in the files

- C1. Package `.claude/workspaces/<name>/` with `manifest.yaml` and `blueprints/` holding only the two manifests. Output folder must be `<name>/` (`blueprint-resolution.ts:175-180`). Found by folder scan, no list to edit. [i4 j0 v5, folder scan also p0]
- C2. Shared data sits in a folder beside `blueprints/`. The written rule names it after a blueprint (`meta-create-blueprint/SKILL.md` 2.2). Shipped packages also use package-level folders: `pitch/schemas`, `strategy/reference-packs`. [i4 j0 p0 v5]
- C3. The first phase does setup. No separate admin setup skill (same section). [v5 j0]
- C4. Phases run in a line. A finished blueprint can be entered again at listed `entry_phases`, with every binding given (`hook-state-checkpoint.ts:1296-1304`). One position per workspace. Entry refuses while a phase is unfinished. [i4 j0]
- C5. `.spec/` is not in Git and automatic commits skip it (`.gitignore:4`, `step-baseline.ts:25-33`). Our own copies of contacts and emails, and our stop list, live only there. ManyReach holds contacts, sent mail and replies. [i4 p0 v5]
- C6. `approval_skill` makes one named skill the only way to pass a checkpoint. The normal approve command and SKIP are refused (`blueprint.schema.yaml`, used by `satellite-network-v2.md` `network-human-gate`). [j0 v5]
- C7. A skill that is in no phase passes while a checkpoint waits. After Stop, every skill is blocked until RESUME (`checkpoint-gate.ts:83`). So reply work must sit in skills that no phase uses. [i4 v5]
- C8. Skill names use the eight prefixes. For non-admin skills a second word outside the verb list gives a warning, never a block (`skill-naming.ts:69`). Prefer create, build, analyze, draft, publish, sync, verify. [i4 v5]
- C9. Integration `integrations/manyreach/` with `doctor`, and write commands that need `--agent-acknowledged-write true`. That flag is not the operator's approval. [i4 j0 p0 v5]
- C10. Must change outside the package: `EXPECTED_CHECKPOINTS` in `blueprint-checkpoint-cadence.test.ts:43`, a walk test and `package.json` lane per blueprint, `bun run generate:deps`, `.env.example`, `domain-routing.md` for non-admin skills, model and effort pins, `write-review-copy` lane and its `check-review-edit.ts`, `test-verify` routes if that way is taken, path pattern in `validate-spec-path.ts:190`. Full gate: `bun run framework:verify`. [i4 j0 p0 v5]
- C11. Reused: `admin-activate-workspace`, `admin-select-blueprint` [i4 j0 v5]. Extended: `write-review-copy` with an outreach lane [i4 j0 p0 v5], `admin-add-business-records` with the missing sender fields [i4 v5]. The check before approval is either new routes on `test-verify` [j0 p0] or its own `test-` skill [v5].
- C12. `write-research-voc` keeps one file about the sender's own market (`write-research-voc/SKILL.md`). Customer words of the receiver's trade need their own file. [i4 v5]
- C13. Live offers and settings are copied into `.spec/` on first use, because a framework update overwrites package files. [i4 v5]
- C14. Local and national differ by `route:` on shared skills, as the website blueprints do. [i4 j0 p0 v5]

Phase line, A's leaning: setup check, campaign plan, list import, list check, pick batch, find facts, recheck facts and choose offer, write, edit, verify, operator approval, launch. Replies, stops and promised items run in their own commands. [i4 v5, verify phase v5 j0]

## 4. What happens with no session open

- U1. ManyReach alone sends first emails and follow-ups, stops a person's sequence after a reply, handles link and header unsubscribes, and pauses a campaign above 10% bounces. [i4 p0 v5]
- U2. Nothing today copies stops to our list, reads typed stops, or drafts an answer. [i4 j0 p0 v5]
- U3. The framework has user timers on the operator's machine and a Cloudflare cron that sends alert emails, both in `admin-emdash-fleet`. Neither talks to ManyReach. [i4 p0 v5]
- U4. ManyReach's block list does not remove waiting emails. A stop must also change the person's status in each campaign and be read back. [i4 j0 p0 v5]
- U5. Position: launch first copies all stops, so no service of ours is needed at the start. Cost: no drafts ready before a session. [i4 v5]
- U6. Position: a monitored job on an always-on host must exist before any unattended step, because a missed typed stop could let a queued step out. Cost: hosting and an owner. [j0]
- U7. Position: a timer on the operator's computer. Cost: the computer must be on. [p0, v5 as a later step]

## 5. Forks, A's order and leaning

Each is one round. Options show cost. Leaning is A's and stands as one position.

| # | Fork and questions | Options and cost | Leaning |
|---|---|---|---|
| K1 `run-shape` | What does one run cover? Where are replies handled? Name? | One batch, the operator starts each [i4 v5 j0]. Whole campaign until the last reply, next batch waits weeks [p0 as "one campaign"]. One list [i4]. Replies: own command [i4 v5], last phases plus re-entry [j0]. Name `outreach` [i4 p0], `cold-email` [j0], `cold-outreach` [v5] | One batch, replies in their own command, `outreach` |
| K2 `away-hours` | What works while nobody has a session open? | ManyReach plus its Slack alert [i4]. Manual inbox check first, timer later [v5]. Timer now [p0]. Always-on monitored job [j0]. Cloud service [i4 v5 p0] | ManyReach and an alert, stop copy before every launch, timer later |
| K3 `build-order` | Local first or both before the first test? | Local first, national waits [i4 p0]. Both before the test, more untested work [i4 v5] | Local first, shared parts built once |
| K4 `first-business-type` | Which US business type? | Medical spas: most emails, strategy's own field, care with health claims [i4 p0]. Plumbers: no health content, fewer emails [j0 v5]. Dentists: largest pool, health rules, dental groups [i4 j0 v5]. Where in the US [j0] | Medical spas |
| K5 `first-list` | Where do the first businesses come from? When is a bought list tested? Are Google Maps lists allowed? Spending limit? | Overture plus each site, many rows drop [i4 j0 p0 v5]. Small paid batch beside it, $0 to $100 [v5]. Manual list of 25 first [j0]. Maps lists refused by default, or allowed with a recorded waiver [v5] | Overture plus site, no purchase until it has run, Maps refused |
| K6 `who-we-may-write-to` | Must the address be on the site? Shared inboxes? Gmail? How many people per business? | Seen on the site only, loses about three of four spa rows [i4 j0]. Licensed source enough, weaker proof [i4 j0 v5]. Shared inbox yes for local with the business name [i4 j0 p0 v5]. Gmail only when the site shows it [j0 v5]. One person [i4 j0], up to two for national [v5]. Branches of a chain: only when they decide alone [j0] | Seen on the site, shared yes, Gmail if shown there, one person, branches only when they decide alone |
| K7 `mailbox-check` | Who checks? What of unsure results? How fresh? | Hunter $11 per 1,000 [i4 j0]. MillionVerifier $39 per 10,000, weaker in the one test [i4 v5 p0]. ManyReach, 0 tokens today and creates contacts first [i4 j0 v5], only if tokens come with the account [p0]. Unsure: hold [i4 j0 v5]. Fresh: release day [j0], 30 days [v5] | Hunter, hold unsure, checked within 30 days |
| K8 `country-rules` | What about countries with no sign-off? Which rules bind the sender? | Hold all unsigned [i4 p0 v5]. US rules only, accepting EU risk [v5]. Company addresses with source notice plus sign-off [v5 i4 p0]. Wait for a lawyer [v5] | Hold unsigned, source line in the email, written sign-off N7 |
| K9 `fact-finding` | Where do we look? Who decides it is true? How old may it be? Is the listing offer on at the start? | Own site only [i4]. Site plus listings [i4 j0]. Script finds, agent judges, script reopens [i4]. Person confirms all in batch one [v5 p0]. Recheck at launch [i4 v5], on each sending day [j0]. One phone-size walk through the page [j0]. Listing offer off until a permitted source exists, which needs the operator's yes [i4] | Own site first, script plus agent, recheck at launch, listing offer stays on as taken (two public pages disagree) |
| K10 `offer-choice` | Two offers fit, which wins? Where are offers edited? How are they compared? | Fixed editable order: broken, pages differ, rewrite [i4 j0]. Least work first [j0]. Agent picks [i4]. Compare: log only at first [i4], one change at a time [i4 j0], split among equals [j0] | Editable order, one settings file, log first |
| K11 `email-text` | How much changes per person? How long? Whose words? May it mention a client result? | Five places [i4]. Four parts [j0]. Fact only [i4]. 50 to 80 words [j0], up to 120 [j0]. Customer words per trade in own file [i4 v5]. No client result until N8 [i4 j0] | Five places, 50 to 80 words, words file per trade, no client result yet |
| K12 `follow-ups` | How many? When? What may it say? Who releases it? | None [i4 j0]. One [i4 j0 v5 p0]. Two [i4 j0 v5]. Day 8 [i4 j0], day 9 [v5]. Offer only [i4], same fact [v5]. ManyReach sends it [i4 p0 v5], separate approval each time [j0] | One, after 8 days, offer only, ManyReach sends it, read in the same approval |
| K13 `footer-and-stop-line` | How do people stop? What stands under the email? | "Reply stop" plus hidden header [i4]. Visible link [i4]. Name, company, postal address, ad line [i4]. Source line with typed privacy page address, which may turn into a link [i4 p0 v5] | Reply stop plus header, full footer, exact words wait for N6 and N7 |
| K14 `approval-screen` | Where are emails read? How is the amount set? When does it reset to all? What if one is bad? | Local page with email, fact, source, offer [i4 p0]. Chat [i4]. ManyReach [i4 p0]. Number 5 [i4 j0], 10 or 20% [v5]. Reset on new type, offer, template, country, sender [i4 j0]. Bad one: remove it, or hold the group that shares the fault [i4 j0] | Local page, a number or "all", reset, hold by shared fault |
| K15 `loading` | One ManyReach campaign per batch? Full text in one field? | Per batch [i4]. One running campaign, sends at once on load [i4]. Full text in one field [i4 v5]. Separate fields, an empty one skips the person [v5] | Per batch, full text in one field, proven by a test email |
| K16 `sending-setup` | Mailbox provider? How many domains and mailboxes? First batch size? | Google, policy risk [i4]. ManyReach mailboxes [i4]. Another provider [i4]. Two domains and four mailboxes [i4 p0]. One and one [j0]. One and two [i4]. First batch 25 [i4], 25 to 50 [v5]. Daily pace 5 new people per staffed day [j0]. Warm-up 14 to 21 days before real mail [i4 p0], readiness judged by real signs and not by days alone [j0]. Sending hours: receiver's business hours that overlap yours [j0]. Whose name is in From: operator, colleague or company only [i4] | Two domains, two mailboxes each, batch of 25, receiver's business hours, the operator's own name, provider after its policy is read |
| K17 `stop-list` | Who does a stop apply to? Address or company? Where is it kept? | Per sender [i4]. Two layers with a shared one [v5 j0]. Address [i4]. Company domain except free mail [i4]. `.spec/` plus ManyReach [i4 v5]. Managed store [j0] | Per sender, company domain, both places |
| K18 `replies` | How are you told? Who sends the answer? How fast? Which labels? | Slack [i4]. Duty alert [j0]. Person sends in ManyReach [j0 v5]. Approved text sent by API [i4 j0]. Same working day [i4 j0]. Seven labels [i4] | Alert, approved answer sent by API once the thread proof passes, same working day |
| K19 `promised-item` | Who makes it, how is it delivered, how much time may it take? | Agent drafts, operator checks [i4 v5 p0]. By hand [i4 v5]. Typed into the reply [i4 j0]. With a marked picture [i4 j0]. 15 minutes or 30 [j0] | Agent drafts, typed into the reply, 15 minutes |
| K20 `halt-rules` | When does sending stop by itself? | ManyReach's 10% only [i4]. 2 bounces in the first 25, then 3% of the last 100 [i4]. First hard bounce starts a review [j0]. Any complaint [i4]. 3% bounces or 0.3% complaints [v5] | 2 in the first 25, then 3%, any complaint |
| K21 `results` | What counts as a win? When is the test finished? When do we grow? | 100 emails through every step [i4]. A customer [i4 v5]. Interested replies per business [j0]. Talks held [p0]. Grow after one clean cohort or two [j0] | Machine test ends at 100 emails, sales talks decide an offer |
| K22 `data-keeping` | How long do we keep people's data? | 90 days then only stops and totals [i4]. Everything [i4]. One year [i4]. Minimum evidence [j0] | 90 days |
| K23 `second-sender` | How is a second business kept apart? Where do sender facts sit? | One project and own ManyReach space each [i4 j0 v5]. Shared with names [i4 j0 v5]. Legal facts in a new checked file or in `trust.yaml` [v5] | One project per sender, optional fields in the checked business records |
| K24 `national-contacts` | Where do people at national companies come from? | Hunter by chosen domains, $49 a month [i4]. ManyReach search, free preview, 10 tokens each [i4 j0]. Apollo, buyer only [i4] | ManyReach free preview against Hunter, decided after the local test |

## 6. Pitfalls

- P1. Text changes after approval: launch compares a fingerprint and reads the loaded text back. [i4 j0 p0 v5]
- P2. A lost answer from ManyReach causes a double send: save "sent" first, read back, never repeat blindly. [i4 j0]
- P3. Loading into a running campaign sends at once: only drafts are loaded. [i4 j0 v5]
- P4. Bulk load overwrites a contact's waiting follow-up text: one live campaign per contact, checked in our record. [i4 j0]
- P5. Stop after queueing: U4. [i4 j0 p0 v5]
- P6. Personal data in Git: C5. [i4 j0 p0 v5]
- P7. A seller changes columns: unknown header needs a confirmed map. Every row ends ready, held or refused. [i4 j0 v5]
- P8. Broken files: semicolons, old encodings, Excel, footer rows, closed firms, lost leading zeros. The shared reader handles commas only (`parse-csv.ts`). [i4 j0 v5]
- P9. Outscraper's `owner_title` is a listing name, not the owner. Never a first name. [v5]
- P10. Empty field or code marks like `{{` in the text: refuse the row. [i4 p0 v5]
- P11. Yeses pile up: batch size stays below what one person can deliver. [i4 j0 v5]
- P12. Approval becomes a habit: random sample and reset to all. [i4 j0]
- P13. Text on a website gives the agent orders: pages are data, a script rechecks the quote. [i4 j0]
- P14. ManyReach changes its API: `doctor` compares the version. [i4]
- P15. Someone edits the campaign in the web app: sync reports the difference. [i4]
- P16. Mailboxes disconnect between batches: setup check reads them before each batch. [i4 j0]
- P17. Country rules age: the market file has a check date and launch stops after six months. [i4]
- P18. A list used by a sender with no right to it: each list records who may use it and until when. [i4 j0]
- P19. Claims made before a yes, patient stories: the verify phase refuses them. [v5 j0]
- P20. Stop memory lost with the computer or the account: kept in two places. [i4 j0]

- P21. Wrong door: addresses for bookings, emergencies, privacy, job applicants or patients are refused. [j0]
- P22. Mail lands in spam: domain records (SPF, DKIM, DMARC), warm-up state and reputation are read before each batch. Warm-up starts early, beside the build. [i4 j0 p0]

## 7. Proofs before handoff

- V1. One test email to the operator: line breaks, subject, footer, `{|` inside a field. Waits on N4, N5. [i4 j0 v5]
- V2. Two own inboxes: send, follow-up, stop after reply, typed stop, header stop, queued step cancelled. N4, N5. [i4 j0]
- V3. Reply through the API: list text is cut at 500 characters, full thread read, answer lands in the right thread. N4, N5. [i4 j0 v5]
- V4. Block list add, check, remove, and `notInOtherCampaign` on drafts. New approval like N3, whose allowance is used. [i4 j0 p0 v5]
- V9. Bulk load side effects on a throwaway list: existing contact, left-out against empty field, broken row, moving listed people into a draft. New approval like N3. [i4 j0 v5]
- V5. 25 sites read for a usable fact. Read only, no approval needed. [i4]
- V6. 100 rows: site check, then mailbox check. Needs K7 and a spending limit. [i4 v5]
- V7. Alert arrives. Depends on K2. [i4]
- V8. Free lead-search preview. New approval. [j0 p0]
- New needs rows proposed: checker account and limit, weekly time for promised items. [v5]

## 8. Split, A's leaning

1 ManyReach connection (read, then write). 2 Lists (import, own list, checks). 3 Facts and emails. 4 Workspace, approval, launch, local blueprint. 5 Replies and promised items. 6 First live test. 7 National blueprint. Issues 1, 2, 3 and sender setup start side by side. Issue 4's blueprint waits for the skills it names. [i4, similar j0 p0 v5]

## 9. Not carried

- N1. Saving sealed approvals plus a second skill-owned sending gate inside the integration layer [j0 C09]: an extra moving part, P1 and C6 cover it.
- N2. Eighteen phases with separate verify phases for intake and staging [j0]: extra moving parts, row accounting sits in the import itself.
- N3. Re-approving every follow-up as its own run [j0 Q38]: carried only as an option in K12.
- N4. A five-minute reply check during sending [j0 Q03]: cost in calls and hosting, returns only if K2 picks a timer.
- N5. MillionVerifier as its own integration in the first build [v5]: waits for K7.
- N6. PageSpeed command [v5 F20]: that map itself defers it. The existing integration stays an option for K9.
- N7. Reply triage as an `admin-` skill [v5]: repo fact, admin skills are kept out of specialist routing. It does specialist work.
- N8. `cast-outreach-report` [p0]: extra part, results are printed by the sync command.
- N9. `arch-build-lead-list` [p0]: duplicate of the list skill under `dev-`, it runs scripts.
- N10. UltraMode month [j0 Q33b]: no option needs it.
- N11. A spare mailbox [j0 Q33a]: duplicate, two domains in K16 cover it.
- N12. New language wording [j0 Q29b]: signpost 6a, US first. Returns with the next country.
- N13. New checked batch after 90 days of silence [j0 Q43]: after the first test, stays in Fog.
- N14. One shared stop list across all businesses as A's pick [v5 F10]: US law limits passing a stop on to others (15 U.S.C. 7704). Kept as an option in K17.
- N15. One campaign as one run [p0 1]: repo fact C4, the workspace holds one position and follow-ups take weeks. Option stays in K1.
- N16. Listing offer off at the start [i4 D17]: operator's words, three offers are taken. K9 asks only which public pages may be read for it.
- N17. Cloudflare Worker for the first test [v5 p0]: extra moving part, stays an option in K2.
- N18. Sample counts of 200 to 250 rows from PDF [v5 partly]: no source behind them (PDF line 3241 is `unknown_url`).

## 10. Where positions differ

- D1. Is a monitored always-on check needed before the first unattended follow-up? U5 against U6.
- D2. First business type: medical spas against plumbers.
- D3. Checker: Hunter, MillionVerifier or ManyReach.
- D4. Replies inside the blueprint or outside it.
- D5. Follow-up released by the first approval or approved again.
- D6. One mailbox or four, batch of 5 a day or 25 to 50.
- D7. Stop applies to one sender or also to a shared list.
- D8. Follow-up repeats the fact or not.
- D9. A small paid list beside the open data or not yet.

## 11. Open questions and fog

- Is the sender an EU company? Decides K8 and K13.
- What the ManyReach plan includes, and whether credits renew.
- Whether ManyReach and a mailbox provider accept this use in writing.
- How many spa sites give a usable fact (V5).
- How many yeses one person can serve.
- Whether an alert exists for a paused campaign or a disconnected mailbox.
- How a second contact with silent businesses should work.

## Rebuttals, 2026-12-15

Batch `map-rebuttal`, labels n7, p9, v2. Outcome is A's. The text above is unchanged, this section wins where they differ.

Facts A checked after the rebuttals:
- The operator's own strategy says Tamdoma d.o.o. is established in Zagreb (`slots/sources/strategy.txt:44`). So the sender is an EU company and section 11's first question is answered. EU privacy law and US email law both bind the US test. N6 confirms the legal name and address.
- A waiting phase with `actor: user`, or `skill: manual` with a checkpoint, blocks every skill, listed or not (`enforcement/rules/user-phase-gate.ts`, `phase-actor.ts:194-200`). C7 holds only when the waiting phase belongs to a skill.

| Defence | Point | Outcome |
|---|---|---|
| n7 p9 v2 | Order K1 to K24 | Changed. Questions with long waiting times or wide effect go first, see CHART.md Open forks. Follow-ups come before away-hours. |
| n7 p9 v2 | K1 bundles three choices | Settled without asking: one run is one batch (C4), replies have their own command (C7). The operator left the name to us (INTAKE). A picks `cold-email`: the SEO workspace already has press outreach, and this one only sends email. |
| p9 v2 | K1 forgets open promises | Adopted. A campaign record lives across batches with each person's offer version, owner and deadline. Picking a new batch first lists open replies and owed items. Approval waits in a phase owned by a skill, so replies still work. Test: a late yes while another batch waits for approval. |
| n7 p9 v2 | K2, U5 false for follow-ups | Adopted. U5 covers first emails only. A follow-up leaves with no launch before it. K12 is asked first, with two new options: none in batch one, or released in a session after a fresh stop copy. |
| n7 p9 v2 | N1 | Restored in part. The start and load commands refuse without the saved approval that matches the exact batch, account and people. No second approver. |
| v2 | G1, where the approval is saved | Adopted. Approval belongs to one named skill through `approval_skill`, which saves the fingerprint. |
| v2 | G2, approval of an answer | Adopted. The operator's yes is saved with a fingerprint of the draft, and sending refuses without both. Applies only if K18 picks sending by API. |
| v2 | G3, a stop from another address | Adopted into V2, and sync shows replies it cannot match. |
| n7 v2 | N14 | Reason corrected. US law allows passing a stop on for compliance only. A shared block list is possible. Stays a K17 option. |
| n7 | N7, `admin-` prefix | Kept out of scope for now, a naming choice settled when leaves are drafted. Evidence noted: `admin-satellite-publish-cadence` is a precedent. |
| n7 | N5, checker integration | Adopted. The chosen checker gets its own integration leaf. |
| n7 | C10 gaps | Adopted: walk row data and fixtures, `batch-slot-pool.json` match for batch workers, `writeCommands` export, integration tests stay in the existing lane. |
| p9 | C10 path rule | Adopted. `validate-spec-path.ts` is changed only if a needed path is refused. |
| p9 | K17, status is not a stop | Adopted into U4: save the stop, pause affected campaigns, switch the person off in each, read back, show what could not be confirmed. |
| p9 | S1, every reply ends with an answer | Corrected: every reply ends with a recorded outcome, which can be "no answer sent". Stop always comes first. |
| p9 | K15, checks before approval | Adopted. The batch is staged as a draft with no sender, read back in full, then approved, then read again before start. A test uses two people, to prove each gets their own text. |
| p9 | K8, K13 source line too late | Open. Notice timing and wording go to the footer fork and N7. |
| p9 | L3, K22 licence end dates | Adopted. A list's own expiry wins over our number of days. |
| p9 | K4, K6 wrong denominator | Adopted. 13 of 50 counts home page matches only, 15 spa sites were unreadable. "Three of four spa rows lost" is withdrawn. V5 and V6 measure it. |
| n7 | K4, plumbers | Standing disagreement, goes to the first fork. |
| n7 p9 | K7 | Standing disagreement, goes to its fork. Compare checkers on the same rows. A changed address or job voids an old check. |
| n7 v2 p9 | K9 and N16, listing offer names no permitted second source | Adopted as its own question. The email asks which page is current and claims no error. |
| n7 | K18, answer sent by API | Goes to its fork. `replyToEmail` is ignored by ManyReach (Spec), so the mailbox itself must receive. |
| v2 p9 | K16, K20 our stop rule is too slow | Adopted. Pace, batch size and halt rule are one fork, with a slow daily pace as an option. Each rule names its window, who acts and how sending restarts. |
| v2 | K20 complaints have no source | Adopted. The rule names the signal or drops it. |
| v2 | K22 forgets who was written to | Adopted. Keep a hash of the address, the business domain and the last contact date. |
| v2 | K21 | Adopted. No human reply after about 400 first emails means stop and review. |
| p9 | K21 | Adopted. Count businesses first written to, not emails. |
| v2 | K15, K23, K24, unsigned countries, list storage, offer storage | Settled without asking by S3, C5, C13, P3, P20. K24 and K23 go to fog. |
| p9 n7 | L14 | Standing. The operator's statement is on record (N1). The provider fork reads the policy before money is spent. |
| p9 | K12 and N10, UltraMode | Adopted as a check: prove the chosen follow-up works on this plan. |
| n7 | V10 | Adopted: read sender, warm-up and domain records before V1. |
| n7 | P11 formula | Adopted: expected yeses times minutes per item must fit the hours kept free. |
