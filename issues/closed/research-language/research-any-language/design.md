# Design: research-any-language

## Binding decisions, verbatim

### Signposts (issues/chart/research-language/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-16, not operator words: 1a 2a 3a 4a 5a.

1a by the evidence in #1073's own related-reports line. 2a by speed (standing value). 3a by the operator's words quoted in Q3. 4a by the settled 2026-12-15 pick. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a two charts deciding one review loop apart; 2a a small settled fix waiting behind open decisions; 3a a guard stacked on a silent loss; 4a live access and reopened decisions; 5a slow runs that pass by count.

Nothing dropped.

### search-language (issues/chart/research-language/forks/search-language.md `## Taken`)

A's pick under Full autopilot, 2026-12-17, not operator words: O1, O4 and O7, decided by the operator's words quoted above and signpost 3a.

1. The keyword skill decides the language before its plan step, on the local, national and e-commerce routes. It reads the business records and writes `<deliverable_dir>/language.yaml`: `language_code` (one of the codes Google Search lists), `ads_language_code` (as Google Ads names it, left out when Ads does not list the language), `reason`, and `words`. An optional handoff input `language` is the operator's choice and wins. An existing file is the folder's language. An input that names another language stops the skill before it writes anything, and the answer is a new run folder. The model asks the operator only when the records name two main languages and no first one, or when Google Search does not list the language. No default language exists: the setting `language_code` is removed.
2. `words` maps each text the plan would send, in lower case, to what a searcher types, best first: offering names, whole combined texts such as "<solution> for <industry>", aliases, profile categories, the main term, cities, local areas, market regions, "near me". The refusal prints the exact texts. Only offering names, combined texts, aliases and profile categories are seeds for keyword ideas, with all their entries. Every phrase is built from first entries. For a city or "near me" the other entries only serve the word checks and the location check. For a city the list also holds the spelling Google writes when it differs (people type 台北, Google writes 臺北市). In a run that is not English, or that has `words`, a text with no entry or an empty one stops the plan with the list, before any paid call. So do two offerings that end up with the same key or the same first phrase, in any run. An English run without `words` behaves as today, with the same paid tasks.
3. Google Ads calls carry `ads_language_code`, or no language when it is absent. Saved answers count only when they are in the plan's Ads language.
4. `phrases.yaml` carries `language_code` and each office's `city_names`, all forms, best first. Competitor reads take Google's page language and the accepted city forms from it, the IA takes the first city form and a local area's `name` where it differs from the record, and the live audit takes its Google language from it. Its scan of old answers is removed. A phrases file without a language stops the competitor reads, the live audit and an office run with "rerun full keyword research". That rerun costs nothing only for tasks whose saved answer matches. A changed language or keyword list is paid again, under the usual cost cap. The IA needs no language, so it still works from such a file.
5. One run folder holds one language, for keywords and for competitor reads. Planning another one in a folder that has phrases, or Google reads in another language, stops before any plan, pin, phrases or read changes. An office run uses the full run's `language.yaml`.
6. Names keep the letters of every script. Accents are folded only in names that reach a route. A saved Google read keeps accents in its id. English names do not change.
7. A place name in a script without word spaces (Chinese, Japanese, Thai, Lao, Khmer, Burmese) matches anywhere in a term.
8. The Google location check accepts the English city or any listed form, accents ignored, and asks for the state only in the United States. A name in Chinese characters must start a part of the line, so 東京都 does not count as 京都. Country codes skip withdrawn ones, so Germany is DE.
9. The three website blueprints and the skill inputs use the location lists of the country the research covers, with no United States default.
10. A `README.md` in a records folder is never an offering.

Accepted limits: two languages need two runs in two folders. For a language Ads does not list, the numbers carry no language filter at the planned place. Outside the United States, a city of the same name in another country passes the location check. A read id over the file system's 255 bytes fails. Google's profile lookup does not list Welsh and Tagalog, so the live audit cannot run in those two.

Rejected: O2, O3, O5, O6, O8 for the costs above.

### Standing design

/home/ivan/.akrogon/releases/4ee72b8ada7468c83b141fcc4ab66591c9bea55c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the results are locked, the code form is not. The charting files named here are not in git. They are read in the registered checkout, /home/ivan/Work/infra/tamdoma/framework. The tried form is /home/ivan/Work/infra/tamdoma/framework/issues/chart/research-language/slots/charting-diff.patch, and an equal simpler form may replace it. No paid call is needed: criteria 2 and 3 replay `/home/ivan/Work/infra/tamdoma/framework/issues/chart/research-language/slots/language-probe/`: `language.yaml`, and in `store-run/` the plan, tasks, groups, phrases and the answer recorded from one real call on 2026-12-17. `cut-ideas.ts` rebuilds the candidates from that answer. The leaf may keep a small Croatian fixture from it, with invented store records and no client name or file. Criteria 4 to 7 take the smallest steps in the kept keyword, IA and audit tests, or a recorded run. Criterion 8 is the kept recorded cases. Criterion 1 is the model's choice: the reviewing seat reads the instructions, and no test checks which language or words a model picks. Keep reason for the added steps: a later edit can put English or the United States back in one of these places while every English case stays green. Run no full suite while building.

