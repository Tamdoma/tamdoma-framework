# One main keyword and the keyword cells (#696, cells read by #707)

## Question

Q1. Where does the per-service main keyword come from without changing the Google read queries?
Q2. Who composes each place-family keyword cell, and is the cell checked?

### Carries

Lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/seed-decision-696.md. Related: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/seed-decision-697.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/seed-decision-707.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/market-region.md. Signposts 2a, 3a, 4a.

## Findings

- Research (tier: code, 2026-11-19): `localHeadTerm` picks per office by volume and is the read query for `city/<c>/<s>` (`arch-research-keywords/scripts/keyword-research.ts` buildPhrases); `hubHead` sums volume over office codes and runs only when more than one office has a city page; `group-terms.md` T1 counts "near me" as a provider marker; recorded Buffalo `ia.md` holds 17 "near me" cells; 11 Buffalo reads are near-me reads (C rebuttal, `reads/buffalo/run/report.yaml`).
- Changing the read query stales stages 3 to 8 (55-minute Chrome reads in the operator's browser, paid parsing batch) (A, B, D; C moved).
- B rebuttal: on the fixture groups, neither drop-the-terms nor strip-the-words reproduces the operator's 12 Buffalo keywords (bee, mosquito differ; mice and mosquitoes are ties). A per-service pin is required scope.
- D Q2: a city phrase winning summed volume would put one office's city on every page.
- B rebuttal, K3: Buffalo's approved cells differ from the formula ("pest control amherst ny", operator volume file); a formula check would end reruns PARTIAL on operator choices.
- Notes: slots/map-merged.md K2, K3; slots/map-rebuttal-{B,C,D}.md.

## Taken

A's pick under full autopilot, 2026-11-19 (seed decision #696; signposts 2a, 3a; operator values: simplicity, price). Proposed final shape, pending the peers' check.

1. `build-phrases.ts` writes `main_keywords: [{service, term}]` for every service at any office count. Candidates are the service group's provider terms, minus any term holding "near me" or an office city word. The winner has the highest volume summed over office codes; ties go to group order.
2. `overrides.yaml` gains one pin per service for the main keyword. The pin is refused when its term holds "near me" or an office city word, or is not a provider term of that service. Existing pins are unchanged.
3. `head_term`, `pages[].queries`, `homepage.term` and `group-terms.md` do not change, so no read is stale.
4. `plan-pages.ts` prints one cell per place-family page key: office landing = homepage term + city; `/<service>` = main keyword + first market region (main keyword alone when none); office service page = main keyword + city; geo page = homepage term + area; geo service page = main keyword + area; `/` when it is no office landing = homepage term + first market region. The model copies the cells into the tree and keeps writing non-place cells (about, contact, segment, hubs) under Keyword Ownership. The operator may change any cell at the IA checkpoint.
5. `contracts.md` Keyword Cells states this rule once and drops the `city_phrase` exception (rule 1 removes city words).
6. No formula check on cells (signposts 3a). The #707 check reads the cell the IA settled.

Rejected: one site-wide `head_term` and no near-me in T1 (C first map; changes every read query); strip "near me" from the top term (B first map; can yield a term nobody measured); a formula check in check-page-plan (A, C, D first maps; signposts 3a, and B's Buffalo cells). Standing dissent: C and D hold the formula check.

### Correction 2026-11-19 (A's, after the final-shape check; checks: slots/final-shape-B.md, -C.md, -D.md, brief final-shape-brief-<X>.md)

- Point 1, empty set (B D2, C 1, D FSD1): when no provider term survives, the service's record phrase is the main keyword. If the record phrase also holds "near me" or an office city word, `build-phrases.ts` fails, naming the service and the point 2 pin that fixes it. `main_keywords` is written on the local route only. National and e-commerce page keywords are unchanged.
- Point 2, pin (B D1, C 2): the pin is checked where existing pins are checked (`plan-keywords.ts` `planPins`). The check is a known service slug, and no "near me" or office city word in the term. Group membership is not required, so "bee removal" can be pinned.
- Point 4, no covering region (B D4): when `market_regions` holds several partial regions, the `/<service>` and `/` cells are the main keyword and homepage term alone. The regions stay in `phrases.yaml` for the model's secondary terms.
- Point 4, geo service cells (B D3): `plan-pages.ts` prints `main_keywords` and the geo areas. The model writes a geo service cell as the printed main keyword followed by the printed area name. Printing every service x area pair was rejected (12 x 52 lines on Buffalo, most never planned). Standing dissent: B.
- Rejected (C 6): the writer's `inputs.seo.keywords` path is unchanged. It reads the meta-mapping `primary_keyword`, which the #707 correction now holds equal to the plan keyword.

### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Point 4 split: this leaf prints `/<service>` = main keyword + `homepage.region` when present, else main keyword alone, and `/` = homepage term + `homepage.region` the same way (today's field). market-region-pick, blocked by this leaf, switches both to `market_regions` with the coverage rule. The blocked-by on market-region-pick is removed, so this leaf hands off while that one waits on N9.
