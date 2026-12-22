# Launch pace, merged notes 1

Batch launch-pace-notes-1, 2026-12-19. Notes: [c8](../launch-pace-notes-1-c8.md), [d1](../launch-pace-notes-1-d1.md), [s6](../launch-pace-notes-1-s6.md), [x3](../launch-pace-notes-1-x3.md). Each consultant and A ran 2 or 3 QA helpers. Tags are provenance only.

## Agreed

- G1. The 8 domains held back until the test is clean (11-2a) is our own caution, and it costs the most time: about 68 to 77 days before the last 8 go live. c8, d1, s6, x3.
- G2. All 10 live on day one at 300 a day is rejected by everyone. Live starts go in cohorts, each mailbox from 5 a day. c8, d1, s6, x3.
- G3. Spamhaus's own page says: "Ensure newly registered domains are not used for at least 30 days from registration. The domain can be used for non-email purposes during this period" (https://www.spamhaus.org/sender-guidelines/, read 2026-12-19). Its automatic listing of new domains lasts only 24 hours. Winnr, ManyReach and Google state no rest rule. c8, d1, s6. x3 had this only second-hand and is corrected here.
- G4. Warm-up guidance: Winnr "at least 2 weeks, 4 on a brand-new domain", ManyReach "at least 7–14 days". The one field study (Artemidos, Gmail only, no control) found mailboxes warmed 14 days lasted about 28 days against 90 to 120 days for 30-day warming. c8, d1, s6, x3.
- G5. Faster sending moves the date. It never makes a test significant with fewer people. c8, d1, s6, x3.
- G6. Offer test sizes (two offers, 95%, 80% power): 2,319 each to tell 1% from 2% positive replies, 7,813 each for 0.3% from 0.6%. The chart's "2,300 to 7,800" holds as these two cases. At the chart's own 0.29% rate, the 7,800 case applies. c8, d1, s6. x3 called the low end too small and withdraws that.
- G7. At full pace (20 mailboxes × 15 a day, 3 emails per person) the system emails about 500 new people a week. 4,638 people takes about 10 weeks. 15,626 takes about 32 weeks. c8, d1, s6, x3.
- G8. A 100-email machine test checks that the parts work, not the bounce rate. Zero bounces in 100 still allows a true rate near 3%. c8, d1, s6.
- G9. Software warm-up (taken 1b) is the one risk cohorts can't contain. Heatwave lists a domain for good when it captures one warm-up message, and may pre-list related domains of the same family (reversibly). With 10 domains warming, 10 are exposed. The operator should re-accept 1b at this size. c8, d1, s6, x3.
- G10. Winnr's ManyReach export sets warm-up off and the cap to 15. Override and read back. c8, d1, s6.
- G11. Supply: about 400 to 800 companies screened per 100 ready people. Full pace needs about 2,000 to 4,000 screened a week and the €129 to €179 Anymail plan. The whole pool (42,328 × 25% ≈ 10,600 facts) is smaller than one strict offer test (15,626). c8, d1, s6, x3.
- G12. At 500 new people a week, reading every email costs 8 or more hours a week. The 10a reading level must allow sampling after a group's first batch. c8, d1, s6.

## Disagreements

| Point | c8 | d1 | s6 | x3 |
|---|---|---|---|---|
| X1 Rest | 30 days on all 10 | 15 to 16 days on 3 canaries, 26 to 28 on the other 7 | 9 days on the pair as an exception, 30 on the rest | none (withdrawn, see A) |
| X2 Warm-up | 4 weeks (3 in the fast shape) | 3 weeks (2 in the fast shape) | 4 weeks | 2 to 3 weeks |
| X3 Cohorts | all 10 warm together from day 30, live 4 then 6 a week apart | 3 then 7, two weeks apart, the 7 warm from Jan 18 | 2, then 4, then 4 | 2 then 8 |
| X4 First cold email | Feb 16 (Feb 9 fast) | Jan 25 (Jan 18 fast) | Jan 25 (Jan 18 fast) | Jan 12 (Jan 5 fast) |
| X5 Full pace, 300 a day | Mar 9 (Feb 23 fast) | Mar 8 (Feb 15 fast) | Mar 29 (Mar 22 fast) | about Feb 9 |
| X6 Pre-warmed Winnr domain | optional bridge for the first 100 in January, $9 a month, kept 30 days after the last email | reject: not our name, fake sender names or unwarmed custom ones, no Heatwave check, closing it ends mail at once and breaks the CAN-SPAM 30-day rule | reject | reject as the core |
| X7 What sets the date | the domain clock and N7, not the build (repo median 1.4 hours per job) | build plus N4 to N10, about Jan 15 to 22 | build and live proofs, none dated | build likely |
| X8 Ramp per mailbox | 5, 10, 15 weekly | 5, 10, 15 every two weeks (weekly in fast) | 5, 7, 10, 12, 15 over five weeks | +2 a week |