## Held disagreements

- not a decision, the decision stands. Against Taken 4, by B (research-language, map-rebuttal): `phrases.yaml` should also carry the Google Ads code, since two runs could differ only in it. Overruled by A under autopilot on 2026-12-17: `plan.yaml` holds it, and no reader of `phrases.yaml` uses it.
- not a decision, the decision stands. Against Taken 2, by B (research-language, map-rebuttal): English runs should write a word list too. Overruled by A under autopilot on 2026-12-17: English plans would change with no fault reported there.
- not a decision, the decision stands. Against Taken 8, by B (research-language, map-rebuttal): the same city name in two countries passes the location check. Accepted as a limit by A under autopilot on 2026-12-17: it needs an operator in a city of the same name abroad, and Google's line has no shared region form.
- not a decision, the decision stands. Against Taken 2, by B (research-language, map-rebuttal): place keywords should be whole phrases written by the model ("deratizacija u Zagrebu"). Overruled by A under autopilot on 2026-12-17: the page gets the term that was measured, and the word list can put an inflected city first.
- not a decision, the decision stands. Against Taken 3, by B (research-language, search-language-final-check-1): a saved volume from an older task of the same language still counts. Kept by A under autopilot on 2026-12-17: it is a real number for the same term, place and language, as today.

## Leaf architecture

Owned surfaces:
- `.claude/skills/arch-research-keywords`: `SKILL.md`, `data/settings.yaml`, the prep, targeted, discovery, mapping and output subroutines, `scripts/keyword-research.ts`, `plan-keywords.ts`, `cut-ideas.ts`, `build-phrases.ts`.
- `.claude/skills/arch-extract-competition-data`: `scripts/competition-reads.ts`, `plan-reads.ts`, `save-page.ts`, and its subroutine text where it describes the location check or a stop.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts`: `placeCells` takes the search-language city and area name. The area itself stays the key to the local facts and the page address. `officeCity` keeps the English city, so page addresses do not change. `kit/contracts.md` where it describes `phrases.yaml`.
- `.claude/skills/test-audit-live-site/scripts/plan-audit.ts`: `readLanguageCode` goes.
- The three website blueprints: the location list lines and the keyword handoff.
- The recorded English fixtures that gain the new fields, one small Croatian fixture, their tests, and `.claude/test-growth/research-any-language.md` when a kept test file grows.

Instruction text that must agree with the rules:
- The Google Ads language list is free to read, 46 entries on 2026-12-17. The text holds the codes and the odd names: Hebrew `iw`, Portuguese `pt`, Norwegian `no`, Chinese `zh_CN` and `zh_TW`. Google Search names the same languages `he` or `iw`, `pt-BR`, `zh-CN`, `zh-TW`. Ads refuses an unlisted code at no cost.
- The grouping tests T1 to T4 say "company", "service" and "near me" in English. They become the search language's own words. The example stays English.
- The plan step runs at no cost, so its refusal is how the model gets the exact list of texts to fill in.
- `pins` and `main_keyword` in `overrides.yaml` are written in the search language.

Consumers of the changed results:
- `offerings()` is also called from the records by `arch-create-wireframe` and `write-content` to ask what the business offers. It keeps returning the recorded names.
- `slugify` from the keyword script also names offering keys, read ids and IA city parts. `_shared/scripts/site-draws.ts` has its own and is not touched.
- `save-page.ts` and the targeted competition route read the reads plan, which now holds the city forms.
- Read plans saved before this change have no city forms. They keep working with the English city, and their `hl` still tells the language. A plan is always written before its reads and nothing removes it.
- `clear-stop.ts` runs before `plan-reads.ts` on the targeted competition route and moves the stop note. When the language then refuses, the note stays moved. No read is lost, since the note only records why reading paused.

Open for the plan:
- Where the shared language step sits, as one subroutine before the prep step or inside each prep file. The skill injects its text in six pages, so the plan checks that the added text still fits.

Exclusions:
- Page copy, page addresses and interface text in other languages, and two languages in one run (issues/chart/research-language/CHART.md `## Off route`).
- A live audit of a store or brand without Google Business Profile records. The audit needs one profile per office, so criterion 7 is shown on a local business.
- The `en` lookup of Google profiles in the local blueprint, and satellite maps search.
