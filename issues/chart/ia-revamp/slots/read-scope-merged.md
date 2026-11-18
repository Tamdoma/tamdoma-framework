# read-scope merged notes (A, B, C, D)

Sources: read-scope-A.md, read-scope-B.md, read-scope-C.md, read-scope-D.md (2026-11-16). Base: Buffalo today = 60 reads, 120 loads, about 86-90 min; Google blocked this Chrome at 44, 46 and 28 loads (report.md:139); the count per sitting matters, not the pace (C, D).

## Q1 searches per service
- One search per read service, the existing bare head term at the office place (uule + pws=0) (A,B,C,D). No second "near me" / "<service> <city>" search.
  - Reasons: the place uule already makes it a local search (A,B,C,D); the forms return different lists, so two forms give IA two lists and no join rule (B,D); the city-word form pulls directories and over-merges (D: P25 mice/rats 7 of 8 shared general pages; Sterling Sky 2020 Yelp in top 3 90% with city word); a "near me" term already wins as head term when it has the volume, e.g. bees (C,D); the operator rejected a city-word-only search on 2026-11-15, page-selection.md E10b (D).
  - The operator's modifier idea lands at the existing thin-read stop as the operator's other query (D).
- Evidence: STAT/Rob Bucci 2018 organic similarity bare vs "in city" 19%, vs "near me" 40% (D); Sterling Sky Nielsen 2020 (D); Joy Hawkins 2025 implicit vs near-me differ (B); Whitespark ranking factors (C); P29, P25 (A,C,D).

## Q1b page 2 (positions 11-20)
- Only the wireframe punish rule uses page 2 (5+ usable each side); merges, towns and criterion 2 use page 1 (A,B,C,D).
- Options:
  - P2-a page 2 on every selected service read (A,B,C): keeps punish working on read service pages. Cost: about 10 extra loads on Buffalo.
  - P2-b page 2 on the home read only (D): service pages return `inconclusive`, so no topic is dropped as punished there; claims page 2 rarely yields 5 usable firms after directories anyway (model-knowledge, checkable on saved reads, QD5.3). Cost: the punish rule mostly stops mattering.
- All three CAPTCHAs came on a page-2 load (D, a hint only).

## Q2 how many services, where
- 10 per site, volume order by script (S9 mechanism), at the main office city only (A,C,D). On Buffalo: bed bugs, cockroaches, rodents, ants, mice, bees, mosquitoes, wasps, rats, fleas; flies and ticks (volume 10) unread (C,D).
- 3 services per site, read at every office city (B): keeps S3's all-office merge rule. Cost: only 3 services get evidence.
- Offices 2 and 3 have almost no demand signal: 22 of 24 entries volume 0-10, 20 unknown (D).
- Who checks the list: operator confirmation before reads at a keyword-research checkpoint (A,B, matches operator); no pre-read stop, the plan is logged, merges show at the IA stop, and the targeted route adds reads later (C,D: "one operator stop per real build", signposts).
- Cap per site, not per office, because Google counts loads per browser (C,D). The settings keys are renamed to reads per site (C,D).
- Main office = offices[0] today (D QD3); C: highest summed volume, ties by order.

