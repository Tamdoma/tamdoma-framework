# Charting proofs

## Question

Which pre-existing key parts and outside contracts do the leaves rely on, observed once at charting.

## Findings

All runs by A on 2026-11-28, main at 7197f08c06, from the framework repo root; no write, nothing to clean up unless stated. `.spec` git status unchanged before and after the resolver drafts (md5 compare).

- P1 PSI opportunity URLs. Command: a one-off bun script in the session scratchpad that read `PAGESPEED_API_KEY` from the environment bun loads from the repo `.env` (value never printed) and called `GET https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=https://www.semrush.com/&strategy=mobile&category=performance&key=<key>`. Identity: the project's PAGESPEED_API_KEY (the key `collect` uses). Result 2026-11-28T16:04:40Z: status 200, lighthouseVersion 13.6.0, `audits["unused-javascript"].metricSavings` `{"LCP":0,"FCP":150}`, `details.items[].url` include `https://www.googletagmanager.com/gtm.js?id=...` and `.../gtag/js?id=...`. An anonymous call first returned 429 (shared daily quota), not used. Cleanup: none (read-only). Limits: one URL, mobile; does not show that `unused-javascript` makes `collect`'s top 5 by LCP savings on every site (here its LCP saving is 0), nor desktop.
- P2 Analysis deliverable_dir. `bun .claude/hooks/infrastructure/handoff-resolver.ts draft test-audit-technical-seo --mode blueprint --blueprint seo/technical-seo-audit --phase seo-analysis --workspace seo --overlay <file>`. Overlay route analysis, scope validation, site_slug only: MISSING `manifest_path`, `deliverable_dir`, `outputs.deliverable_dir` (reproduces #930). Same plus `inputs.deliverable_dir` and `outputs.deliverable_dir` = `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/example-com/`: both deliverable keys leave MISSING; `deliverable_dir` is AMBIGUOUS `invalid_overlay_missing_on_disk` because the folder did not exist (in a walk crawl step C4 creates it). Limits: no active workspace state; does not run schema admission.
- P3 Crawl deliverable_dir. Same command, phase seo-spider-crawl, route crawl: without outputs MISSING `outputs.deliverable_dir`; with `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/`: RESOLVED, nothing missing. `/seo/` refused (not repo-relative); `seo/` refused without active workspace state (artifact root comes from state). Limits: as P2.
- P4 Receiving manifest. `draft write-content --mode direct --workspace website` with route apply-change, `content_path` and `outputs.deliverable_dir` (no page plan, no scope): `missing_fields` empty (status AMBIGUOUS only because the content path was not on disk). Correction 2026-11-28 (leaf review B V13, C 3a, overlay re-read by A): the earlier line said "only `content_path`"; without `outputs.deliverable_dir` the draft reports it MISSING (required per skill `output-type: artifact`), and the draft does not run handoff schema admission, where the second project's `[BLOCK][handoff-schema-invalid]` came from. `draft test-audit-technical-seo --mode direct --workspace website` with route planning-local, scope planning: MISSING `page_plan_path`, `wireframes_path` (the second project's refusal). Code: `hooks/infrastructure/subroutine-registry.ts` `resolveReceivingManifest` takes the route's first subroutine's `inputs` when it declares them. Limits: shows the rule on an existing route; the new route's own admission is the leaf's done-criterion.
- P5 Google LocalBusiness properties. Read of https://developers.google.com/search/docs/appearance/structured-data/local-business (web-fetch, HTTP 200, 2026-11-28): required `address`, `name`; recommended include `geo`, `openingHoursSpecification`, `priceRange`, `telephone`, `url`. Matches `test-audit-technical-seo/data/schema-value-rules.yaml` `incomplete_entity.LocalBusiness`. Page date not visible in the fetched text. Limits: the page does not state subtype inheritance; schema.org typing does (Physician is a LocalBusiness subtype, listed in the yaml's `business_types.local_business`).

Budget: no paid call (n 0, m 0); P1 used free PSI quota.

## Taken

A's record under full autopilot: the observations above are the charting proofs; nothing cut.
