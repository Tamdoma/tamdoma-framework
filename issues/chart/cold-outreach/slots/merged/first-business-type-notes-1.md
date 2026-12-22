# Merged notes: first business type

Batch `first-business-type-notes-1`, 2026-12-15. Labels d2, f8, p3, x4. Tags are provenance only. MD and Playbook as in [map](map.md). Strategy = `slots/sources/strategy.txt`. Package = `/home/ivan/Downloads/tamdoma-b2b-paket-ivan-2026-12-09`.

## Options

- O1. Medical spas. Reason: the only candidate with named past work, four cases (strategy 9-10), highest share with an email, main target in the strategy (107). Cost: health wording and patient data limits, groups to filter, and one site test found few usable facts. [d2 f8 p3 x4]
- O2. Dental practices. Reason: the largest pool, 69,355 places with email, more sites with a fact and a shown address in one test. Cost: no named past work, more groups (17% of dentists affiliated with a support organisation in 2025, ADA), patient intake. [d2 f8 p3 x4]
- O3. Plumbers. Reason: no health content, clear quote path, package says home services have the strongest independent measurements. Cost: no past work named, 7,734 places with email, 14% dead domains in one count, emergency lines. [d2 f8 p3 x4]
- O4. Roofers, HVAC: no evidence that beats the three. [x4 roofers, d2 HVAC]
- O5. Agencies that serve medical spas. The strategy puts them first. They are national receivers and partners with their own approach. [f8 x4]

Area:
- A1. Whole US, sent in the receiver's business hours. Cost: several time zones, varied markets. [p3 x4]
- A2. One large state, Florida or Texas. Florida shares more hours with Zagreb. Cost: fewer rows, and California is left out to avoid its privacy law. [d2]
- A3. California, Texas and Florida. [f8]
- A4. One city or a small state: too few. Connecticut has 56 distinct spa addresses, Hartford 2. [d2 p3]

Size of business: single location only [p3], owner-run with small groups [x4 f8], 2 to 5 locations as a question [d2].

Check first: 25 spas and 25 dental sites, count sites with a fact and a shown address, use dental if fewer than 2 spas pass both. One in three chance of switching by bad luck, by its author's estimate. [x4]

## Evidence

Three separate small site checks, each with its own rule. None can rank the types.

| Check | Spas | Plumbers | Dental |
|---|---|---|---|
| d2, page code only, weak signs such as a missing heading count | 6 of 10 | 6 of 10 | 5 of 10 |
| p3, real pages, unclear link labels count | 4 of 10 | 3 of 10 | 3 of 10 |
| x4, phone-size browser, up to four pages | 2 of 10 | 4 of 10 | 4 of 10 |
| x4, of those with the email shown | 0 | 4 | 4 |

- Nearly all facts fit the rewrite or the fix. Real listing conflicts between two public sources were not tested. [p3 x4]
- Websites with an email, own count: spas 10,657, plumbers 5,559, dental 54,076. Florida 1,248 spas, California 1,235, Texas 1,212. Rough rows left before the mailbox check: 970, 950, 9,100. [x4]
- Interested replies per 1,000 people in unlike campaigns: spas 0.8 (https://www.understoryagency.com/blog/patientnow-cold-email-case-study says 270 of 242,750, which is 1.1 for the whole campaign), plumbers 7.9 (Playbook 120), dental 2.0 (Playbook 152). Not comparable. [x4, spa campaign also d2 p3]
- In that spa campaign 23% of positive replies came from info@ and 47% from free addresses. [d2 p3 x4]
- 11% of spa rows share a website with four or more other places. [x4]
- How much cold email each type already gets: no measurement found. [d2 p3 x4]

## Pitfalls

- Health or treatment claims: facts and rewrites only about hours, booking path, page, service names and place. [d2 f8 p3 x4]
- Patient data: public pages only, no form or portal opened as a patient. The package excludes health data work (`config/pragovi.yaml:22`). [d2 f8 p3 x4]
- Results quoted without permission: none until N8. [d2 f8 p3 x4]
- Chains: only where the branch decides. [d2 f8 p3 x4]
- Surgical clinics listed as spas: the list check reads the services. [x4]
- Phone numbers that change on each load: a conflict counts only after a second load. [x4]
- A missing heading in the page code is not a problem an owner feels: recheck in a real browser. [d2]
- Dead or taken-over domains: the business name must be on the page. [x4]

## A's leaning

Medical spas, owner-run, small groups allowed when they decide alone, whole US in the receiver's hours. Before the spa file is written, 25 spa sites and 25 dental sites are read. The result comes back to the operator, who decides whether to switch. No automatic switch.

## Not carried

- Automatic switch to dental below 2 of 25 [x4]: its own author gives a one in three false switch, and the operator decides everything (signpost 5b).
- California left out [d2]: MD section 10, its law applies above size limits, so it is checked against the sender's size in N7, not assumed.
- Single location only [p3]: cost, fewer rows, and the rule "decides alone" covers the risk.
- Spa agencies now [f8 question]: signpost 6a, one type first. They belong to the national blueprint. Named to the operator.
- Counts from page code alone [d2] as a ranking: concrete cost, signs an owner would not see.

## Open questions

- Can the booking-to-customer-system link be sold to US clinics when the package refuses health data? [x4]
- Smallest business worth winning. [x4]
- Which of the named results may be quoted (N8). [d2]
- How many hours of screening before the target is reviewed. [p3]

## Where positions differ

- Area: whole US, one state or three states.
- Whether a site check comes before the choice is final.
- One location only or small groups.

## Rebuttals, 2026-12-15

Batch `first-business-type-rebuttal-1`, labels g3, i3, s4. This section wins where it differs from the text above. Outcome is A's.

| Defence | Point | Outcome |
|---|---|---|
| g3 i3 s4 | "Four cases" | Corrected: three aesthetic clinics, plus a supplies shop and a domain merge (strategy 9-10). |
| g3 i3 s4 | Spa replies per 1,000 | Corrected: 270 of 242,750 counts emails. The same page states one interested reply per 250 to 321 people. It sold software. The plumber figure came with a video and a ranking guarantee. None of the three predicts ours. |
| g3 | Dental has the only outside case of selling websites this way | Adopted into O2: 4,590 people, two sales, $32,200, by an agency with past dental work. |
| g3 i3 | Health data decides first | Adopted by design: spa emails offer website and page work only, and no work that touches patient records. The operator is told, and can overrule. |
| g3 i3 s4 | Reading 25 and 25 sites decides nothing | Adopted. Instead 100 random spas under one rule: a fact a second reader confirms, and an email shown on the site. Fewer than 4 goes back to the operator. At a true 9% this is a false alarm about 2% of the time, at a true 3% it misses about 35% (g3's arithmetic). It measures supply, never sales. |
| i3 s4 | Fallback is plumbers, not dental, if health is the blocker | Adopted. The reason for the failure picks the fallback: health rules point to plumbers, too few usable sites points to dental. |
| g3 i3 s4 | Whole US at once | Adopted in part. Whole US is the pool, first batches come from the eastern states. 9:00 to 17:00 there is 15:00 to 23:00 in Zagreb. One count gives 4,430 spa websites with an email there. Florida alone has 1,248. |
| i3 | Single location only | Standing. A keeps small groups where one person decides. |
| s4 | Agencies are not automatically national | Adopted: each is classified by the recipient. |
| s4 | A missing heading or a generic label proves no harm | Adopted, carried to the fact-finding fork. |
