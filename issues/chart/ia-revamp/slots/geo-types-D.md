# Located search, other website types, final shape: slot D

2026-11-15. No paid call, no browser call, no `.env` opened. `R` = `/home/ivan/Work/infra/tamdoma/framework/.claude`, `B` = `/home/ivan/Work/infra/blepsis`.

## Part 1. Final shape

- F1 Agree, one defect. "Terms naming that service" is a judgment and the skill runs on Haiku. The fence must be applied by the operator's records or by IA.
- F2 Agree.
- F3 One defect. Two offices in one city would each get "<service> <city>". The duplicate check refuses that, and "If you create a second Charlotte page, Google likely won't rank it." (Hawkins, Sterling Sky, 2025-03-31). Build per office city, not per office.
- F4 Agree.

## Part 2

### 1. Located search

- 1.1 (a) `uule` in the URL. Third-party evidence only: "both version are accepted by the Google servers ... as valid means to alter the location" (valentin.app). Google does not document it. It is a URL, so Haiku in claude-in-chrome needs no new tool. Cost $0.
- 1.2 (b) blepsis `set_geolocation` sends only `Emulation.setGeolocationOverride` (`B/scripts/cdp-core.mjs`). It grants no permission. Google uses device location only with "location permission on for both your browser and the website" (Google Search Help, answer 179386). So it needs a blepsis change, and it replaces E1.
- 1.3 (c) chrome-cdp attach to the operator's Chrome. `evalraw` could send the override (untested). Breaks: a debugging prompt per tab, the same permission need, a global skill colleagues lack, and a Bash path the hook does not see (its matcher covers only claude-in-chrome tools). `R/workflow/orchestrator.md`, Browser Access, Tier 4 forbids "direct browser-engine paths". Google keeps the last device location "in a cookie set to expire after 6 hours", so the operator's own searches would stay at the client's office.
- 1.4 Pick (a). The script builds the value from the office place name, which the existing `locations` command returns. No source says whether Google uses device location for organic ranking.
- 1.5 Check that works for any method: Google prints the location and its source under the results ("From your device", "From your internet address", same help page). The reader saves that line with every list. The script rejects a list whose place is not the office city.
- 1.6 With location working, read the bare head term at the office, because the volume sits on bare terms (P17). The page plan's `serp.query` and `serp.location` record what was read. This withdraws the reason in my rebuttal point 4. If the footer check fails, the city phrase stays.
- 1.7 Free proof, three searches: one bare term plain, with the office `uule`, and with a far city's `uule`. Compare footer line and map-pack towns.
- 1.8 E1 and E15d do not change under (a).

### 2. National

- 2.1 Targets, from `R/skills/arch-create-ia/kit/process-national.md`: `[solution]` or `[solution] software`, and `[solution] for [industry]`. Head term per solution: highest country volume among record candidates. Tools report country-wide volume (Hardwick, Ahrefs, 2021-05-18).
- 2.2 Searches run with no location value. A map pack in the results marks local intent.
- 2.3 Overlap uses the same E9 bands. Pages that rank for both keywords mean they "should generally be targeted on the same page", and "high = cluster, low = don't, middle = take your best guess" (Hardwick, Ahrefs, 2023-10-31).
- 2.4 New for this type: the smart model marks each result's page kind (vendor page, list, guide). A solution phrase whose results are mostly lists belongs to the content hub.
- 2.5 Read one phrase per solution and per industry page. Pillar and spoke phrases are not read here.

### 3. E-commerce

- 3.1 Targets, from `kit/process-ecommerce.md`, Keyword section: category is the product type shoppers browse, product is the item and spec, guide is the buyer's question.
- 3.2 "Category pages can clearly benefit from using plural keywords", "Product pages should use singular keywords", yet "we can't fully automate this decision yet" (Infante, Search Engine Journal, 2023-09-18).
- 3.3 Reconcile with keyword-ownership 3a: the rule stays and the skill adds evidence. A category query is distinct when its results are mostly listing pages or share 0-1 pages with the product's query.
- 3.4 Read category and guide phrases only. Product phrases are never read, because a catalog would break the search limit (E6). Volume is country-level.

### 4. Subroutines

- 4.1 Routes named as in `arch-create-ia`: `default`, `national-brand`, `ecommerce`.
- 4.2 Per type: `phrases/local`, `phrases/national`, `phrases/ecommerce`.
- 4.3 Shared: `volume/search-volume`, `serp/read-results`, `finalize/save-outputs`, `targeted/apply-change`.
- 4.4 Location is a field in the phrase file, empty for the other types. Subroutines must not "inspect the resolved route to switch their own behavior" (`R/workflow/skill-shape-contract.md`), so the reader stays one subroutine.
- 4.5 Page-kind marking joins competitor marking in IA.

## Challenges

- C1 (E10b): the need is results as seen at the client's office. CDP is one means, and (b) and (c) cost more than (a) (1.2, 1.3).
- C2 (E19): per office city, not per office (F3).

### 5. Risks and checks

- 5.1 `uule` is undocumented and can stop working. The footer check then stops the phrase under S3.
- 5.2 A signed-in account may still shape results. Proof 1.7 shows it.
- 5.3 `kit/process-ecommerce-addon.md` still creates categories by product count, against 3a.
- 5.4 Free check: run the three phrase scripts on one fixture per type and count searches against the limit.

## Sources

- https://www.sterlingsky.ca/expand-in-a-large-city-without-hurting-seo/
- https://support.google.com/websearch/answer/179386?hl=en
- https://valentin.app/uule.html
- https://ahrefs.com/blog/local-keyword-research/
- https://ahrefs.com/blog/keyword-clustering/
- https://www.searchenginejournal.com/how-plural-keywords-impact-search-intent-for-ecommerce/493826/
