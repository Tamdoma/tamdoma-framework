# Design: providers-from-maps-search

## Binding decisions, verbatim

From issues/chart/blepsis-browser-owner/forks/maps-values.md `## Taken`:

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a.

- 1a: a new `maps` command in `integrations/dataforseo/` on `serp/google/maps/live/advanced`, and arch-discover-providers reads Google through it with no browser.
  - One question per review city, "<client.industry> in <target_city>, <region>", finds the providers with their three Google values, website and city. This replaces WebSearch as the way providers are found; WebSearch keeps finding facts. It is a contract change: which providers enter a city can change (C).
  - A business the city answer does not hold, the client first of all, gets one question by name, "<name>, <target_city>, <region>".
  - `no_listing` means exactly: the question by name ran and no result is that business, judged by website or address as well as name (B,C). A result that could be two businesses halts.
  - `rating: null` in the answer means no reviews: rating null, count 0, outcome `profile`. A rating without a count halts (B,C).
  - The profile link is `https://www.google.com/maps/search/?api=1&query=<name, city>&query_place_id=<place_id>`. `build-providers.ts` and every schema stay.
  - Each day's questions and answers live in `<output_path>/maps-answers/<YYYY-MM-DD>/`, so a retry the same day costs nothing and a later one reads fresh values; `observed_at` is the answer's own date (A,C).
  - The Maps questions run before WebSearch, so a missing key halts first, with no extra credential check.
  - The hook's `<text>` and `<url>` command slots go, since only the browser commands used them.
- 2a: no blepsis code. `browser-automation.md` tells an agent to open its own tab and close it with `close_tab`; headed `launch` and `quit` are the operator's. Nothing enforces closing (C).

