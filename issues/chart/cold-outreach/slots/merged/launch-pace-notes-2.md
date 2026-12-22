# Launch pace, merged notes 2 (round 1 reshaped)

Batch `launch-pace-notes-2`, labels e0, k3, p9, x6. Task: `slots/launch-pace-notes-2-task.md`. The operator's reply reshaped round 1: the rest may stay, 20 or more mailboxes are fine, the first real send must be in January. Tags are provenance only. Dates are 2027 unless shown.

## Agreed

- **G1** More mailboxes or domains don't move the first-send date. Only the rest and warm-up do. They change volume once live. (e0, k3, p9, x6)
- **G2** Warm-up is email, so warm-up inside the 30 days breaks Spamhaus's rest line ("can be used for non-email purposes during this period"). Spamhaus doesn't say directly whether warm-up counts. (e0, k3, p9, x6)
- **G3** Bought Dec 19 or 20, the rest ends Mon Jan 18 or Tue Jan 19. Jan 30 and 31 fall on a weekend. 14 days of warm-up means Feb 1 or 2. 4 weeks means Feb 15 or 16. Live warm-up runs Mon to Fri. (e0, k3, p9, x6)
- **G4** Winnr's $69 Startup plan covers 50 mailboxes and 10 domain slots (free to raise). Up to 50 mailboxes cost nothing extra. (e0, k3, p9, x6)
- **G5** The real January date is set by the build and operator chain, not the domains:
  - build split round 5 is unanswered and no job is built;
  - the list builder comes before the 100-company test, the type pick and the first real list;
  - N4 and N6 to N10 are pending;
  - N7 has no named signer and crosses the holidays.

  The build itself takes days (median job about 1.4 hours, `issues/log.jsonl`). The chain is serial. (e0, k3, p9, x6)
