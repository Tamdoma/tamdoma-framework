# Merged notes: sending setup

Batch `sending-setup-notes-1`, labels d2, p5, z4. Deciding pages reopened by A, 2026-12-17. "(V)" marks a seller's claim.

## Agreed

- S1. No software warm-up, which fakes opens and replies. Spamhaus ["strongly discourages"](https://www.spamhaus.org/faqs/marketing-email/) it. The [Heatwave blocklist](https://lookup.validity.tools/listing-policy) lists a domain when it catches one such message, and "outreach on its own" does not list one. Google made [GMass close its service](https://www.gmass.co/blog/warmup-shutting-down/) (GMass's account). No controlled test shows it helps. [d2 p5 z4]
- S2. Slow growth with real mail is needed. Spamhaus "strongly recommends" it. [d2 p5 z4]
- S3. A separate domain that clearly names the company, redirecting to the main site. Spamhaus prefers a subdomain and calls a lookalike the "last (and to be avoided if at all possible) resort". All three still pick a separate one, so trouble cannot reach client mail. [d2 p5 z4]
- S4. Five to ten new people a day is enough for one person's replies. The usual 3 to 5 mailboxes come from sellers. [d2 p5 z4]
- S5. SPF, DKIM and DMARC are all set, DMARC starts at `p=none` with reports. Open and click tracking off, no tracking domain. [d2 p5 z4]
- S6. Google Postmaster Tools may show nothing at our volume, Microsoft SNDS is useless on shared servers. A spam test with our own inboxes at Gmail, Outlook and Yahoo before each batch is worth adding. [d2 p5 z4]
- S7. We own the domain and its DNS ourselves, so the mailbox provider can be swapped. One setting names the mailboxes in use. Old mailboxes keep receiving for 30 days. [d2 p5 z4]
- S8. Before each batch: records, blocklists, connection, errors, renewal dates. [d2 p5 z4]
- S9. ManyReach's own policy bans ["other unsolicited advertising"](https://www.manyreach.com/sending-policy). No mailbox choice changes that. N1 has no written yes on file. [d2 z4]

## Open between the notes

| | Claim | Labels |
|---|---|---|
| C1 provider | Microsoft 365 direct, about $4 to $5, one mailbox. [Bans "to spam"](https://www.microsoft.com/licensing/terms/product/ForOnlineServices/all), not cold B2B by name | d2 |
| | Google Workspace direct, €6.80 each, two. [Bans "unsolicited mass email, promotions, advertisements, or other solicitations"](https://workspace.google.com/terms/use_policy/) | p5 |
| | Mailforge, $30 a month for at least 10 places. [Allows "unsolicited business-to-business outreach where permitted by applicable law"](https://www.mailforge.ai/terms), needs an "Unsubscribe" link in every email, API makes mailboxes. Customers share servers | z4, p5 as the swap |
| | ManyReach's own, $4 each, at least 3, agents order through its API and a person pays at Stripe. Resold Google accounts, Microsoft off for new orders, warm-up on by default | rejected by d2 p5 z4 |
| C2 size | One domain, one mailbox | d2 z4 |
| | Two domains, one mailbox each, so one is a spare | p5 |
| C3 start | Two new people a day from week 2, five from week 4 | d2 |
| | Two weeks of real mail with people you know, then 3 to 5 a day, 5 to 10 later | p5 z4 |
| C4 who buys domains | By hand at Cloudflare. Its registrar also has an API | all, p5 notes the API |

## A's leaning now

- Mailforge. It is the only one of the four whose rules allow what we do, so the class of "account closed for cold email" mostly goes away, and agents can run it. Cost $30 a month. Two doubts: nobody measured how well its shared servers reach the inbox, and the Unsubscribe link stands against "no link in the first email". Microsoft 365 is the fallback if the spam test fails.
- One domain, two mailboxes. Places are paid for anyway, and the second is a spare that grows beside the first.
- Two weeks of real mail, then 3 new people a day for a week, then 5. No warm-up software, so ManyReach's ready-made mailboxes are out.
- Spam test with about six own inboxes before each batch. Two in spam stops the batch.
- The operator buys the domain once by hand. Agents do the rest.

Ground for what is not carried: Google, because its words ban solicitations. Two domains, because the spare mailbox covers a lock and nobody expects to burn one at 5 a day. The paid placement tools, because own inboxes are free.

## Corrections to older records

- The map's "two domains, two mailboxes each" and "warm-up 14 to 21 days" (K16) and ManyReach's month of software warm-up no longer stand.

## Rebuttals, 2026-12-17

Batch `sending-setup-rebuttal-1`, labels a8, r6, x0. This section wins where it differs.

| Defence | Point | Outcome |
|---|---|---|
| a8 | Mailforge tells customers to run warm-up and "Never turn it off" | Adopted, page read by A. Mailforge moves from pick to swap. |
| a8 r6 x0 | Shared servers: quoted user reports of blocks, no fair placement test. Rivals' numbers show no method | Adopted. |
| a8 r6 x0 | Mailforge's link rule breaks "no link in the first email". A header alone is not shown to satisfy it | Adopted, shown in the round. |
| a8 r6 x0 | Microsoft can block at "an undisclosed limit", at 5 emails a day too. Its password change does not touch ManyReach's sign-in link | Adopted. |
| a8 x0 | A second mailbox on the same domain covers little | Adopted: one mailbox. |
| r6 | Two domains, for isolation and a faster test | Offered as 3b. |
| r6 | Google direct, rules unclear for one-to-one mail | Not carried: its words name promotions and solicitations. Shown in the challenge check. |
| a8 r6 x0 | Missed: Maildoso, Mission Inbox ($50), ScaledMail, Primeforge, AirMail | None passes rules, API, receiving and price together. |
| a8 x0 | Old mailbox receives 30 days after its last email. On one domain that needs the old store kept, because mail moves at the switch | Adopted into S7. |
| x0 | One spam result needs a look, not a fixed count of two. Six inboxes do not estimate buyers' placement | Adopted into S6. |
| x0 | No cold send without ManyReach's written cover | Stands on record, N1. |
