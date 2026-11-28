# Slot B: final-shape check and leaf review, market-region-pick (2026-11-24)

Framework HEAD 42c14b81ff. Evidence is live code, the recorded answer and one free dry run. No paid call and no repo write besides this file.

## Final-shape check

All three points of "Correction 2026-11-24" hold.

### P1. Answer reuse and fingerprint: holds

- Dry run: unmodified `cutIdeas` (`arch-research-keywords/scripts/keyword-research.ts`) on the recorded Buffalo `plan.yaml` with `regions` set to Western New York then Buffalo Niagara, and the recorded `phrases/buffalo/answers/`. The area task is `{keywords: [pest control western new york, pest control buffalo niagara], location_code: 21167, language_code: en}`. `fingerprintTask` (`integrations/dataforseo/shared.ts`) at endpoint `keywords_data/google_ads/search_volume/live` gives `7c3e1b1b3f188988`. The same holds for a one-office (targeted) plan.
- The same dry run at HEAD gives `c8f91d8733d9d541` for the one-phrase task, which matches the recorded file. The method is sound.
- `candidates.yaml` is unchanged: 606 terms, equal with one and with two regions. Region phrases only reach `volumeTasks`, never `candidates`.
- Condition: `plan.regions` must stay in `market.yaml` record order. `canonicalJson` sorts object keys but keeps array order. The reversed order gives `9eec627539380cec`, and the leaf's stop rule then applies. The area code 21167 differs from the three office codes, so no other keywords merge into this task.
- Runner reuse: `runTask` in `integrations/dataforseo/shared.ts` marks a task `reused` at cost 0 when `<out>/search-volume-<fingerprint>.json` exists (`command: 'search-volume'` in `commands/search-volume.ts`). `targetedRun` in `ia-spine.test.ts` copies the fixture answers into the run and calls the real `searchVolume` command with a fetch stub, so the copied file is reused at $0.
- Replay: `replayCase` never calls the runner. `build-phrases.ts` reads rows by `location|keyword` through `readAnswers` and `volumeMap`, from any `search-volume-*.json`. The recorded answer holds both rows at 21167 with null volume, so `requiredVolume` finds them. The design sentence "the replay reuses an answer whose file name is the task fingerprint" is true in effect only. The file name matters to the runner, the rows matter to the replay.
- The old `search-volume-c8f91d8733d9d541.json` stays in the folder. Both files answer Western New York with null, so the duplicate key in `volumeMap` changes nothing.

### P2. Record-order tie-break: holds

- `byVolume` ends in `compareText(a, b)`. Today `buildPhrases` sorts regions with it on the phrase, and "pest control buffalo niagara" sorts before "pest control western new york". With both volumes null it would pick Buffalo Niagara.
- `byValueDesc` has no tie-break and `Array.prototype.sort` is stable, so ties and nulls keep input order. With record order in `plan.regions`, the pick is Western New York.

### P3. Cells built in `placeCells`: holds

- `arch-create-ia/scripts/ia-plan.ts` `placeCells` builds `home` as `placed(homepage.term, homepage.region)` and `service/<s>` as `placed(main, homepage.region)`. `plan-pages.ts` only prints the result. No other caller of `placeCells` exists.

## Leaf review

Three disagreements. All are surfaces the leaf must edit that the owned surfaces do not list.

### D1. `fixtures/ia-spine/ia-hand/titles/phrases.yaml` is a missing `homepage.region` reader

- Evidence: the file holds `homepage: {term: pest control, region: null}`. The `[ia-c6]` test in `ia-spine.test.ts` passes it to `plan-pages.ts`, which reads it through `readInputs` and `readPhrases`. `PHRASES_SHAPE` uses the strict `object`, which refuses an undeclared key.
- Consequence: once `homepage.region` leaves `PHRASES_SHAPE`, `plan-pages.ts` exits `FIELD_INVALID` on this file and the recorded title run test fails. The fix is a hand edit of this file, which the owned surfaces and the reader list do not name.
- Same list, smaller: the reader list names only the Buffalo `plan.yaml`. The national and ecommerce `run/plan.yaml` hold `refused_regions: []` and their `run/phrases.yaml` hold `homepage.region: null`. The owned surfaces cover them as `phrases/<case>/run/`, so only the reader list is short.

### D2. `arch-research-keywords/scripts/build-phrases.ts` is not an owned surface

- Evidence: `build-phrases.ts` returns the stdout lines `[homepage, pages, ...noteLines(plan, groups)]`. `noteLines` gets the plan and groups only. The volumes exist only as the `volumeMap(...)` argument passed to `buildPhrases`. The winner-only `market_regions` does not hold the losing regions' volumes.
- Consequence: criterion 4 (one pick line with each region's coverage, volume and reason) cannot pass without editing the `build-phrases.ts` call site. Its header comment also says "Prints the unfit and refused region lines".

### D3. Two texts that state the removed refusal are not owned

- Evidence: `arch-research-keywords/SKILL.md` frontmatter description ends "logs unfit terms and refused regions". `fixtures/ia-spine/README.md` stage 2 inputs says "Buffalo Niagara holds an office city, so the plan refuses it". The owned surfaces name only `write-phrases.md` and one README stage 2 sentence (the regeneration rule).
- Consequence: built as written, both texts describe a refusal the code no longer makes.

### Covered questions with no disagreement

- Done-criteria 1, 2, 3, 5 and 6 can pass within the owned surfaces. Criterion 4 needs D2. Criterion 6 on the Buffalo fixture needs no stage 4 recording change: no test ties the recorded `ia.md` hub keywords to `placeCells`, and the `/` row test compares to `homepage.term`, which stays "pest control".
- No other code reader of `homepage.region` or `refused_regions` exists. `arch-extract-competition-data` and `test-audit-live-site` read `homepage.term` only. `ia-plan.ts` reads `market.ecommerce_model` and `business_model` only, so the new region form does not reach it.
- No criterion names a test file, an assertion or a test count.
- Nothing in the draft needs a paid call or a write under `issues/`. No stage 2 test checks manifests or `meta.json` against the answer files, so copying the answer file alone is enough.
