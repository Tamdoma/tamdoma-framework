# Design: one-main-keyword

## Binding decisions, verbatim

Copied from the chart `issues/chart/local-page-plan/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #696 (issues/chart/local-page-plan/forks/seed-decision-696.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

- One main keyword per service across all offices, never a "near me" variant.
- `/<service>`: main keyword + wider area (market region).
- Location page: homepage term + location. Location service page: main keyword + location.
- Geo page: homepage term + geo area. Geo service page: main keyword + geo area.

seed decision from Tamdoma/tamdoma-framework#696, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Main keyword and cells (issues/chart/local-page-plan/forks/main-keyword.md, Taken)

A's pick under full autopilot, 2026-11-19 (seed decision #696; signposts 2a, 3a; operator values: simplicity, price). Proposed final shape, pending the peers' check.

1. `build-phrases.ts` writes `main_keywords: [{service, term}]` for every service at any office count. Candidates are the service group's provider terms, minus any term holding "near me" or an office city word. The winner has the highest volume summed over office codes; ties go to group order.
2. `overrides.yaml` gains one pin per service for the main keyword. The pin is refused when its term holds "near me" or an office city word, or is not a provider term of that service. Existing pins are unchanged.
3. `head_term`, `pages[].queries`, `homepage.term` and `group-terms.md` do not change, so no read is stale.
4. `plan-pages.ts` prints one cell per place-family page key: office landing = homepage term + city; `/<service>` = main keyword + first market region (main keyword alone when none); office service page = main keyword + city; geo page = homepage term + area; geo service page = main keyword + area; `/` when it is no office landing = homepage term + first market region. The model copies the cells into the tree and keeps writing non-place cells (about, contact, segment, hubs) under Keyword Ownership. The operator may change any cell at the IA checkpoint.
5. `contracts.md` Keyword Cells states this rule once and drops the `city_phrase` exception (rule 1 removes city words).
6. No formula check on cells (signposts 3a). The #707 check reads the cell the IA settled.

Rejected: one site-wide `head_term` and no near-me in T1 (C first map; changes every read query); strip "near me" from the top term (B first map; can yield a term nobody measured); a formula check in check-page-plan (A, C, D first maps; signposts 3a, and B's Buffalo cells). Standing dissent: C and D hold the formula check.

##### Correction 2026-11-19 (A's, after the final-shape check; checks: slots/final-shape-B.md, -C.md, -D.md, brief final-shape-brief-<X>.md)

- Point 1, empty set (B D2, C 1, D FSD1): when no provider term survives, the service's record phrase is the main keyword. If the record phrase also holds "near me" or an office city word, `build-phrases.ts` fails, naming the service and the point 2 pin that fixes it. `main_keywords` is written on the local route only. National and e-commerce page keywords are unchanged.
- Point 2, pin (B D1, C 2): the pin is checked where existing pins are checked (`plan-keywords.ts` `planPins`). The check is a known service slug, and no "near me" or office city word in the term. Group membership is not required, so "bee removal" can be pinned.
- Point 4, no covering region (B D4): when `market_regions` holds several partial regions, the `/<service>` and `/` cells are the main keyword and homepage term alone. The regions stay in `phrases.yaml` for the model's secondary terms.
- Point 4, geo service cells (B D3): `plan-pages.ts` prints `main_keywords` and the geo areas. The model writes a geo service cell as the printed main keyword followed by the printed area name. Printing every service x area pair was rejected (12 x 52 lines on Buffalo, most never planned). Standing dissent: B.
- Rejected (C 6): the writer's `inputs.seo.keywords` path is unchanged. It reads the meta-mapping `primary_keyword`, which the #707 correction now holds equal to the plan keyword.

##### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Point 4 split: this leaf prints `/<service>` = main keyword + `homepage.region` when present, else main keyword alone, and `/` = homepage term + `homepage.region` the same way (today's field). market-region-pick, blocked by this leaf, switches both to `market_regions` with the coverage rule. The blocked-by on market-region-pick is removed, so this leaf hands off while that one waits on N9.

### Market region (issues/chart/local-page-plan/forks/market-region.md, Taken)

A's pick under full autopilot, 2026-11-19 (seed decision #697; signposts 2a, 4a, 7a; operator values: simplicity). Proposed final shape, pending the peers' check.

1. A `market.yaml` region is a plain name, which covers every office (the record's current meaning), or `{name, offices: [office]}`. The records skill and `check-business-facts.ts` accept both forms.
2. `plan-keywords.ts` no longer refuses a region for naming an office city. `region_limit` applies after the coverage filter.
3. Region phrase volume is nullable in `build-phrases.ts`. Fresh runs still request it.
4. Pick: regions covering every office, ranked by volume, with null or tied volumes in record order. `market_regions` holds the winner. When no region covers every office, it holds every candidate in that order (A's reading of "keep both", the other reading being exactly two). `homepage.region` is removed and `homepage.term` stays the bare main term.
5. Stdout prints one pick line with each region's coverage, volume and the reason.
6. Fixture: `plan.yaml` and `phrases.yaml` are regenerated by the scripts, and `groups.yaml` is kept while `candidates.yaml` is unchanged. A changed `candidates.yaml` stops the leaf (a stage 2 re-record is outside it). The README sentence is updated.

Rejected: coverage and familiarity judged by the model in group-terms (C first map, moved); explicit coverage required on every region (D; existing records already mean whole-area names, so this is a migration with no gain). Standing dissent: D.

##### Correction 2026-11-19 (A's, after the final-shape check; checks: slots/final-shape-B.md, -C.md, -D.md, brief final-shape-brief-<X>.md)

- Point 1 (C 3): `{name, offices}` office names must name `facts/gbp-profiles.yaml` offices. `check-business-facts.ts` and `localPlan` refuse an unknown one.
- Point 6 (B D7): un-refusing Buffalo Niagara adds "pest control buffalo niagara" to the volume tasks, and the $0 targeted-run test needs a saved answer for it. The leaf copies the saved consumer answer (Buffalo `keywords/page-terms/answers/search-volume-129fb5bfdf2d62cf.json`, New York state, null volume; N6 allows saved volumes) into the fixture answers. If the location code or term does not match the fixture's task, the leaf stops. It never pays.

##### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Final-shape point 6 is replaced (C 3). The consumer answer is a 356-keyword task whose fingerprint differs from the fixture's region task, and copying it would hand-patch a recording. The fixture has no saved volume for "pest control buffalo niagara" (`phrases/buffalo/answers/`, read 2026-11-19), and the $0 targeted run fails ANSWER_MISSING on a task with no saved answer (`ia-spine.test.ts` kig tests). So the leaf runs the one real search-volume task that `cut-ideas.ts` builds for the region phrases (about $0.09, like the recorded Western New York task) and commits that answer. This is need N9, widened. The charting probe was denied by the host's permission classifier (recordings-and-split.md "Charting observation 2026-11-19, second"). The leaf waits.
- Interface (C 4, D LR1): each `market_regions` entry carries `covers_all: boolean`, written here, the stage that knows coverage.
- This leaf owns switching the `/<service>` and `/` cells in `plan-pages.ts` from `homepage.region` to `market_regions` with the coverage rule (main-keyword.md correction point 4). It is blocked by one-main-keyword, whose cell printer it changes.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: The main-keyword pick is a script rule with one right answer from saved volumes and the recorded groups. It is proven on the recorded Buffalo groups and hand fixtures, with one deliberate break. Cells are printed by `plan-pages.ts` from the same values. The cell text the model writes is the model's, with no formula check (signposts 3a). No read query changes, so no stage 3 re-record. The stage 4 IA recording becomes stale and is re-recorded by seo-targets-ia-keyword.

## Held disagreements

- not a decision, the decision stands. Against main-keyword.md point 6 (no formula check on cells). C and D hold that check-page-plan should compare place-family cells to the formula. Evidence: slots/map-rebuttal-C.md K3, -D.md K3. State: A kept no check (signposts 3a, and B's evidence that Buffalo's approved cells differ). Unanswered by the operator.
- not a decision, the decision stands. Against the correction's geo service cells (printed main keywords and areas, not pairs). B: the model composes those cells itself. Evidence: slots/final-shape-B.md D3. State: unanswered.

## Leaf architecture

Owned surfaces: `arch-research-keywords/scripts/keyword-research.ts` (`buildPhrases`: `main_keywords` on the local route; `planPins`: the `main_keyword` pin), `arch-research-keywords` overrides documentation (`subroutines/prep/local-offerings.md` pins), PHRASES_SHAPE, `arch-create-ia/scripts/plan-pages.ts` (cell printing), `arch-create-ia/kit/contracts.md` Keyword Cells, `arch-create-ia/subroutines/mapping/local-pages.md` (copy printed cells), and the ia-spine Buffalo `phrases.yaml` regenerated.

Interfaces: `main_keywords: [{service, term}]`. The `overrides.yaml` pin key follows the existing pin shape. Open for the plan: the exact key name, read from `planPins`. Candidates exclude terms holding "near me" or an office city word (`hasWord` against office cities). Ties go to group order. The fallback is the record phrase, and a banned record phrase fails the run, naming the service and the pin.

State changes and consumers: `hubHead` keeps serving `service/<s>` read queries unchanged. `head_term` and `pages[].queries` are unchanged, and criterion 3 proves it. Open for the plan: whether any consumer besides cells reads `service/<s>` `head_term` as a keyword. Seo-planning's switch is seo-targets-ia-keyword's.

Exclusions: region pick and the switch of the region cells to `market_regions` (market-region-pick, which this leaf blocks). geo_service role and borrow (geo-service-pages). The `/` merged-route cell (multi-office-home states it). `group-terms.md` (unchanged).