Reason: the measurements, signposts 1a (fix where it is made, delete the guards) and 3a (the rule's reason no longer applies), and the operator's "use less code". It replaces the operator's 2026-11-08 "o1" (a visible window) and that chart's rejection of DataForSEO: o1's reason was that only a visible window showed the count, and the integration was added on 2026-11-14.

Rejected: 1b `business-info` (a real listing and a made-up name answer alike), 1c the visible window (on the operator's screen, shares one browser, #1020 saw the panel missing), the hidden own tab of browser-owner.md 1e (no count), an optional count (it breaks rating ties), Places API (a second vendor), 2b an owner record (guards a block no agent can reach).

This supersedes browser-owner.md `## Taken` items 3 and 4. Its item 1, `blepsis close_tab`, landed and stands.

Recorded only: `write-network-link-plan/subroutines/connectors/blepsis-verify.md` reuses a tab from `list_tabs` that may be another session's (B).

Standing dissent: none.

Drawing of 1a:

```
1a  city ──> one search ──> all businesses, stars, counts
```

Addition 2026-12-10 (A, not operator words), after the leaf reviews (slots/leaf-maps-review-B.md, -C.md): the worker reaches the Maps search through one script of its own skill, `scripts/maps-search.ts`, not through the integration command by hand. The script writes the questions, runs the command and prints each business in the form the observations file takes, so the model only decides which results are the providers. Reasons: the integration takes any path on the machine, which the worker's path rule forbids (B); a lookup that finds nothing exits 1 with no file the worker can find (B,C); the country, website, link and date each have one right answer that the worker would otherwise work out by hand (B,C). Signpost 1a, and the operator's rule that a script decides only what has one right answer.

Traps avoided: a wrong business with a similar name, by matching website or address; an old saved answer passing as new, by the dated folder and the answer's own date (criterion 2).

From issues/chart/blepsis-browser-owner/forks/signposts-2026-12-10.md `## Taken`, session direction:

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.

The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Standing design: /home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md. Here: which result is a provider is the model's choice, recorded by the observation it writes; the values have one right answer, so the script prints them. Criteria 2 and 3 are recorded runs, red on the base because the script does not exist. No paid call, no browser and no model session in this leaf.

## Leaf architecture

- Owned: `integrations/dataforseo/commands/maps.ts` (new), `index.ts`, `config.yaml`, `README.md`; in `.claude/skills/arch-discover-providers/`: `scripts/maps-search.ts` (new), `SKILL.md`, `kit/quickref.md`, `subroutines/discovery/search-providers.md`; `.claude/skills/_shared/subroutines/connectors/browser-automation.md`; the slot kinds in `.claude/hooks/pretool/pretool-bash-lease.ts`; the kept tests these changes turn false, in `integrations/tests/dataforseo.test.ts` and `.claude/hooks/tests/worker-command-scope.test.ts`.
- The `maps` command: the shape of `search-volume.ts`, `requireTaskLocation` included. Task fields: `keyword`, `location_name`, `location_code`, `language_code`, `language_name`, `depth`, `tag` (B).
- `maps-search.ts`, interface:
  - `--network-config <path> --output-dir <path>`: one question for each distinct `review_or_comparison` city, `<client.industry> in <target_city>, <region>`.
  - the same plus `--city <city> --name <business>`: the one question `<business>, <city>, <region>`.
  - the same plus `--city <city> --depth <n>`: that city's question with more results, for the top-up after `MISSING providers <city>`, which asks 100 for the same price. `depth` is 20 otherwise.
  - Both paths go through `path-args.ts` `resolveRepoPathArg`, as in the skill's other scripts.
  - `<region>` is the site's `region` when set, else `geography.region`. `location_name` is "United States", for a `geography.country` of `US`, `USA` or `United States`; `language_code` is `en`.
  - Questions and answers go to `<output-dir>/maps-answers/<UTC date>/`, which the script makes. It runs the integration command once per question, because two failures of the same kind in one run stop the rest. It runs it as a child process with a fixed `--max-cost 0.01`, one named constant beside the measured $0.002 (C).
  - Prints JSON: per question, the question, the city, the search link and the date, and per result the observation's own fields (`name`, `website`, `city`, `google_rating`, `google_review_count`, `google_business_profile`, each sourced value with `source_url` the profile link and `observed_at` the date part of the answer's `datetime`), plus the address for telling businesses apart.
  - Website is the result's `url`, never the bare `domain`, which the build refuses. One recorded result of 20 has neither: it prints null, and the worker finds the site by WebSearch or leaves the business out.
  - `rating` null prints rating null and count 0. A rating with no count is a failure.
  - The search link is `https://www.google.com/maps/search/?api=1&query=<the question, encoded>` (B).
  - `address_info.city` is null on a listing that hides its address. It prints null, as for the website (B).
  - Task status 40102 is "no result". A failed run prints no file name, so the script lists `manifest-*.json` in its folder before and after and reads the one new file (C). Not observed for this endpoint: a made-up name returned other businesses.
- An answer file: `tasks[0].result[0]` with `datetime` and `items[]`; an item's `title`, `url`, `address`, `address_info.city`, `rating.value`, `rating.votes_count`, `place_id`.
- The worker's steps in `search-providers.md`: run the script for the cities; choose the providers; ask by name for the client when no city result is it; find facts by WebSearch; write the observations. A `no_listing` record takes the printed search link and date as its `url` and `observed_at`. Exclusions, the client's fixed name and website, unique names and the top-up rule stay.
- `worker_contract`: the eight `blepsis` lines become one line for `maps-search.ts`. No other skill declares a `worker_contract`, so `<text>`, `<url>` and `urlSchemeOk` have no user left and go. The quoting rules stay, since every remaining entry ends in `<args>`.
- Kept as they are: `build-providers.ts`, every schema, `maps_read` and its halt codes, the code `PROVIDER_MAPS_READ_FAILED`.
- The key: SKILL.md's input rules say a network with a review site needs `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in the project's environment file. The integration names a missing one.
- `browser-automation.md`: the typical flow and the skill example both start with a headed launch and then pick a tab from `list_tabs`, which may be another session's. They become `open_tab`, work, `close_tab`. The `browser_already_running` row names `quit` as the operator's step.
- Recorded answers: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/direct/probe/deli/`, captured 2026-12-10 by the command in readiness.yaml. `maps-47e1ef0a14e7cf6f.json` is the city, `maps-823762a59a3b90d5.json` the client. The integration reuses an answer file named for its question and endpoint at no cost, so the recorded run puts them in the script's folder and makes no call. Their questions are exactly `{"keyword": "delicatessen in Ann Arbor, Michigan", "location_name": "United States", "language_code": "en", "depth": 20}` and the same with `"Zingerman's Delicatessen, Ann Arbor, Michigan"`.
- Open for the plan: which lexer cases in `worker-command-scope.test.ts` keep their meaning with a `bun` command in place of a `blepsis` one, and which only tested the removed slots.
- Not here: blepsis itself, `write-network-link-plan`'s tab reuse, the ranking rules, any client project's records.
