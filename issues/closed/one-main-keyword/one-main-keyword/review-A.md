# Review A: one-main-keyword

Slot A, check.review, 2026-11-19. Base `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`, reviewed head `4bf7f2068a25a6dac63dfb5bf48adfec4f10aed6`.

## Scope read

brief.md, design.md, plan.md (decisions D1 to D13, implementation notes), implementation/report.md, and the diff `a8cf0aa87..4bf7f2068`: four scripts, two fixtures, one test file and seven docs.

## Verification

I reran nothing. The head has not changed since A's implement proofs, and no concern below needs a new run. Evidence on `4bf7f2068` (logs under `implementation/`):

- omk-c1 to omk-c4: exit 0 (`check-final-omk-c{1,2,3,4}-*.log`).
- omk-c3-base: `25 0` numstat (`check-final-omk-c3-base-1795056732861-4080808.log`).
- group-terms.md has no diff against `1b553644e` (`check-final-c5-group-terms-1795056733011-4080952.log`).
- Whole `ia-spine.test.ts`: 138 pass, 0 fail (`check-final-ia-spine-1795056753573-4081105.log`).
- `hooks:typecheck`: 0. `akrogon verify` is green (`check-cheap-1795056788356-4096429.log`).
- Each of the four deliberate breaks turns its case red, with assertion failures and not crashes (report table).

## Criteria

1. The rule is in `buildPhrases` `mainKeyword`: pin, then ban, then summed volume with a stable sort, then the record phrase, then `MAIN_KEYWORD_MISSING`. It is covered by omk-c1 at three offices and one, plus the banned-record cases. One ban function, `bannedWord`, serves both the writer and the pin check. Met.
2. `planMainKeywordPins` runs inside the plan expression, before any write. An unknown service gives `OVERRIDE_STALE`. "near me" or a GBP city gives `MAIN_KEYWORD_REFUSED`. The `pinHeadTerms` spread keeps the pin on write-back. omk-c2 covers all of it. Met.
3. The Buffalo fixture change is additions only, and the reads-plan replay passes. The README states why stage 3 stays current. Met.
4. `placeCells` follows the brief's cell rules on Buffalo (region null), on the hand region fixture and on a one-city cut. omk-c4 covers them. Met.
5. contracts.md Keyword Cells states the #696 rule once, including the geo service form "main keyword plus the area name". It has no `city_phrase` clause, and `group-terms.md` is unchanged. Read: met.

## Design and exclusions

- `main_keywords` is written on the local route only. National and e-commerce phrases are unchanged.
- No formula check was added to check-page-plan (design point 6).
- Geo service cells are not printed, per the correction.
- The region switch to `market_regions` is left to market-region-pick.

## Docs

No `AREA.md` is in the diff. The changed behavior is documented in contracts.md Keyword Cells, local-pages.md, both SKILL.md files, local-offerings.md, write-phrases.md and the fixtures README. Each claim matches the code.

A search of arch-create-ia and arch-research-keywords docs finds no other `city_phrase` cell rule, and no "bare query" hub rule outside contracts.md.

## Findings

No Fix.

### Nits

- **A-N1 `undefined` cell after a targeted run that adds a service.**
  - Concern: `placeCells` calls `main.get(service)!` without a refusal. Suppose a service is added to the records and only a targeted office run follows. `mergeOffice` keeps the base `main_keywords` (D7) but splices in the new `city/<c>/<new>` page. plan-pages would then print the keyword `undefined <city>`.
  - Why deferred: targeted is documented as re-researching one office (`targeted/select-office`). It already prints `hub not recomputed`, and no new `service/<new>` hub page exists either. So a new service through a targeted run is already outside the route's contract, and no real run shows it.
  - Evidence that would promote it: a real targeted run whose merged phrases hold a service missing from `main_keywords`. The fix would be a FIELD_INVALID refusal for a page service with no main keyword.
- **A-N2 hand title fixture main keywords.**
  - Concern: `ia-hand/titles/phrases.yaml` `fleas` takes `flea exterminator`, borrowed from Buffalo, because its only listed term holds "near me" (plan Implementation notes).
  - Why deferred: plan-pages does not read these values beyond the shape, and no test asserts them.
  - Evidence that would promote it: a test or consumer reading the title fixture's main keywords.

## Accepted limitations (recorded in plan.md and the report)

- D7: a targeted run never recomputes `main_keywords`.
- N1: a region phrase used as `homepage.term` gives landing cells like "<region phrase> <city>". market-region-pick owns the fix.
- D12: no stage 2 re-record.

## Verdict

nits
