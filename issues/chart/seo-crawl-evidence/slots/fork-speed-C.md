# Fork notes, Slot C: page speed source

Questions: Q1 source, Q2 holds versus partial, Q3 field data, from forks/page-speed-source.md.

Decided context this builds on: schema-capture Taken 1a (one approved Screaming Frog profile, digest-bound, audit crawl selects it), schema-values Taken 2a (same crawl stores page source), run-binding Taken 3a (each pull crawls into its own run-id folder with a provenance record). The crawl is now a governed artifact. The question is whether page speed rides inside it or is bound to it afterwards.

Sources: INTAKE.md #219; forks/page-speed-source.md; `integrations/seo-spider/shared.ts`; `integrations/seo-spider/config.yaml`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`; `spider-findings-triage.md`; `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`. Outside sources not re-fetched (read-only brief, no live calls); dates are when A or B checked them:

- S1. Google, PageSpeed Insights v5 get-started, https://developers.google.com/speed/docs/insights/v5/get-started, page updated 2025-08-28, checked 2026-10-13: CrUX real-world data will be discontinued in the PSI API, use the CrUX API or CrUX History API; a key is recommended for frequent automated queries.
- S2. Screaming Frog SEO Spider User Guide, General, https://www.screamingfrog.co.uk/seo-spider/user-guide/general/, checked 2026-10-12 and 2026-10-13: PSI through Screaming Frog needs `PSI.secretkey` in `spider.config` on the crawl machine and `--use-pagespeed`.
- S3. Chrome UX Report API guide, https://developer.chrome.com/docs/crux/api, checked 2026-10-12: a URL or an origin can have no CrUX data.

## 1. Facts that decide this

- F1. Unlike schema, lab speed data is not part of the crawl snapshot under either option. PSI runs Lighthouse on Google's side against the live URL at call time. Routing through Screaming Frog buys no snapshot consistency; a direct step bound to the crawl's run id (Taken 3a) loses nothing.
- F2. No producer exists today. No export tier names PageSpeed (`shared.ts:111-151`), `buildScreamingFrogCommand` has no `--use-pagespeed` (`shared.ts:478-512`), and the ingest handler (`spider-findings-ingest.md:117`) is an assumed `pagespeed_all` file with assumed columns. No real PageSpeed export has ever been recorded here, so the reader contract is open on both routes, not just the direct one.
- F3. The SF route runs inside the crawl's one-hour SSH ceiling (`shared.ts:663`). Every-page mobile plus desktop on the #219 site is 312 PSI calls (156 pages times 2 strategies). PSI time, quota waits, and failures would sit inside the same remote command that now also carries schema capture (Taken 1a and 2a).
- F4. The SF route puts the Google API key in `spider.config` on the VPS (S2). This integration's credential pattern is a local env holder (`config.yaml:5-8`, `shared.ts:404-408`). The VPS copy would be a second home for the secret, rotated by hand over RDP, on the same machine whose config directory the schema fork just put under digest discipline.
- F5. PSI field data is leaving the PSI API (S1). Whichever lab route we pick, field data needs CrUX API calls that Screaming Frog does not make for us. So a direct Google API client, a local key, and quota handling must exist anyway for Q3. That removes most of the direct lab route's extra cost.
- F6. Triage currently caps every pagespeed metric finding at `info` and `review-needed` (`spider-findings-triage.md:122`, `:178`). Any source we pick lands in a pipeline that cannot yet rank a 18.8 s LCP as more than background information. That is not this fork's decision, but per-URL coverage will make it visible immediately.

## 2. Options for Q1 (lab source)

### O1. Screaming Frog `--use-pagespeed`, `PSI.secretkey`, PageSpeed export tab

Breaks or invites later:

1. No resume. A quota stop or timeout mid-crawl means rerunning the crawl, which re-crawls the site, re-spends quota on finished URLs, and produces a new run under Taken 3a. The unfinished URLs and finished URLs end up in different crawls.
2. Blank-cell ambiguity. A SF export row with empty metrics cannot say whether PSI failed, quota ran out, the page was skipped, or the tab name was wrong. The ingest handler requires only `Address` (`spider-findings-ingest.md:117`), so blank rows flow in as findings with no metrics or are silently dropped. Q2 cannot be answered truthfully from this shape.
3. Crawl coupling. A slow or failing PSI pass can consume the crawl timeout (F3) and put the schema evidence of the same run at risk. Changing PSI device or metric settings means touching the profile or config surface that Taken 1a just froze behind a digest and a human GUI step.
4. Secret on the VPS, rotation by RDP (F4).

