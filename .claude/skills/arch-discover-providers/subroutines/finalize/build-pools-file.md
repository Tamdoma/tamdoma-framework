# Build Pools File

## Purpose

Preflight the frozen pool and citation files with `build-pools.ts --check` before any search session, then, after the session writes `pool-observations.json`, build `pools/` plus `citations.json`. The script owns every check and halt code; this subroutine surfaces halts verbatim and never patches observations or frozen files.

## Procedure

The page source is the caller's (replan-fit-selection): plan research passes `--pages plan` on the bound commands below — preview, freeze and check then bind the pages network-plan will emit, with its final titles. Recorded-network maintenance omits the flag and binds the recorded sitemaps; `--capture` takes no source.

1. Preflight, before any WebSearch session writes pool or citation data. Run from the skill directory:

```bash
bun scripts/build-pools.ts --check \
  --network-config <network_config_path> \
  --output-dir <output_path>
```

Obey the exit codes:

For a requested recorded-network citation refresh, exit 0 or 4 continues to `discovery/search-pools-citations` without requiring EMPTY. Then run the citation append below, `finalize/dilutor-fit`, `finalize/topic-facts`, and rerun the named swap or rebalance remedy. Run no provider steps. The exit-0 completion and exit-4 evidence-only resume below apply when no citation refresh was requested; exit 1 still halts verbatim.

- Exit 0, stdout `OK <n> files pass`: every expected frozen file exists and validates, and the shared page draw preview plus the `dilutor-eligibility.json` gate passed, so `network-plan` accepts these pools on the same inputs. Run no session and write nothing; complete with every `00-network` byte unchanged.
- Exit 1, stderr `HALT: <CODE>: <detail>`: partial or invalid frozen state, or a draw and fit gate that could not pass. `FROZEN_POOLS_INVALID` names the file plus the failed rule (missing file, parse failure, schema, vocabulary, uniqueness, size below need, or source rule); `POOL_SMELL_FAILED` names a frozen file whose copy violates a smell rule, with detail `<pools-relative path>: <field>: <rule>` (for example `pools/slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-5-...`); `POOLS_SCHEMA_INVALID` reports a config failure; `POOL_DRAWS_UNCERTIFIED` names a missing peer input the draw needs; `POOL_DRAWS_FAILED` reports one line per site as `<site_id>: <CODE> <detail> [page_kind <kind>] [need <n>] [have <n>]` (every pool-size and group-capacity code names the page kind, the need and the count on hand), with `<site_id>: blocked` for later dependent sites and `<site_id>: independent: ...` for sites the failure does not reach; `POOL_FIT_SHORTAGE` reports `<site_id>/<slug>: subject <subject> need <count> candidates <n>`, one line per short page. Surface the stderr line verbatim, halt, and write nothing. On a recorded network the check validates `citations.json` only — plus the `dilutor-eligibility.json` and `topic-facts.json` verdicts and the fit shortage gate — and never checks `pools/` sizes or redraws. The remedy is fixing the named pools or the eligibility judgment and rerunning, never a hand edit; for `POOL_SMELL_FAILED` cleaner sourced entries in the observations followed by a rebuild of the frozen files. Frozen pools are never regenerated from a new draw because that would move planned slugs.
- Exit 3, stdout `EMPTY`: no file under `<output_path>/pools/` and no `<output_path>/citations.json`. Continue to the search session, then run the build below.
- Exit 4, stdout `MISSING about-titles.json <site>` or `INVALID about-titles.json <detail>` for the title verdict, `MISSING dilutor-eligibility.json`, `STALE <config|citations|pages>` or `INVALID <detail>` for the eligibility verdict, `MISSING topic-facts.json`, `STALE <config|pages|citations|captures>` or `INVALID <detail>` for the facts verdict, or `MISSING topic-ownership.json`, `STALE topic-ownership.json <axis>` or `INVALID topic-ownership.json <detail>` for the ownership verdict: the frozen pools are valid; the named evidence is absent, bound to inputs that have since moved, or invalid. The title verdict reports before the eligibility, facts and ownership verdicts and resumes at `discovery/about-titles`; after it, rerun this preflight and obey it. An eligibility verdict resumes at `finalize/dilutor-fit`, a facts verdict at `finalize/topic-facts`, and an ownership verdict at `discovery/topic-ownership`, each run to completion. This is never a halt and never a rebuild of the pools, and pools present with either artifact absent never pass as fitted.

2. Build, after `<output_path>/pool-observations.json` exists. On a not-live network before the plan is recorded, the build passes `--ownership <output_path>/topic-ownership-judgments.json`, written by `discovery/topic-ownership`; a not-live `network-plan` refuses without the frozen `pools/topic-ownership.json`. The plain build without `--ownership` is the stock freeze: it skips the draw gate and prints `ownership binding: <JSON>`, the binding the judgments carry. The owned build's draw gate needs the frozen `pools/about-titles.json` for every site that draws fresh; without it the build halts `ABOUT_TITLES_MISSING`. Run from the skill directory:

```bash
bun scripts/build-pools.ts \
  --network-config <network_config_path> \
  --observations <output_path>/pool-observations.json \
  --output-dir <output_path> \
  [--ownership <ownership_path>] [--pages plan]
```

`--ownership` takes a topic ownership record (schema `.claude/workspaces/seo/satellite-network/schemas/topic-ownership.schema.json`): one row per config site, `{site_id, record_ids, qa_topics, qa_question_slugs}`, bound to the config hash and the sha256 of `pools/page-records.json`, `pools/qa-topics.json` and `pools/qa-questions.json` as a build of the same observations without `--ownership` freezes them. The build binds it after its pool checks and before any write, runs the draw gate with each site drawing its topic hubs, articles, top-N lists, comparisons, QA topics and QA questions only from its own row, and writes it normalized (config site order, pool id order) to `<output_path>/pools/topic-ownership.json`. Without `--ownership` the build is the stock freeze described above. It is refused with `--check` (exit 2) and on a recorded network except on the planned-network route below.

