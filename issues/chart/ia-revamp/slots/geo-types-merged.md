# Located search, other website types, final shape: merged, 2026-11-15

Sources: slots/geo-types-{A,B,C,D}.md.

## Final shape
- F1 agree (A,C); defect: the "names the service" fence is a judgment, so the records or IA apply it, not Haiku (D); candidates must be queries the page answers, and a broad term cannot belong to several GBP landing pages (B).
- F2 agree (A,B,C,D). F4 agree (A,B,C,D).
- F3 defect (B,C,D): two offices in one city each get "<service> <city>", one phrase with two owners; the duplicate check refuses it and Google ranks one ("If you create a second Charlotte page, Google likely won't rank it.", Hawkins, Sterling Sky 2025-03-31). Fix: per office city, not per office; one city-service page linking both offices (C,D). B: also say whether E9 merges stay merged per office.

## Located search (E10b)
- (a) `uule` in the URL: already moved organic and pack to Buffalo in the operator's Chrome (P25, Haiku runs) (A,C,D); undocumented by Google, can change (A,B,C,D); fits Haiku + claude-in-chrome, $0 (B,C,D).
- (b) blepsis `set_geolocation`: sends only `Emulation.setGeolocationOverride`, no permission grant in `cdp-core.mjs` (C,D); Google uses device location only with location permission on for browser and site (Google Search Help 179386) (B,C,D); IP and account still count (A,B,C); needs a blepsis change and replaces E1 (C,D).
- (c) chrome-cdp attach to the operator's Chrome: global skill, a prompt per tab, outside the hook and the connector, Tier 4 "direct browser-engine paths" (B,C,D); Google keeps device location in a 6-hour cookie, so the operator's own searches would stay at the client (D).
- Pick (a) (C,D, A if the proof shows no gain from the override). B: test (b) first against a person at the office.
- Check for any method: Google prints the location and its source under the results ("From your device", "From your internet address"); the reader saves that line with each list and the script rejects a list not at the office city (D; C asserts footer or result locality).
- With location working, read the bare head term at the office, since volume sits on bare terms (D 1.6); city phrase stays if the footer check fails.
- Free proof: one bare phrase plain, with office `uule`, with a far city's `uule` (D); plus a manual DevTools Sensors override (C); compare footer line, top 8 and pack towns.
- E1 and E15d unchanged under (a) (C,D).

## National
- Targets from `kit/process-national.md`: bare solution term, "[solution] for [industry]", no city (A,B,C,D). Volume country-level (A,B,C,D). Searches with no location or the target country (B,C,D); a map pack marks local intent (D).
- Overlap test unchanged (B,C,D); smart model also marks page kind (vendor, list, guide), list-heavy phrases go to content (D); software directories can be real competitors in B2B (C).
- Read one phrase per solution and per industry page (D).

## E-commerce
- Category = browsed product type, product = item + spec, guide = buyer question (`kit/process-ecommerce.md` ECOM-6) (B,C,D).
- A category exists when its query is distinct from its products: results mostly listing pages or 0-1 shared pages (C,D; keyword-ownership Taken).
- Read category and guide phrases only; product phrases never, a catalog breaks the search limit (D). Candidates from catalog records (C). Plural for categories, singular for products (D, Search Engine Journal 2023-09-18).
- `kit/process-ecommerce-addon.md` still creates categories by product count, against keyword-ownership 3a (D).

## Subroutines
- Routes as in `arch-create-ia`: `default`, `national-brand`, `ecommerce` (D; B named routes from `_template`).
- Per type: `phrases/local`, `phrases/national`, `phrases/ecommerce` (B,C,D). Shared: volume, located read, save/check, targeted (B,C,D). Location is a field in the phrase file, empty for other types; the reader never switches on route (`skill-shape-contract.md`) (D).

## Challenges
- E10b (C,D): the need is results as seen at the office; `uule` declares the location Google honored, a GPS override alone is a weak, usually unrequested signal.
- E19 (B,C,D): per office city, not per office.
