# Design: page-speed-collect

## Binding decisions, verbatim

### Page speed source (issues/chart/seo-crawl-evidence/forks/page-speed-source.md)
Operator 2026-10-13: "4 - we need to get the page speed insights api or something to run lighthouse automatically. We can't do it page by page." After clarifying that 4a is fully automatic, operator: "4a". 4a: a direct, resumable step after the crawl calls the PageSpeed Insights API for every eligible HTML URL of the bound run, mobile and desktop. Field data comes from the CrUX API under its own contract. Each URL gets a named status, never a blank or zero. The audit holds on a missing or invalid key, a disabled API, every call failing the same way, or a writer and reader mismatch. One key restricted to both APIs is held in the local env holder, never on the VPS, and stripped from logs and recordings. Human-only prerequisite: the operator creates the Google Cloud project, enables both APIs and creates the key (owner operator, done 2026-10-13).
Foreclosed: Screaming Frog's `--use-pagespeed` with `PSI.secretkey` on the VPS, and PSI's own field data.

### Speed quota (forks/speed-quota.md)
Operator 2026-10-13: "5 - what are the daily limits?", then after the limits were shown: "5a". 5a: when quota runs out, the audit completes with each unmeasured URL marked `quota_exhausted` and resumable, and the report shows measured and expected counts per strategy. A later resume calls only the unfinished URLs of the same run and never repeats finished ones. The full-coverage claim is withheld until every slot is measured.
Foreclosed: holding audit completion until resume.

### Field origin (forks/field-origin.md)
Operator 2026-10-13: "6a". 6a: when CrUX has no URL record, the page keeps `no_data` and the report also shows the origin's field data once per run, labelled site-wide and never presented as that page's measurement, with its collection period. When the origin also has no record, the report states that.
Foreclosed: per-page `no_data` only.

### Run binding 3a (consumed, owned by crawl-run-binding)
The step reads only the named run's folder, never "latest".

### Excluded here
- Speed ranking 7a: owned by page-speed-ranking. Triage rows stay as today (`spider-findings-triage.md:122`, `:178`).
- Schema capture 1a, schema values 2a.

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here:
- The key lives in framework `.env` as `PAGESPEED_API_KEY`. No hardcoded secrets. Agents may read it in-process and must never print it.
- Status logic, resume and holds are proved by tests with a fake fetch. Real recorded answers come first: the leaf records the criterion 10 calls itself (read-only, cheap) and replays them. Unobserved shapes are hand-written from Google's published error format, marked as hand-written in the test name and the report. (A,B,C)
- This leaf adds an outside call, so it runs one real collect and records it. Recordings are never hand-patched, and the key is stripped before writing.
- Writer and reader share one schema: the `pagespeed.json` schema and type are exported from the integration. Every Google answer is parsed once at the boundary with a schema. The ingest replay (criterion 8) is the acceptance proof; a field-name check is only a boundary check. (A,B)

## Leaf architecture

### Owned surfaces
- New integration `integrations/pagespeed/`: `index.ts` (module like `integrations/seo-spider/index.ts`, `writeCommands: []` because collect only reads from Google and writes local files, like `pull`), `commands/collect.ts`, `shared.ts`, `config.yaml`, `README.md`. (A,C)
- `config.yaml`, as config loading requires (`integrations/_internal/config.ts:38-47`): (A,C)
  ```yaml
  integration: pagespeed
  status: active
  profiles:
    local:
      credentials:
        api_key_env: PAGESPEED_API_KEY
      env_file: .env
  commands:
    - collect
  ```
- The run folder comes from `getSeoSiteArtifactRoot` imported from `integrations/seo-spider/shared.ts:379`, never a copy. (A,C)
- `integrations/tests/pagespeed.test.ts` and recordings under `integrations/tests/fixtures/pagespeed/`.
- `spider-findings-ingest.md`: one row in the Run Artifacts table, the old `pagespeed_all` row (`:117`) removed, the conditional rule (`:142`) pointed at the new row. (A,B,C)
- `whole-skill-crawl.md`: a step after C2 running collect with the run id from the pull's manifest.

