# storage-abuse, slot A notes

Written before reading B or C. Facts gathered 2026-10-15 at 28d1f011c.

## Q1 pick: random unguessable link, no secret
- Keep the prototype link: key `YYYY-MM-DD/<uuid>/<name>` (122 random bits), download served as `attachment` with `nosniff`, `x-robots-tag: noindex` and `no-store` (INTAKE F10, prototype lines 172-189). The link stops working when the lifecycle rule (Q2) deletes the file.
- Reason: the owner opens files from the Formspark email, so any link that works for the owner works for whoever holds the email. Signing adds an expiry the lifecycle rule already gives, and needs a new Worker secret.
- Cost: anyone holding a link can open the file until it expires. An attacker can use the site as a short-lived host for allowed file types on the client's domain (phishing PDFs could hurt domain reputation). Attachment disposition, the type allowlist, the rate limit and the expiry shrink but do not remove this.

## Q2 pick: one bucket-wide lifecycle rule, 30 days, and no automated deletion
- Bring-up adds one rule to the whole bucket, `wrangler r2 bucket lifecycle add <bucket> expire-30d --expire-days 30 --force`, using the existing ensure pattern from `admin-emdash-fleet/scripts/run-setup.ts:66-88,135-142` (list, add if absent, re-list to verify). Every later deploy verifies the rule is present.
- Upload field removed: prep halts naming the bucket (declaration Taken). The halt text says the bucket empties itself within 30 days plus up to 24 hours, and the operator clears `worker.uploads` when they accept that old links stop working. The next deploy drops the routes. Deleting the empty bucket stays a manual operator step.
- Site shutdown: `dev-cf-pages-deploy/scripts/shutdown-core.ts:205-212` redeploys a static config with no `main`, so links die at shutdown. Teardown deletes the Worker and no buckets (`admin-satellite-network-decommission/scripts/teardown-core.ts:852-880`, `subroutines/phases/stage-2.md:38`). The lifecycle rule empties the leftover bucket, and an empty bucket costs nothing, so teardown is unchanged.
- Review-host links: review submissions are test data. Their workers.dev links die at go-live when workers.dev turns off, and the same key works on the production host. Accepted, with a go-live probe on a production-issued link.
- Reason: a lifecycle rule bounds storage cost and data kept (personal data in drawings) with no code path that deletes on purpose.
- Cost: an owner who needs a file after 30 days must have saved it. 30 vs 90 days is the operator's trade between abuse-cost bound and owner convenience.

## Q3 pick: keep prototype checks, add a per-IP rate limit binding, no bot check
- Keep: same-origin `Origin` check, extension allowlist pdf, jpg, jpeg, png, webp, dwg, dxf, Content-Type from a server map, actual-bytes size check, 405/404 handling (INTAKE F10, prototype 150-189).
- Limits as framework constants in one module that both the Worker handler and the browser script import: 15 MiB per file (one unit, the prototype mixes 15 MiB code, "15 MB" UI and "16 MB" test text), 5 files per form (client-side only, since each file is its own request and the Worker keeps no per-submission state).
- Add one Workers rate limit binding in the rendered upload config (`ratelimits: [{ name, namespace_id, simple: { limit: 10, period: 60 } }]`), keyed on `<host>:<CF-Connecting-IP>` so sites sharing one namespace id don't share counters. Over the limit returns 429. No secret. Needs Wrangler 4.36.0 or later, and the framework pins 4.54.0 (INTAKE F9).
- No bot check on upload now. Botpoison server verify needs the Botpoison secret key as a new Worker secret, plus a fresh solution per upload because Formspark also verifies the submit solution and reuse is undocumented. Turnstile is a second bot product with its own widget, secret and CSP origins.
- Worst case (Workers Free, 100k requests/day, published prices): about 100,000 uploads × 15 MiB ≈ 1.5 TB per day. With 30-day expiry storage settles near 45 TB, about $675 per month at $0.015/GB-month, plus about $9 per month of Class A writes over the free million. One IP is held to 14,400 uploads per day by the binding, so this needs about 7 or more IPs. On Workers Paid there is no daily request cap, so a many-IP attacker is bounded only by spend. R2 has no spend or size cap, and budget alerts only email.

