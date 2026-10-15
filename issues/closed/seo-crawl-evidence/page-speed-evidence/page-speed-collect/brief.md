# Brief: page-speed-collect

## What
A direct, resumable step after the crawl calls the PageSpeed Insights API, mobile and desktop, for every eligible HTML URL of a bound run, and the Chrome UX Report API for field data. It writes one result file at the run folder root with a named status for every slot, never a blank or zero. (A,C) The origin's field data is fetched once per run and shown, labelled site-wide, for pages without their own record. (A,B) When one API's quota runs out, that API's remaining slots are marked `quota_exhausted`, the other API carries on, and a later run of the same step fills only unfinished slots. (A,B) Ingest reads this file instead of the never-produced `pagespeed_all` export, and the audit crawl phase runs the step after the pull.

## Why
No export tier includes PageSpeed (`integrations/seo-spider/shared.ts:111`), so every audit lists page speed as a data gap (`spider-findings-ingest.md:117`, `:142`) (#219). Keyless PSI calls return 429. PSI's own field data is being dropped in favour of the CrUX API (PSI v5 get-started, updated 2025-08-28). Consumes from crawl-run-binding: the run id, the local run folder, its `raw/internal_all.csv`, and the Run Artifacts table in ingest. (A,B,C)

## Slot statuses (A,B,C)
| Slot | Status | Final or retried on rerun | Counts as measured |
|---|---|---|---|
| lab (URL × mobile, desktop) | `measured` | final | yes |
| lab | `page_error` (Lighthouse could not load the page) | final | no |
| lab | `quota_exhausted`, `api_error` | retried | no |
| field (URL × PHONE, DESKTOP; origin × PHONE, DESKTOP) | `measured` | final | yes |
| field | `no_data` (CrUX has no record) | final | no |
| field | `quota_exhausted`, `api_error` | retried | no |

`pending` exists only in a file left by an interrupted run and is retried. A run is processed when no slot is retried-class. Full lab coverage is claimed only when every lab slot is `measured`.

## Done-criteria
1. `bun run integration pagespeed collect --site <site-slug> --run <run-id>` reads the run's eligible URLs (HTML, status 200) and writes `<run folder>/pagespeed.json` with every lab and field slot holding a status from the table and, when measured, its values with units.
2. A URL without a CrUX record gets `no_data`. The origin record is fetched once per form factor per run for each distinct origin among the eligible URLs, and stored once per origin with its collection period, or marked `no_data` too. Origin slots are counted on their own, outside the per-URL field counts. (A,C)
3. A 429 that is still returned after the retry budget marks that API's unfinished slots `quota_exhausted`, and calls to the other API continue. The step exits 0, writes measured and expected counts per strategy and form factor, and says the run is not fully covered. Rerunning the same command calls only retried-class slots and never repeats a final one. (A,B,C)
4. The step stops with a non-zero exit, an error naming the cause, and no file that claims processing is done, when: the key is absent; any answer names `API_KEY_INVALID`, `SERVICE_DISABLED` or `PERMISSION_DENIED`; a 200 answer fails the response schema (writer and reader mismatch); or an API ends the run with nothing measured and every attempted slot `api_error` with the same status and reason. A page that fails to load never stops the step. (A,B,C)
5. The key never appears in output, logs, errors or recorded files.
6. Ingest's `pagespeed` Run Artifacts row reads `pagespeed.json`, keeps lab and field values labelled separately, shows origin data once as site-wide and only beside pages without their own record, and reports the coverage counts and every slot not measured with its status. With no `pagespeed.json` the data gap stays as today. (A,B,C)
7. The audit crawl step runs the collect step after the pull, with the run id from the pull's manifest.
8. A recorded ingest run on the leaf's real recording shows each finding tied to the right URL, strategy or form factor, and source label. (A,B)
9. One real run on a fresh mdconsultingny.com pull gives every eligible URL a lab status on both strategies and a field status on both form factors, with counts that add up. The answers are kept as they come, whatever the scores and field availability are that day. The recording is stored as a fixture with the key stripped and provenance noted. (A,B,C)
10. Real recorded answers back the tests for: field present on DESKTOP, URL missing with origin present, an invalid key on each API, and an unreachable page. Shapes not observed (429, `SERVICE_DISABLED`, `PERMISSION_DENIED`, 5xx, network failure) are hand-written test inputs and are named as such in the test and the report. (A,B)
11. The leaf deletes its remote run folder and the instance folder its crawl created, and confirms they are gone. (A,B)
