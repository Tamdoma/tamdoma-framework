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
- `buffalo/business/facts/market.yaml` names the regions in use for the Buffalo area, "Western New York" and "Buffalo Niagara" (sources: Wikipedia "Western New York", UB Regional Institute). Both cover all three offices. The picker ranks regions that cover every office by volume and breaks ties in record order. If no region covers every office, `market_regions` keeps all candidates in rank order.
- The SERP and Google Ads location lists, saved as in stage 1.

Recording: one real `arch-research-keywords` run per case, in `phrases/<case>/`:

- `answers/`: every `keyword-ideas-*.json`, `search-volume-*.json` and `manifest-*.json` the run saved, including the keyword-ideas and city-phrase `search-volume` answers, with no geo-area answers.
- `run/`: `plan.yaml`, `candidates.yaml`, `groups.yaml`, `phrases.yaml` and the execution log `log.md`. `phrases.yaml` is the `build-phrases.ts` output on the recorded plan, candidates, groups and answers, rebuilt with no paid call when the build rule changes. A rebuild that keeps every `head_term`, `pages[].queries` and `homepage.term` leaves stage 3 current.
- `session/`: dropped in the seo-planning-spine-trim (2026-12-04). Transcripts and hook capture files carried no provenance and no test read them; `reads/buffalo/session/captures/pretool-browser.json` stays because pretool-personal-browser.test.ts reads it.
- `meta.json`: capture command, source revision, UTC date, claude version, parent and child pins, model usage, total cost, wall time, and the DataForSEO cost and request count summed from the manifests.

Capture, from a clean committed worktree, one case per run:

```bash
bun --env-file=<framework>/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo|national|ecommerce [--evidence-root <dir>]
```

The driver archives HEAD into a consumer without this fixture tree or `ia-spine.test.ts`, stages the case business folder at `.spec/shared/business/`, saves the two lists through the real `locations` command over the committed raw answers, drafts the `keyword-research` handoff through the resolver, and runs one session. DataForSEO credentials come from the process environment only.

Restart boundary: files already in `phrases/<case>/answers/` are seeded into the run folder's `answers/` before the session, so DataForSEO reuses them at $0. A failed run saves its answers there too.

When only the plan or phrase output changes, regenerate `run/plan.yaml` and `run/phrases.yaml` with the keyword scripts if the recorded answers cover the tasks and the regenerated `candidates.yaml` matches the saved input to grouping. Keep the recorded `groups.yaml`. Re-record an affected case when the grouping input or instructions change, the skill's model pin changes, or the DataForSEO command contracts change. A change limited to the local route's `provider` rule in `group-terms.md` requires re-recording only Buffalo. The national and e-commerce runs have no `provider` map. Today's cut may be smaller than the saved candidates (volume ties are now broken by place in the answer): the replay asks that the saved terms cover today's cut instead of equalling it, and the saved candidates and groups stay the replay input to grouping, so a smaller cut alone regenerates nothing.

## Stage 3: reads

Inputs:

- The recorded `phrases/<case>/run/phrases.yaml` from stage 2. `buffalo` reads the Buffalo phrases (city reads at each office place). `national` and `ecommerce` read their own phrases (area reads with no place).
- The three case business folders above.
- The read keys in `arch-research-keywords/data/settings.yaml`: `read_services_per_office`, `google_load_pause_seconds` and `office_pause_seconds`. The reads' Google language is `language_code` in the case `phrases.yaml`.

Read scope: per office, one office home read, then up to 10 services (`read_services_per_office`) in `services` order. There are no town reads. Buffalo is 33 reads (66 Google loads, about 55 minutes). National is 5 reads and e-commerce 6. Buffalo reads one office per sitting, with a 4-minute office pause (`office_pause_seconds`) between offices and the load pause (`google_load_pause_seconds`) between loads.

Recording: one real `arch-extract-competition-data` run per case in the operator's Chrome through claude-in-chrome, in `reads/<case>/`:

