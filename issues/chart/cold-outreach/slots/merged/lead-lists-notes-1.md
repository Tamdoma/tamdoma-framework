# Merged: lead-lists-notes-1

Labels name the notes that raised a point, as provenance only. Web sources were read 2026-12-15. "Report" is `b2b-cold-email-first-offers.pdf`, "playbook" is `cold-email-offer-selection-playbook.md`, both in `issues/chart/sources/cold-outreach/`. Returns stay local. Nothing was bought, sent or written to ManyReach.

## Part 1 · Offers: points carried

1. Both files agree: one true, checked, public fact about the receiver, one small useful item, one permission question, plain text, no link, attachment or calendar in email 1. [b1, e7, h5, o8]
2. Offer-to-send beats a meeting ask in Sales.co data: 0.27% against 0.11% possibly interested per first email, not randomized (https://sales.co/research/cold-email-call-to-action). [b1, e7, h5; o8 for 0.27%] No source tests "one finding" against a plain pitch with a control group. [e7]
3. The item is made after the yes. Three of the report's drafts say "I wrote" or "I put together" before anything exists. Removal: wording says "I can make". [b1, e7, o8]
4. Being a good fit matters more than a recent event. Fit alone got 0.79% replies against 0.66% for signals alone (https://www.revpack.co/blog/state-of-b2b-outbound-2026). Hiring got 0 of 459 (https://salesmotion.io/blog/cold-outreach-best-practices, 10.8% bounced in that group). An event only helps when it ties to a task the receiver has now. [b1, e7, h5]
5. One template per business type holds: structure, order, tone, trade words, length and sender lines are fixed. Filled per receiver: subject detail, the fact, the offer sentence, its question and optional approved proof. [b1, e7, h5, o8]
6. The checked fact decides the offer. Business type picks the template. The list source only decides which facts exist. Reason for writing says which fact to look for first. No usable fact means hold. [e7, b1; o8 in part]
7. Start small: e7 proposes three offers (one finding with its fix, a short rewrite, a listing correction), b1 one offer per approved cohort from three, h5 one offer. All are 15 minutes or less in the playbook's own estimates. [b1, e7, h5]
8. One ordered rule list, with exceptions per business type only. The playbook's table and its rules disagree in places. [e7]
9. Follow-up: fewer and later than the report says. Emails sent 8 to 14 days after the first got 0.268% interested against 0.081% at 5 to 7 days (https://sales.co/research/cold-email-follow-up-reply-rates; each campaign chose its own gap). [h5; e7 and b1 for later spacing; o8 for the two files differing]
10. After a yes: deliver the same working day, call optional. Answers within 24 hours went with meetings 21.4% of the time against 3.6% after 48 hours, observational (https://www.prospectio.ai/data/tests/reply-within-24-hours/). The report's 70 to 80% speed figure is not on its cited page. [b1, e7, h5, o8 for the disagreement]
11. Score by sales talks held and customers, not replies. Free items can win replies and lose bookings. "Send it" is a different label from "I want to buy". [b1, e7, h5, o8]
12. Never use patient reviews or health data, even public. [e7, h5, b1]
13. Numbers not to reuse: report citation 116 is `unknown_url` (its formula still recomputes); OnyxSend 2.4% against 2.1% is a made-up example; Gong 85 million is not on the cited page; GetReplies 20 to 23% mixes email and LinkedIn on small groups; Digital Bloom +35 to 50%, B2BLeadFinder 15 to 20% and FormaNorden 4 to 5 times give no sample. [b1, e7, h5; o8 for the first and the mix]
14. The report's country gate blocks only Germany, Austria and Denmark. The Netherlands and Belgium have their own limits. Removal: country rules come from law text, never from the report. [e7]
15. Meta's ad library API does not give ordinary US ads. US ad checks are by hand or from the site's own code. [e7, h5]
16. First live test reads operations, not winners. Proving 0.48% doubled needs about 4,870 per version (e7), 0.30% doubled 7,813 (b1). [b1, e7, h5]
17. Research time is the hidden cost: the playbook's first test is 781 to 2,604 hours by hand. Removal: scripts find facts, a person checks them, small batches. [e7]
18. Reserve delivery time before sending, because every yes creates work. [b1, e7]
19. Reopen the page on send day. A fixed website makes the email false. [b1, e7]
20. The sender's own services and proof filter the offers first. [b1, h5, e7]
21. Placement: flow in skills; fact checks, offer making and country detail in two-part subroutines; offer list, choice order, field maps and templates as reference data; sender proof, services, address and capacity in business records; ManyReach transport in an integration. Skills use existing prefixes. [b1, h5; e7 and o8 for the broad split]

## Part 2 · Lists: points carried

22. No two sellers share a format. Seen or documented shapes: one row per business with emails sideways (Outscraper `email_1`, `email_2`), one row per person (Apollo, Hunter, Lusha), one row per email (Sales.co plumber sample), several emails in one cell (Scrap.io sample), business and people as two files (Data Axle, UpLead API). [b1, e7, h5; o8 for Outscraper]
23. Real customer exports behind a login were not seen by anyone. Samples, help pages and API names may differ from the file. [b1, e7, h5]
24. Import: keep the raw file untouched, detect encoding and separator, suggest a column map, a person checks it once per new seller, then one internal shape. Precedent: `test-audit-backlink-portfolio` `data/csv-normalise`. [e7, h5, b1 for mapping; o8 for the precedent] The framework's `parse-csv.ts` reads comma CSV only, not semicolon, tab or Excel. [e7]
25. Files damage themselves: lost leading zeros, `#ERROR!` phones, footer lines counted as businesses. Removal: read the original file, text only, drop footers, report counts. [b1, e7, o8]
26. A seller's "verified" is a claim. Removal: our own check, and only a fresh valid passes. [b1, e7, h5]
27. Checking an address inside ManyReach creates a contact first, so the stop list comes before the check. [b1, e7, h5, o8]
28. CSV upload is dashboard only; the API takes JSON, so a script loads the rows. [o8] Email is ManyReach's only key. Blank fields never clear old values. Never send `sendingStatus` or `sendingActive` in an import. Load to a list, never straight to a campaign. Compare the returned email-to-id map with what was sent. [b1, e7, h5; o8 for the key and blanks] Its block list does not stop emails already waiting, fields have length limits, renaming a custom field breaks old templates, and a campaign pauses at 10% bounces. [e7, h5, b1]
29. A contact already created by the check is skipped by a later "only new" import. Removal: reconcile checked contacts on purpose. [b1, e7]
30. An empty template field stops that contact ("Missing Tag") unless a fallback text exists. [e7, h5] Removal: no default facts and no filler words in fields the template uses. [e7, b1]
31. ManyReach's lead search adds people before our stop list sees them. Removal: its own list, no campaign, then the same checks. It costs 10 tokens per new checked email; the account has 0. [b1, e7, h5, o8 in part]
32. Most databases allow only the buyer's own business: Apollo, Lusha, ListKit, Wappalyzer, Bookyourdata's general terms. Removal: each list records which sender may use it. Possible exceptions to confirm in writing: Bookyourdata BeSpoke white-label, Icypeas. [b1, e7, h5; o8 for Apollo]
33. Google Maps and Yelp content may not be saved into a lead list (https://cloud.google.com/maps-platform/terms section 3.2.3). Outscraper, Apify's Maps tool and Manycrawl's Places Search read it. [b1, e7, h5; o8 for Google and Manycrawl]
34. Free US start: Overture Maps Places, open licence, with email fields. e7 counted US businesses with an email at confidence 0.7 or higher: 15,651 medical spas (of 25,196), 8,320 plumbers, 73,240 dental. Of all US emails in the file, about 94% come from Meta page data, 43% are free mailboxes and 20% shared ones. One note's count, not repeated by another. Overture itself warns of duplicates and a high junk rate (https://docs.overturemaps.org/guides/places/, page read again by the door). [e7]
35. Other own-list sources: the business's own site, state open data, UK Companies House (legal form, no email), Croatian court register (legal form and an email list in its API), hiring pages. Directories mostly forbid copying. [e7, h5, b1]
36. Keep the page address and date for every address collected, and refuse guessed addresses. Collecting by script is an aggravating factor in US law when the mail is already unlawful and the site forbids sharing, or the address was made by combining names (https://www.law.cornell.edu/uscode/text/15/7704). [e7, b1]
37. Smallest row: email, company, country, business type, source, date. Optional: site, city, region, name, role, phone, size, legal form where a country needs it. Facts are stored apart with page and date. [b1, e7, h5, o8]
38. Each row ends as ready, held or refused, with a reason. [e7, b1, h5 in part]
39. One contact per company by default [b1, e7, h5, o8]; two when the list is small [e7] or the company is national [h5].
40. Shared addresses such as info@ are usable for small local businesses: 23% of one clinic campaign's positives came from them, sends per type not given (https://www.understoryagency.com/blog/patientnow-cold-email-case-study). They unsubscribe more, 2.06% against 1.18%. Greet the business, not a name. [b1, e7, h5; o8 for the greeting]
41. Test a seller on a small random sample of the wanted type and state, then compare price per usable new contact. A sample the seller picks proves little. 0 bad in 50 still allows about 6% bad. [b1, e7, h5]
42. ManyReach's policy bars bought, harvested, scraped or rented lists "without a valid legal basis" (https://www.manyreach.com/sending-policy, read again by the door). The operator states they may send cold email; the list clause is a separate input to the source check. [b1, h5 in part]
43. US law also limits passing on a person's opt-out; a list handed to another business is checked against every stop list. [e7]
44. One-person businesses need consent first in the UK and Croatia. UK sole traders and most partnerships, and Croatian obrt, count as people. Unknown legal form is held. The sender's country counts too, and EU notice can be due within a month of collecting a person's data. Removal: legal form and collection date on the row. [b1, e7, h5; o8 for the hold]

## Where positions differ

- Calendar link in email 1: none as the default [all]; lemlist saw more replies with one in the US, 2.29% against 1.81%, and fewer in Europe [h5]; no isolated proof a link always hurts [b1].
- The why-it-matters line: fixed per business type [h5]; one per kind of finding [e7]; filled per receiver [b1].
- Fallback text written in the template: use it [h5]; no default facts [b1]. e7 only notes that a fallback lets the email go out, and bans filler written into a contact's field.
- Seller test size: 25 to 50 rows [b1]; 200 rows and $200 to $500 [e7]; 25 to 100 rows and up to $50 [h5].
- BuiltWith lists: barred for cold email by its terms [b1, e7]; allowed for internal use [h5].
- First US list: Overture plus the business's own site [e7]; 25 by hand [b1]; DataForSEO Maps plus own site [h5]; 50 by hand plus one small bought sample [o8].
- DataForSEO Maps data: usable for discovery with leftover Google risk [h5]; saving Google Maps data is refused, DataForSEO not named [e7, b1].
- Email check: outside checker before ManyReach [h5]; ManyReach in a separate list after the stop check [e7]; either, if rights are clear [b1].
- Server accepts everything (catch-all): hold [b1, e7]; a second checker may pass them [h5].
- Email not shown publicly: refuse or hold [b1, e7]; a licensed database may count [h5, and b1's second option].
- Age limit of a fact: send day plus 30 days for events [e7]; 14 days [h5]; send day [b1].
- Emails per sequence: two [e7]; up to three on days 0, 8, 15 [h5, b1 optional].
- Order of columns kept: about ten plus a list record [e7, o8]; over twenty-five [h5]; nested record [b1].
- Reading: every finding in the first batch, then samples [e7, b1]; 20 to 25 rows from the start [h5].

## Leaning, one position among the rest

Offers: three small ones inside one template per type, picked by the checked fact. Lists: one import path for bought and own lists, one small row, raw file kept. First list: free open data checked against the business's own site, plus one small bought sample to compare. Google-derived data out until the operator decides otherwise.

## Not carried

- The playbook misstates Sales.co's 5 to 7 day figure [h5]: it prints the counts 13 of 16,064, which are right, and no wrong percentage.
- The report lists the Netherlands and Belgium as good markets [e7]: it only cites one restaurant campaign there; the gate gap is kept as point 14.
- Day 8 as proven best [none claims it outright; h5 leans so]: campaigns chose their own gap.
- 90-word hard limit and fixed 3 to 5% pass marks for sellers [h5]: no test behind the cut-offs.
- Agency, peer and branch offers in the first release [b1, h5]: later offers, more moving parts before one works.
- Manycrawl as a main list source [b1 and e7 allow reading websites with it]: no API found, and cloud sync is on by default with help pages and live site disagreeing [b1]. Website reading by hand stays possible.
- LeadFuze [b1]: its use policy bars unsolicited mail.
- Buying a large pack first, ListKit at $597 a month [h5 option C]: cost before any proof.
- Proposed skill names and file paths [b1, h5]: decided in the map and later forks.
- The written ManyReach clearance before any spend [b1]: the operator answered on 2026-12-15 that they can send. b1 and a QA helper hold that the policy still bans bulk unsolicited mail; their objection stands on record here and in `signposts-research` point 1.
- HOK against DZS business counts in Croatia [h5]: not needed for a US start.
- FTC page is dead (h5) or unreadable (b1): law text is cited instead.
- Opening 50 by hand only [o8]: folded into the leaning's comparison.

## Open questions

For the outside researchers: real export files; agency rights in writing; which local sellers avoid Google data; bounce tests by outsiders; mailbox pass rate of open data; US state privacy rules; licence boards; ManyReach batch behaviour and data origin; Manycrawl version, storage and sync. For the operator, later: first business type, first list source, findings read, shared addresses, number of follow-ups, one stop list or one per sender.
