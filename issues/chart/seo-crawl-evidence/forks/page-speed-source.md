# Page speed source

## Question
Q1. Run PageSpeed through Screaming Frog (`--use-pagespeed`, `PSI.secretkey`) or a resumable direct PSI integration?
Q2. What holds the audit and what reports partial coverage: exhausted quota, unreachable page, lab failure, no CrUX data?
Q3. Field data from the CrUX API under its own contract, or PSI's field data?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- [schema-capture](schema-capture.md) shares the crawl entry point, separate outcome

## Findings
- No export tier includes PageSpeed `integrations/seo-spider/shared.ts:111`; the ingest expects a `pagespeed` handler and treats its absence as a data gap `spider-findings-ingest.md:117`, `:142` (A,B).
- better-than-training: Google PSI guide, 2026-10-12: PSI field data from CrUX is being removed, CrUX API recommended; keys recommended for automated use (B).
- better-than-training: CrUX API guide, 2026-10-12: a URL or origin can have no data, so "every page has field metrics" cannot be a criterion (B).
- The reported keyless 429 is one environment's observation (B).
- Needs before proofs: PSI and CrUX API key, enabled APIs, quota, remote holder (B). No key was read and no live call made.
- Notes 2026-10-13: [A](../slots/fork-speed-A.md), [B](../slots/fork-speed-B.md), [C](../slots/fork-speed-C.md), [merged](../slots/fork-speed-merged.md), rebuttals [B](../slots/rebuttal-speed-B.md) and [C](../slots/rebuttal-speed-C.md).
- Google PSI v5 get-started (https://developers.google.com/speed/docs/insights/v5/get-started, updated 2025-08-28, checked 2026-10-13): CrUX data will be dropped from the PSI API, and the CrUX API is recommended instead (A).
- Screaming Frog's failure and export behavior for PSI is unverified on the installed version (B).

## Taken
Operator 2026-10-13: "4 - we need to get the page speed insights api or something to run lighthouse automatically. We can't do it page by page." After clarifying that 4a is fully automatic, operator: "4a". 4a: a direct, resumable step after the crawl calls the PageSpeed Insights API for every eligible HTML URL of the bound run, mobile and desktop. Field data comes from the CrUX API under its own contract. Each URL gets a named status, never a blank or zero. The audit holds on a missing or invalid key, a disabled API, every call failing the same way, or a writer and reader mismatch. One key restricted to both APIs is held in the local env holder, never on the VPS, and stripped from logs and recordings. Human-only prerequisite: the operator creates the Google Cloud project, enables both APIs and creates the key (owner operator, pending). Quota handling, origin field data and ranking are separate forks.

## Proof, 2026-10-13T07:36:49Z
- Identity: operator's Google Cloud API key `PAGESPEED_API_KEY` in `/home/ivan/Work/infra/tamdoma/framework/.env`, restricted to the PageSpeed Insights API and Chrome UX Report API. The value was never printed. Runner: bun 1.4.3 `fetch`, key passed as a query parameter.
- PSI `GET https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=https://mdconsultingny.com/&strategy={mobile,desktop}&category=performance&key=<key>`: both 200, Lighthouse 13.5.0, 17 s and 21 s. Mobile score 0.59, LCP 11.4 s. Desktop score 0.92, LCP 1.1 s. `loadingExperience` had no metrics.
- CrUX `POST https://chromeuxreport.googleapis.com/v1/records:queryRecord?key=<key>`: url `https://www.google.com/` PHONE 200 with LCP, INP, CLS and a collection period ending 2026-10-09. url `https://mdconsultingny.com/` PHONE 404 `NOT_FOUND: chrome ux report data not found`. origin `https://mdconsultingny.com` 404 with the same message. origin `https://www.google.com` 200 with metrics.
- Cleanup: read-only calls. Nothing was created. The scratch proof script was deleted.
- Limits: doesn't prove the project's daily quota number (read it in the console), quota-exhausted or throttling response bodies, an unreachable page or Lighthouse error shape, or URL-missing-but-origin-present (the operator's site has neither).

## Proof, 2026-10-13, field shapes and failures
- Identity and runner as above. The key value was never printed. Bodies below are verbatim with the key removed.
- CrUX url `https://www.google.com/` DESKTOP: 200, metric keys `largest_contentful_paint`, `interaction_to_next_paint`, `cumulative_layout_shift` (plus others), CLS p75 is a string (`"0.00"`), collection period 2026-09-12 to 2026-10-09.
- CrUX url `https://web.dev/no-such-page-proof-20261013` PHONE: 404 `{"code":404,"message":"chrome ux report data not found","status":"NOT_FOUND"}`. Origin `https://web.dev` PHONE and DESKTOP: 200 with metrics. This is the URL-missing, origin-present case.
- Invalid key `INVALID_PROOF_KEY`: CrUX 400 and PSI 400, both `status: INVALID_ARGUMENT` with `details[].reason: API_KEY_INVALID` and `metadata.service` naming the API.
- PSI on a 404 page of mdconsultingny.com: 200 with a score (0.55) and `lighthouseResult.runWarnings` saying the page did not load reliably (status code 404). Not an error response.
- PSI on an unreachable host: 400 after 17 s, `errors[].domain: lighthouse`, `reason: lighthouseUserError`, message `Lighthouse returned error: FAILED_DOCUMENT_REQUEST ...`.
- Cleanup: read-only calls. The scratch script was deleted.
- Limits: quota-exhausted (429), throttling, `SERVICE_DISABLED`, `PERMISSION_DENIED` and 5xx bodies not observed.