- `run/`: `reads-plan.yaml`, `reads/` (one saved read per planned read, with the host, path and title of every result), `report.yaml`, the execution log `log.md`, and `stops/` (the cleared CAPTCHA stops) when the run was resumed.
- `session/`: only `captures/pretool-browser.json` remains, the first browser call made by `arch-competition-reader` in the first attempt, read by pretool-personal-browser.test.ts. Transcripts, handoff, claude result, draft report, operator values and `session.json` were dropped in the seo-planning-spine-trim (2026-12-04): unprovenanced and unread.
- `meta.json`: capture command, source revision, UTC date, claude version, blueprint, phase, skill, parent and child pins, session id, model usage, total cost, wall time, and `google_page_loads`, the count of `navigate` calls summed over every child transcript at capture time (transcripts dropped 2026-12-04). A resumed run adds `resumed_from` (the earlier session ids) and `attempts` (the earlier metas). Cost and wall time are the last session's.

Capture, from a clean committed worktree with the operator's Chrome open, one case per run, in this order: `national`, `ecommerce`, `buffalo`.

```bash
bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case national|ecommerce|buffalo [--resume <stopped-dir>] [--evidence-root <dir>]
```

The driver archives HEAD into a consumer without this fixture tree or `ia-spine.test.ts`, stages the case business folder at `.spec/shared/business/` and the case phrases at the keywords deliverable, drafts the `competition-research` handoff through the resolver, and runs one session with `--chrome` and a two-hour deadline. No credentials are needed. A failed run keeps its partial run folder under the evidence root and writes nothing into `reads/`.

Restart boundary: a case, and inside Buffalo, the read.

- National and e-commerce restart from empty.
- A run that ends at a CAPTCHA (`stop.yaml` left in the run folder) writes nothing into `reads/`. The driver keeps the whole recording at `<evidence-root>/<case>-stopped-<UTC stamp>/` (`run/` with `stop.yaml` and `pending/`, `session/`, `meta.json`), prints the resume command and exits 3.
- After the operator solves the CAPTCHA in Chrome, `--case buffalo --resume <stopped-dir>` seeds that run folder (except `log.md` and `report.yaml`) into a fresh consumer and runs the `targeted` route. It clears the stop, plans again and reads only the missing reads. Saved reads are kept. A second CAPTCHA keeps a new stopped folder the same way.

Re-record every case when any of these change: the `arch-extract-competition-data` SKILL.md or subroutines; the `arch-competition-reader` agent.md; the skill scripts; the keyword settings `read_services_per_office`, `google_load_pause_seconds` or `office_pause_seconds`; the case `phrases.yaml`; the `pretool-personal-browser` hook; the skill's model pin; claude-in-chrome; or Google's result page. The replay test fails on a stale reads plan or report.

## Stage 4: IA tree and plan

Inputs:

- The three case business folders from stage 1, the recorded `phrases/<case>/run/phrases.yaml` from stage 2 and the recorded `reads/<case>/run/` (`reads-plan.yaml`, `reads/`, `report.yaml`) from stage 3.
- `ia-hand/titles/`: hand-written title-suggestion inputs (`phrases.yaml`, `competition/`, `business/`), one office with due services for every suggestion outcome.
- The keyword settings `merge_bands` in `arch-research-keywords/data/settings.yaml`.

Recordings, each from one real session. Run files are byte for byte, except `run/page-plan.yaml`, which is the session's plan stamped by `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts`. Only `session/` files replace the consumer path with `<consumer>`. A change to the stamp alone needs no re-record: rerun the stamp on the three plans with `--phrases phrases/<case>/run/phrases.yaml` and `scripts/cut-scope.ts` for the three cases, then reapply the `wireframes/buffalo/inputs/` edits.

