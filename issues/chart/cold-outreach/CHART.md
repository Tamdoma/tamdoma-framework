# Chart: cold email outreach workspace

## Destination

The operator picks a business type and a list, reads and approves the emails, and the framework sends exactly that text through ManyReach. Every reply ends with a recorded outcome, and every stop request works. One blueprint serves local receivers and one serves national receivers, in the workspace `cold-email`.

Route: lifecycle
Checked: 2026-12-18T09:24Z framework@e7a086156c658913721901f583da110d08e43545

## Forks taken

- [Signposts](forks/signposts.md): receiver decides local or national; any sender, Tamdoma first; US and one business type first; reply-first with three swappable offers; operator approves each batch, reading level adjustable; everything in ManyReach where possible
- [First list](forks/first-list.md): one [list method](list-method.md) for any type, built first, then tested on 100 US makers, 50 with their own online shop not on Shopify and 50 without. Sites that bar software are skipped
- [First business type](forks/first-business-type.md): decided by that test
- [Email finders](forks/email-finders.md): Anymail Finder finds, MillionVerifier checks, for every country and type, per [email tools](email-tools.md). Any provider can be swapped in by one setting. Published addresses count, and built ones that pass both tools with the person confirmed on a public page. Agents run every step through APIs
- [Sending setup](forks/sending-setup.md): Winnr for the mailboxes, its written answers good (2026-12-18); ten .com domains bought now and rested 30 days, two of them with one mailbox each for the test (11-2a); ManyReach warms up 5 to 20 a day on weekdays for 4 weeks
- [Open forks round](forks/open-forks-round.md): local after the first live test (1a); shared inboxes allowed when no named person exists (2b); listing offer compares only the company's own pages (4a); a stop blocks that address for the sending business forever, the whole company on request, shared with clients only after legal sign-off (12a); data deleted 90 days after last contact, stops and totals kept (16a); email text 50 to 80 words in one frame per type and offer (6a); one person sends replies from an agent draft (13a); an always-on job watches replies (8a)

- [Open forks round, rounds 2 and 3](forks/open-forks-round.md): group-first checks by script, cheap model through Herdr Core for group research and after-yes work (3a); VOC per group and per company (6a); reminders day 8 and 15 (7a); email and Discord alerts per project (8a); three-line footer if the lawyer agrees (9a); Markdown batch approval (10a); 2 mailboxes per domain, 5 to 15 a day (11a); 10 domains bought now, 2 warmed for the test (11-2a); scorecard per 1,000 people (15a)

- [Open forks round, round 4](forks/open-forks-round.md): one offer library in `.spec/` for every business type, shipped check kinds with settings, operator approves per group, one delivery skill for free items (1a); broken step first, else logged random pick (2a); the person who controls the page or spend (3a)

## Open forks

- [Launch pace](forks/launch-pace.md): a faster start from January, rest, warm-up, cohorts, warm-up risk at 10 domains, reading level. Asked first: its answer changes the sender-setup dates in build split.
- [Build split](forks/build-split.md): job size, handoff timing, finder timing, a smaller ManyReach key, keys in Cloudflare, the guard job, the stop-list backup

## Fog

- How many ready contacts 100 companies give. The test in the first-list round measures it.
- How a second sending business is kept apart. No second sender exists yet.
- Whether unused ManyReach credits roll over. The AppSumo plan gives 300,000 credits a month (operator, 2026-12-18), far above any planned volume.
- How many sites give a usable fact, and how many yeses one person can serve.
- Pool size: about 42,328 US manufacturing plan sponsors with 10 to 200 plan members (not staff); at about 1 usable fact in 4 sites, 5,500 people a month uses the pool in under two months, so full speed needs more business types or groups.

## Off route

- A customer database, landing pages, phone, LinkedIn, ads and scraping Google Maps: not needed for the destination.
- Live sending outside the US: held until a country is signed off (N7).
- `meta-create-blueprint` tells authors to leave out `route:` for the default route while `contracts-verify.ts:803-815` fails that. Reported by one map, not checked or filed yet.

## Waiting steps

- Buy ten .com domains at Porkbun, spread over different days (11-2a). Owner: operator. Due check: none, the operator reports it. Done check: all ten names and purchase dates recorded, the two test domains named in [sending setup](forks/sending-setup.md).

## Done steps

- Recheck of prices and plan, 2026-12-19: [merged notes](slots/merged/plan-recheck-1.md), overview page [overview.html](overview.html).

- Winnr asked in writing about the relay, the stop line and bounces. Answers good on the operator's word, 2026-12-18, per [sending setup](forks/sending-setup.md).

## Mode record

- mode 2026-12-15T11:04:56Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/57b80dca-448d-4a4d-9f5b-9fb9551a29ef.jsonl: on no autopilot; the operator answers the signposts and every fork; consultants B agy gemini-4-neon xhigh, C pi openai/gpt-6.3-astra high, D claude claude-fable-5-2 high (door-created)

## Left open

- pending
