# Brief: spider-derived-crawl-status

## What

The seo-spider manifest's `status` is derived from the crawl's own export: `complete` when `raw/internal_all.csv` holds at least one row whose `Status Code` is an HTTP status (a number of 100 or more), `failed` otherwise (file missing, zero bytes, header only, no `Status Code` column, or every row status 0), with a non-blank `failure_reason` on `failed`. On `failed`, `latest.json` is not written, and `pull` and `resolve` return `ok: false` with the manifest path, so `bun run integration seo-spider ...` exits 1 while the run folder stays on disk as evidence. The same rule holds for `--list` and `--skip-crawl` runs. `parseInternalAllCsv` moves from `integrations/pagespeed/shared.ts` into `integrations/seo-spider/shared.ts`, and pagespeed imports it, so one parser reads the file. Step C2 of `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` stops on the pull result's `ok: false` and states no crawl rule of its own.

## Why

Tamdoma/tamdoma-framework#952: with the VPS unable to resolve any host, `seo-spider pull` returned `ok: true` twice and each manifest said `status: complete` while `internal_all.csv` held one row with Status Code `0` (`Name Not Resolved`). `writeManifest` hard-codes `status: 'complete'`, `pull` and `resolve` hard-code `ok: true`, and `latest.json` moved to the failed run. Success must be derived from the result (signpost 5a); readers that already refuse a non-complete manifest (`ingest-spider-findings.ts`, `build-redirect-inventory.ts`) then stop on their own.

## Done-criteria

1. `pull` over a run whose export is the recorded failed buffaloexterminators export (one row, Status Code `0`, Status `Name Not Resolved`) writes a manifest with `status: failed` and a non-blank `failure_reason`, leaves an existing `latest.json` byte-identical, and returns `ok: false` naming the manifest path (#952 expected behavior: "a pull whose crawl reached no URL (all rows status 0, or zero HTTP responses) does not report success"). Shown red on the base.
2. A run whose `internal_all.csv` is missing, zero bytes, header only, or has no `Status Code` column, and a `--list` run and a `--skip-crawl` run over the failing export of criterion 1, each end with `status: failed`, a non-blank `failure_reason`, `ok: false` and `latest.json` unchanged. (A,B,C)
3. A run whose export holds at least one row with an HTTP status ends with `status: complete`, `ok: true` and `latest.json` moved for a non-list crawl, as on the base.
4. `resolve` returns `ok: false` for the failing export of criterion 1 and `ok: true` for the passing export of criterion 3.
5. The CLI runner exits 1 for a `pull` that returns `ok: false`.
6. pagespeed's eligible-URL list for an existing recorded export is unchanged after the parser moves, and only one internal_all parser exists in `integrations/`.