- `ia/<case>/` for `buffalo`, `national` and `ecommerce`: one `arch-create-ia` run on the blueprint route (`default`, `national-brand`, `ecommerce`).
  - `run/`: `ia.md` (the session's `[project].md` saved under a fixed name), `navigation.md`, `page-plan.yaml`, `competitors.yaml`, `suggestions.yaml` when written, and the execution log `log.md`.
  - `session/`: child transcript, Skill hook captures, handoff, claude result, resolver draft report, operator values and `session.json`.
  - `meta.json`: capture command, source revision, UTC date, claude version, blueprint, phase, skill, parent and child pins, session id, model usage, total cost, wall time, `launch_command`, and for the three cases `ia_file` (the original `[project].md` name) and `log_rel`.
- `ia/titles/`: one `arch-create-ia` run on `ia-hand/titles/` on the `default` route (a handoff cannot name a subroutine subset), with an objective naming `detection/competitors` then `mapping/title-suggestions`. `run/` keeps `competitors.yaml`, `suggestions.yaml` and `log.md`, plus `session/` and `meta.json`.
- `audit/accept/` and `audit/refuse/`: one `test-audit-deliverable` run (direct mode, route `default`) on the recorded Buffalo deliverable staged at the IA deliverable folder with its inputs. `refuse` stages it without `page-plan.yaml`. Each holds `report.md` (the QA report, frontmatter `verdict`), `session/` and `meta.json`.

The driver gives two operator values the resolver cannot fill: `output_path` (the IA folder) and, for a local case folder with no `business/info.md`, `business_info_path` (`facts/gbp-profiles.yaml`). The parent session runs `claude-opus-5-5` at effort `medium`. The child runs the skill's pin.

Capture, from a clean committed worktree, one paid session per run, no credentials:

```bash
bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts --case buffalo|national|ecommerce|titles [--evidence-root <dir>]
bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts --audit accept|refuse [--evidence-root <dir>]
```

The driver archives HEAD into a consumer without this fixture tree, the keyword-intent fixture or their tests, stages the inputs at their deliverable paths (business folder at `.spec/shared/business/`), drafts the handoff through the resolver, checks it with `validate-handoff.ts`, and runs one session. A failed run keeps its partial workspace under the evidence root and writes nothing here. The same driver records `fixtures/keyword-intent/` with `--keyword-intent` (see its README).

Restart boundary: a case. The three IA cases and titles are independent. The audit cases need the Buffalo case, because they stage `ia/buffalo/run/` under its recorded `ia_file` and `log_rel`.

Re-record when any of these change:

- `arch-create-ia` SKILL.md, subroutines, kit, libraries or scripts
- the keyword settings `merge_bands`
- the case business folder (or `ia-hand/titles/` for titles)
- the recorded phrases or reads
- the skill's model pin
- `test-audit-deliverable` (audit cases)

Exception: `ia/national/` stays as recorded on 2026-11-17. The `arch-create-ia` changes since then touch local-route rules, e-commerce product and category title tags, and script-stamped plan fields only, and market-region-pick changed the national `phrases.yaml` by shape only (`region: null` became `market_regions: []`).

## Stage 5: evidence

Inputs:

- The recorded `reads/<case>/run/` from stage 3 and `ia/<case>/run/competitors.yaml` and `page-plan.yaml` from stage 4, plus the stage 1 business folders.
- `evidence/<case>/scope.yaml`: the page plan cut by `scripts/cut-scope.ts`. Buffalo keeps every page holding a Buffalo-office read (home, office page, service hubs, city service pages), its geo pages (every entry whose `office` is the Buffalo office) and the read-less pages unread at the Buffalo place, 42 entries. National and e-commerce keep the pages of one read each (`united-states--payroll-services-for-small-business`, `united-states--sencha-green-tea`).
- `arch-create-wireframe/data/wireframe-defaults.json`.

Recordings in `evidence/<case>/`, one DataForSEO content-parsing batch per case under the wireframe-evidence grant:

- `parse-list.yaml` and `content-parsing-tasks.json` from `build-parse-list.ts`.
- `content-parsing-<id>.json` and `manifest-*.json` as the integration saved them, byte for byte. The national batch holds one page the vendor could not fetch (task 50402), digested as not usable.
- `digests.yaml` and `reads.yaml` from `build-digests.ts`, `counts.yaml` from `count-topics.ts`.
- `topic-map.yaml`: hand-written on the recorded heading ids, standing in for the page units' model mapping.
- `meta.json`: command, source revision, UTC time, requests, spend, manifests and check log.

Record, from a clean committed worktree, per case (credentials only inside the run process):

```bash
bun .claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts --case <case>
bun .claude/skills/arch-create-wireframe/scripts/build-parse-list.ts --plan <fixtures>/evidence/<case>/scope.yaml --competition <fixtures>/reads/<case>/run --marks <fixtures>/ia/<case>/run/competitors.yaml --deliverables <scratch> --project <case>
akrogon run-check --name rec-<case> -- bun --env-file=<framework repo .env> integrations/_runner.ts dataforseo content-parsing --input <scratch>/architecture/evidence/<case>/content-parsing-tasks.json --out <scratch>/architecture/evidence/<case> --max-cost 0.05
bun .claude/skills/arch-create-wireframe/scripts/build-digests.ts --deliverables <scratch> --project <case>
bun .claude/skills/arch-create-wireframe/scripts/count-topics.ts --deliverables <scratch> --project <case> --topics <fixtures>/evidence/<case>/topic-map.yaml --business <fixtures>/<case>/business --route local|national|ecommerce
```

Then copy `<scratch>/architecture/evidence/<case>/` into `evidence/<case>/` and write `meta.json`.

Restart boundary: a case; inside a case, a page. Rerunning the fetch with the same `--out` reuses every saved response at $0 and pays only the missing pages (it adds a manifest).

Re-record when a case's `parse-list.yaml` changes: the stage 3 reads, the stage 4 marks or page plan, the scope, or the parse caps. Rebuild `digests.yaml`, `reads.yaml` and `counts.yaml` (no paid call) when the digest or count rules, the other defaults, or a topic map change, and update the `thin_min_usable_page1` source when the Buffalo `reads.yaml` changes.

## Stage 6: wireframes

Inputs:

- The recorded `ia/<case>/run/` from stage 4 and `evidence/<case>/` from stage 5 (staged at the evidence deliverable so content-parsing reuses every saved response), the stage 3 reads and the stage 1 business folders.
- National and e-commerce use `evidence/<case>/scope.yaml` as the page plan. Buffalo uses `wireframes/buffalo/inputs/`: `scope.yaml` (the evidence scope with the office page locks set to one offered and one not-offered key), `scope-first.yaml` (the same without the cockroach hub and city pages) and `gbp-profiles.yaml` (the `buffalo-ny` secondary categories set to those two keys).

Recordings in `wireframes/<case>/`, one model run per case under the wireframe-skill-revamp grant:

- `run/deliverables/architecture/evidence/<case>/`: `route-facts.yaml`, `units/`, `cards/`, `topic-map.yaml`, `counts.yaml`. `run/deliverables/architecture/wireframes/<case>/`: `_section-source-map/` (the finalize model's sidecars) and `wireframes/` (stem lists and briefs from `assemble-wireframes.ts`).
- `meta.json` (steps with exit and stdout, command, source revision, UTC time), `log.md` and `session/` (each session's handoff, transcript and hook captures).
- Buffalo also: `first/` (the deliverables when the first finalize closed) and the round-2 steps `build-parse-list`, `content-parsing`, `build-digests`, `check-evidence`, `plan-units`, `reconcile-add`, `batch-rewrite`, `sync-units`, `finalize-rerun`.

Record, from a clean committed worktree, per case:

```bash
akrogon run-check --name wf-rec-<case> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --case <case> --evidence-root <scratch dir>
```

The driver seeds a consumer from committed HEAD, runs the three phases with dummy DataForSEO credentials (a page with no saved response fails instead of spending), advances on exit codes, files and phase state only, and keeps a failed case's partial workspace under `--evidence-root`.

Restart boundary: a case. Re-record a case when its model-facing inputs change: the `arch-create-wireframe` or `arch-template-build-batch` prose, the stage 4 IA or stage 5 evidence of that case, the Buffalo inputs, or a script whose output a session reads (`plan-units.ts`, `check-prep.ts`, `pool-cards.ts`, `count-topics.ts`, `borrow-candidates.ts`). A change to `assemble-wireframes.ts` or the gate alone needs no re-record: the replay reruns them on the recorded cards and sidecars.

`plan-units-before/<label>/` holds the `plan-units.ts` stdout, `manifest.yaml` and `_batch-assignments.yaml` written at framework 682e96b9e on the geo-free replay scopes (`national` and `ecommerce` on `evidence/<case>/scope.yaml`), with the run root written as `<root>`. Their `route-facts.yaml` and `units/` at that revision are the recorded ones byte for byte. The test holds later `plan-units.ts` output byte-equal to both. These files are never re-recorded. (The `buffalo` and `buffalo-first` rows went with the `borrows` mechanism under geo-pages-own-stem: Buffalo geo pages are now `service-area` with `facts_only` `no_read` evidence.)

## Stage 7: SEO planning

Inputs, the same ones `replayOf(case).set` replays stage 6 with:

- The page plan the wireframes were built from: Buffalo `wireframes/buffalo/inputs/scope.yaml`, national and e-commerce `evidence/<case>/scope.yaml`.
- The recorded wireframes `wireframes/<case>/run/deliverables/architecture/wireframes/<case>/` from stage 6.
- The business folder: Buffalo `buffalo/business` with `wireframes/buffalo/inputs/gbp-profiles.yaml` over `facts/gbp-profiles.yaml` and `buffalo/office-coordinates.yaml` as `facts/office-coordinates.yaml` (stage 6 never reads it), `<case>/business` for the others.

Recordings in `seo-planning/<case>/`, one `test-audit-technical-seo` run of the `seo-planning` phase per case on route `planning-local` (Buffalo), `planning-national` or `planning-ecommerce`:

- `handoff.json` (the resolved handoff with `page_plan_path`, `wireframes_path` and `business_data_path`), `session.json`, `transcript-child.jsonl`.
- `output/`: `meta-mapping.md`, `schema-recommendations.md` and the execution log `log.md`, byte for byte.
- `meta.json`: case, steps with exit and stdout (`check-seo-plan`), capture command, source revision, UTC time, claude version, blueprint, phase, route, parent and child pins, cost, wall time and sessions.

Record, from a clean committed worktree, per case:

```bash
akrogon run-check --name seo-rec-<case> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case <case>
```

The driver seeds a consumer from committed HEAD without the ia-spine and schema-spine fixtures or their tests, stages the inputs at their deliverable paths (business folder at `.spec/shared/business/`), drafts the handoff through the resolver, and runs one session. The driver gives the operator values the resolver does not fill: `scope: planning` and, for Buffalo, `business_schema_type`. After the session it runs `check-seo-plan.ts` on the output as the recorded step `check-seo-plan`, and a nonzero exit fails the case. A failed case keeps its partial workspace under the evidence root and writes nothing here.

Stage 7 replays the recorded output with `check-seo-plan.ts` on `replayOf(case).set` (page plan, replayed wireframes, business folder) and plants defects into copies of it.

Restart boundary: a case. Re-record a case when any of these change:

- the `test-audit-technical-seo` planning subroutines, kit templates or SKILL.md planning text
- the case page plan
- the case recorded wireframes
- the case business folder, or for Buffalo `buffalo/office-coordinates.yaml`

## Stage 9: joined run

No recordings of its own. The `joined run (serp-wireframe-e2e)` cases rerun the $0 scripts on copies built from the stage 6 to 8 inputs and recordings:

- `[e2e-c2]`: Buffalo from `wireframes/buffalo/first/` on `inputs/scope-first.yaml`, written and seeded complete, then the cockroach pages added back as a plan edit. It runs `build-parse-list.ts` and `build-digests.ts` on the saved parses, `plan-units.ts`, `batch-lane.ts reconcile --add` on the wireframing and write-content inventories, assembly from the recorded round-2 cards and sidecars, and the carry in rewrite mode.
- `[e2e-c3]`: Buffalo in the old wireframe format (no homepage wireframe, no `wireframes/briefs/`, old-tier sidecars, specs with no carried briefs, outcomes complete), with the stage 6 recorded output laid over it.
- `[e2e-c4]`: a hand split-stem set through assembly and the carry.

The lanes `batch-lane.ts` reconciles live in a scratch repo (`harness/scratch-repo.ts`), since it takes only paths under its repo root. Rerun after a change to any script above, `unit-outcomes.ts`, the shared wireframe reader, or a re-record of stage 6 or stage 7 Buffalo.
