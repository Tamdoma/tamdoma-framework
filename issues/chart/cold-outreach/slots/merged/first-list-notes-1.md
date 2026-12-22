# Merged notes: how we build lead lists

Batch `first-list-notes-1`, 2026-12-17. Labels f4, h1, w3, z3, provenance only. F and G are the two guides in `issues/chart/sources/cold-outreach/`. Web pages read 2026-12-17.

## 1. Method

- M1. One shared line of steps. Routes are rows of data: where companies come from, what proves size, who buys. [f4 h1 w3 z3]
- M2. Number of routes: five [f4], five plus default [h1 z3], two ways in, roster or search phrases [w3].
- M3. First build: steps, row format, any-file import, site check, Hunter, one route. Others wait as rows. [f4 h1 z3; w3 without any vendor connection yet]
- M4. Freeze the companies before looking for people. Keep failures, duplicates and blocked sites in the count. [f4 h1 w3]
- M5. Merge only on a shared registration number or several agreeing facts. Phone, domain or similar name alone can join two buyers. [w3, h1 in part; z3 uses registration numbers, redirects and a manual queue]
- M6. Address labels: named or shared, and published, licensed-found, guessed or unknown. [h1 z3]
- M7. The writing model gets a placeholder, a script fills in name and address. [h1 z3]
- M8. G's gates (20% fit, 40% buyers, 20% addresses): starting settings [h1 z3], not used because no source is given [f4]. G's "pull three times the target" fails its own figures: 300 rows x 40% x 30% x 80% is about 29. [w3]

## 2. First national type

| Option | For | Against |
|---|---|---|
| T1 US makers selling their own products on their own site, not on Shopify, WooCommerce first, 11 to 50 staff [f4] | Fits past shop moves, the buying path is public, sites mostly allow reading | Smaller pool, size hard to prove |
| T2 US manufacturers, 20 to 200 staff [h1, z3 only after a 100-company test with at least 15 usable per 100 fitting] | Free public file with name, place, industry and a size clue, sites mostly allow reading | No past work, pain less visible, buyer rarely shown, yield unknown |
| T3 US own-brand Shopify shops, 10 to 49 staff, home textiles first [w3] | Paid shop lists exist to compare with | Most forbid software reading, size rarely known |
| T4 Software, 11 to 50 staff | Easy to find | About half or more forbid reading, no past work [f4 h1 w3 z3 reject] |

Evidence:
- E1. 65 US makers from one made-in-USA directory, in list order, every match read. Terms ban software or commercial use: Shopify 17 of 25, WooCommerce 1 of 10, other 3 of 30. Named address on open sites: Shopify 0 of 7, WooCommerce 3 of 9, other 2 of 27. Shared inbox on 15 of 43. Staff size unknown. 17 of the 30 others link no terms. [f4]
- E2. Hand-picked shops: 16 of 16 readable terms pages ban automated access. [h1] First-draw shops in F: 3 of 5. [w3 z3]
- E3. 20 random manufacturers from Form 5500: 19 sites found, 2 forbid, 2 block, 15 readable, 6 name a leader, 1 shows that leader's address, 4 another named person's, 8 a shared one. About 5 have a usable website fact. Three of nine claimed facts were wrong or doubtful, because scripts load the form later. [h1]
- E4. Form 5500, 2025 form year: 7,462 manufacturing sponsors with a largest plan of 20 to 200 active members. Downloads by script. [h1] Members are not staff. [h1 w3 z3] F's 43,342 counts plants, not companies. [f4 h1 z3]
- E5. osha.gov refused a scripted download (403). [h1]
- E6. Neither guide produced one usable contact. [f4 h1 w3 z3]

## 3. Tools

- Hunter finds companies, people and addresses and checks mailboxes. [f4 h1 z3; w3 for addresses and checks]
- Start on Hunter Free, 50 credits a month, needs an account. Then one month of Starter, 49 euros, 2,000 credits. [f4 h1 w3 z3] Filter by shop platform is paid only. [f4]
- Worth paying when: Hunter alone adds 5 of 30 [f4], 30 usable of 100 fitting [h1], 15 of 100 [z3], extra buyers below an agreed cost [w3]. None is measured.
- StoreRadar from $29 and StoreInspect, 10 free reveals a month, only if Shopify is picked. Both allow outreach and client work. [f4 h1 w3 z3] StoreInspect's "verified" can be a guess, only "found" counts. [f4 z3]
- MillionVerifier later, compared on the same rows. [f4 w3 z3]

