# ManyReach playbook, sorted by open fork

Source: playbook copy, site version 2.7.0, last updated 2026-09-15. Judged against map sections 4 to 7.

## By open fork

- sending-setup: `throttling-and-rotation` (2026) advises 3 to 5 inboxes across 2 or more secondary domains; `volume-limits-and-ramp` (2026) ramps over about a month to 30-50 a day per warmed mailbox. Changes map K16 leaning of 2 mailboxes per domain, 14 to 21 days warm-up.
- build-order: no page decides national before local. Silent.
- email-finders: `enrichment-and-data-waterfalls` (2026) found no provider clearing both 95% quality and 90% coverage; a chain reaches about 94%; order by cost, not quality. Changes the choice toward several in a row, cheapest first.
- who-we-may-write-to: `disqualification-and-fit` and `email-finding-and-verification` say never send to role addresses such as info@, sales@, support@; `list-hygiene-and-data-quality` caps one contact for the smallest companies. Contradicts map K6 leaning allowing shared inboxes for local businesses.
- mailbox-check: `email-finding-and-verification` (2026 guidance) targets total bounces under 2%, hard bounces under 1%, verify before every send, drop invalid, exclude accept-all or send it from a separate mailbox. Changes map K7 freshness of 30 days to before every send.
- fact-finding: `research-signals` gives 3×3, three facts in three minutes; `triggers-and-timing-relevance` (2010) says cite only public intentional things such as a press release or job posting. Changes map K9 own-site-first leaning; no real-browser rule.
- listing-source: no page names a second public page for a listing offer. Silent on the fork.
- offer-choice: `offer-design` (2025) puts near 3% of a market as actively shopping and tests an offer by whether they would pay, whether it is useful if they never buy, whether checkable, and whether yes takes one move. Changes map K10 fixed order; tests, not a tie-break.
- email-text: `length-readability-formatting` (n.d.) gives 25-100 words at about a 5th-grade level, 231,818 emails; `calls-to-action` (~2024) reports interest-based CTAs roughly 44% better across 304,000 cold emails; `subject-lines` (2023-24) gives one-to-four-word subjects. Agrees on length; changes no-client-result-yet, since `social-proof-and-credibility` leads with a comparable customer's result.
- follow-ups: `sequence-architecture` defaults to 3-5 emails counting the opener, day 1, 3, 7, 14, rotating the angle; `follow-up-emails` (2026) reports 8.3% against 4.1% for none. Contradicts map K12 leaning of one follow-up after 8 days, offer only.
- away-hours: `positive-reply-to-meeting` (Harvard Business Review, 2011) reports contact odds fell roughly a hundredfold between a five-minute and a thirty-minute response, average firm 42 hours; `reply-automation` says never fully automate the first reply to an interested prospect. Changes map K2 same-working-day leaning to minutes.
- footer-and-stop-line: `staying-legal-in-a-nutshell` requires a valid physical postal address, opt-out honored within 10 business days, mechanism live at least 30 days after the send, up to $53,088 per message. Agrees on postal address and easy stop; expects a working mechanism, not only "reply stop".
- approval-screen: `prelaunch-qa` says send yourself the real sequence as a real row, not a preview, with a fallback for every variable. Changes map K14 reading-only approval; silent on where emails are read and how the amount resets.
- pace-and-halt: `campaign-scheduling-and-pausing` (2026) says pause above roughly 2% bounces, reduce volume above roughly 0.05% complaints; Google ceiling 0.30% complaints; start about 5 a day in `volume-limits-and-ramp` (2026). Contradicts map K20 leaning of 3% bounces.
- stop-list: `stopping-rules-and-suppression` says suppression is permanent, shared across all campaigns, re-import-proof, includes hard bounces; `negative-replies-and-unsubscribes` adds domain-level suppression when a senior person speaks for the company. Contradicts map K17 per-sender scope.
- replies: `reply-classification` gives seven buckets: interested, objection, referral, not-now, out-of-office, unsubscribe, bounce; `objection-responses` (2024, revised 2026) allows one reply per objection, two at the very most. Agrees on seven labels and a person sending; contradicts an API-sent first reply to an interested prospect.
- promised-item: no page sets maker, delivery, or time limit; `offer-design` reserves individual value to the top tier. Silent.
- results: `outbound-math-and-economics` (2026) ranges 0.45% to 3.43% by denominator, about one meeting per 130-160 contacts; `campaign-planning-workflow` calls 50-100 contacts a machinery test, too small to test copy. Contradicts map K21 ending the machine test at 100 emails as a result.
- data-keeping: `list-hygiene-and-data-quality` (2026) gives 22-28% annual decay and says delete data with no remaining reason to hold. Agrees with map K22 deletion direction; no fixed period such as 90 days.

## Topics no open fork holds

Multichannel calls/social/video; non-sales campaign types; A/B/C effort tiers; trigger-based sourcing; dynamic media; breakup emails, 10-33% final-touch replies (n.d.); fresh-angle re-engagement; objection taxonomy 49.5% dismissive, 42.6% situational, 7.9% existing-solution (2024, revised 2026); dated not-now handling; SPF or DKIM from February 2024 and warmup dispute (2025, 2026); open-tracking damage since Apple's Mail Privacy Protection in 2021; diagnosis order delivery, list, offer, copy; roughly 2,200 per variant at a 3.4% baseline.

## Clashes with settled choices in "Forks taken"

1. `personalization-levels` level 2 sends the same email to 200 people in a segment; `templates-vs-frameworks` allows proven templates. Settled: one checked fact picks one of three swappable offers, no fact means no email.
2. `social-proof-and-credibility`, problem-assertion in `messaging-frameworks`, and the direct ask in `calls-to-action` allow a customer-result claim, calendar link, or proposed time first. Settled: reply-first small question, no link first, promised item made only after a yes.
3. `multichannel-orchestration`, `multichannel-touches` and external data tools assume calls, social touches and outside providers. Settled: everything in ManyReach where possible, operator approves each batch.
4. `list-sourcing-methods` presents databases as the default, with no software-bar rule. Settled first-list test skips sites that bar software, builds one list method first, tested on 100 US makers.