Single-source facts to check in rebuttal:
- Winnr refunds "your most recent month of charges", with no fixed 30-day window (d1, https://winnr.app/help/billing/refunds.html). If true, paying Winnr on day 30 bought no refund protection.
- Cancelling a Winnr pre-warmed domain ends SMTP and IMAP at once (d1, cancel-prewarmed.html). CAN-SPAM requires the opt-out route to work 30 days after the email (15 U.S.C. 7704(a)(3)(A)(ii)).

## A's leaning (one position among the rest)

A's own note (x3) dropped the rest entirely. Spamhaus's primary line (G3) says no mail for 30 days, so A no longer defends that.

- Pair (the 2 test domains, 2 mailboxes each): bought today, warm-up from about Dec 28 (a 9-day rest, an exception to Spamhaus on these 2 only), full 4-week warm-up, first emails about Jan 25. This takes s6's shape because the only field evidence favours a long warm-up, and no measured study supports the rest. Rest is shortened, warm-up is not.
- The other 8: bought Dec 21 to 23, rest the full 30 days, all warm together from about Jan 20 to 23, 4 weeks. They go live in two groups of 4 a week apart once the pilot's 100 are clean: about Feb 22 and Mar 1.
- Full pace about Mar 15 to 29. The current plan reaches it about late April to early May.
- If the operator refuses the exception: c8's shape. All 10 warm on their day 30, first cold Feb 16, full pace about Mar 9. January is then build, list test, legal, warm-up and rehearsal only.
- Pre-warmed rental: not taken (X6, d1's reasons).
- January real emails depend on the build and N4 to N10 being done by about Jan 22. The domains don't decide that.

## Not carried, with ground

- x3's no-rest shape: against Spamhaus's primary line (G3).
- Cutting warm-up to 2 weeks on new domains (d1 fast, x3): the only field study points the other way (G4).
- Winnr pre-warmed as a January bridge (c8): five reasons in X6. It stays available as a later question.
- ManyReach Manysenders: Google only for new orders, passwords not returned, Google's December closures (c8, d1, s6).
- Aged domains: about $160 each, unknown history, still need warm-up (c8, d1, s6, x3).
- Opener-only sends during the offer test: changes 7a and triples list demand (c8 V10, s6). Kept as a question, not a pick.
- Domains 11 to 25 on Feb 8 (d1): outside this fork's question. It stays in the after-test decision.

## Rebuttals (p5, s5, x7), 2026-12-19

[p5](../launch-pace-rebuttal-1-p5.md), [s5](../launch-pace-rebuttal-1-s5.md), [x7](../launch-pace-rebuttal-1-x7.md).

Corrections A accepts:
- R1. The current plan reaches full pace on day 168, about June 5, not late April or May (`overview.html` ramp row 126 to 168). p5, x7.
- R2. Winnr refunds "the most recent month only, not earlier months" (refunds.html, terms §19). The chart already said so. Paying on day 30 avoided an idle month that could never be refunded. The "bought no refund protection" line above is wrong. s5, x7, p5.
- R3. Artemidos measured a MailReach score below 3 on Gmail only, not suspension and not Winnr. It is weak evidence for any warm-up length. G4 overstates it, and only c8 and s6 cited it. x7, p5.
- R4. G3 also carries "domains used for mailing within 30 days of registration will be treated suspiciously". s5.
- R5. Zero bounces in 100: the upper bound is 2.95% one-sided, 3.62% two-sided. x7, p5.
- R6. CAN-SPAM: the reply stop route (footer 9a) must keep receiving for 30 days after each mailbox's last email (15 U.S.C. 7704(a)(3)(A)(ii)). A domain taken out of rotation stays connected and paid 30 more days. s5. A Winnr pre-warmed domain ends mail at once on cancel and isn't prorated, so its floor is two months. x7, s5.
- R7. Winnr's account review pauses "your domains and email services", all of them at once. p5.
- R8. ManyReach's pricing page lists Google or Microsoft mailboxes. The option stays rejected for the closures and the missing passwords. s5.
- R9. A lemlist study by domain age exists (seller, survivor bias). No study measures rest before warm-up. s5.
- R10. 10a: round 1 reset reading to "all" for a new sender, the taken line left it out. It needs a clear answer before more domains join. x7.

Objections to A's leaning, accepted:
- A's Dec 28 warm-up start puts the pair 9 days old inside the 30-day window for the same Jan 25 date d1 reaches from Jan 4 with a 3-week warm-up. It needs hand setup in the holiday week, and Winnr would renew Jan 28 before the pilot's 100 are done. x7, s5, p5.
- Waiting for the pilot's 100 before the 8 go live makes full pace later (Mar 15 to 29) than c8's no-exception shape (Mar 9). s5.
- If the pilot hasn't started when the others finish warm-up, the first group becomes the pilot. s5.

Revised A leaning:
- 3 test domains bought today, warm-up from Jan 4 (day 16), 3 weeks, first emails Jan 25 at 5 a day per mailbox, 2 mailboxes each. This is d1's shape.
- The other 7 bought Dec 21 to 23, rest the full 30 days (d1 started them on day 26 to 28, which A does not carry), warm 4 weeks from Jan 20 to 22, live about Feb 17. Weekly steps 5, 10, 15. Full pace about Mar 8.
- Without the exception: c8's shape, first email Feb 16, full pace Mar 9.
- Both reach full pace about 3 months sooner than June 5. The exception buys only a January machine test, not pace.

Remaining disagreement: s6 keeps its own Jan 25/Feb 1 warm-up waves. c8 keeps its no-exception shape. d1 keeps 3+7 with the 7 warming from Jan 18.
