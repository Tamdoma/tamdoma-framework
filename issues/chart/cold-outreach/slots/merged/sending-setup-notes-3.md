# Merged notes: the operator's two reports, checked

Batch `sending-setup-notes-3`, labels c3, d1, o5, plus three helpers of A. All read 2026-12-17. (S) is a seller's claim. Reports: [H](../../../sources/cold-outreach/best-mailbox-for-cold-outreach.md) picks InboxKit, [M](../../../sources/cold-outreach/Manyreach_Mailbox_and_Domain_Research_Dec_2026.md) picks Maildoso. Script check: 189 of 207 quotes stand on the linked page, 3 pages blocked, 15 not found there.

## Mailbox facts

- B1. **InboxKit is out.** Its [terms](https://www.inboxkit.com/terms-of-service) 9.1 and 9.2 want "proper consent" and people who "have shown a legitimate interest in the subject matter or have opted in". It resells Google and Microsoft accounts. Read by A. [c3 d1 o5]
- B2. **Maildoso, for.** [Terms](https://maildoso.ai/resources/terms-of-service): warm-up with "a third-party warm-up or sequencing tool of their choice", at least 14 days, at most 15 cold emails a day with follow-ups, opt-out by link or "a line inviting the recipient to reply". 10 mailboxes is the least, $35 a month. Full refund of the first payment within 30 days. Its [API](https://api.maildoso.com/openapi.json) adds our domains, creates and deletes mailboxes, returns logins. Own servers, so no Google or Microsoft closure. Web address from October 2023, about 205 reviews on G2. Read by A. [d1 o5]
- B3. **Maildoso, against.** It never returns bounces: ["the sequencer's bounce rate stays at or near 0%. That doesn't mean your emails aren't bouncing"](https://help.maildoso.ai/en/articles/18969275-where-do-bounces-show-up-and-how-do-i-keep-my-bounce-rate-low). No reverse DNS ([its page](https://help.maildoso.ai/en/articles/16998208-a-checker-or-audit-tool-flags-spf-dkim-dmarc-or-ptr-how-maildoso-s-sending-setup-looks-to-an-audit)), which [Google asks of every sender to personal Gmail](https://support.google.com/mail/answer/81126). Mail to Yahoo, AOL, personal Outlook and role addresses is accepted and dropped. It removes unsubscribe headers. DNS and DMARC are theirs. Domains registered at Cloudflare do not work. Both reports miss the bounces and the reverse DNS. Read by A. [d1]
- B4. Maildoso's domain rotation is on by default, so a first email can come from our other domain. Support can switch it off, or each domain gets a different mailbox name. [d1 o5]
- B5. Maildoso's terms also bar "unauthorized advertising" and cold email to countries that need consent first, "for example Germany". Hetzner hosts it and bars unsolicited advertising. [c3 d1 o5]
- B6. **EmailPal.** "Cold email is permitted" ([rules](https://www.emailpal.io/legal/acceptable-use)), own research allowed as a list source, full API, DNS can stay with us, bounces come back with a reason, own warm-up at most 20 a day for $0.60, $69 a month. Adds a hidden one-click unsubscribe header to every email and blocks those people for good. ManyReach's warm-up there is not confirmed. **Its web address was registered on 25 July 2026**, and a search found no independent review. Neither report says so. Read by A. [d1 o5, age found by A]
- B7. **Mailforge.** "All sent emails must include an 'Unsubscribe' link", $30 a month for 10. Back in only if the operator allows the link. [c3 d1 o5]
- B8. **ScaledMail** $7.50 a month: terms bar "any robot" and "similar solicitation". **Mailbloom** $37.50: no public API found, web address from January 2026. **Mailpool** $6: API papers only by chat. [c3 d1 o5]
- B9. **Google and Microsoft bought directly**, one mailbox at each, about $11 a month: real bounces and reverse DNS, ManyReach connects by sign-in link. Google's rules ban unsolicited mass email and solicitations, warm-up by software adds to the risk, and Google closed more than 4 in 5 of 76,000 mailboxes at one agency in December (S). Microsoft closed about 6% in November (S). A person opens both accounts. [c3]
- B10. ManyReach's own: at least 3, Google only now, no logins to take away. [c3 d1 o5]
- B11. No fair inbox test exists. The sellers' tests contradict each other. [c3 d1 o5]

## Domains and registrar

- B12. .com, unanimous. Same numbers as M5 and M6 in [notes 2](sending-setup-notes-2.md). [c3 d1 o5]
- B13. Porkbun, unanimous: $11.81 to buy and to renew, API with free test purchases, $100 a month API limit. By hand: confirm email and phone, about 1 new account in 5 gets a photo-ID check. Cloudflare saves $1.28 a year for both and shuts Maildoso out. [c3 d1 o5]
- B14. Buy the two names on different days with different words, because similar names bought together get grouped (S). [d1]

## Warm-up and waiting

- B15. Spamhaus: "newly registered domains are not used for at least 30 days". Advice, not a block. [c3 d1 o5]
- B16. The sources disagree on volume. ManyReach 5 to 10, up 10% a day, to 30, always on. Maildoso 80 a day at once (60 to 80 elsewhere), 45% replies, 7 days a week, always on, and flags under 25 a day. Report H 5 to 20 on weekdays, then down. Spamhaus: do not use warm-up services. Validity: one proven fake email lists the domain for good. [c3 d1 o5]
- B17. ManyReach's lifetime plan includes warm-up, paid in credits, 10 emails a credit. The account showed 600,025 credits. [c3 o5]
- B18. Buy the domains now and the mailboxes on day 30, so the 30-day refund covers warm-up and the inbox test. [d1 o5]

## Where the notes differ

| | Mailbox | Warm-up | First cold email |
|---|---|---|---|
| c3 | One Google and one Microsoft, bought directly, Maildoso or EmailPal later | 5 to 15, weekdays, 25%, then down or off | day 30 |
| d1 | Maildoso, as a test | 5 to 20, weekdays, 30%, 21 days, stays on | about day 51 |
| o5 | Maildoso, after written answers | 60 every day, 45%, 14 days, stays on | about day 44 |

## A's leaning

1. Maildoso for the first test, not for good. It is the only one that is open to our use in writing, allows outside warm-up, needs no link and has an API, with more than a year of history. B3 is its real cost. Our own gate: only addresses the checker marks good, no Yahoo, AOL, personal Outlook or role addresses, and an inbox test to our own Google and Microsoft addresses before the first batch. Failing the test means the refund and the next provider.
2. Two .com at Porkbun, bought now, on different days.
3. ManyReach warm-up from 10 to 25 a day, up 10% a day, weekdays, 30% replies, 21 days at least, then on at 25. To 60 only if the inbox test is poor.
4. Mailboxes on day 30, first cold email around day 51. Nothing is lost, because the list and writing parts get built meanwhile.

## Not carried

- "Hold until ManyReach agrees" (M): settled by the operator's word, N1.
- Written answers from Maildoso as a condition before spending (o5): its terms name cold campaigns and outside warm-up, and the first payment is refundable. The questions go along with the order.
- Microsoft plus Google now (c3): both rule books stand against software warm-up, which the operator took.
- Splitting the two domains over two providers: double setup, no measurable answer from two mailboxes.

## Wrong in the reports

- H: InboxKit as the winner (B1). ManyReach's own mailboxes "minimum 1" and Microsoft offered: at least 3 and Google only. .co first year $1.37: $15.76. SpamAssassin "+4.0 of 5" for .xyz: the rule sits in a test folder and scores 0.5 or 2.0 under conditions. 14 days of domain age. Spaceship as the cheap option, whose terms M quotes as banning unsolicited commercial email (page blocked, not confirmed).
- M: adds ManyReach credits to the yearly cost, says ManyReach has no order API, builds on ScaledMail's old API.

## Rebuttal, 2026-12-17, batch `sending-setup-rebuttal-3`, labels c5, h5, z7

- Maildoso takes the email first and delivers it later from other servers, so ManyReach cannot be trusted to see a refused address. [c5 h5 z7] Taken. Bounces stay hidden for good, and an inbox test shows only one day.
- 10 to 25 warm-ups a day is wrong for Maildoso, which flags an average under 25 and wants 60 to 80 every day. [c5 h5 z7] Taken.
- The refund sums in leaning 4 were wrong: 21 weekdays plus a second try run past 30 days. [c5 z7] Taken.
- EmailPal shows no bounce reason for outside sending tools. [c5] Taken, B6 corrected by this line.
- ManyReach's signature is not added by itself: each email needs `{{SENDER_SIGNATURE}}`, and US law wants a postal address in it. Updating a sender resets every switch that is left out, warm-up first. Over 10% bounces twice blocks the campaign for good. [c5 h5] Carried to the building part.
- **Winnr, missed by both reports and by notes 1 to 3.** [h5] Read by A: [terms](https://winnr.app/terms-of-service.html) "made for business email, including cold B2B outreach for your own business or for your clients", let an AI agent "sign up, set up your account or make purchases for you", and "read mail, replies and bounce notices through IMAP". For people who never opted in: postal address, company name, why you write, "an easy-to-use option to unsubscribe, with requests honored within 7 days". [ManyReach guide](https://winnr.app/help/export-integrations/manyreach.html) with logins and warm-up columns. [Bounces](https://winnr.app/help/troubleshooting/bounces-and-rejections.html): "the bounce notice comes back to the sending mailbox". [API](https://winnr.app/help/api-mcp/api-endpoints.html) for domains, mailboxes, logins, own DMARC, deletion. [Refund](https://winnr.app/help/billing/refunds.html) of the most recent month, "No questions asked". Own warm-up 1 to 20 a day on weekdays, $0.60. At most 50 emails a day per mailbox, warm-up included. $69 a month for 50 mailboxes, monthly. Shared servers. Founded 2024, 4.7 of 5 from 26 Trustpilot reviews by its own count, page itself blocked.

A's leaning moves to Winnr. Deal-breakers and better rivals are checked in batch `sending-setup-notes-4`.

## Deal-breaker check, 2026-12-17, batch `sending-setup-notes-4`, labels m2, p5, u0

- Winnr is in with conditions. [m2 p5 u0] None of the other providers on coldemailindex.com is confirmed to pass every point. [m2 p5 u0]
- **The open risk.** Winnr relays some mail through an outside provider. [m2 p5 u0] Read by A: its [webhook guide](https://winnr.app/help/api-mcp/webhooks.html) says "relayed through an upstream email provider", its [API document](https://app.winnr.app/openapi.yaml) gives `provider: ses`, `email.amazonses.com` and "Target SES transport for this domain (ses1..ses8), if any". [Amazon's rules](https://aws.amazon.com/aup/) bar "unsolicited mass email". Whether our mail would go that way is not confirmed. Ask Winnr in writing before paying.
- Relayed mail gets a new message number, so ManyReach may not match a reply to its campaign. [m2 p5 u0] Test before any real send.
- Trap Shield holds back suspected spam traps, "your sequencer may still show it as sent", and "can include some real recipients". [m2 u0] Read by A.
- Winnr bars medical products and financial services content. [m2 p5 u0] Matters for later clients.
- Warm-up by ManyReach, never both. [m2 p5 u0]
- DMARC during warm-up: set to none first [m2 u0], keep reject [p5]. A takes none first, because ManyReach's own help page says reject "can make warmup emails bounce and disconnect your sender" [u0].
- SkySenders comes close, $59. Its bounce return and its login details through the API are not confirmed. [p5 u0]