### O2. Direct resumable PSI step over the crawl's eligible HTML URLs

A post-crawl step in the integration: read the run-bound crawl (Taken 3a), take eligible HTML URLs from `Internal:All`, call PSI v5 per URL and strategy, and write one result row per URL and strategy (metrics, lab status, measured time) into an artifact ingest is paired to read. State is keyed by run id plus URL plus strategy, so a stopped run resumes where it left off, including the next day.

Breaks or invites later:

1. We own the PSI response mapping. Lighthouse versions change inside PSI and scores move; record the Lighthouse version and fetch time from each response so drift is visible. This drift exists under O1 too, just hidden.
2. We own retry, backoff, and quota accounting. That is real code, but it is the only way Q2's statuses can exist at all.
3. The step measures live pages at call time, possibly hours after the crawl. For lab data that is inherent to PSI (F1). It must be stated, and results from a resumed run must carry their own timestamps so a multi-day speed pass never pretends to be one moment.
4. Neither route can measure pages Google cannot reach (auth-walled or IP-restricted staging). PSI fetches the page itself in both options. If that need appears, it is a new question about local Lighthouse, not a reason to prefer O1.

### O3. Local Lighthouse runs instead of PSI

Rejected as the main route. It keeps the #219 workaround (sample pages, lab only, one machine's network and CPU as the measuring stick) and still needs CrUX for field data. It stays a valid fallback for unreachable-by-Google pages only.

## 3. Recommendation

Q1: O2, direct resumable PSI, bound to the crawl run. Q3: CrUX API under its own paired contract, never PSI's field data.

Why, as the practitioner who gets paged when an audit stalls:

1. One client, one key, one quota story. F5 means the direct client exists either way. O1 would leave us running two paths to Google (SF for lab, ours for field) with the secret in two places.
2. Failure isolation. The crawl (with schema, Taken 1a and 2a) finishes or fails on its own. Speed can be resumed, rerun for one URL, or finished tomorrow against the same run id without touching the site again.
3. Q2 is only answerable if the writer records a status per URL. O2's writer is ours, so it can. O1's writer is an export grid, so it cannot.
4. Field data honesty. CrUX per URL, then per origin as a clearly labelled fallback, each with its collection period, is a truthful status for every eligible page (chart destination). PSI field data is a deprecating copy of the same data with no removal date (S1); building on it schedules this same fork again.

## 4. Q2: what holds the audit, what reports partial

Eligible means a crawled HTML URL with a successful final response in `Internal:All`. Every eligible URL gets one lab row per strategy and one field row per strategy, each with a status. The report prints a coverage line: eligible count, lab measured count, field present count, and counts per status. No blank cells.

Holds the audit (fail the speed step, do not deliver as a quiet data gap):

- H1. Missing, invalid, or wrong-project key, or either API not enabled. Detected by a preflight call before the crawl's URL list is consumed, so no quota is wasted discovering it.
- H2. Every PSI call failing the same way (all 403, all 5xx). That is our setup or Google's outage, not page data. Delivering with speed silently missing repeats #219 exactly.
- H3. Writer and reader disagree (artifact does not match the contract ingest reads). Same rule as schema Taken 2a.

Reports partial, audit proceeds, status named per URL:

- P1. `quota_exhausted`. Remaining URLs are marked and resumable. Already-measured URLs stay valid. This must be a designed outcome, not an error: one large site at 2 calls per page can eat a day's quota on its own.
- P2. `unreachable_by_psi`. PSI could not fetch the page. If the crawl fetched it fine, say so in the finding; that difference is itself reportable (bot filtering, geo or WAF behaviour).
- P3. `lab_failed`. PSI ran and returned a Lighthouse error after retries. Record the error code from the response, never a guessed reason.
- P4. `no_field_data`. CrUX returned nothing for URL or origin. Normal state for low-traffic pages (S3), never a failure, never counted against coverage of lab.
- P5. `field_origin_fallback`. URL had no data, origin did. Report the metrics as origin-level, labelled, with the CrUX collection period.
- P6. `not_eligible`. Non-HTML, non-2xx final status, or duplicate of a redirect target already measured. Counted, not attempted, so quota is not spent measuring error pages.