## Rejected
- R2 presigned URLs: need an R2 API token in the Worker, expire in at most 7 days and don't work on custom domains (Cloudflare presigned URLs page).
- HMAC-signed expiring links: a new Worker secret, and the uploader receives the signed link anyway, so it adds only the expiry the lifecycle rule gives.
- Cloudflare Access on `/api/files/*`: stops leaked links and file-host abuse, but needs a permanent Access app per upload site (the deploy skill has only temporary emdash gates, `access-gate.ts`, SKILL.md:288-292), owner emails as config, owner login per download and its own teardown. A later upgrade that keeps the same keys.
- Free WAF rate limiting rule: one rule per zone, 10-second period, counted by IP, and coverage of workers.dev hosts is undocumented.
- Lifecycle by prefix per day folder: a whole-bucket rule is simpler and covers every key.

## Evidence
- better-than-training, https://developers.cloudflare.com/r2/pricing/ (updated 2026-10-01, read 2026-10-15): $0.015/GB-month, Class A $4.50/million, Class B $0.36/million, free 10 GB-month, 1M Class A, 10M Class B, no egress charge.
- better-than-training, https://developers.cloudflare.com/r2/platform/limits/ (updated 2026-06-08): bucket storage and object count unlimited. https://developers.cloudflare.com/billing/manage/budget-alerts/ (updated 2026-05-29): alerts "do not pause or cap usage".
- better-than-training, https://developers.cloudflare.com/r2/buckets/object-lifecycles/ (updated 2026-04-21): expire by age and prefix, removal within about 24 hours. Wrangler commands page (same date): `r2 bucket lifecycle add <BUCKET> [NAME] [PREFIX] --expire-days`, prefix positional.
- better-than-training, https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ (updated 2026-10-12) and changelog 2025-09-19 (GA): `ratelimits` with `namespace_id`, `simple.limit`, `simple.period` 10 or 60. Permissive, eventually consistent, per location. The page advises against IP keys because many users can share one IP.
- better-than-training, https://developers.cloudflare.com/r2/api/s3/presigned-urls/ (updated 2026-08-22): needs R2 API credentials, 7-day max, not usable with custom domains.
- better-than-training, https://botpoison.com/documentation/verifying-solutions/rest-api/ (no date, read 2026-10-15): verify needs the secret key. Single use and double verification are not documented. Turnstile server-side validation (updated 2026-09-16): tokens single use, 300 seconds.
- better-than-training, https://documentation.formspark.io/setup/file-uploads.html (no date, read 2026-10-15): assumes public links, no guidance on private or expiring links.
- better-than-training, repo: lifecycle ensure pattern `admin-emdash-fleet/scripts/run-setup.ts:66-88,135-142`. R2 bucket delete exists only in the restore drill (`run-restore-drill.ts:263-306`). Teardown deletes Workers only.
- model-knowledge (no stronger source searched): the Workers Free 100k/day limit is per account, so an upload flood on one site could 429 every other Worker on that account for the rest of the day.

## Pitfalls and what removes each
- Bucket fills with no end: the lifecycle rule, ensured at bring-up and verified on every deploy. Required probe: lifecycle add plus list read-back on a throwaway bucket (already in deploy-shape probes).
- Browser and Worker limits drift: one shared constants module, and a test that the generated browser script and the Worker read the same values.
- One script floods uploads: the rate limit binding returns 429. Done-criterion: a test that the 11th upload within a minute from one key gets 429. Required probe: deploy a throwaway Worker with the `ratelimits` binding and observe a 429.
- Upload flood blocks other Workers on a Free account: only upload paths reach the Worker (array `run_worker_first`), and the rate limit holds a single source. A many-IP flood still reaches the cap.
- `decodeURIComponent` throws on a malformed name or key (prototype 157, 199): return 400 instead of a Worker exception. Done-criterion.
- Missing `content-length` passes the early check (prototype 153-156): the actual-bytes check still applies, and the Free 100 MB body cap bounds the read.
- Shutdown or teardown leaves files: the lifecycle rule empties the bucket. No new delete path.

## Questions the fork does not ask
- Is the Cloudflare account on Workers Free or Paid? Free caps the attack at 100k/day but lets an upload flood 429 every Worker on the account. Paid removes that blast radius but has no daily cap.
- Should the bucket use the EU jurisdiction (`--jurisdiction eu`) for EU clients' personal data, and does the site's privacy notice need a line on file retention?
- Does the operator want a Cloudflare budget alert as a human-only step? It emails and caps nothing.
