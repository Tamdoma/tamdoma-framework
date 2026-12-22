# New directions, merged notes, 2026-12-18, batch `remaining-forks-notes-2`, labels a4, j7, n3

## worker-cost
- Muse Ember 1.1 exists, by Meta, released early December 2026, $0.07 in, $0.35 out, $0.002 cached per million tokens; Artificial Analysis index 41; verbose at max effort, so thinking must be capped. [a4 j7 n3]
- Monthly cost at 5,500 companies on Ember: about $8 (lean, 12k in / 1.5k out, script does the browsing) [n3], $17 to $46 [a4], about $90 ($45 to $200) measured from real Pi helper sessions with many turns [j7]. Haiku 5.5 about 1.4 to 2.3 times Ember. Companies with no fact still cost tokens, 2 to 4 times more [j7 n3].
- Claude subscription: shared five-hour and weekly limits; consumer terms bar "automated or non-human means" except through an API key [a4 n3]; j7 could not load the limits page.
- Launch: one skill whose script starts one Pi worker per company through hc with a model label, waits, checks each output file and sums cost [a4 j7]; or the script does the browsing and calls Pi with no tools through `hc exec`, about ten times fewer tokens, breaks when a fact needs a click [n3, j7 O3]. Claude Code hooks do not run inside Pi, so checks move to output checks [j7].
- Risk: the local Pi extension renames tools to pass Meta's subscription check; use a paid API key (OpenRouter or Meta) for this step [j7]. New need: `OPENROUTER_API_KEY` or a Meta API key [a4 n3].
- Files: new workspace `cold-email` with manifest and national blueprint, one batch skill with its worker script and output schema, settings in `.spec/workspaces/cold-email/` (model, workers at once, cost cap); batch slots, hooks and parallel.md unchanged [a4 j7 n3].
- Test 50 companies on Ember and Haiku first, graded blind [j7 n3].

## offers
- Candidates: verified fault plus fix [a4 j7], customers' words sheet [a4 j7], homepage section rewrite in customer words [a4 j7], competitor review gap [a4], ad-to-page mismatch [a4], lead-to-CRM handoff map [a4], missed-search page list [a4], titles and descriptions [j7 n3], structured data [j7], top-section redesign [j7], page outline [j7], analytics recipe [j7 n3], choice card for two products [n3], quote-ready checklist [n3], objection patch [n3], one manual task automated on paper [j7].
- Recommended first: fault plus fix, customers' words sheet, and section rewrite [a4 j7]; choice card where reviews show a real choice [n3].
- Evidence is thin; a rewrite took a person 30 to 50 minutes (PDF p11) [j7].
- Prompt questions merged into `offers-2-research-prompt.md`.

## voc-phase
- Wiebe: review mining ("steal it directly from your prospects"), 2 to 4 star reviews, thank-you surveys, interviews; Copyhackers lists seven research methods [a4 j7 n3]. "Message mining" page: not found [a4 j7]; n3 cites a survey-data page.
- Existing `write-research-voc` already gathers verbatim quotes into five buckets and reuses matching scope; no surveys or interviews; needs a business folder and halts on empty [a4 j7 n3].
- Two VOC kinds: the receiver as a buyer, once per business type, for our email words; the receiver's own customers, per company in the same browser visit as the fact, for the free item [a4 j7 n3]. No patient reviews; Maps and Yelp out [j7 n3].

## follow-ups
- Count is research: Hunter, 31M emails 2025, "three messages instead of one increases total replies by +106% (6.8% vs 3.3%)", verified live [a4 n3 j7]. Woodpecker 8.3% vs 4.1% verified live [a4 n3].
- Timing is not: no study tests day 5 or 12 [a4 j7 n3]. Sales.co observational: second email after 8 to 14 days 0.268% interested vs 0.081% at 5 to 7 [a4 n3]. Lemlist: top campaigns use short gaps [j7].
- A carries: two reminders on day 8 and day 15, changeable [a4 n3]; j7 keeps 5 and 12 as a named judgment.

