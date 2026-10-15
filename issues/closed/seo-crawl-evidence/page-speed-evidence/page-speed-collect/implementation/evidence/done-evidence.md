# Done-evidence — page-speed-collect

## Criterion → proof

1. **CSV-quoted, BOM `internal_all.csv`; eligibility = `text/html` AND `Status Code` 200.**
   `shared.ts parseInternalAllCsv` (RFC-4180 quoted parse, BOM strip) + `listEligibleUrls` filter; red→green via pagespeed.test eligibility/resume cases; live run: 27 eligible of real export, `urls: 27`.
2. **Every slot writes `pagespeed.json` after each attempt; resume only re-attempts `pending|quota_exhausted|api_error`.**
   `persist()` called after every slot in `labPass`/`fieldPass`; merge at collect start adds `pending` for unknown URLs only; `RETRIED_STATUSES` gate on re-attempt; green via resume tests (pre-marked measured never re-fetched).
3. **Per slot: status, `fetch_time`, `lighthouse_version`, `run_warnings`, top-5 LCP opportunities.**
   `parsePsiMeasured` keeps score/audits/opportunities/warnings/version/fetchTime; test asserts `run_warnings` preserved on 200-with-warning fixture (`recorded-psi-404-warning.json`); live `pagespeed.json` carries these fields per URL.
4. **Field data: per-URL `PHONE`/`DESKTOP` + per-origin `PHONE`/`DESKTOP`; 404 NOT_FOUND → `no_data`.**
   `runCruxSlot` 404/NOT_FOUND → `no_data` (recorded-crux-404 fixture); origin distinct set in `origin_field`; live run: all field `no_data` (site below CrUX threshold), 56 `no_data`, 0 crashes.
5. **Holds on missing key, API_KEY_INVALID/SERVICE_DISABLED/PERMISSION_DENIED, schema-fail 200, identical all-slot `api_error`.**
   `holdReasonFor` (details[].reason → status), `HoldError` on schema parse, `checkIdenticalFailure` after each API pass; green via invalid-key/permission/service-disabled/schema tests.
6. **Absent `pagespeed.json` is a data gap; measured values + coverage shown; lab/field labelled separately; origin once, site-wide, only beside `no_data` pages; never substitutes lab for field.**
   New Run Artifacts row in `spider-findings-ingest.md` (test asserts row shape and rule text); ingest replay findings.json shows `pagespeed` 55 findings with coverage counts and unmeasured slots listed — evidence at `implementation/evidence/../../evidence/ingest-replay/findings.json`.
7. **`whole-skill-crawl.md` gains a `pagespeed collect` step after C2 bound to `crawl.runId`.**
   New `C3. Collect Page Speed` step; old C3 renumbered C4; test asserts ordering and `crawl.runId` binding.
8. **`PAGESPEED_API_KEY` in `.env.example` + secret-env index; no credential committed.**
   `.env.example` line `PAGESPEED_API_KEY=`; `verify-secret-env-index` green; key-leak grep over `integrations/pagespeed` + fixtures = 0 hits.
9. **Locked live run on `mdconsultingny.com`: pull → collect → `processed: true`, lab `measured` or `page_error`, no `pending`.**
   Chart lock `.seo-crawl-evidence-lock` acquired before pull, released after; run `2026-10-14T01-59-22Z-91825afd` (`sf 24.3`, `technical-audit-v1`, full tier): 27 URLs, lab 54/54 measured (27 mobile + 27 desktop, `full_lab_coverage: true`), field + origin `no_data`, `processed: true`, zero `pending`. Ingest replay → `evidence/ingest-replay/findings.json`.
10. **Verbatim real API bodies (PSI 200, PSI runWarnings, PSI page_error 400, CrUX 200, CrUX 404, invalid-key 400×2, CrUX origin 200) committed; all redacted.**
    `integrations/tests/fixtures/pagespeed/recorded-*.json` (8 files, U1 recording script under `bun --env-file`, in-script key-scan 0 hits); run copy at `recorded-run/pagespeed.json` + provenance + `raw/internal_all.csv`.
11. **No Screaming Frog config or code changes.**
    Diff touches only `integrations/pagespeed/**`, `integrations/tests/**`, the three skill `.md` files, `.env.example`.
12. **`git status` clean after checks.**

## Live-run log (U3, slot A)

- Lock: `C:\data\crawls\mdconsultingny-com\.seo-crawl-evidence-lock` acquired (New-Item|Out-Null, holder.txt), released after; post-release `Test-Path` = `False`.
- Pull: `bun integrations/_runner.ts seo-spider pull --url https://mdconsultingny.com/ --config technical-audit-v1` → run `2026-10-14T01-59-22Z-91825afd`, tier full, 2m58s, exit 0.
- Collect: `bun integrations/_runner.ts pagespeed collect --site mdconsultingny-com --run 2026-10-14T01-59-22Z-91825afd` → exit 0, `processed:true`, `full_lab_coverage:true`, status_counts `{measured:54, no_data:56}`, `not_fully_covered:false`.
- Instance folders: `18ae0379-0321-4072-8886-8462283edc40` (parent) and nested `results_ebe4a71b-...` dropped with run folder; `Test-Path` ×2 = `False`.
- Fixture: `integrations/tests/fixtures/pagespeed/recorded-run/` (pagespeed.json + manifest/provenance + raw/internal_all.csv).
