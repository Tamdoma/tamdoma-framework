# Plan: one-main-keyword

Slot A, plan.synthesis, 2026-11-19. Base `1b553644eced5c73d531de504bdae29977604141`. Worktree `/home/ivan/.akrogon/worktrees/framework/one-main-keyword`.

## Read first

- `docs/reference-index.md` (grounding index), IA spine line.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` stage 2 (phrases recording, re-record triggers) and stage 4.
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: `PLAN_SHAPE`, `OVERRIDES_SHAPE`, `pinHeadTerms`, `planPins`, `buildPhrases` (`summed`, `hubHead`), `PHRASES_SHAPE`, `mergeOffice`, `hasWord`, `cityOf`.
- `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts`, `build-phrases.ts`.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (`readInputs`, `geoPages`, `selectPages`) and `plan-pages.ts`.
- `.claude/skills/arch-create-ia/kit/contracts.md` Keyword Cells, `subroutines/mapping/local-pages.md`, `arch-create-ia/SKILL.md` Page Plan Check.
- `.claude/skills/arch-research-keywords/subroutines/prep/local-offerings.md`, `subroutines/output/write-phrases.md`, `SKILL.md` line on `overrides.yaml`.
- `.claude/hooks/tests/ia-spine.test.ts`: stage 2 helpers `plan`, `buildPhrases`, `replayCase`, `handRun`, `targetedRun`, `fullRun`; stage 4 helpers `handInputs`, `recordedInputs`, `planPages`, `selectionOf`.
- Standing design: `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md`.
- `learnings/LESSONS.md`: no lesson matches keyword cells, phrases or pins (searched "keyword", "phrase", "near me", "plan-pages", "head term"). Gap noted, none applied.

## Credentials and grants

The design names no credential. `akrogon status one-main-keyword` prints no `Missing:` line. `grants: []`. No paid or live call is planned: every proof runs on committed recordings and hand inputs at $0.

## Decisions

- **D1 Main keyword rule (criterion 1).** `buildPhrases` on the local route writes `main_keywords: [{service, term}]`, one entry per plan offering in `plan.offerings` order. Term: the `main_keyword` pin when present (D4), else the service's provider list `groups.provider[<service>]` minus every term `bannedWord` rejects, sorted by the existing `summed` (volume summed over the plan's unique office `ads_location_code`s, null and 0 after known) with a stable sort, so ties keep provider-list order. "Group order" in the brief is read as the order of `provider.<service>` in `groups.yaml`, the same order `hubHead` uses. No survivor: the record phrase. A banned record phrase: `KeywordResearchError('MAIN_KEYWORD_MISSING', '<service>: no provider term and not the record phrase "<phrase>" is free of "near me" and office cities; pin one under main_keyword.<service> in overrides.yaml')`, exit 1, nothing written (writeAtomic runs after the build).
- **D2 One ban definition.** Export `bannedWord(term, cities): string | undefined` from `keyword-research.ts`, returning `near me` or the first office city the term holds, using the existing `hasWord` (case-insensitive, word bounded, multi-word cities such as "Niagara Falls"). `buildPhrases` passes `cityOf(read_place)` of `plan.offices`. The pin check (D4) passes the cities of every `facts/gbp-profiles.yaml` office. On a full plan both lists are the same offices.
- **D3 Output position.** `PHRASES_SHAPE` gains `main_keywords: optional(list(SERVICE_TERM_SHAPE))` after `homepage`. National and e-commerce builds omit the key, so their committed phrases files stay byte-equal and need no stage 3 re-record.
- **D4 Pin (criterion 2; design Open: key name).** `overrides.yaml` gains an optional top-level `main_keyword: {<service>: <term>}`, beside the existing `pins: {<service>: {<office>: <term>}}` (read from `planPins`, which keys pins by service). `pins` stays required. New `planMainKeywordPins(overrides, file, plan, business): ServiceTerm[]` next to `planPins`: a service not in `plan.offerings` is `OVERRIDE_STALE` at `main_keyword.<service>`; a term `bannedWord` rejects is new code `MAIN_KEYWORD_REFUSED` at `main_keyword.<service>` naming the word. Group membership is not checked (design correction). `plan-keywords.ts` calls it inside the same plan expression as `planPins`, before any write.
- **D5 Pin transport.** `PLAN_SHAPE` gains `main_keyword_pins: optional(list(SERVICE_TERM_SHAPE))`, written by `plan-keywords.ts` only when the list is non-empty. Absent means no pin. Writing `[]` is never done, because the recorded `plan.yaml` (no key) must stay equal to a replay with or without `--overrides`, and a future stage 2 re-record must not diverge from the replay on this key.
- **D6 Pin survives the head-terms write.** `pinHeadTerms` returns `{ ...overrides, pins }` so a `--head-terms` write-back keeps `main_keyword`.
- **D7 Targeted merge.** `mergeOffice` already spreads `base`, so `main_keywords` of the full run is kept and the one-office entries' `main_keywords` is dropped. No code change. Open limitation: a targeted run never recomputes `main_keywords`. A full run does.
- **D8 Consumers of `service/<s>` (design Open).** Read in the worktree: `competition-reads.ts:201` (hub read joins) and `ia-plan.ts` unread pages read `pages[].queries`; `contracts.md` Keyword Cells "Hub and offering pages hold their bare query" is the only keyword consumer, and this leaf replaces it with the printed cell. `test-audit-deliverable/libraries/rules/architecture.md` checks only the five-column format. No other consumer reads the hub `head_term` as a keyword. Seo-planning is seo-targets-ia-keyword's.
- **D9 Cells (criterion 4).** New `placeCells(inputs, geoPages, phrasesFile)` in `ia-plan.ts`, called only by `plan-pages.ts` when `inputs.kind === 'city'` (local). `selectPages` and `check-page-plan.ts` are unchanged (no formula check, signposts 3a). It returns `{main_keywords, cells, geo_cells}` printed after the selection:
  - `cells: [{page, keyword}]` in `phrases.pages` order over place pages: `home` only when the phrases hold more than one `city/<c>` landing (else `/` is the office landing and takes the `city/<c>` cell): homepage term + `homepage.region`; `city/<c>`: homepage term + city; `city/<c>/<s>`: main keyword + city; `service/<s>`: main keyword + `homepage.region`.
  - `geo_cells: [{office, area, keyword}]` in `geo_pages` order: homepage term + area.
  - "homepage term" is `homepage.term`; city is `cityOf(read_place)` of the office whose city slug is `<c>`; area is the `geo_pages` row's area.
  - Join: `place === null` gives the term alone; a term that already names the place (`hasWord`) is the cell alone; else `<term> <place lower-cased>`. This keeps `/` from doubling the region when `homepage.term` is the region phrase build-phrases writes today.
  - Geo service cells are not printed (design correction point 4). The model composes them from `main_keywords` and the `geo_cells` areas.
- **D10 Refusal on stale local phrases.** `placeCells` throws `fieldInvalid(phrasesFile)('main_keywords', 'must be a list on the local route')` (FIELD_INVALID, "rerun keyword research") when a city-kind run's phrases lack `main_keywords`. Nothing already catches it, and printing no cells would be success-shaped. Consequence: the hand title input `fixtures/ia-spine/ia-hand/titles/phrases.yaml` gains `main_keywords` (one entry per service, its head term), and the test helper `handInputs` writes `main_keywords`. Stage 4 recordings are already stale under the design (re-recorded by seo-targets-ia-keyword), so this adds no new staleness.
- **D11 Fixture regeneration (criterion 3).** Regenerate only `fixtures/ia-spine/phrases/buffalo/run/phrases.yaml` with the real script on the recorded inputs:
  `bun .claude/skills/arch-research-keywords/scripts/build-phrases.ts --plan .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/plan.yaml --candidates .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/candidates.yaml --groups .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/groups.yaml --answers .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers --out <scratch>` then copy `<scratch>/phrases.yaml` over the fixture. National, e-commerce, plan, candidates and groups are untouched.
- **D12 No stage 2 re-record.** The README lists `plan-keywords.ts` and the skill's subroutines as re-record triggers. Investigated: with no `overrides.yaml` the recorded session's `plan.yaml` and plan-keywords stdout are byte-identical (the replay "recorded plan is current" assertion proves it), and the prose lines added (main_keyword pin, two halt codes) sit in the overrides and halt paths, not in `mapping/group-terms`, which decides the recorded `groups.yaml`. The recorded model choice is unaffected, so the recording is reused. B may judge this.
- **D13 Serial-solo.** U1 then U2: U2 imports the `PHRASES_SHAPE` type and needs the regenerated fixture from U1. Every wave holds one unit, so A implements with no workers.

## Brief and design notes for review

- N1. Criterion 4 says office landing = "homepage term + city" and geo page = "homepage term + area". Today `homepage.term` is the region phrase when a region has volume (`buildPhrases`), so on such a business the landing cell reads "pest control western new york alpha". Buffalo's region is null, so its cells are clean. market-region-pick makes `homepage.term` the bare main term (market-region.md point 4), which removes this. The literal rule is kept. D9's join guard stops only the `/` doubling.
- N2. "No `city_phrase` exception" (criterion 5): the new contract drops the "unless its `city_phrase` is true or the term already names the city" clause. D9's join guard is stated in the contract as a general cell rule.

## Units

### Wave 1: U1 keyword research

Owns: `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`, `plan-keywords.ts`, `build-phrases.ts` (header), `subroutines/prep/local-offerings.md`, `subroutines/output/write-phrases.md`, `SKILL.md`, `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml`, `.claude/hooks/tests/fixtures/ia-spine/README.md`.
Shared test resource: none (temp dirs only). Depends on: the test commit.

- [ ] D2 `bannedWord`, D1 `main_keywords` in `buildPhrases`, D3 `PHRASES_SHAPE`, error codes `MAIN_KEYWORD_MISSING` and `MAIN_KEYWORD_REFUSED` in `KeywordResearchCode`.
- [ ] D4 `OVERRIDES_SHAPE` `main_keyword`, `planMainKeywordPins`; D5 `PLAN_SHAPE` `main_keyword_pins`; D6 `pinHeadTerms`.
- [ ] `plan-keywords.ts` wiring and header (overrides shape, new codes), `build-phrases.ts` header (MAIN_KEYWORD_MISSING).
- [ ] D11 regenerate Buffalo `phrases.yaml`.

### Wave 2: U2 IA cells

Owns: `.claude/skills/arch-create-ia/scripts/ia-plan.ts`, `plan-pages.ts`, `kit/contracts.md`, `subroutines/mapping/local-pages.md`, `SKILL.md`, `.claude/hooks/tests/fixtures/ia-spine/ia-hand/titles/phrases.yaml`.
Shared test resource: none. Depends on: U1.

- [ ] D9 `placeCells`, D10 refusal, `plan-pages.ts` print and header.
- [ ] `ia-hand/titles/phrases.yaml` `main_keywords`.

### Docs (one line each)

- `arch-create-ia/kit/contracts.md` Keyword Cells: states the #696 rule once (main keyword per service, no near me, no office city; cells per D9 including geo service = main keyword + area), drops the `city_phrase` clause, keeps the homepage/offering collision line, offering pages keep their bare query, other pages follow Keyword Ownership, the operator may change any cell at the IA checkpoint.
- `arch-create-ia/subroutines/mapping/local-pages.md`: selection row names `main_keywords`, `cells`, `geo_cells`; Keywords line says copy each printed cell, compose geo service cells from them.
- `arch-create-ia/SKILL.md` Page Plan Check step 1: stdout also prints `main_keywords`, `cells` and `geo_cells` on the local route.
- `arch-research-keywords/subroutines/prep/local-offerings.md`: `overrides.yaml` `main_keyword: {<service>: <term>}`; `MAIN_KEYWORD_REFUSED` halts to the operator like `OVERRIDE_STALE`.
- `arch-research-keywords/subroutines/output/write-phrases.md`: exit 1 `MAIN_KEYWORD_MISSING` returns `HALT` to the operator, who pins `main_keyword.<service>`.
- `arch-research-keywords/SKILL.md`: the operator may edit `overrides.yaml` to pin a head term or a main keyword.
- `fixtures/ia-spine/README.md` stage 2: `run/phrases.yaml` is the `build-phrases.ts` output on the recorded plan, candidates, groups and answers, rebuilt when the build rule changes.
- `group-terms.md`: unchanged (criterion 5).

## Criteria, observations and tests

All tests live in `.claude/hooks/tests/ia-spine.test.ts`, the repo's `bun:test` runner. Each runs at $0 on committed recordings and temp dirs. Size: seconds to a minute each. Rerun trigger: any change to the owned scripts, the Buffalo stage 2 recording or the hand helpers. No model or outside stage runs.

### Criterion 1: seed decision #696 rule

Boundary: the real `plan-keywords.ts`, `check-groups.ts` and `build-phrases.ts` CLIs on the recorded Buffalo plan, candidates, groups and answers, and on hand groups and hand answers over the real Buffalo plan. Before: `phrases.yaml` has no `main_keywords`. After: one per service. Product failure caught: a near-me or city term, a per-office winner, a lost tie order, a missing service, a silent banned fallback.

Tests:
- `[omk-c1] Buffalo recording: one main keyword per service ...` (stage 2). Literal expected list from the saved volumes (computed by hand from the answers on 2026-11-19: cockroaches, fleas and mice hold exact summed ties, so group order decides).
- `[omk-c1] hand groups: ...` (stage 2). Three-office and one-office runs on hand volumes.
- `[omk-c1] a banned record phrase with no surviving provider term fails ...` (stage 2). Near-me record and office-city record.

Command: `akrogon run-check --name omk-c1 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t omk-c1`

Conditions checked (decision → case):
- No "near me": D1/D2 → hand `ants` (near-me term at 900 loses), hand `wasps` (all banned → record).
- No office city word, multi-word city: D2 → hand `ants` ("ant exterminator buffalo" at 800 loses), `wasps` ("wasp removal niagara falls" banned at three offices, wins at one office where Niagara Falls is no office).
- Summed over office codes, not one office: D1 → hand `bees` ("bee removal service" 100 at Buffalo only loses to "bee exterminator" 60 x 3; wins on the one-office run).
- Ties in group order: D1 stable sort → hand `ants` (50/50), `mice` (all null), Buffalo cockroaches, fleas, mice.
- Exactly one per service at any office count: D1 → full list equality on three-office and one-office runs.
- Record phrase fallback: D1 → hand `ticks` (no provider list).
- Banned record fails naming service and pin, nothing written: D1 → near-me `ticks` and city `wasps` records, exit 1, stderr holds `MAIN_KEYWORD_MISSING`, the service and `main_keyword.<service>`, no `phrases.yaml`.
- Targeted one-office plan bans only its office's city: D2/D7 traced: that `main_keywords` never reaches a consumer, because `mergeOffice` keeps `base.main_keywords`. Case in criterion 2's test (after merge, `main_keywords` equals the full run's).

Deliberate break (criterion 1 bullet 4): after green, the implementer removes the near-me test from `bannedWord`, shows `omk-c1` red, restores it, and records command and output in `implementation/report.md`.

### Criterion 2: the main_keyword pin

Boundary: `plan-keywords.ts --overrides`, the targeted head-terms write, `merge-office.ts`, `build-phrases.ts`. Before: `overrides.yaml` with `main_keyword` is refused as an unknown key. After: the pin sets the term; bad pins halt with nothing written.

Test: `[omk-c2] a main_keyword pin ...` (stage 2).
Command: `akrogon run-check --name omk-c2 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t omk-c2`

Conditions:
- Pin wins over the computed term, others unchanged: D1/D4 → bees pinned to "bee removal" (a record phrase, not a provider term).
- Refusal before any write: D4 inside the plan expression → near-me pin, "Sanborn bee removal" (capitalized city), unknown `termites`: exit 1, code and `main_keyword.<service>` in stderr, out dir empty.
- Pin survives a targeted `--head-terms` write-back: D6 → overrides file after the targeted run equals `{pins: {wasps: {sanborn-ny: ...}}, main_keyword: {bees: ...}}`.
- Targeted merge keeps the full-run main keywords: D7 → `main_keywords` after `merge-office.ts` equals the full run's.

### Criterion 3: no read is stale

Boundary: the committed Buffalo fixture against the replay build and against the base commit. Before and after: every `head_term`, `pages[].queries` and `homepage.term` equal.

- Test `[omk-c3] the committed Buffalo phrases.yaml is the current build ...` (stage 2): the replay equals the committed file whole and carries `main_keywords`.
  Command: `akrogon run-check --name omk-c3 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t omk-c3`
- Base comparison: `akrogon run-check --name omk-c3-base -- git --no-pager diff --numstat 1b553644eced5c73d531de504bdae29977604141 -- .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml` prints `<added> 0 <path>`: no line of the base file changed, only the `main_keywords` block was added. B reads the added lines.
- Existing proof that the read plan is unchanged: `akrogon run-check --name omk-c3-reads -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'plan-reads rebuilds the recorded reads plan'`.

### Criterion 4: printed cells

Boundary: the real `plan-pages.ts` CLI on the regenerated Buffalo phrases with the recorded reads and marks, on a single-city cut of it, and on `handInputs` hand phrases with a region. Before: no `main_keywords`, `cells`, `geo_cells` keys. After: printed per D9.

Tests (stage 4):
- `[omk-c4] Buffalo: plan-pages prints the main keywords and one cell per place page ...`
- `[omk-c4] hand fixture with a region ... one office city prints no / cell`

Command: `akrogon run-check --name omk-c4 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t omk-c4`

Conditions:
- `/` only when no office landing: D9 → single-city Buffalo cut prints no `home` cell; three-city Buffalo prints `home`.
- Region present: D9 → hand `home` and `service/<s>` carry " western new york"; region null (Buffalo): hub is the main keyword alone.
- No region doubling when `homepage.term` already names it: D9 join → hand homepage term "pest control western new york" prints `home` = that term.
- Office cells carry the city, geo cells the area, lower-cased: D9 → Buffalo `city/niagara-falls`, `city/sanborn/rodents`, geo "North Buffalo".

### Criterion 5: contract text

Read by the reviewing seat in `kit/contracts.md` Keyword Cells and the unchanged `group-terms.md` (`git --no-pager diff 1b553644e -- .claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md` is empty). No test.

### Regression scope

The leaf's own test file whole: `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` (131 pass at base per readiness.yaml), and `akrogon run-check --name typecheck -- bun run hooks:typecheck`. The configured `cheap` check runs at merge.

## Test commit and red evidence

The test commit changes two existing helpers, so it carries the `Test-Change` trailer:
- `handRun` takes the city phrases for its hand answers from the planned `plan.yaml` instead of `BUFFALO_RECORDS`, so a renamed record gets its saved answers. Same values on the Buffalo records (the existing "record phrase naming the office city" test asserts the plan's city phrases equal `cityPhrase`).
- `handInputs` writes `main_keywords` (D10) and takes an optional `homepage`. Until U1 adds the key to `PHRASES_SHAPE`, every stage 4 hand case fails with FIELD_INVALID on `main_keywords`. This is expected red at the test commit and clears with U1 and U2.

Red outputs (below) were run before any product code.

The condition cases above are red at planning because the behavior is missing, not through a temporary violating edit: no decision exists in code yet to break. The implementer shows each condition red by one temporary edit after green and records it in `implementation/report.md`:
- near-me filter removed → `omk-c1` red;
- `summed` replaced by the first office's volume → `omk-c1` red;
- `pinHeadTerms` returning `{ pins }` → `omk-c2` red;
- `home` cell printed on one office city → `omk-c4` red.

### Red runs at planning

Logs live under `implementation/` in the leaf folder. Read with `akrogon log <path>`.

- `check typecheck-tests: 0 .../implementation/check-typecheck-tests-1795056339835-3875588.log`: the test edits typecheck.
- `check red-omk-c1: 1 .../implementation/check-red-omk-c1-1795056347448-3888949.log`: 3 fail. Buffalo and hand runs: `main_keywords` received `undefined`. Banned record (`ticks`): build exit 0, expected 1.
- `check red-omk-c2: 1 .../implementation/check-red-omk-c2-1795056347864-3889783.log`: `plan-keywords: FIELD_INVALID: .../overrides.yaml: main_keyword: unknown key; allowed pins`.
- `check red-omk-c3: 1 .../implementation/check-red-omk-c3-1795056348186-3890203.log`: `regenerated with main_keywords`, received `undefined`.
- `check red-omk-c4: 1 .../implementation/check-red-omk-c4-1795056348561-3890455.log`: Buffalo `main_keywords` undefined; hand fixture `plan-pages: FIELD_INVALID: .../phrases.yaml: main_keywords: unknown key; allowed area, offices, homepage, geo_areas, pages`.
- `check red-ia-spine: 1 .../implementation/check-red-ia-spine-1795056387397-3896667.log`: 125 pass, 13 fail. The 13 are the 7 new cases plus 6 existing stage 4 hand cases (`[ia-c3]` x2, `[ia-thin-band-c2]`, `[ia-c14]`, `[ia-c4]`, `[ia-c5]` geo joins), all failing on the `handInputs` `main_keywords` key as predicted. Every stage 2 case using the changed `handRun` passes, so its city-phrase source change keeps the old values.

## Implement order (serial-solo, A)

1. U1, then `omk-c1`, `omk-c2` green. Regenerate the Buffalo fixture (D11), then `omk-c3` and `omk-c3-base` (`<added> 0`).
2. U2, then `omk-c4` green, and the 6 stage 4 hand cases green again.
3. The four deliberate breaks above, each red then restored, recorded in `implementation/report.md`.
4. Docs lines. Whole `ia-spine.test.ts` and `hooks:typecheck` green.

## Implementation notes (2026-11-19)

- Refines D10: the hand title input `ia-hand/titles/phrases.yaml` takes each service's first listed term free of "near me" and office cities, not its head term, because three of its head terms hold "near me" and a main keyword never does. `fleas` lists only "flea control near me", so it takes its Buffalo main keyword, `flea exterminator`. plan-pages does not check the ban, so no test reads these values beyond the shape.
- The fixtures README stage 2 line also states that a rebuild keeping every `head_term`, `pages[].queries` and `homepage.term` leaves stage 3 current, since the stage 3 re-record list names "the case `phrases.yaml`" (criterion 3).
- `local-pages.md` input table: `city_phrase` replaced by `main_keywords`, since Keyword Cells no longer reads `city_phrase`.