## Q3 unread services
- No cross-service inference (A,B,C,D). Reasons: service names do not predict competitors (bed bug results are specialists and heat firms, cockroach results general firms) (C); 10 reads are too few for statistics and no source measures it (D); it invents a mechanism (A,C,D).
- What they get: their own page (E19), listed unread, no merge (A,B,C,D); the service stem pooled from read pages of the same template plus a facts-only brief (A,B,C,D). This is the operator's "inferred by similarity" done at template level (A,D).
- Other-office city service pages borrow the main-city read of the same service, keeping its real query and place label (D, existing borrowed-read pattern used by town pages); gives 20 Buffalo pages evidence briefs at 0 loads. Others: facts-only (A,B,C).
- S3 merge rule: the main office city's reads decide for the whole site (A,C,D), reopened lock. B keeps every office city's read (hence B's Q2).

## Q4 towns
- Today 21 town reads x 2 pages = 42 loads; both full-run CAPTCHAs landed on town reads (C).
- Options:
  - T-0 no town reads by default; a town page needs a targeted read the operator starts (B,C). C adds one page-1 home-term read at each other office as the baseline.
  - T-5 5 per site, page 1 (A).
  - T-8 8 per site, page 1, offices taking turns, plus page-1 baselines at other offices (D); keeps ia-skill-revamp criterion 3's recorded town case and criterion 2's town footer (D). Whitespark Shaw 2024: pages for at most the 10-15 most important city names (D).
- Town order is geo-areas.md order, alphabetical in the fixture (D); no volume for towns (C).

## Q5 criterion 2 (stability) and pace
- Keep "7 of the top 8" (A,B,C,D). Drop the two full runs (A,B,C,D).
- Options:
  - S-a a small fresh pair in one sitting: 5 page-1 reads x 2 = 10 loads (A,C; C picks by fixed rank: home, top, median, lowest, 1 town); 4 reads with page 2 x 2 = 16 loads (B).
  - S-b one fresh run at the new size compared with a retained recording from attempts 3 and 7 (13 Buffalo city reads saved, same form, hours apart), at least 8 shared reads, 0 extra loads; stability across sittings is what S21 mixing needs (D).
- Free check now (D QD5.1): top-8 overlap of the 13 Buffalo city reads between attempts 3 and 7, no Google load.
- Pause 30 s stays (A,B,C,D); one run per Chrome per day (D); show "loads so far today" in the run report (C).
- Readiness grants[1] per-run bound becomes "at most 30 loads per run" (D).

## Q6 routes
- Office, town and page-2 cuts are local only (A,B,C,D).
- The 10-read cap also covers national and e-commerce, because the block is per browser; their recordings (5 and 6 reads) already fit (C,D). A,B: local only, set non-local caps separately.

## Q7 Buffalo load counts
| Slot | Loads | Minutes |
|---|---|---|
| A | 26 + 10 proof | about 19 + 7 |
| B | 24 + 16 proof | about 17 + 11 |
| C | 24 + 10 proof | about 20 + 8 |
| D | 22 + 0 proof | about 16 |

Leaf changes named by all: competition-read-skill (settings, criterion 2, plan code, re-record one run), keyword-research-skill (settings keys), ia-skill-revamp (S3 text, unread logging, town case), ia-page-detail-drop (marks on saved positions), wireframe-evidence (Buffalo scope = the read services, not 12), wireframe-skill-revamp (unread and borrowed-read briefs).

## Questions raised
- QD1 (D): GBP landing pages are the /locations/<office>/ pages and get no read under any option, so GBP lock drops have no page-2 data. Reading them adds 2 loads.
- QD2 (A,D): head-term quality ("mosquito mosquito control"); a check before reads?
- QD6 (D): serp-js.ts cuts URL paths at 80 characters, so a long saved URL is wrong for content-parsing and two pages can collapse. Defect in this leaf.
- C: state the read order rule so a CAPTCHA always eats the least valuable reads.
- B: a fixed per-site cap grows with offices only if offices are read; ask the operator for a load ceiling.

## Where slots differ
1. Services: 10 at main office (A,C,D) vs 3 at every office (B).
2. Page 2: every read service (A,B,C) vs home only (D).
3. Operator check before reads (A,B) vs none, targeted route later (C,D).
4. Towns: 0 (B,C) vs 5 (A) vs 8 (D).
5. Criterion 2: small fresh pair (A,B,C) vs fresh run vs saved recording (D).
6. Other-office pages: facts-only (A,B,C) vs borrow main-city read (D).
7. Cap on non-local routes (C,D) vs local only (A,B).
