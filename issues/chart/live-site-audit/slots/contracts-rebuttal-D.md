# Contracts rebuttal, slot D

2026-11-21. Disagreements only, against `slots/contracts-merged.md`. No repository file edited. Local checks ran with `bun -e` from the repo root and wrote nothing. Paths are relative to the framework repo root.

Tiers: T1 committed file read or run today. T5 my reasoning.

## D1. Q3 page join: the join key is wrong and two phrase sets are mixed

Merged line: "`page-plan.yaml` `routes[].route`, `keyword`, `services` maps a phrase to its live URL."

What the local fixtures show (T1, counted today over `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` and `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml`):

- 83 routes. Only the 12 `SERVICE` routes have a `keyword` that equals a term with a recorded volume.
- The 36 `SERVICE-LOCATION` routes carry a city-suffixed `keyword` ("bed bug exterminator buffalo"). No such term exists in `phrases.yaml`.
- The 25 `SERVICE-AREA` routes, 3 `LOCATION` routes and the home route also match no recorded volume by `keyword`.
- `services` does not identify the office. A `SERVICE-LOCATION` route has `services: [bed-bugs]` and no `offices` key.
- The key both files share is the page id: `routes[].pages[]` (for example `city/buffalo/bed-bugs`) equals `phrases.yaml` `pages[].page`, whose `queries` hold the term with a volume ("bed bug exterminator").

Consequence if built as written: the volume column is empty for 71 of 83 pages in this fixture, so "pages missing high-volume phrases" cannot be ordered. Or the report checks a page for a head term it was never planned to carry and prints a false "not found word for word".

What removes it: the chart names two phrases per page and one join.

- Literal check on the page: `routes[].keyword`. Rows with `keyword: '-'` are listed as skipped.
- Volume and pack read: `phrases.yaml` `pages[].queries`, joined by page id.
- A page id with no `queries` entry prints "no data".

## D2. Q3 pitfall "print the keyword run date beside every volume": the file has no date, and no place per volume

- T1: the top-level keys of the buffalo `phrases.yaml` are `area`, `offices`, `homepage`, `main_keywords`, `geo_areas`, `pages`. None is a date.
- T1: `phrases.yaml` names one `area` (code 21167, the state). `plan.yaml` in the same run gives each office its own `ads_location_code` (1022764, 1023197, 1023340). A volume in `phrases.yaml` does not say which code it was read at.

Consequence if built as written: L2 has no field to read, and the only date left is the file's modified time, which changes on every checkout or copy. A state-level number can also be read as city demand.

What removes it: the preflight input is the keyword run folder, not the single file. The date comes from `created` in that run's answer manifests (`Manifest` in `integrations/dataforseo/shared.ts`). The place comes from `plan.yaml`. If A keeps the single-file input, the report must print "date not recorded" instead of guessing.

## D3. Q6 function check is too narrow for site facts

Merged line: "item references an existing evidence row and source file" (A,D). I wrote that check and it is incomplete.

- A's own observation in merged Q4: the live home page parsed to 0 JSON-LD blocks.
- T1, run today: `node-html-parser` on `.claude/hooks/tests/fixtures/deferred-gates-enable/project/build/contact/index.html` reads 1 JSON-LD block (`Plumber`, `WebPage`) and 0 `tel:` links. So the parser works, and a page can still hold its phone, address or hours only as visible text.

Consequence if built as written: when a page has no JSON-LD, the script has no "site phone" row. The model finds the difference by reading the saved page, and the check then fails a valid fix item because no evidence row exists for it. That pushes a later leaf toward text-extraction rules in the script, which is the script-fitting the operator rejected (E1).

What removes it: the reference may be an evidence row or a saved page file in the run folder. The check stays functional: the referenced row or file exists.

## D4. Q7: a free `language_code` input can contradict the keyword run

- T1: under 3a every phrase comes from a run that sent `settings.yaml` `language_code`. That run's tasks are saved in its answer manifests (`tasks[].task`).
- T5: an operator can enter `hr` for phrases researched in `en`, and the audit runs without complaint on mismatched data.

Consequence: small today, because only `en` runs exist. It grows the day `arch-research-keywords` gains a second language.

What removes it: read the language from the keyword run when D2's run-folder input is taken. If the input stays, preflight prints both values and halts when they differ.

## D5. Q7, B's "country SERP and Ads lists required"

- T1: under 3a and 2a the remaining tasks are `business-info` and `serp`. Both accept `location_name` (`ALLOWED_FIELDS` in `integrations/dataforseo/commands/business-info.ts` and `serp.ts`). The three office fixtures were sent that way and answered.

Consequence if built with lists required: the operator downloads two lists (the US SERP list is about 10 MB) that no step reads, and a missing list halts an audit that does not need it.

## D6. Missing pitfall: the `[workspace]` placeholder points at the wrong workspace

- T1: `skill-dependencies.yaml` registers `phrases_path` as `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml`. `handoff-resolver.ts` substitutes `[workspace]` from the active workspace (the branch testing `rawValue.includes('[workspace]')`). I read that one branch only, so this is low confidence.

Consequence: if the new skill declares its input with the registry pattern as a default, a run in the seo workspace resolves to a seo path that does not exist, and the halt names a missing file that actually exists under the website workspace.

What removes it: the audit's inputs are explicit paths with no default, and a done-criterion runs preflight from the seo workspace against a file under the website workspace.

## Difference I drop

Q9 (c): I do not contest B's amendment. `runTask` in `shared.ts` writes an answer file only on success, so a failed or unanswered task is dispatched and charged again on resume.