Title freeze, run by `discovery/about-titles`. It is its own mode and cannot be combined with `--check`, `--observations` or `--ownership` (exit 2):

```bash
bun scripts/build-pools.ts \
  --about-titles <output_path>/about-titles-research.json \
  --network-config <network_config_path> \
  --output-dir <output_path>
```

It runs no preview and no draw gate, and it works on not-recorded, planned and recorded live networks. Every frozen title carries over byte-identical: a research entry for a frozen site prints `keep about-titles.json <site>` and is ignored, a new entry prints `append about-titles.json <site>`. It writes `<output_path>/pools/about-titles.json` and prints `wrote <path>`.

3. Exit code 0 means the script validated the observations against `schemas/pool-observations.schema.json`, built every needed pool file, ran all checks plus the smell gate before any write, and wrote `<output_path>/pools/` plus `<output_path>/citations.json`, printing `wrote <path>` per file. On a recorded network the build instead appends new probed citation observations to `citations.json`, deduped case-insensitively, and writes nothing else, except on the planned-network route below.

   Planned network (plan recorded, not live: no deployed site and no `<site>/09-deploy/deploy_pending.json`), with `--pages plan`: the build adds topical stock. It reads `page_records`, `qa_topics` and `qa_questions` from the observations and ignores the other pool arrays, whose files stay byte-identical. An entry whose id the frozen stock already holds (record slug or `record_id`, QA topic value, question slug, case-insensitive) is kept as frozen and its new value ignored. The rest append in source order after the frozen entries and get the fresh-build checks. The build prints `append <file> <id>` or `keep <file> <id>` per entry. Without `--ownership` it writes nothing and prints `ownership binding: <JSON>` for the candidate stock. With `--ownership` it binds the judgments to the candidate stock, runs the draw gate over it, and only when every site's prospective draw fills writes the changed stock files, new citations and `pools/topic-ownership.json`. A failing draw halts `POOL_DRAWS_FAILED` with nothing written. Observations with no citations leave `citations.json` unread. A live network, or a run without `--pages plan`, keeps the citations-only append.
4. Exit code 1 is a halt: stderr carries `HALT: <CODE>: <detail>` with `CODE` one of `POOLS_SCHEMA_INVALID`, `POOLS_SOURCE_REJECTED`, `POOL_COUNT_INSUFFICIENT`, `POOL_SMELL_FAILED`, the draw gate's `POOL_DRAWS_FAILED`, or an ownership refusal: `TOPIC_OWNERSHIP_MISSING` (no file), `TOPIC_OWNERSHIP_UNREADABLE` (not JSON), `TOPIC_OWNERSHIP_STALE` (the binding names other config or stock; the field names the axis), `TOPIC_OWNERSHIP_INVALID` (schema, a site not in the config, a config site without a row, a repeated row, an id not in the stock, an id owned twice, two QA topics with one slug, or ownership on a recorded network; detail names the site and the id), or a title refusal: `ABOUT_TITLES_INVALID` (schema, a key not in the config, or an empty, formula or duplicate title; detail names the site and the holder) or `ABOUT_TITLES_SCOPE_UNCERTIFIED` (the fresh sites cannot be computed; detail names the missing inputs). `POOLS_SOURCE_REJECTED` is one or more citations rejected by probe: detail is `url -> reason` per URL with reason `http-status-<code>`, `bot-check:<token>`, `error-page:<token>`, or `empty-title`; the remedy is dropping or replacing the named candidates in the observations, never an edit to `citations.json`. For `pools/page-records.json` these carry record-specific details: `POOLS_SCHEMA_INVALID` names the bad value, the duplicated slug or title, the child slug and group of a dangling group (an `article` group matching no `topic_hub` group or a `comparison` group matching no `topn_list` group, exact string equality), or a group below minimum with group, have, and need (at least 3 `article` records per `topic_hub` group, at least 2 `comparison` records per `topn_list` group); `POOL_COUNT_INSUFFICIENT` reports `page-records.json: have <n> need <sum>` where the need is summed across all sites sharing the file; `POOL_SMELL_FAILED` applies to record titles and slugs with the same `<pools-relative path>: <field>: <rule>` detail. Elsewhere `POOLS_SCHEMA_INVALID` covers observations or pool-file shape, vocabulary, uniqueness, empty-file, or source failures, including a citation missing `probe`; `POOL_COUNT_INSUFFICIENT` reports `<label>: have <n> need <m>` where the label names the pool (for example `slug pool <page_kind>/<route_key>`), and `POOL_SMELL_FAILED` reports `<pools-relative path>: <field>: <rule>` (for example `pools/slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-5-...`) when an assembled pool file violates a smell rule. A halt runs before any write, so nothing is written. Surface the halt verbatim. The remedy for `POOL_COUNT_INSUFFICIENT` is additional sourced entries covering the named key in `pool-observations.json`, and for `POOL_SMELL_FAILED` it is cleaner sourced entries in that file; either is followed by a build rerun. Never hand-edit observations counts or frozen files and never retry unchanged.
5. Exit code 2 is a CLI usage error: surface the usage line plus error verbatim and stop.
6. On success, confirm `<output_path>/pools/` and `<output_path>/citations.json` exist and parse as JSON.

## Output

Return the preflight verdict plus, after a build, the script's `wrote` lines, or the verbatim halt output.
