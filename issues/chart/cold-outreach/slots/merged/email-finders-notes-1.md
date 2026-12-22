# Merged notes: tools that gather and check work addresses

Batch `email-finders-notes-1`, 2026-12-17. Labels b0, e8, l3, n0, provenance only. The brief named an EU sender and US receivers. The operator widened the task the same day to any client and any country, and to collecting tools beside finders, so this file is narrower than the fork.

## 1. Order of tools

- O1. Own site and public pages first, always. [b0 e8 l3 n0]
- O2. Hunter found-only, then Tomba on misses, guesses never count. [b0] Reason: the only clear origin label. Cost: lowest share of people found among the strong tools.
- O3. Hunter found-only, then one tool picked by our test: Anymail Finder, Icypeas or LeadMagic. [l3] Cost: second step waits for the test.
- O4. Anymail Finder, then Enrow for the misses. Hunter for companies with no known person. [e8] Cost: most addresses come without an origin.
- O5. Anymail Finder alone plus a checker, Hunter found-only in front once it answers on rights, Coldlytics where no buyer is known. [n0] Reason: in the open test file every other single tool added 0 to 4 people per 100.
- O6. One order for all business types until a test shows otherwise. [b0 e8 l3 n0]
- O7. An extra tool stays only if it adds enough: 5 per 100 [n0], 10 per 100 [e8], 15 per 100 misses [l3], below a set cost [b0]. None is measured.

## 2. Rights, from the tools' own terms

| Tool | Clients | Keep after cancelling | Note |
|---|---|---|---|
| Anymail Finder | yes | yes | tells a person who searched for them. [e8 l3 n0] |
| LeadMagic | yes | yes | bars "unsolicited communications (spam)", from $99 a month. [e8 l3 n0] |
| Icypeas | yes, resale too | not confirmed | must be named as source in the first email. [l3 n0, first part e8] |
| Enrow | terms "on its own behalf", its agency page sells client campaigns | yes | ask in writing. [n0, terms e8 l3] |
| Hunter | silent | silent | ask in writing. [b0 l3 n0] |
| Tomba | internal use only | delete in 90 days | [b0 l3 n0] |
| FullEnrich | internal use only | | [e8 n0] |
| Dropcontact | | | bars "commercial prospecting or solicitation", out. [b0 e8 l3 n0] |

Checked by A: BounceBan's terms of 19 November 2026 forbid to "Use the Services or their results to send unsolicited email" (https://bounceban.com/tos). It is out as a checker, against O5. The map says the same (L5).

## 3. Evidence

- E1. Piloterr, 2026-12-11, real emails, 10,000 contacts, 93 countries: Enrow 84.9% reached, Anymail Finder 81.2%, Hunter 39.9%. [e8 n0] Its only link to a tested tool is Enrow, the winner, and no tie is stated. [n0, checked by A] Treat Enrow's lead as unproven.
- E2. Dropcontact, a seller, real emails, 20,000 names without a website given: Anymail Finder 15.8% bounces, Enrow 2.3%, Hunter 11.2%. [n0, Anymail Finder and Hunter also l3]
- E3. Anymail Finder's own open file, checked by software, 421 people at US firms with up to 200 plan members, right and wrong per 100: Anymail Finder 89 and 0.5, FullEnrich 92 and 3, Hunter 64 and 7. [n0]
- E4. No test covers small makers, local firms or owners who are hard to find online. [b0 e8 l3 n0]
- E5. Giving the tool the company's website matters: the same tool bounced 4.5% with it and 15.8% without it, in two different tests. [A, from E1 and E2]

## 4. The address rule