## notifications
- Exists: Cloudflare watch Worker with a 10-minute cron and email binding (`admin-emdash-fleet`); Discord only in the external broadcast-issue skill, reading machine-wide `~/.config/akrogon/env` [a4 j7 n3].
- Missing: ManyReach poller, Discord sender in the project, saved last-seen state, stop handling, heartbeat for when the job dies, installer, config schema [a4 j7 n3].
- One Worker per project; alerts carry label and company or an opaque ID, no reply text, until N7 [j7 n3]; the alert domain is never a cold-sending domain [j7].
- Settings file `.spec/workspaces/cold-email/notifications.yaml`; keys in project `.env`: `MANYREACH_API_KEY`, Discord webhook URLs, Cloudflare account and token, alert sender domain and recipients, optional heartbeat URL [a4 j7 n3].

## footer-and-stop-line
- US: honest headers and subject, clear identification as an advertisement (no fixed word), valid postal address, a stop route working 30 days, honored within 10 business days [a4 j7 n3].
- EU sender: GDPR applies (Art. 3(1)); Art. 14 notice at first communication; Art. 21 objection right stated separately [a4 j7 n3]. A privacy page link may satisfy a layered notice [a4], only if N7 accepts [j7], inline notice recommended [n3].
- Croatian law: ZEK 50(3) true identity and a free stop address [j7 n3]; ZTD art. 21 company details on business letters may cover email, ask N7 [a4 j7 n3].
- Minimum about three lines: name and company with address; commercial note with source and privacy address; right to object by replying stop [a4 j7].

## approval-screen
- One markdown batch file in `.spec/`, read in VS Code or a terminal, approved through the existing checkpoint with its own approval skill, bound to the file's hash so an edit voids approval [a4 j7 n3]. STATUS.html is display only [a4 j7].

## pace-and-halt
- One setting, number of domains. Mailboxes per domain: 2 [a4 j7] or 3 [n3]. 15 a day per mailbox, 22 weekdays, 3 emails per person: people a month = domains × 220 at 2 per domain. 25 domains give 5,500 [a4 j7]; 17 at 3 per domain [n3].
- Winnr: $69 for 50 mailboxes, domain slots free (10 at start, raise free); Porkbun $11.81 a year per .com [a4 j7 n3]. Winnr says about 50 a day per mailbox including warm-up [n3].
- ManyReach can ramp per sender by itself (`dailyLimitIncrease`) [j7].
- Google Postmaster Tools covers only mail to personal Gmail, so it does not see business inboxes [n3].

## results
- Reply rates differ 5 to 10 times by denominator [a4 j7 n3]. Sales.co, 336,257 contacts: 0.84% human replies, 0.29% positive, 0.11% booked calls per contact [j7 n3]. Smartlead median 0.74% of contacts [a4 j7].
- Scorecard per 1,000 people: bounces under 2%, human replies, positive replies (floor 0.3%), meetings held (floor 1, target 3 to 6), then clients and cash at 90 and 180 days [a4 j7 n3]. Judge offers at 1,000+ people each; at 0.3% positive, 400 people give zero positives about 30% of the time [j7].

## Rebuttal and check, 2026-12-18, batch `remaining-forks-rebuttal-2`, labels i7, p5, y4, and helper qa-round2b

Taken: cost range per option, worst case $400 to $800 with no-fact rows, capped thinking, Haiku 5x above 100k [p5 y4 helper]; plan API credit as a Haiku route [y4]; scripted browsing can click [i7]; privacy link breaks the no-link lock, notice in the reply is the lawyer question, "found on" fixed for built addresses [i7 p5 y4]; 7a and 7b equal judgments, cancellation proof restored [p5 i7 helper]; Sales.co booked figure corrected to about 0.8 per 1,000 from 98 of 124,513, offer tests need 2,300 to 7,800 per arm [i7 y4]; halt rules and complaint gap restored, Winnr per month and extra mailbox price, ramp caveat, pilot 2×1 kept, extra domains rest but warm only after a clean test [i7 y4 helper]; alert sender domain [y4]; VOC per-company quotes kept apart, rewrites by write-draft-landing-copy [i7]; prompt: removed "smallest wins", banned sources named, no-fact means skip, custom software and strategy added, five counts, share of public customer words, randomize only where both fit [i7 p5 y4].
