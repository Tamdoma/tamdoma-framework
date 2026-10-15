# Page speed source, merged notes

## Agreed
- Q1: a direct, resumable PSI step after the crawl over the run's eligible HTML URLs, mobile and desktop, bound to the run id from run-binding 3a (A,B,C). PSI runs Lighthouse on Google's side against the live URL either way, so Screaming Frog buys no snapshot consistency (C). The SF route sits inside the 1 h crawl timeout (`shared.ts:663`), puts the key in `spider.config` on the VPS, and hides failures as blank cells (A,C).
- Q3: field data comes from the CrUX API under its own contract, since Google plans to drop CrUX data from PSI (PSI v5 get-started, updated 2025-08-28, checked 2026-10-13) (A,B,C).
- Hold the audit on: missing or invalid key, API disabled, every call failing the same way, writer and reader mismatch (A,B,C).
- Per-URL status, never blank or zero: measured, unreachable, lab failed, no field data (A,B,C). `no_data` from CrUX is a normal result (A,B,C).
- One Google project with the PSI and CrUX APIs enabled, and a key restricted to them, held in the local env holder, never on the VPS, stripped from logs and recordings (A,B,C).
- The ingest handler (`spider-findings-ingest.md:117`) assumes a file that never existed. The reader is rebuilt against recorded real responses (B,C).

## Differences
- Quota exhausted: B holds completion until resumed. A and C finish with a resumable, partial `quota_exhausted` status per URL.
- Origin fallback when a URL has no field data: C and A show the origin data, labelled as origin. B never shows it.
- Ranking: triage caps every speed finding at `info` (`spider-findings-triage.md:122`, `:178`). B makes ranking part of this work. C sees it as needed but belonging elsewhere. #219 expects "ranked findings".
- Redirects and non-200 pages: B and C exclude or dedupe with counted reasons. B keeps non-indexable 200 pages in.
