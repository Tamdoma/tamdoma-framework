# Final-shape check, page-selection: slot D

2026-11-15. No paid or browser calls.

- S1 agree.
- S2 defect, order. The head term is picked before the read (S10 searches it) and IA runs after the skill (S12). So IA cannot apply the fence. It must already be in the records. Gap: for a multi-city hub (S6), which office area's volume names the term.
- S3 agree.
- S4 agree.
- S5 gap. It does not say what the keyword cell holds now that the read is bare (S10). Earlier Taken: the cell holds "<head> <city>". State it, with `serp.query` bare and `serp.location` the place name (page-plan Taken).
- S6 defects.
  1. Two offices in one city each keep a location page. Both would hold "<business type> <city>", and the `KEYWORD_DUPLICATE` check refuses that. Say what the second cell holds.
  2. All offices in one city would get hubs plus one city set, which is two pages per service for one market. That case should follow S5.
  3. Say that a merge applies to the hub and every city set alike.
- S7 gap. The town read's phrase is not named, and "different competitors" has no number. Reuse the S3 bands and name the phrase.
- S8 defects.
  1. "Read at the country" needs `pws=0` and a country place-name `uule`. P29 run 1 shows past activity localises a plain search.
  2. "Distinct from its products" cannot be measured, because product terms are never read. Keep only "mostly listing pages".
  3. "List-heavy" needs a number in the settings file.
- S9 agree. Put the search limit in the settings file.
- S10 gap. Name the source of the place name (the existing `locations` command) and what happens when the office town has no entry.
- S11 agree.
- S12 gap. Three blueprints dispatch IA (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`). Each needs the new phase.
- S13 defect. "`default` is required on every such skill" (`.claude/workflow/skill-shape-contract.md`). Name the routes `default`, `national-brand`, `ecommerce`, as in `arch-create-ia`.
- S14 agree.
- S15 agree, given the S2 fix.
- S16 agree.
- S17 agree.
- S18 defect. The saved runs carried "buffalo ny" in the phrase and no `pws=0`. The new reads are bare with `uule`, so they differ by design. Compare two fresh runs of the new form with each other. Add one office town to prove the place-name lookup.
