# Merged notes: first national business type, and the list prompt

Batch `first-business-type-notes-2`, 2026-12-16. Labels c4, k1, p8, x0. Tags are provenance only. Draft prompt: [national-list-research-prompt](../../national-list-research-prompt.md).

## Question 1: which type

- O1. US online shops selling their own brand from their own site, physical goods, nationwide shipping. [c4 k1 p8 x0] Reason: past shop moves in the strategy (31,466 orders, 3.1 to 1.0 seconds, and 1,380 orders) [c4 k1 p8 x0], the sales path is public [x0], platform and country can be filtered [c4 k1 p8]. Cost: crowded inboxes, public addresses are mostly customer service, size is rarely known, and list tools restrict bulk email. [c4 k1 p8 x0]
  - O1a. WooCommerce first, then Shopify: fits the past moves, and perhaps fewer pitches. [c4, k1 as a question]
  - O1b. Both platforms. [k1 x0]
  - O1c. Shopify bedding and bath linen only. [p8]
- O2. Marketing agencies as partners. Strongest second. Needs offer 17, not the three taken offers, and many sell web work themselves. [c4 k1 p8 x0]
- O3. Software companies. No named past work, product behind a login. [c4 k1 p8 x0]
- O4. Manufacturers and distributors. No proven order-system link, the pain is not visible. [c4 k1 p8 x0]
- O5. Multi-location headquarters. Past work is clinics, so health rules return. [c4 k1 p8 x0]

Size: 10 to 49 staff [c4], 10 to 50 [k1], 11 to 50 [p8], 5 to 50 [x0]. Smaller firms reply more (0.48% positive at 1 to 10 staff, 0.30% at 11 to 50, https://sales.co/research/cold-email-conversion-rate-benchmarks) but may lack budget, which is a guess. [c4 k1 p8]

Who: one person. Founder first at the small end [c4 k1 x0], or head of e-commerce first, then marketing, then founder [p8].

### Evidence

- Online shops and retail: 12,992 people, 75 human replies, 27 positive, 0.21%. Software 0.31%, manufacturing 0.19%, marketing 0.18% (https://sales.co/research/cold-email-reply-rates-by-industry, a seller of outbound work, products not stated). [c4 k1, people and human replies also p8]
- Shopify owners, 48,000 emails over four offers: free resource 6.8%, specific finding 5.1%, call 1.4%. Published by a seller of such lists, group sizes missing. [c4 k1 x0, the 5.1% also p8]
- US campaign selling web work to shops with a full denominator: none found. [c4]
- Small site checks, each with its own rule, shops with a usable fact: 4 of 10 [c4], 2 of 9 on WooCommerce only [c4], 6 of 10, where 5 of the 10 had a wording fact that is a matter of judgment, with overlap [k1], 3 of 10 where only repeated labels count [p8].
- Size is blank for 97.5% of US WooCommerce shops [c4] and 95.9% of US Shopify shops [p8] at Store Leads.
- A yes rate of 0.21% to 1.0% on 400 shops gives about 1 to 4 interested people. [c4]

### Pitfalls

- Support inbox instead of the buyer: find the person first. [c4 k1 p8 x0]
- Reseller, dropshipper or marketplace-only: product brand matches the shop, own cart, own domain. [c4 k1 p8 x0]
- Regulated goods and health: block list, then a product page is read. [c4 k1 p8 x0]
- Blank size: kept as unknown, never guessed. [c4 p8]
- Looks American, run abroad: check the stated address. [x0 p8]
- Too few yeses to compare offers: the first 100 judge the machine only. [c4]

## Question 2: what the prompt must ask

- Which source exports exactly this group, with the count left after each filter. [c4 k1 p8]
- Exact clauses on cold email, own use, client use, moving data into a sending tool, keeping it. [c4 k1 p8 x0]
- From shop to person: share found per 100, published, licensed or guessed. [c4 k1 p8 x0]
- Domain first or employer first. [p8]
- Telling own brand from reseller, and size when blank. [c4 k1 p8 x0]
- Header rows of shop sources and the join to people. [c4 k1 p8 x0]
- Free and own-built lists. [c4 k1 x0]
- 100 random rows per route, failures kept, dollars and hours apart. [k1 p8 x0]
- Campaign results and pitches per day. [c4]
- Skip: general seller formats, map data and licence boards, email checkers, ManyReach import, country law. [c4 k1 p8 x0]

## A's leaning

O1 with both platforms, 10 to 49 staff, counted apart so the research shows which goes first. Founder at 10 to 20 staff, e-commerce or marketing lead above. One buyer per shop.

## Not carried

- Linen only [p8]: cost, too small to survive the filters, and one product line is not needed for one template.
- WooCommerce first as a decision [c4]: the claim of fewer pitches has no count behind it, so the research measures both.
- 5 to 50 staff [x0]: size below 10 is measured separately, not targeted.
- A permitted second public page for the listing offer [k1]: duplicate of the open fork `listing-source`.
- Running ManyReach's free preview now [k1]: needs the operator's approval, N3 is used.
- Asking about the smallest project and the first paid sale [c4 p8]: moves to the fork `promised-item` and N8.

## Open questions

- Smallest project accepted, and whether a small page improvement is a fine first sale. [c4 p8]
- Cost per reachable buyer that ends a route. [p8]

## Where positions differ

- Platform order, product line, staff floor, and whom to write to first.

## Rebuttals, 2026-12-16

Batch `first-business-type-rebuttal-2`, labels c1, d6, d7. This section wins where it differs. Outcome is A's.

| Defence | Point | Outcome |
|---|---|---|
| c1 d6 d7 | Role chosen by staff count fails when size is blank | Adopted: founder or owner first, then head of e-commerce, then head of marketing. The line at 20 staff is dropped. |
| c1 d6 d7 | Known and unknown size mixed | Adopted: two separate groups. Below 10 staff is not a target. |
| d6 | The real use must be stated to judge the terms | Adopted. |
| c1 d6 d7 | The 100-shop test cannot start from a fully filtered group | Adopted: 50 Shopify and 50 WooCommerce, drawn before checks. |
| c1 d6 d7 | Counts and error rates nobody measured | Adopted: "not found" unless stated or measured. |
| d6 | Count contacts that pass everything together | Adopted as "usable contact". |
| c1 d7 | Where each email came from | Adopted, confirmed guesses on their own line. |
| c1 d6 | Do not send the earlier report along | Adopted: a skip list replaces it. |
| c1 d6 d7 | Cut the general campaign review | Adopted, one question on the two platforms stays. |
| c1 d6 d7 | StoreCensus, Store Leads and BuiltWith facts | Corrected. |
| d7 | Name ManyReach and its lead search | Adopted. |
| c1 | Describe the sender only as a B2B service business | Not adopted: the service decides which shops and people fit, and the prompt names nobody. |

Two read-only helpers checked the prompt, the second after the rewrite. Their valid points are in it.