## 4. Forbidden sites

- R1. Read terms and robots.txt first. Save the result, deciding words, link and date. Same check for list and fact. [f4 h1 w3 z3]
- R2. Ban on commercial use or on collecting people's data: nothing is taken, by software or by hand. [f4 h1 w3 z3]
- R3. Ban on software only: refuse the company [f4]; a person may read if the terms leave that open [h1 w3]; hold until the operator decides [z3].
- R4. No terms and robots.txt allows: open [f4]; hold as unclear [w3, z3 logs it].
- R5. No permitted fact, no email. [f4 h1 w3 z3] Spend no credit on such a company. [f4]

## 5. Contradictions, settled at the primary page

- C1. Hunter: F right. `type` is personal or generic, `provenance` is found or inferred. G's `type=public` returns an error. `GET /v2/email-finder/found` never returns a guess and charges nothing on a miss. `previously_found` is coming and is held (https://hunter.io/api-documentation/v2). [f4 h1 w3 z3, the call f4 h1 z3]
- C2. HTTP Archive in BigQuery: out. Google Cloud bars use to "facilitate unsolicited mass email" (https://cloud.google.com/terms/aup). [f4 h1 w3 z3]
- C3. SAM.gov: out for now. "You may not use D&B data (except for D&B Open Data) for commercial, resale, or marketing purposes", contact emails are not public (https://sam.gov/about/terms-of-use). [f4 h1 w3 z3; z3 would keep rows without D&B data]
- C4. Exa, Brave: results may not be copied or stored. [f4 h1 w3 z3] Brave also bars "unsolicited mass distribution of email". [w3]
- C5. MillionVerifier allows third-party addresses, free unknowns are goodwill only. [f4 h1 w3 z3] One outside test: Hunter caught 84.5% of bad addresses and wrongly refused 1.7%, MillionVerifier 62.3% and 0.4%. [w3, first pair h1 z3]
- C6. Hunter may return a check up to a month old. Save its real date. [f4 h1 w3 z3]
- C7. Keeping: StoreRadar perpetual, Overture and Form 5500 free to keep, New York's open data ends with its licence, Hunter silent. [z3; StoreRadar also f4 h1 w3]
- C8. Hunter in writing: client use, passing addresses to ManyReach, keeping after cancelling. [f4 h1 w3 z3]
- C9. ManyReach policy section 1 bars "unsolicited bulk commercial email or other unsolicited advertising". [f4 h1 w3 z3] w3 and z3 would block launch until ManyReach clears it in writing.
- C10. Firecrawl's terms bar unauthorised commercial use and breaking other sites' terms. [z3]

## 6. A's leaning, the method text as it would be kept

```
# Lead-list method
One contact counts when: company open and fits, person buys websites or marketing now, address named and published or licensed-found, check valid, source rights allow this sender.

Steps
1 Brief: type, place, size, buyer role, number wanted, sender.
2 Companies: one route. Freeze the list. Keep failures and duplicates.
3 Merge: same registration number, or two independent facts agree. Else a person decides. Keep source and reason.
4 Site check: terms, then robots.txt. Save open, software-banned, closed or unclear, with words, link, date.
5 Fit: open, right type, size, own domain, independent or group.
6 Buyer: own site, then public records and press. Name, role, page, date.
7 Fact: one true website fact, checked in a real browser.
8 Address: own site, public pages, then Hunter found-only.
9 Stop list, then mailbox check. Valid only.
10 Ready, held or refused, with reason.
Free steps first. A fact comes before any paid lookup.

Routes
| Route | Companies from | Size from | Buyer |
| Local or licensed | state register, Overture | site | owner |
| Chain head office | brand location pages, Overture brand | location count | marketing lead, then operations |
| Sells online | maker directories, Hunter Discover, paid shop list | Discover band plus a second sign | founder, then e-commerce |
| Factory | Form 5500 and 5500-SF, OSHA file | same files plus company page | owner or sales and marketing lead |
| Software | Hunter Discover, supplier customer stories | Discover band plus a second sign | founder, then marketing |
| Anything else | buyer phrases, supplier stories, niche rosters | site | who pays for the change |

By script: permitted directories, member lists, exhibitor lists, dealer pages, supplier customer pages, company sites, public files.
By hand: exact search phrases, press, podcasts, awards, records requests.
Never: Google Maps, LinkedIn copying, Yelp, G2, Common Crawl, BigQuery, guessed addresses, logins or blocks worked around, a false reason on the phone.
Ready-made: only with found-address proof, sender rights in writing and a win on the same frozen companies.
```

First type, A's leaning: T1. It keeps the past shop work and the visible buying path, and E1 says the sites can be read. T2 is second, and its file becomes the factory route. Software-banned sites: skip at the start, so nothing depends on a person copying. No terms and robots.txt allows: open.

## 7. Not carried

- Shopify first [w3]: cost, E1 and E2 leave most shops unreadable.
- Abandoning shops altogether [h1 z3]: E1 shows the problem is Shopify's standard terms, not shops.
- G's whole tool stack and its cost figures: guesses. [f4 h1 z3 name it]
- cncf/landscape and yc-oss as sources [z3]: stale in G's test, licence unclear.
- SAM rows without D&B data [z3]: extra filter for a contract officer's name.
- AWS ban as a build rule [z3]: nothing of ours runs there.
- Blocking launch until ManyReach clears the policy [w3 z3]: the operator answered N1 on 2026-12-15. The objection stands on record and is shown once more.
- Overture rows from Foursquare dropped [z3]: an attribution line is enough.

## 8. Open questions

- How many ready contacts does the first test need? At E1's rates 25 may take several hundred companies. [f4]
- Which cost or hours per 100 ends a type? [w3 z3]
- Is a person reading a software-banned site worth the time? [h1 w3 z3]

## 9. Where positions differ

First type, Shopify or not. Software-banned sites. No-terms sites. The pass mark for paying Hunter. Numeric gates. Whether ManyReach's policy blocks launch.

## Rebuttals, 2026-12-17

Batch `first-list-rebuttal-1`, labels o5, p4, v4. This section wins where it differs. Outcome is A's. The kept method text is [list-method](../../list-method.md), it replaces section 6.

Checked by A: Form 5500 and 5500-SF together hold 30,533 manufacturing sponsors with 20 to 200 active plan members and 26,423 with 11 to 50.

| Defence | Point | Outcome |
|---|---|---|
| v4 | T1 can be drawn from T2's free file | Adopted. One random draw of 100 US makers, each tagged with or without its own online shop. The result picks the first type. |
| o5 v4 | T1 | Defended. o5 moved from Shopify to WooCommerce makers. |
| p4 | T2 | Defended, kept alive by the shared test. |
| v4 | E1 is weaker than section 6 says | Adopted: nobody checked roles, "sites can be read" holds only if a site without terms counts as open. |
| v4 | 120 random makers: 50 sites matched by script, 7 WooCommerce, 8 Shopify | Noted, says nothing about the true share. |
| o5 p4 v4 | Sources checked too late, stop list after spending, weak merge rule | Adopted in steps 2, 3, 8, 9. |
| o5 p4 | Fact missing from the counting rule | Adopted. |
| o5 v4 | Size files are clues only | Adopted. |
| o5 p4 v4 | No stop when a route runs dry | Adopted with v4's run of 30. |
| o5 | Hold sites without terms | Not adopted: 17 of 30 non-Shopify makers link none (E1). Noted on the row so the operator can tighten it. |
| v4 | Software-banned sites closed, by hand too | Adopted as the start. Put to the operator. |
| v4 | Counting rule blocks Hunter until it answers | Adopted, stated in the method. |
| o5 p4 | Launch waits for ManyReach's written clearance | Not adopted as a rule: N1 was answered. Shown to the operator with the exact sentence. |
| p4 | "Never phone calls" | Not adopted: off route already, the method does not use them. |
| o5 | Compare bought lists as separate frozen lists | Adopted in short form. |
