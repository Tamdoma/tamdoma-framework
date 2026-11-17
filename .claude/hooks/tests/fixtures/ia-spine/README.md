# ia-spine fixtures

Inputs for `.claude/hooks/tests/ia-spine.test.ts`. Stages are listed in `stages.json`; each ia-revamp leaf adds its stage.

## Stage 1: records

- `buffalo/` holds only public facts about Buffalo Exterminators: the twelve service names (`business/services/`), the three office towns with their public address, phone and location page (`business/locations/<office>/info.md`), the record step input `offices.yaml`, and the hand-written operator confirmation `confirmation.yaml`. Buffalo and Sanborn share phone 716-800-2847, so the build stops without that confirmation.
- `buffalo/business/facts/gbp-profiles.yaml` is the record the build writes from those inputs. Later stages read it.
- The three `business-info` answers are `integrations/tests/fixtures/dataforseo/business-info-buffalo-exterminators-<office>.json`, captured 2026-11-15 with `integrations/dataforseo` `business-info` (Buffalo office keyword "Buffalo Exterminators", the other two "Buffalo Exterminators <town>", each at its town's location name, language `en`). The Sanborn listing hides its address and carries the secondary category "Service establishment".
- `recordings/locations-ads-us.json` is the `GET keywords_data/google_ads/locations/us` answer captured 2026-11-15 (62,775 rows, free), trimmed to the Country row, every State row and every `...,New York,United States` row. The SERP list is the committed full `integrations/tests/fixtures/dataforseo/locations-us.json`. 97 SERP names are absent from the full Ads list (for example `Acadiana,Louisiana,United States`); no Ads name is absent from the SERP list.
- `national/` and `ecommerce/` are synthetic business folders. Every record says so. The national business serves New York, New Jersey and Pennsylvania; the e-commerce shop ships to the United States only.
- `buffalo/trust-confirmation.yaml` is the hand-written trust confirmation: each claim found on the old buffaloexterminators.com pages (public) with where it was found, marked `confirmed: true` or `false`. `buffalo/business/facts/trust.yaml` is the record `build-trust-facts.ts` writes from it, holding only the confirmed claims.
- `national/business/facts/trust.yaml` and `ecommerce/business/facts/trust.yaml` are synthetic trust records, each with a disclosure and its page types.

## Stage 2: phrases

Inputs:

- The three case business folders above: `buffalo/business/` (local route), `national/business/` (national route) and `ecommerce/business/` (e-commerce route).
- `buffalo/business/locations/<office>/geo-areas.md` lists the geo areas each Buffalo office serves, taken from the archived bed bug page (https://web.archive.org/web/20260409193215/https://buffaloexterminators.com/services/bed-bug-exterminator/, public). Geo areas replace towns: each `geo-areas.md` row becomes a `geo_areas` row with no lookup, and "North Buffalo (Buffalo)" is a plain row.
- `buffalo/business/facts/market.yaml` names the region names in use for the Buffalo area, "Western New York" and "Buffalo Niagara" (sources: Wikipedia "Western New York", UB Regional Institute). "Buffalo Niagara" holds an office city, so the plan refuses it.
- The SERP and Google Ads location lists, saved as in stage 1.

Recording: one real `arch-research-keywords` run per case, in `phrases/<case>/`:

- `answers/`: every `keyword-ideas-*.json`, `search-volume-*.json` and `manifest-*.json` the run saved, including the keyword-ideas and city-phrase `search-volume` answers, with no geo-area answers.
- `run/`: `plan.yaml`, `candidates.yaml`, `groups.yaml`, `phrases.yaml` and the execution log `log.md`.
- `session/`: the child transcript, hook captures, handoff, claude result, resolver draft report and operator values, with the consumer path replaced by `<consumer>`.
- `meta.json`: capture command, source revision, UTC date, claude version, parent and child pins, model usage, total cost, wall time, and the DataForSEO cost and request count summed from the manifests.

Capture, from a clean committed worktree, one case per run:

```bash
bun --env-file=<framework>/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo|national|ecommerce [--evidence-root <dir>]
```

The driver archives HEAD into a consumer without this fixture tree or `ia-spine.test.ts`, stages the case business folder at `.spec/shared/business/`, saves the two lists through the real `locations` command over the committed raw answers, drafts the `keyword-research` handoff through the resolver, and runs one session. DataForSEO credentials come from the process environment only.

Restart boundary: files already in `phrases/<case>/answers/` are seeded into the run folder's `answers/` before the session, so DataForSEO reuses them at $0. A failed run saves its answers there too.

Re-record a case when any of these change: the `arch-research-keywords` SKILL.md, subroutines or `data/settings.yaml`; `plan-keywords.ts` or `cut-ideas.ts`; the case business folder; the saved location lists; the skill's model pin; or the DataForSEO `keyword-ideas`, `search-volume` or `locations` command contracts. The replay test fails on a stale plan or candidate list. One exception: a change limited to the local route's `provider` rule in `group-terms.md` re-records only the Buffalo case, because the national and e-commerce runs write no `provider` map and their plans and candidate lists, which the replay checks, do not change.

## Stage 3: reads

Inputs:

- The recorded `phrases/<case>/run/phrases.yaml` from stage 2. `buffalo` reads the Buffalo phrases (city reads at each office place). `national` and `ecommerce` read their own phrases (area reads with no place).
- The three case business folders above.
- The read keys in `arch-research-keywords/data/settings.yaml`: `read_services_per_office`, `google_load_pause_seconds`, `office_pause_seconds` and `language_code`.

Read scope: per office, one office home read, then up to 10 services (`read_services_per_office`) in `services` order. There are no town reads. Buffalo is 33 reads (66 Google loads, about 55 minutes). National is 5 reads and e-commerce 6. Buffalo reads one office per sitting, with a 4-minute office pause (`office_pause_seconds`) between offices and the load pause (`google_load_pause_seconds`) between loads.

Recording: one real `arch-extract-competition-data` run per case in the operator's Chrome through claude-in-chrome, in `reads/<case>/`:

- `run/`: `reads-plan.yaml`, `reads/` (one saved read per planned read, with the host, path and title of every result), `report.yaml`, the execution log `log.md`, and `stops/` (the cleared CAPTCHA stops) when the run was resumed.
- `session/`: the child transcript `transcript-child.jsonl` (a resumed run adds `transcript-child-2.jsonl`, then `-3`, ...), the Skill hook captures, handoff, claude result, resolver draft report, operator values and `session.json` of the last attempt, plus `captures/pretool-browser.json`, the first browser call made by `arch-competition-reader` in the first attempt. The consumer path is replaced by `<consumer>`.
- `meta.json`: capture command, source revision, UTC date, claude version, blueprint, phase, skill, parent and child pins, session id, model usage, total cost, wall time, and `google_page_loads`, the count of `navigate` calls summed over every child transcript. A resumed run adds `resumed_from` (the earlier session ids) and `attempts` (the earlier metas). Cost and wall time are the last session's.

Capture, from a clean committed worktree with the operator's Chrome open, one case per run, in this order: `national`, `ecommerce`, `buffalo`.

```bash
bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case national|ecommerce|buffalo [--resume <stopped-dir>] [--evidence-root <dir>]
```

The driver archives HEAD into a consumer without this fixture tree or `ia-spine.test.ts`, stages the case business folder at `.spec/shared/business/` and the case phrases at the keywords deliverable, drafts the `competition-research` handoff through the resolver, and runs one session with `--chrome` and a two-hour deadline. No credentials are needed. A failed run keeps its partial run folder under the evidence root and writes nothing into `reads/`.

Restart boundary: a case, and inside Buffalo, the read.

- National and e-commerce restart from empty.
- A run that ends at a CAPTCHA (`stop.yaml` left in the run folder) writes nothing into `reads/`. The driver keeps the whole recording at `<evidence-root>/<case>-stopped-<UTC stamp>/` (`run/` with `stop.yaml` and `pending/`, `session/`, `meta.json`), prints the resume command and exits 3.
- After the operator solves the CAPTCHA in Chrome, `--case buffalo --resume <stopped-dir>` seeds that run folder (except `log.md` and `report.yaml`) into a fresh consumer and runs the `targeted` route. It clears the stop, plans again and reads only the missing reads. Saved reads are kept. A second CAPTCHA keeps a new stopped folder the same way.

Re-record every case when any of these change: the `arch-extract-competition-data` SKILL.md or subroutines; the `arch-competition-reader` agent.md; the skill scripts; the keyword settings `read_services_per_office`, `google_load_pause_seconds`, `office_pause_seconds` or `language_code`; the case `phrases.yaml`; the `pretool-personal-browser` hook; the skill's model pin; claude-in-chrome; or Google's result page. The replay test fails on a stale reads plan or report.
