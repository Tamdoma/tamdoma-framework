# storage-abuse, merged notes

Sources: [A](storage-abuse-A.md), [B](storage-abuse-B.md), [C](storage-abuse-C.md). 2026-10-15 at 28d1f011c.

## Q1 options: who can open a file
- Anyone holding the random link, served only by the site Worker's download path (A,B,C). The bucket stays private, with no public bucket access, no r2.dev domain and no listing (B,C). The download keeps attachment, nosniff, noindex and no-store with a server-chosen type (A,B,C). No secret and no recipient account (A,B,C).
  - Reason: the reader is the owner opening a Formspark email, often forwarding it to a supplier. Any scheme that starts from the stored link still means "whoever holds the link" unless the clicker logs in (A,B,C).
  - Cost: a forwarded or leaked link works until the file expires (A,B,C). The site can be used as a short-lived host for allowed file types on the client's domain (A).
- Login-protected download (Cloudflare Access or a password), rejected for now (A,B,C): per-site identity setup, owner login per download, blocks forwarding to suppliers (C), and the deploy skill has only temporary emdash gates (A). It's a later upgrade that keeps the same keys (A).
- R2 presigned URLs, rejected (A,B,C): need an R2 API token, expire in at most 7 days and don't work on custom domains.
- HMAC-signed links, rejected (A,B,C): the uploader gets the signed link anyway, so a new secret buys only an expiry the lifecycle rule already gives.

## Q2 options: retention, field removal and shutdown
- One bucket-wide lifecycle rule set at bring-up with `wrangler r2 bucket lifecycle add`, verified present on later deploys, halting when absent (A,B,C). A and C reuse the list, add, re-list pattern (`admin-emdash-fleet/scripts/run-setup.ts:66-88,135-142`, A).
- Length: 30 days (A,B) vs 90 days (C). 30 bounds abuse residue and kept personal data three times tighter. 90 covers a quote-to-job cycle, and the legitimate storage saving is cents (C).
- Tell the owner: the notification email footer says attachments are deleted after the retention period, using the existing Formspark control field `_email.template.footer` (C, A checked `formspark/INDEX.md:80-90`). B puts the notice beside the picker.
- Worker-side deadline: the download route refuses files older than the retention period even before physical deletion, which lags up to 24 hours (B). A and C accept the lag.
- Field removal, three positions:
  - The framework deletes nothing. The halt text names the bucket, the operator clears the recorded `worker.uploads`, the next deploy drops the routes, and the lifecycle rule empties the bucket. Deleting the empty bucket is an optional manual step (A).
  - The halt clears only after the operator empties and deletes the bucket outside the framework, and prep probes its absence (reusing `deploy-core.ts:2325-2331`) before dropping the record (C).
  - An explicit retire-uploads state: stop writes, keep downloads until files expire, then remove the capability (B). C rejects this as a second renderer mode.
- Shutdown: no new code. Shutdown and teardown never touch buckets (`shutdown-core.ts:205-212`, `teardown-core.ts:852-880`), links die with the Worker, and the lifecycle rule empties the bucket (A,C). B wants an explicit shutdown choice: export then delete objects and bucket, or postpone shutdown until expiry.
- Review-host links: accepted dead at go-live. Review uploads are test data, and go-live tests a production-issued link (A,B,C). C: the review handoff says the review host is not for real leads.
- Rejected (A,B,C): no lifecycle rule, and automatic bucket deletion on field removal. Rejected (C): forcing `keep_enabled` workers.dev to save review links.

## Q3 options: abuse controls and limits
- Kept prototype checks (A,B,C): same-origin Origin check as a browser filter, not authentication (B,C). Extension allowlist pdf, jpg, jpeg, png, webp, dwg, dxf, server type map, actual-bytes size check, empty-body rejection.
- Limits: 15 MiB per file, 5 files per form, attachment optional (A,B,C). One constants source read by both the browser script and the Worker (A,C).
- Rate limit binding, no bot check, no new secret (A,C): per IP 10 uploads per 60 seconds (A,C), plus a site-wide fixed-key 30 uploads per 60 seconds and a looser per-IP download limit (C). A keys on `<host>:<IP>` so sites sharing a namespace don't share counters.
- Daily quota ledger (B): one SQLite Durable Object per site reserves capacity before every R2 write, at most 100 writes per day and 10 GiB outstanding, plus 10,000 reads per day, behind a coarse 60 per minute per site rate limit. It gives a hard storage bound. Cost: a new binding and migration, reconciliation logic, and uploads denied once the quota is spent. B calls it a material expansion needing the operator's choice.
- Rejected (A,B,C): Botpoison verify in the Worker (new secret, the solution exists only at submit after uploads, reuse undocumented), Turnstile (second provider, secret, single-use 300-second tokens, CSP origins), WAF rules (zone-only, one rule on Free, not on workers.dev), Origin check alone.

