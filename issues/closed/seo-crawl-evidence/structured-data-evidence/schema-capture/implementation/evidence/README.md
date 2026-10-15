# Live verification — schema-capture

Two real pulls against the production VPS on 2026-10-13 under the chart crawl lock
`.seo-crawl-evidence-lock` (acquired before pull 1, released after cleanup; no other chart ran).
Grant-bounded: 2 crawls (one failed pre-crawl attempt counts as 1 CLI start; ≤4 total).

## Attempt 1 — run `2026-10-13T22-02-22Z-c3310400` (mdconsultingny.com): surfaced a real bug

- `bun --env-file=<framework-root>/.env bun integrations/_runner.ts seo-spider pull --url https://mdconsultingny.com/ --config technical-audit-v1`
- SF CLI exited immediately: `--config option failed: file does not exist at path '<run>\profile\technical-audit-v1.seospiderconfig'`.
- Root cause: `scpUpload` targeted `<siteRootScp>/<runId>/profile` while only `<runId>` existed. scp wrote the file *as* `...\<runId>\profile`, and the remote script (which creates `profile\`) ran only at crawl start. Fix in `shared.ts`: the pre-upload sshExec now creates `<remoteRunRoot>\profile` directly.
- Cleanup: remote run folder and stray `...\mdconsultingny-com\profile` file removed same session.

## Pull 1 — `2026-10-13T22-03-40Z-7c409a23` https://mdconsultingny.com/

- `ok: true`, `"skippedCrawl": false`, 64 URLs, 23 raw files, `latest.json` updated locally.
- `manifest.json`: `structured_data_extraction: "enabled"`, `config_profile: "technical-audit-v1"`, `config_sha256: "1B7235725D932DDF29B99C28B050CD31D0B791E546D36D920AC5A0BE3EA3F511"` — uppercase `Get-FileHash` digest matching the approved map entry (case-insensitive comparison).
- `raw/` contains `structured_data_all.csv` (27 rows) and `structured_data_error_report.csv` (header-only, 0 data rows — the live site has no validation issues). Remote run folder held `crawl/`, `profile/technical-audit-v1.seospiderconfig`, `provenance.json`.
- Fixture folder `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-13T22-03-40Z-7c409a23/` committed with `manifest.json`, `provenance.json`, and `raw/` filtered to `internal_all.csv`, `structured_data_all.csv`, `structured_data_error_report.csv`; `files[]` filtered to match; `latest.json` advanced; August run untouched (PROVENANCE.md updated).
- Ingest (`md-ingest/`): 7,046 findings incl. 27 `structured-data-summary`; all 27 name `Organization` among extracted types. `build-page-inventory.ts` merged 64 pages. Triage (`remediation-plan.md`): 27 error (all Cloudflare challenge-platform 401 external links), 4 warnings (`data_not_available` for absent content/pagination/javascript/pagespeed), rest info.

## Pull 2 — `2026-10-13T22-07-21Z-c09b12af` https://example.com/

- `ok: true`, 2 URLs. `structured_data_extraction: "enabled"`, same uppercase digest.
- `structured_data_all.csv` present with all rows `Total Types 0`; `structured_data_error_report.csv` header-only.
- Ingest (`example-ingest/`): `structured-data-summary` findings emitted — the per-URL row plus the site-level confirmed-zero note ("all rows carry Total Types 0 — confirmed-zero structured-data coverage"). No `structured-data` `data_not_available` finding. Page inventory merged 2 pages.

## `not_captured` gate replay (`example-ingest-negative/`)

- Copy of the example.com run with `structured_data_extraction` flipped to `not_captured` in the manifest copy only.
- Ingest emits exactly two gated `data_not_available` findings — `structured-data` and `structured-data-detail`, both `structured-data extraction not captured` — and zero `structured-data-summary`/`structured-data-detail` findings. The real run folder was not modified.

## Cleanup

- Remote run folders `C:\data\crawls\mdconsultingny-com\2026-10-13T22-03-40Z-7c409a23` and `C:\data\crawls\example-com\2026-10-13T22-07-21Z-c09b12af` deleted (`Test-Path` False).
- `ProjectInstanceData\c00d3e38-cecb-4ee3-a2cd-ee09d3337e9c` and `ab4aae69-f44b-4a67-80a3-17ef5d1032fc` (from the `Shutdown database, location:` lines) deleted (`Test-Path` False); no other folders newer than 1 day.
- Lock removed; site root holds only `2026.06.23.02.04.59` and `2026.08.11.04.53.58`.
- Pull logs retained at `/tmp/sclive/` on this host (ephemeral).