- **G6** Mon Jan 18 (MLK Day) and Mon Feb 15 (Presidents' Day) are US public holidays. Live sends skip them. (e0, p9, x6)
- **G7** Above about 300 a day, supply binds, not mailboxes:
  - 2,000 to 4,000 companies screened a week per 500 new people;
  - screening throughput is unmeasured;
  - one type's pool (about 10,600 facts, fewer ready) lasts about 10 to 21 weeks at 500 a week;
  - reading all first emails at about 60 s each costs about 8 h a week at 500.

  (e0, k3, p9, x6)
- **G8** The same things can take many domains at once:
  - a Winnr account review pauses all domains, and "sudden volume spikes" is a named signal;
  - software warm-up and Heatwave (the base listing is permanent, family pre-listing is reversible), which the operator must re-accept at this scale;
  - one bad list, template or stop job sent from every mailbox;
  - many same-pattern domains registered at once.

  Cohorts don't protect against the first two. (e0, k3, p9, x6)
- **G9** Brakes stay:
  - pause a mailbox at its first hard bounce;
  - pull a domain on trouble;
  - stop the fleet above 2% over the last 100;
  - the export's warm-up-off setting and cap of 15 are overridden and read back;
  - a domain taken out stays connected and paid 30 days for stop replies (CAN-SPAM 7704(a)(3)(A)(ii));
  - no reminders before the stop-cancels-reminder proof.

  (e0, k3, p9, x6)
- **G10** Winnr pre-warmed: $3 per address a month, at least 3 per domain, same-day sending, export to ManyReach. The domain stays Winnr's. On cancel SMTP and IMAP stop at once. Its 9 blocklist checks omit Heatwave. Custom first.last addresses "start with no mailbox history of their own". (e0, k3, p9, x6)

## Options for a January send

- **O1 Own domains, rest kept, short warm-up.** Warm from Jan 18, first send Thu Jan 28 or Fri Jan 29, after 8 or 9 warm-up weekdays.
  - e0: 4 domains at 2 a day per mailbox, the others a week later. Full pace (300) Feb 16, or Feb 8 in its fastest form.
  - k3: all 30 mailboxes, 100-email test then 5 a day, 10 a day Feb 8.
  - x6 (as a fallback only): 5 canary domains at 3 a day, the rest after 4 weeks.

  Cost: below Winnr's 2 weeks and Mailreach's 14 days, inside ManyReach's "at least 7–14 days". (e0, k3, x6)
- **O2 Pre-warmed bridge, own domains untouched.** 3 Winnr pre-warmed domains, 9 kept mailboxes:
  - Heatwave-checked before buying, bought Wed Jan 20;
  - stop proof Jan 21 to 22, first send Mon Jan 25 (fastest: Tue Jan 19 if everything is ready by Jan 15);
  - about 205 people, no new people after Jan 29, cancelled after the 30-day stop tail;
  - $54 for 2 months.

  Own domains keep the full rest and a 4-week warm-up and go live Feb 16 and Feb 22. Bridge results prove plumbing only, not own-domain sending. (x6)
- **O3 Rest exception on the pilot pair, full warm-up.** Warm only the pair before day 30 (from Dec 22 or Dec 28), 4 weeks of warm-up, first send Jan 19 or Jan 25. The other 8 domains run in waves of 4, full pace Mar 17 or Mar 29. Or use an older domain the operator already owns. (p9)

## Other points

- **P1** Shortest warm-up p9 defends: 28 days. Its evidence:
  - lemlist's European bounce figures, 8.6% under 14 days vs 7.4% at 14 to 30 (not randomised);
  - Artemidos, 14-day warmed cohorts fell below a MailReach score of 3 after about 28 days vs 90 to 120 days after 30 (Gmail only, a score, not suspension).

  (p9)
- **P2** A seller line for a very low start: ScaledMail, "around 2 emails/day per account from day one without warmup", said of its own mailboxes. (e0)
- **P3** A seed placement test and ManyReach READY checks before the first send, as gates. A failed gate moves the send to Feb 1. (e0, p9, x6)
- **P4** Kept pre-warmed addresses carry stock local parts:
  - e0, k3: this conflicts with N6 (real person in From);
  - x6: set a real From name and ask whether N6 and N7 accept the stock local part;
  - p9: kept names must match the real sender.

  (e0, k3, p9, x6)
- **P5** A rented domain used for real people must stay connected 30 days after its last email, so at least 2 billing months. (e0, p9, x6)
- **P6** Mailbox count:
  - 10 domains × 3 mailboxes = 30 at 10 a day = 300, the same $69 (e0, k3);
  - 10 domains × 2 mailboxes at 15 a day = 300, keeping 11a (p9);
  - 20 domains × 2 = 40 mailboxes, 600 a day, full pace Mar 8, plus €179 to €259 a month for the finder; fastest 25 × 2 = 50, 750 a day (x6).

  (e0, k3, p9, x6)
- **P7** Buy domains spread over days with different words. x6 spreads 20 domains over Dec 19 to 24 and notes that a practitioner advises 3 to 5 a week. (e0, k3, p9, x6)
- **P8** Ask now whether the operator owns a .com older than 30 days that names the company and has never sent mail. It would allow a January send after a full warm-up. (e0, p9)
- **P9** Send the N7 legal packet by Mon Dec 21, and answer launch pace and build split by Dec 22, before the holidays. (e0, x6, p9)
- **P10** 10a reading at 30 to 50 new senders: a 25-email sample per new wave, then about 10% sampling for the same type and offer (x6). Q3-a asks which level applies (e0). Keep read-all reset on sender change, and sample only at an approved setting (p9).
- **P11** ManyReach FollowupCreate takes `waitMin` in minutes or hours, so the stop-cancels-reminder proof can run in under 2 hours on controlled addresses (x6). Sticking to equivalent proven behaviour applies (p9).
- **P12** Optional $9 rented Winnr domain for a rehearsal to the operator's own inboxes in early January, cancelled before Jan 18. (e0)

## A's current leaning

- **Own domains:** buy 10 on Dec 19 to 21 with the full rest. Warm-up from Jan 18 or 19 with 3 mailboxes each (30 mailboxes, same $69). Live after 4 weeks, Feb 16. Full pace 300 a day (10 per mailbox) about Mar 1.
- **January send:** O2's bridge, if N6 accepts the From shape. If it doesn't, O1 as e0 shapes it (4 domains at 2 a day from Jan 28, with the seed and READY gates).
- **Bridge addresses:** prefer custom first.last addresses at 5 a day over kept stock names. The aged domain's history stays and the name matches the real sender. The cost is new mailboxes.
- **20 domains:** buy 10 more spread over late December and early January, and keep them unused as aged spares and the next step up. Use them only when measured supply passes 300 a day and a second type is charted.
- This is one position among the rest.

## Not carried

- k3's "all 30 mailboxes live on Jan 28" (k3). Ground: G8, a volume spike on one Winnr account, and e0's cohort point covers it.
- x6's 20 or 25 domains live by Feb 16 to 22 (x6). Ground: G7, supply is unmeasured and the pool runs out in about 5 to 10 weeks at 1,000 to 1,250 a week. Spares are carried in the leaning instead.
- O3's warm-up of the pair inside the rest (p9). Ground: the operator's words allow the rest to stay, and O2 and O1 reach January without breaking it.
- P1's 28-day minimum as a block on January (p9). Ground: the operator's January date. The P1 evidence stays as the cost of O1 and is shown in the round.
- P12's $9 rehearsal (e0). Ground: O2 covers the rehearsal with real people, so it adds a domain and a cancel step.
- Kept stock addresses on the bridge (x6). Ground: N6's real person in From, and custom addresses avoid the question.

## Open questions for the operator

- Is Feb 1 acceptable if a gate fails on Jan 27? (e0)
- Does the operator own an older unused domain? (e0, p9)
- Who signs N7, and can it start Dec 21? (e0, x6, p9)
- Re-accept software warm-up at 30 or more mailboxes? (e0, p9, x6)
- Reading level for new senders under 10a. (e0, p9, x6)

## Where positions differ

| Point | e0 | k3 | p9 | x6 |
|---|---|---|---|---|
| January route | O1, 4 domains, 2/day, Jan 28 | O1, all, 5/day, Jan 28 | O3 pair exception, Jan 25 | O2 bridge, Jan 25 |
| Warm-up before cold, own domains | 10 days | 10 days | 28 days | 4 weeks (canary 9 days in fallback) |
| Mailboxes | 30 on 10 | 30 on 10 | 20 on 10 | 40 on 20 (50 on 25) |
| Full pace | Feb 16 (300) | Feb 8 (300) | Mar 29 (300) | Mar 8 (600) |
| Cohorts | 4 + 6 | none | 2 + 4 + 4 | 2 waves + bridge |

## Rebuttals and QA corrections (2026-12-19)

Batch `launch-pace-rebuttal-2`, labels a6, j1, u3. A's helpers checked this file's tags, dates and arithmetic (qa-lp6) and the outside quotes (qa-lp5). The original text above stays. These lines correct it.

### Corrections accepted

- **R1 Tags.**
  - G6: drop p9, add k3.
  - G5: the 1.4-hour median is e0, k3, x6, not p9.
  - G7: the 2,000 to 4,000 range is not p9's. p9 gives 4,000 to 10,000. The 8 h figure is not e0's.
  - G10: e0 says "ManyReach not named".
  - P6 bullet 1 is e0 only.
  - P8: e0 wants a domain that "never sent mail". p9 wants a "genuinely used" one. These are two different assets.
  - P9's Dec 21 packet is x6 only.
  - P5 add k3. (qa-lp6)
- **R2 Dates.**
  - A Dec 21 purchase rests to Jan 20 and ends 4 weeks on Feb 17. G3 should read Feb 15 to 17, with Feb 15 a holiday, so the first send is Tue Feb 16. (a6, j1, u3, qa-lp6)
  - Weekday counts: a Jan 18 warm-up start gives 8 warm-up weekdays before Jan 28 if MLK Day counts, 7 if it doesn't. A Jan 19 start gives 7. (j1, u3, qa-lp6)
- **R3 Bridge volume.** 9 mailboxes × 5 a day × Jan 25 to 29 is at most 225 sends. The 205 figure is a one-time front-load that is possible only because no reminder falls due before day 8. If 3 sends per person are reserved from day one, it is 75 people. (a6, j1, qa-lp6)
- **R4 Custom bridge addresses can't send 5 a day on the day of purchase.**
  - Winnr's ManyReach guide: "Warm new mailboxes for at least two weeks before they send cold."
  - Its blog: "a new mailbox on it has no sending history. Warm it for at least 2 weeks before cold sending. The exception is a pre-warmed mailbox".
  - Winnr's custom-usernames page: "Send modest volumes of clean mail at first" and "turn warming on for them ($0.60/mailbox/month)".
  - So a custom-address bridge must be bought about Jan 8 to 11 and warmed for 2 weeks. The rental then runs past the second month: $81. The other choice is 2 a day from the start.

  A's leaning on custom addresses at 5 a day is withdrawn. (a6, j1, u3, qa-lp5)
- **R5 Bridge facts missing from G10.**
  - Winnr manages the rented domain's DNS, and no page read confirms a redirect.
  - Each rented domain has a registration end date and is retired then.
  - After cancel the domain "may be warmed again and relisted". A stop sent after cancel is never seen, so every bridge recipient goes on the permanent no-contact list at cancel.
  - $54 holds only if the domain is bought Jan 20 and the last email goes out Jan 29. A 1 to 3 day slip costs $81.
  - Whether a first email may come from a rented domain that doesn't name the company is an N7 question. (a6, j1, u3)
- **R6 Spamhaus on domain identity.** Spamhaus's FAQ (spamhaus.org/faqs/marketing-email, read 2026-12-19): "every domain in use should identify the company and lead to a website that identifies that company". A generic rented domain doesn't meet this. Own domains that redirect to the company site do. (qa-lp5)
- **R7 Heatwave family test.** Validity names no signal for a "family". Its pre-listing aims at "registered-but-not-yet-sending" domains. A link from a bridge to our domains through a redirect or content can't be ruled out or measured. (a6, j1, u3, qa-lp5)
- **R8 Spares withdrawn.**
  - Unused age buys only the rest.
  - Ten more same-pattern names widen the family.
  - Spamhaus's 90-day line applies to domains that have never sent.
  - The next step up fits on the same ten domains: mailboxes 31 to 50 cost nothing extra on Winnr.

  A's leaning on 10 spares is withdrawn. (a6, j1, u3)
- **R9 30 mailboxes on 10 domains replaces 11a's 2 per domain.** 11a rejected 3 per domain ("more lost if one burns"). Keeping 2 per domain takes 15 domains, +$59 a year. This goes to the operator. (u3, j1)
- **R10 With a January send covered, own domains need not wait 28 days.**
  - Winnr's floor is 2 weeks.
  - Under O1, only Jan 28 and 29 fall below it, about 48 emails in the 4-domain shape. From Mon Feb 1 the Dec 19 domains are 14 days past rest.
  - Full pace is then Feb 16, not Mar 1.

  A's 28-day hold for own domains is withdrawn. (a6, u3)
- **R11 Brakes.**
  - The rolling 2%-over-100 rule can't be read from ManyReach. The build split rewrote it to per-day sender stats (`slots/merged/build-split-notes-1.md`), and that wording applies.
  - 11a pauses at the first hard bounce. j1 adds: pause the shared batch until it is diagnosed. (u3, j1)
- **R12 Supply may bind below 300 a day.** At 20% downstream success, 500 new people a week takes 10,000 screened companies. The 10,600 figure comes before the type filter. (j1, u3)
- **R13 Winnr's account-hold signal** is "Going from a trickle to thousands per day overnight", and "None of these triggers a hold automatically". The ground against k3's all-30 start is the copied-mistake risk across every mailbox, not volume. (a6, u3)
- **R14 Seller-data labels.**
  - lemlist's figures are seller data with a European bounce floor of 6.6% to 8.6%.
  - Its domain-age table (586,310 campaigns): first email under 30 days old, 10.4% bounce and 1.9% replies. 30 to 90 days, 8.9% and 2.4%.
  - lemlist itself advises warm-up from day 1 and 30 days of warm-up before the first campaign.
  - ScaledMail's own FAQ adds "about two weeks of warmup before you scale".

  (u3, qa-lp5)

### Defences and outcomes

- a6 now ranks the bridge above its own O1, but only with warmed addresses, the no-contact list at cancel and a yes under N7. Without the N7 yes, it keeps O1.
- j1 asks to restore O3 (a pair with a rest exception) as an explicit option, and to require a rehearsal on the actual bridge. Not carried. The operator's words keep the rest, and R15 below reaches January without an exception.
- u3 offers a supply-gated middle path: 15 × 2 mailboxes, stepping to 20 × 2 after January screening proves at least 800 companies a weekday. Carried as an option under R9.
- u3 asks for a February date to chart a second business type, and for a decision on the 25-then-50 batch gates. Carried as not asked in this round.

### A's revised leaning

- **R15** O1 as e0 shapes it:
  - own domains, full rest;
  - 4 domains bought Dec 19 send from Thu Jan 28 at 2 a day per mailbox, after a seed test and READY checks;
  - the other 6 bought Dec 20 to 21 go live about Feb 9 at 5 a day, after 3 weeks of warm-up;
  - all at 10 a day from Feb 16 (full pace, 300 a day on 30 mailboxes).

  It reaches January with no rental, no rest exception and domains that name the company. Only the first 2 sending days (about 48 emails) fall below Winnr's 2 weeks. The bridge saves 3 days (Jan 25 against Jan 28), and it adds a rental, an N7 question, a no-contact list and a family link that can't be measured. The likelier date stays Feb 1 to 8 if any step in the build and operator chain slips.

### Remaining disagreements

- a6: prefers the bridge with warmed addresses if N7 allows it.
- j1: wants O3 offered, and warns that Jan 28 is not demonstrated.
- u3: prefers 2 mailboxes per domain on more domains, and a supply-gated step to 600 a day.
- p9's earlier position (28 days of warm-up) stands as the strict view.