### Interfaces
- Command: `bun run integration pagespeed collect --site <site-slug> --run <run-id>`. The run folder is `<seo site artifact root>/crawls/<run-id>/`. A missing folder or missing `raw/internal_all.csv` throws naming the path.
- Eligible URL: a row of `raw/internal_all.csv` with `Content Type` starting `text/html` and `Status Code` 200.
- PSI: `GET https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=<url>&strategy=<mobile|desktop>&category=performance&key=<key>`. Keep `lighthouseResult.categories.performance.score`, the audits `largest-contentful-paint`, `cumulative-layout-shift`, `total-blocking-time`, `first-contentful-paint`, `speed-index` (numericValue and unit), `lighthouseVersion`, `fetchTime`, `runWarnings`, and the 5 opportunity audits with the largest `metricSavings.LCP`, sorted descending, with their ids and savings. (A,C) A 200 with `runWarnings` stays `measured` with the warnings kept (recorded: a 404 page gives 200, a score and a warning). A 400 whose `errors[].domain` is `lighthouse` is `page_error` with the message kept (recorded: `FAILED_DOCUMENT_REQUEST`). (A,B,C)
- CrUX: `POST https://chromeuxreport.googleapis.com/v1/records:queryRecord?key=<key>` with `{"url": ..., "formFactor": "PHONE" | "DESKTOP"}` per URL, and `{"origin": ...}` per form factor once per run for each distinct origin among the eligible URLs (normally one, the origin of the manifest `site`). (A,C) 404 `NOT_FOUND` is `no_data`. Metric keys are `largest_contentful_paint`, `interaction_to_next_paint`, `cumulative_layout_shift`. CLS p75 arrives as a string and is parsed to a number at the boundary. Keep p75, the good, needs-improvement and poor histogram shares, and `collectionPeriod`. (A,B,C)
- Holds: criterion 4. `API_KEY_INVALID` is recorded (400 `INVALID_ARGUMENT`, `details[].reason`). `SERVICE_DISABLED` and `PERMISSION_DENIED` are read from `details[].reason` and `status` by Google's published format, not observed. (A,B,C)
- Pace: PSI at most 4 calls in flight. CrUX one call at a time, at most 2 per second. Known limits: CrUX 150 queries per minute per project (Google docs). PSI 400 per 100 s and about 25,000 per day per a third party, console unread, so they are not relied on. (A,B,C)
- Retries per call: network errors, 5xx and 429 retry 3 times, waiting 10 s, 30 s, then 60 s, with a warning each time. After that, 429 marks that API's unfinished slots `quota_exhausted` (criterion 3), and others become `api_error` with status, body and the request URL, key removed. (A,B,C)
- `pagespeed.json` (A,B,C):
  ```json
  {"run_id": "...", "site": "...", "collected": [{"started": "...", "ended": "..."}],
   "counts": {"lab": {"mobile": {"expected": 0, "measured": 0}, "desktop": {}},
              "field": {"PHONE": {"expected": 0, "measured": 0, "no_data": 0}, "DESKTOP": {}},
              "origin_field": {"PHONE": {"expected": 0, "measured": 0, "no_data": 0}, "DESKTOP": {}}},
   "processed": false, "full_lab_coverage": false,
   "urls": [{"url": "...",
             "lab": {"mobile": {"status": "measured", "score": 0.59, "metrics": {}, "run_warnings": [], "lighthouse_version": "13.5.0"}, "desktop": {}},
             "field": {"PHONE": {"status": "no_data"}, "DESKTOP": {}}}],
   "origin_field": {"https://example.com": {"PHONE": {"status": "measured", "metrics": {}, "collection_period": {}}, "DESKTOP": {}}}}
  ```
  Written atomically (temp file, then rename) after each slot, so an interrupted run resumes from the file. `processed` and `full_lab_coverage` follow the status table in the brief.
- Logging: structured fields, URL and status only. Error text passes through one redaction function that removes the key value and the `key=` query parameter.

### Live run
- Identity: `PAGESPEED_API_KEY` from framework `.env`, restricted to PSI and CrUX (proved 2026-10-13, page-speed-source fork).
- Calls are read-only. About 26 eligible URLs: 52 PSI calls, up to 52 CrUX URL calls and 2 origin calls, at most 106 logical requests per run for one origin, about 6 min at the stated pace. With retries, at most 4 HTTP attempts each, 424 worst case. (A,B)
- Needs one fresh pull. Shared VPS rule as crawl-run-binding: take the chart's crawl lock (crawl-run-binding design, Live run) for each crawl. (A,B,C)

### Exclusions
- No severity or priority changes (page-speed-ranking).
- No Screaming Frog PSI settings and no key on the VPS.
