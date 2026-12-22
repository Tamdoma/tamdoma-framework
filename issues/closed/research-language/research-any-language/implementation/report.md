# Implementation report: research-any-language

Base: `9296001e445c1f1d10f454c5b2dbfdffbd7974dd` (`origin/main` at fetch, unchanged at every refresh; no rebase moved the branch).
Planning head: `55d2294f30`. Implemented head: `00c4e1d1a764c2997587474282b390cd29acc2bf`.
Commits: `c30a1c0c18` core scripts, `f8bb2d1934` recorded fixtures and test mechanics (Test-Change trailer), `00c4e1d1a7` instructions and blueprints, `f8f4a0c3bc` trailer-only empty commit citing each changed fixture path (no file changes; verify receipt is on `00c4e1d1a7`, the last content head).

Refresh: fetched `origin` before coding and again before verify. Prior base = new base = `9296001e44`; merge-base unchanged. No rebase, no stash.

## Changed files and reasons

Core (`c30a1c0c18`), adapted from the charting patch per plan gap decisions:

- `arch-research-keywords/scripts/keyword-research.ts`: `language.yaml` reader (missing file is a clean `FIELD_INVALID`); plan carries `language_code`, `ads_language_code`, `near_me`, office `city_names`, geo `name`; every sent text goes through one `words` lookup (empty entry counts missing; refusal names all before any task file; shared key/first phrase refused); `README.md` is no offering; `slugify` folds accents for route names, `termKey` keeps letters for read ids; unspaced scripts match anywhere; tasks carry the Ads code or none; answers count only in the plan Ads language; `phrases.yaml` carries `language_code` and local `city_names`; `requireLanguage`/`searchCity` added; settings `language_code` shape removed.
- `plan-keywords.ts`: reads `<out>/language.yaml`, or the full run's beside `--overrides` on office runs (no `--language` argument); second-language folder refusal before writes; office phrases without a language stop with rerun-full-research; log line `language: …, no Ads language filter` when Ads lists none.
- `cut-ideas.ts`, `build-phrases.ts`: answers filtered by plan Ads language.
- `competition-reads.ts`, `plan-reads.ts`, `save-page.ts`: `hl` from `phrases.yaml`; planned reads carry `city_names`; second-language reads plan refused before writes; footer check accepts listed forms, folds accents, Han-initial names start a part, state only in the United States; country codes skip withdrawn ISO codes (Germany `DE`).
- `arch-create-ia/scripts/ia-plan.ts`: `placeCells` takes first `city_names` form and geo `name`; `officeCity` unchanged for page addresses.
- `test-audit-live-site/scripts/plan-audit.ts`: `readLanguageCode` removed; serp language from `phrases.yaml`, missing language halts before task files saying to rerun full keyword research.
- `data/settings.yaml`: `language_code` setting removed.

Fixtures and test mechanics (`f8bb2d1934`): recorded buffalo/national/ecommerce `plan.yaml`/`phrases.yaml` gain only the new fields; buffalo recorded reads plan gains `city_names` only (regenerated, diff checked). Stage-2 `plan()` helper writes `ads_language_code: en` so English tasks stay identical (criterion 8). `fullRun` copies `language.yaml` into the deliverable and `targetedRun` ensures one exists, like a real full run. Legacy-phrases and opl-stale setups write `language.yaml` beside their own `overrides.yaml`. Five halt assertions now expect `['language.yaml']` in the out folder: the helper (model step) writes it before the plan step, and the plan step still writes nothing. `[ral-c5]` saves page 2 when page 1 saved pending only, per `save-page.ts` header (page 1 ok waits in pending, page 2 writes the read). `handPlan` gains the new plan fields. Fixture README drops the removed setting key.