- R1. Keep: only addresses seen on a public page count. [b0]
- R2. Keep now, change after our test measures the loss. [l3]
- R3. Change now: a built address counts under its own label when two checks agree, and servers that accept everything are held. First 100 go as a separate small batch. [n0]
- R4. Change now when the tool says valid, label kept. [e8]
- Law: the US rule on "numerous permutations" worsens only a mail that already breaks the basic rules (https://www.law.cornell.edu/uscode/text/15/7704). [b0 e8 l3 n0] A person may ask where their address came from, so tool and date are saved. [b0 e8 l3 n0]

## 5. Our test

Same people, same day, tool names hidden, free credits first, no emails sent. [b0 e8 l3 n0] Add 10 people whose address we already saw, to catch wrong answers. [n0] Free trials: Anymail Finder 100 credits with a card and automatic renewal, Enrow 50, Hunter 50, Icypeas 50, LeadMagic 250 or more. [l3 n0, part e8]

## 6. A's leaning

O4 with R3. The test includes Anymail Finder, Enrow, Hunter, Icypeas and LeadMagic, because all five have free credits and workable or askable rights. The checker stays open: MillionVerifier allows our use, BounceBan does not.

## 7. Not carried

- BounceBan as checker [n0]: its terms, above.
- Tomba second [b0]: data deleted within 90 days of cancelling.
- Legal duty lists of one country as a reason to drop a tool [b0 l3]: the operator's clients are worldwide, country rules have their own fork and need N7.

## 8. Open, for the operator's research and the next pass

Tools outside finders: scrapers, regional databases, local-business sources. Strength by region. A test on small firms. Who owns the Piloterr test. Where positions differ: section 1 and section 4.

## Operator's research and ManyReach's playbook, 2026-12-17

Sources: guide E = `issues/chart/sources/cold-outreach/Business_Email_Finder_Research.md`. Guide G is the same file as before, byte for byte, its tool facts are already in. Playbook M = `issues/chart/sources/cold-outreach/manyreach-outreach-playbook.md`, 70 public pages from ManyReach itself, found through guide E. Scope is now every country, sender's own emails first, client emails later.

- E6. Guide E agrees on Anymail Finder first: clients allowed, results kept, $29 for 400 credits. It puts Findymail second for misses: its credit plan lets agencies "run outreach campaigns for them" (guide E section 2, the page refuses our reader). Findymail in Piloterr: 69.0% reached, 6.2% bounces. In Dropcontact's test: 1.1% hard bounces.
- E7. Enrow won both real-send comparisons on bounces, but its terms limit use to "its own behalf" and need written consent for "a waterfall tool". Enrow and Piloterr promote each other's pages. No payment was found (guide E section 7).
- E8. By country, only for known people with a known domain: Enrow or Anymail Finder lead in all nine groups of Piloterr's test. No country needs a different tool yet. What changes by country is the source of companies and names: registers such as Casa dos Dados in Brazil or Skael in Germany (guide E sections 4 and 5).
- E9. Finding the person is harder than finding the address. Named-contact rates: 13% of 286 Ohio makers in one database, 56% of 1,740 local firms in the best local tool, which uses Google Maps data and bars client use. Founders are found less often than marketing leads, 24% against 41% (guide E section 7, a seller's own data).
- E10. Real sends: addresses read on company sites bounced 0.3%, scraped directories 1.6%, imported lists 2.1% (guide E section 7, Pipefire, 1,782 sends).
- E11. Servers that accept everything: 5.4% bounces against 1.75% for checked addresses. Hold by default.
- E12. Playbook M: guessing a pattern "is legitimate", "always run a guessed address through verification, and never send to more than one guess for the same person". Never send to info@ or sales@. Bounces under 2% in total. Verify after finding and before every send. Put the cheapest acceptable tool first, order changes cost and not coverage.
- E13. ManyReach's terms 3.1: an own-name account may not send "promotional emails for a third-party". Client emails need "Specific Terms" and one sub-account per client (https://www.manyreach.com/terms-of-service). Its playbook page says cold email "goes to people who did not ask", so ManyReach does build for cold email while its policy bars bulk unsolicited mail.
- E14. Free amounts for a test: Anymail Finder 100 credits with a card, 7 days, then renews. Hunter 50 a month. Enrow 50 a month, website only. Findymail 10. ManyReach code MANYLEADS-1K gives 1,000 tokens, about 100 addresses. MillionVerifier 100 checks.

### A's leaning now

One order for every country and business type: own site, then Anymail Finder, then Findymail for the misses, MillionVerifier checks the result. Enrow replaces the second step for our own emails if it agrees in writing. Hunter only tells us which addresses are public. What changes per type or country is where companies and names come from, kept as rows in the list method.

Address rule: a built address counts with its own label when finder and checker both say valid, one address per person, no servers that accept everything, no shared inboxes.

Test: 100 makers. Names first, by our own steps. Then the same named people through Anymail Finder, Hunter and Enrow on free credits, and 10 through Findymail. Second tool stays if it adds at least 5 ready contacts per 100 named people.

## Rebuttals and claim check, 2026-12-17

Rebuttal labels a0, d4, r9 (`email-finders-rebuttal-1`). Claim check labels r4, t1, u6 (`email-finders-notes-2`). This section wins where it differs. The kept text is [email tools](../../email-tools.md).

| Defence | Point | Outcome |
|---|---|---|
| r9 | Findymail misses A's own mark of 5 per 100 | Adopted, A's recount agrees. No second finder at the start. |
| a0 d4 r9 | Order starts after the name | Adopted: role lookup when nobody is known, a public page confirms the person. |
| a0 d4 | Hunter bars sharing with third parties without written authorisation | Adopted: own emails only. |
| d4 r9 | Anymail Finder calls accept-everything servers "valid" | Adopted: MillionVerifier's `catch_all` result holds them. |
| a0 d4 r9 | MillionVerifier misses many bad addresses | Adopted in part: kept as the flag for such servers, first sends small. EmailListVerify is the rival, client use not stated in its terms. |
| a0 d4 r9 | Ten Findymail rows prove nothing | Adopted: Findymail out of the test. |
| a0 | Cheapest tool first | Not adopted: with one finder there is no order to save on. |
| d4 | Built addresses need independent proof of the exact address | Not adopted as a rule: that is the old rule. Put to the operator. |
| r9 | 25 companies before any new country or type | Adopted. |
| d4 | E7 wrong: Enrow was lowest only in Piloterr's test | Adopted, A's error. |
| a0 d4 | Launch waits for binding ManyReach terms | Stands on record. Shown to the operator again with the new client-account fact. |

Claim check: 238 quotes of guide E, 210 found word for word by script, 9 more by hand or in page code, the rest blocked, changed or missing. Guide F: 293 of 325 quotes found, the rest mostly blocked pages, none used by the list method. Guide G: 14 of 21 checkable quotes found, it seldom puts a link beside a claim. The 20 claims our choice rests on were checked three times, corrections are in the tools text.
