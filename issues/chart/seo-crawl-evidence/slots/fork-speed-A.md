# Page speed source, Slot A notes

Checked on main 92b9f3131, 2026-10-13.

## Facts
- The ingest reads a `pagespeed_all` export with `Performance Score`, `LCP`, `CLS`, `INP`, `Opportunities` (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:117`), and reports `data_not_available` when it's missing (:142). No export tier asks for it (`integrations/seo-spider/shared.ts:111-151`).
- The remote crawl has a 1 h timeout (`shared.ts:663`). PSI through Screaming Frog runs inside that crawl.
- Google PSI v5 get-started (https://developers.google.com/speed/docs/insights/v5/get-started, page updated 2025-08-28, checked 2026-10-13): CrUX field data will be dropped from the PSI API, and the CrUX API and CrUX History API are recommended instead. A key is recommended for automated use. No date is given.
- SF general guide (checked 2026-10-13): PSI needs `PSI.secretkey` in `spider.config` on the crawl machine, plus `--use-pagespeed`.

## Options
- O1. Screaming Frog PSI, lab and field. One crawl, and the reader already expects its export. Breaks later: field data disappears when Google drops it from PSI. The key sits in plain text on the VPS. Quota exhaustion or a PSI error mid-crawl surfaces only as blank cells, so we can't report per-URL status truthfully. Large sites push the crawl past the 1 h timeout and lose everything.
- O2. Direct, resumable PSI step after the crawl over the run's HTML URLs (mobile and desktop), plus the CrUX API for field data per URL with an origin fallback. Our code owns quota, retry and per-URL status. The key lives in the local env holder. Breaks later: we maintain the PSI response mapping and resume state, and it's a second time point (PSI fetches from Google's servers either way, so the crawl snapshot isn't affected).
- O3. SF PSI for lab, CrUX API for field. Keeps field data honest, but still has O1's blank-cell and timeout problems.

## Recommendation
O2. Per-URL truth (measured, quota-stopped, failed, no field data) is the destination, and only our own step can record why a URL has no number. The run id from run-binding 3a binds results to the crawl.

## Q2, what holds and what's partial
- Hold: a missing or invalid key, or PSI rejecting the key.
- Partial, per URL with a reason: quota exhausted (resumable), page unreachable, Lighthouse error, no CrUX data (a normal state, never a failure).

## Needs and proofs
- A Google Cloud project with the PageSpeed Insights API and Chrome UX Report API enabled, and one API key restricted to those two APIs. Held in the local env holder, never on the VPS.
- Proofs: one PSI call with the key for a known URL, both strategies. One CrUX API call for a URL with data and one without (404, no data). Record the quota observed in the console.

## Pitfalls
- Lab numbers vary from run to run. Report the run date and treat one sample as indicative.
- A large site can need days of quota. Resume must be keyed to the run id.