Instructions and blueprints (`00c4e1d1a7`): new shared `prep/language.md` first on local/national/ecommerce routes (decide from records, operator `language` wins, existing other language stops, `words` per sent text, Ads odd names `iw`/`pt`/`no`/`zh_CN`/`zh_TW`); `SKILL.md` optional `language` input and no US list defaults; prep, targeted, discovery, mapping, output subroutines updated (grouping tests T1/T4 use the search language's own words, example stays English; pins and `main_keyword` in the search language). Competition subroutines, IA `kit/contracts.md`, audit `SKILL.md` and setup subroutine describe language/city-form sources and stops. The three website blueprints save and pass `locations-<country>.json` / `locations-ads-<country>.json` for the country the research covers and pass optional `language` to keyword research. The local blueprint's business-info `en` lookup is untouched (design exclusion).

## Proof by criterion

Commands run through `akrogon run-check` unless named `akrogon verify`. Wall times under a minute unless shown.

- Criterion 1 (reading): reviewer reads `SKILL.md`, `prep/language.md`, the three prep subroutines, `data/settings.yaml`. No test for the model's choice (plan.md model-choice reading, recorded in plan Implementation notes).
- Criterion 2 + 10 (kept `[ral-c2]` + recorded run): `[ral-c2]` pass in the ia-spine run below. Recorded run script `implementation/recorded-runs.ts` (kept in this leaf folder, outside the worktree) replays the probe recording through the real CLIs on invented Croatian records: `check recorded-runs3: 0 …/implementation/check-recorded-runs3-1797468707179-2134722.log` — plan.yaml and ideas-tasks equal the probe's, candidates rebuilt from the recorded answer carry every probe head term (84 candidates), phrases.yaml equals the probe's (homepage `otirači za vrata`), reads carry `hl=hr&gl=HR`. No paid call.
- Criterion 3 (kept `[ral-c3]`): pass. Deliberate break (words refusal disabled): `check break-ral-c3: 1 …/implementation/check-break-ral-c3-1797468722438-2135762.log`, reverted.
- Criterion 4 (kept `[ral-c4]`): pass (no `language_code` key on tasks, log says no Ads language filter).
- Criterion 5 (kept `[ral-c5]` + recorded run): `[ral-c5]` pass (`check ral-c5: 0 …/implementation/check-ral-c5-1797468502077-2089649.log`). Deliberate break (footer city requirement disabled): `check break-ral-c5: 1 …/implementation/check-break-ral-c5-1797468724851-2136062.log`, reverted. Recorded run (same recorded-runs3 log): Munich main keyword `rattenbekämpfung` holds no near-me words and no listed city form, Shinjuku main `ネズミ駆除` likewise; IA city keywords `… münchen`, `… 新宿`; Munich geo keyword `schädlingsbekämpfung nürnberg`; Germany read `hl=de&gl=DE`; US state still required; country codes Germany=DE Serbia=RS Vietnam=VN.
- Criterion 6 (kept `[ral-c6]`, `[ral-c67]`): pass. Deliberate break (plan second-language refusal disabled): `check break-ral-c6: 1 …/implementation/check-break-ral-c6-1797468729347-2136905.log`, reverted; `[ral-c6]` also proves an English saved answer is not counted for a Croatian plan.
- Criterion 7 (kept `[ral-c7]` stage 2, `[ral-c67]`, plan-audit `[ral-c7]` x2): pass. Deliberate break (audit language forced to `en`): `check break-ral-c7: 1 …/implementation/check-break-ral-c7-1797468727094-2136681.log`, reverted.
- Criterion 8 (kept recorded cases): full ia-spine + plan-audit run green (below) on `f8bb2d1934` tree state; recorded fixtures changed only by the new fields.
- Criterion 9 (reading): reviewer reads the three blueprints and keyword skill inputs; no US default remains (`serp_list`/`ads_list` defaults and settings `language_code` gone). Mechanical half exercised by every `[ral-*]` plan step.
- Criterion 10 (kept `[ral-c2]`): pass (`README.md` in `products/departments/` produces no offering).

Full targeted suite on the implemented code:

- `bun test ./.claude/hooks/tests/ia-spine.test.ts ./.claude/skills/test-audit-live-site/test/plan-audit.test.ts` — 179 pass, 0 fail, 20.33s: `check ia-spine-iter3: 0 …/implementation/check-ia-spine-iter3-1797468670229-2121725.log` (an earlier iter2 run at exit 1 drove the helper fixes above; superseded).
- Blueprint walks: `check walk-local: 0 …/implementation/check-walk-local-1797468736808-2137188.log`; national/ecommerce/live-site-audit `check walk-national-ecom-audit: 0 …/implementation/check-walk-national-ecom-audit-1797468747386-2138244.log`.
- `bun run hooks:typecheck`: `check hooks-typecheck: 0 …/implementation/check-hooks-typecheck-1797468774357-2141481.log`.
- `akrogon verify` on head `00c4e1d1a7`: `verify cheap: 0 …/implementation/check-cheap-1797468762652-2140416.log`, `verify leaf 00c4e1d1a764c2997587474282b390cd29acc2bf: green`.

Deliberate breaks were run on the committed tree and reverted with `git checkout --` immediately after each red run; the tree was clean before verify.

## Known limitations

- Criteria 1 and 9 are reading proofs for the reviewing seat; no test pins the model's language or words choice.
- The Ads language list is not enumerated in `prep/language.md` beyond the five odd names; the subroutine tells the model to omit `ads_language_code` rather than guess (design accepted limit).
- Design accepted limits stand: two languages need two run folders; a read id over the filesystem's 255 bytes fails; Google profile lookup does not list Welsh/Tagalog, so the live audit cannot run in those two.
- Out of scope per design: the local blueprint's business-info `en` profile lookup, satellite maps, page copy/addresses in other languages.