## 5. Needs: keys, quotas, secret home

- N1. A Google Cloud project with the PageSpeed Insights API and the Chrome UX Report API enabled, and one API key restricted to those two APIs. One key can serve both; quotas are per API. Human step: no agent creates this.
- N2. The key lives in the local env holder as an env var, following `config.yaml:5-8`, read the way `shared.ts:404-408` reads the SSH settings. It never goes to the VPS, never into `spider.config`, and never into a recorded artifact. PSI keys travel as a query parameter, so every log line, error message, and saved fixture must have it stripped.
- N3. Quota check before the first real audit: record the project's per-day and per-minute limits from the Cloud console (do not quote a number from memory; the #219 keyless 429 shows limits are per project and per caller). Budget per audit is 2 times eligible URLs for PSI, plus up to 2 CrUX calls per URL per form factor, with the origin result fetched once and reused for the whole run.
- N4. A preflight (doctor-style) check: key present, both APIs answer, wrong-key failure is recognisable. Presence checks must never print the key.

## 6. Real proof calls (after N1 exists)

1. A1. PSI `runPagespeed` with the key for one known URL, `strategy=mobile` and `strategy=desktop`, performance category. Save both raw JSON responses (key stripped) as the pinned recordings the reader is built against (Taken 3a). Confirm the fields we map actually exist: scores, lab metrics, opportunities, final URL, Lighthouse version, fetch time.
2. A2. CrUX calls for three shapes: a URL with field data, a low-traffic URL with none (the API's not-found response), and an origin query for that same site. Save all three. These define `field present`, `no_field_data`, and `field_origin_fallback`.
3. A3. One unreachable or nonexistent page through PSI to record the real error shape behind `unreachable_by_psi` and `lab_failed`. Do not burn quota manufacturing a 429; the 429 body in #219 plus the console quota page define P1, and the resume logic is proven by stopping a run, not by exhausting Google.
4. A4. End to end on a bound crawl: run the speed step against the #219 site's crawl run, stop it partway, resume, and show (a) finished URLs are not called again, (b) ingest emits measured findings and per-URL statuses, (c) the coverage line reconciles with the eligible count from `Internal:All`, and (d) a run with H1 conditions (bad key in a test env) fails loudly instead of producing a data gap.
5. A5. Sanity only: compare the mobile result for one #219 page (LCP 4.5 to 18.8 s locally) with PSI's lab number. Same order of magnitude is the bar; lab numbers vary run to run, an exact match proves nothing.

## 7. Pitfalls over the work's lifetime

1. Lab variance. Two PSI runs of the same unchanged page give different scores. Findings should rank on the underlying metrics and opportunities, not on a 2-point score gap, and cross-audit comparisons must carry the Lighthouse version (A1).
2. Lab is not users. PSI lab is a throttled simulation; CrUX is the last 28 days of real Chrome users. A page can be lab-fine and field-bad. Report both, never average them into one speed claim.
3. Field data lags fixes. CrUX is a rolling window, so a re-audit a week after a fix still shows old field numbers. The report must date field data, or clients will read it as "the fix did nothing".
4. Every-page cost is linear and real. Slow PSI calls times thousands of URLs times two strategies makes the speed pass the longest part of the audit. Concurrency must stay inside per-minute quota, and the pass needs a visible progress and cost estimate before it starts, or operators will kill it and ship without it.
5. Redirect double-count. PSI measures the final URL after redirects. Without P6 deduping we pay twice and report the destination's speed as the redirecting page's.
6. The removal with no date. PSI field data disappears whenever Google chooses (S1). Q3's separate CrUX contract means that day is a non-event for us.
7. Fog sharpened: severity. F6 means perfect coverage still lands as `info` in triage. Before the first client audit leans on this, the audit needs stated metric thresholds (for example which LCP or INP values become ranked findings) or the speed section will be a wall of unranked numbers. That question belongs to the audit chart, but this fork's coverage makes it unavoidable.

Recommendation in one line: direct, resumable PSI for lab and the CrUX API for field, one locally held key, both bound to the crawl's run id, with a named status for every eligible URL.