## Worst case
- Workers Free caps the account at 100,000 requests per day, account-wide (A,B,C). Over the cap the Worker fails closed with 429 while static pages keep serving (C). On Free an upload flood can also 429 every other Worker on that account for the rest of the day (A,B).
- Rate limit pick, worked from Cloudflare's published prices: a many-IP attacker at the Free cap writes about 1.5 TB per day. Sustained a month, storage costs about $340 that month (C), settling near $675 per month with 30-day expiry (A) and higher with 90-day expiry, plus about $9 of Class A writes (A,C). One IP alone is held to 14,400 uploads, about 216 GB, per day (A,C).
- Workers Paid has no daily cap, so the rate limit pick is bounded only by spend (A,B,C). R2 has no spend or size cap, and budget alerts only email (A).
- Quota ledger pick: at most 1.57 GB new per day and 10 GiB stored, about $0.17 per month of storage, but Paid Worker and Durable Object request charges still grow with attempted volume (B).

## Pitfalls and what removes each
- The original filename sits in the key, so a client's name lands in URLs, logs and the Formspark field: key objects as date/UUID/extension and keep the display name in object metadata for Content-Disposition (B,C).
- Bearer keys leak through logs: don't log object keys or file contents (B).
- The lifecycle rule is missing or removed in the dashboard: bring-up adds and verifies it, later deploys halt when absent. Required probe: lifecycle add and list read-back on a throwaway bucket (A,B,C).
- Browser and Worker limits drift: one constants source, plus a test posting an over-limit and a wrong-type file straight at the Worker (A,C).
- One script floods uploads: the rate limit returns 429. Done-criterion: the 11th upload from one key within a minute gets 429. Required probe: a throwaway Worker with a `ratelimits` binding observed returning 429 (A).
- A shared office IP hits the per-IP limit: limits sit far above one visitor's 5 files, and the browser script shows the error and keeps submit working without the file (C).
- `decodeURIComponent` throws on a malformed name or key: return 400 (A).
- The halt has two causes, field removed or forms.yaml stale: the halt text names both and the bucket (C).
- No malware scanning: an accepted cost, stated to the owner (C asks how).

## Open questions raised
- Is the Cloudflare account on Workers Free or Paid? It changes the money bound and the blast radius, and nothing records it (A,B,C).
- One file revoked before expiry (wrong drawing, erasure request): today only by hand in the dashboard (C).
- Every Formspark notification recipient gets working links (C).
- A trade with record-keeping duties longer than the retention period (C).
- Should `zip` join the allowlist for drawing bundles (C)?
- EU jurisdiction bucket for EU clients' personal data, and a privacy-notice line on retention (A).
- Should bring-up require proof of a billing alert (A,C)?

## Where slots differ
- Retention 30 days (A,B) vs 90 days (C).
- Field removal: delete nothing (A), operator deletes the bucket before the halt clears (C), retire state (B).
- Shutdown: no new code (A,C) vs an explicit export-and-delete choice (B).
- Abuse bound: rate limits only (A,C) vs a Durable Object quota ledger (B).
- Worker-side expiry check (B) vs accepting the lifecycle lag (A,C).

## Rebuttals
- B R1, accepted: lifecycle deletion is asynchronous, typically within 24 hours, with no published hard maximum. A: the key keeps its `YYYY-MM-DD` prefix, so the download route can refuse a file past the retention date from the key alone, with no stored timestamp. This adopts B's Worker-side deadline at that cost.
- B R2, accepted: the rate limit binding is per location, permissive and eventually consistent, so 14,400 per IP per day is an idealized single-location figure, not a ceiling. The done-criterion becomes observed throttling under sequential traffic, with no exact rejection count. Only B's ledger gives a hard storage bound.
- B R3, accepted: B proposed test-only review uploads subject to confirming the review workflow takes no real leads. If a real submission used the review host, its link disposition is settled before workers.dev turns off.
- C RB1, accepted: C's $340 was the first month only. At steady state under a sustained Free-cap attack, storage is about $675 per month with 30-day retention and about $2,025 per month with 90-day retention, from the published $0.015/GB-month.
- C RB2, accepted: unscanned files stay an open question, not a settled cost.
- C RB3, accepted: C proposed the rule set and proven at bring-up only. Verifying it on later deploys is A's addition.
