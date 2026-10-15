# Storage and abuse limits

## Question
Q1: Who can open an uploaded file: anyone with the random link, or only through an expiring or protected link?

Q2: How long do files live, and what happens to stored files and links when a site removes its upload field (prep halts naming the bucket) or the site shuts down?

Q3: Which abuse controls guard the upload endpoint (bot check, rate limit, origin check), and what are the framework-wide limits (file types, size cap, file count) shared by the browser script and the Worker?

### Carries
- Prototype gaps: no challenge on upload, no rate limit, no lifecycle rule.
- [deploy shape](deploy-shape.md) Taken 2026-10-15: lifecycle rules are set by `wrangler r2 bucket lifecycle`, not wrangler config. Upload requests count toward the Free 100k/day Worker limit.
- [declaration](declaration.md) Taken 2026-10-15 "1a | 2a |": one field per form, framework-wide limits, attachment always optional, recorded bucket name fixed, prep halts when a recorded bucket matches no declaration.
- Links stored from a review-host submission point at workers.dev and stop working if workers.dev is disabled at go-live (`workers_dev_post_go_live`). Test an issued link after go-live (B).

## Findings
Exchange 2026-10-15 at 28d1f011c: [brief](../slots/storage-abuse-brief.md), [A](../slots/storage-abuse-A.md), [B](../slots/storage-abuse-B.md), [C](../slots/storage-abuse-C.md), [merged with rebuttals](../slots/storage-abuse-merged.md).

- better-than-training · https://developers.cloudflare.com/r2/pricing/ (updated 2026-10-01, read 2026-10-15) · $0.015/GB-month, Class A $4.50/million, Class B $0.36/million, free 10 GB-month, 1M Class A, 10M Class B, no egress charge · sized the worst case (A,B,C).
- better-than-training · https://developers.cloudflare.com/r2/platform/limits/ (updated 2026-06-08) and https://developers.cloudflare.com/billing/manage/budget-alerts/ (updated 2026-05-29) · unlimited bucket size, alerts "do not pause or cap usage" · no outside cap exists, so the design must bound cost (A).
- better-than-training · https://developers.cloudflare.com/r2/buckets/object-lifecycles/ (updated 2026-04-21) · expire by age, bucket-wide or by prefix, deletion asynchronous, typically within 24 hours · lifecycle rule picked by all, Worker-side date check added (B R1).
- better-than-training · https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ (updated 2026-10-12), GA changelog 2025-09-19 · `ratelimits` binding, period 10 or 60, per location, permissive, eventually consistent, IP keys discouraged · rate limit is a filter, not a ceiling (B R2).
- better-than-training · https://developers.cloudflare.com/r2/api/s3/presigned-urls/ (updated 2026-08-22) · needs an R2 API token, 7-day max, not on custom domains · presigned links rejected (A,B,C).
- better-than-training · https://botpoison.com/documentation/verifying-solutions/rest-api/ and https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ (updated 2026-09-16) · both need a secret, Turnstile tokens single use for 300 seconds, Botpoison reuse undocumented · upload bot check rejected (A,B,C).
- better-than-training · https://documentation.formspark.io/setup/file-uploads.html (read 2026-10-15) · assumes public links · random link kept (A,B,C).
- better-than-training · https://developers.cloudflare.com/workers/platform/pricing/ (read 2026-10-15 by B and C) · Free 100,000 requests/day account-wide, Paid $0.30 per extra million with no daily cap · plan decides the money bound (A,B,C).
- better-than-training · repo: lifecycle ensure pattern `admin-emdash-fleet/scripts/run-setup.ts:66-88,135-142`, bucket existence probe `dev-cf-workers-deploy/scripts/deploy-core.ts:2325-2331`, shutdown `dev-cf-pages-deploy/scripts/shutdown-core.ts:205-212` and teardown `admin-satellite-network-decommission/scripts/teardown-core.ts:852-880` never touch buckets, Formspark `_email.template.footer` control field `_shared/libraries/formspark/INDEX.md:80-90`, Access gates are temporary emdash gates only (`dev-cf-workers-deploy/SKILL.md:288-292`).
- No practitioner source was found for this exact composition (B).
- P1 proof 2026-10-15, 17:49 UTC, under the [deploy-shape proof grant](deploy-shape.md#proof-grant) with wrangler 4.143.1 and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` / `TAMDOMA_CF_ACCOUNT_ID`: `wrangler r2 bucket create form-uploads-probe-files` exit 0. `wrangler r2 bucket lifecycle list` showed only "Default Multipart Abort Rule" (7 days). `wrangler r2 bucket lifecycle add form-uploads-probe-files expire-30d --expire-days 30 --force` exit 0. The re-list showed `expire-30d`, enabled, all prefixes, "Expire objects after 30 days", beside the default rule. Cleanup: bucket emptied and deleted, read-back 404 (records in deploy-shape Proofs). Limit: proves the rule is accepted and listed, not that objects actually vanish at 30 days, which is why the download date check stays.
- Rate-limit proof, same run: a 10 per 60 s per-IP binding let 18 of 25 Worker-reached POSTs through right after deploy and 13 of 40 thirty seconds later, returning 429 for the rest. Throttling is real but not exact, matching the Q4 done-criterion.
- Footer submission 2026-10-15, 19:32 UTC, run by the operator from seat A's scratch probe (step S5) under the [deploy-shape proof grant](deploy-shape.md#proof-grant). Headless Chromium on the review host submitted to retained fixture `DflCxYxDi` with a hidden `_email.template.footer` field "form-uploads probe footer: attachments are deleted after 30 days.". Botpoison challenge and session 200, Formspark 302 to the rewritten `/thanks/`, zero CSP violations. Submission 3 of the 4 allowed. Email read-back 2026-10-15, operator screenshots of the 21:33 local notification with the hidden part opened: the email ends with Formspark's standard footer ("You receive this because a member of Tamdoma added this address to the form akrogon-proof-20261010-4, and you accepted.", "Stop these emails"). The probe text is absent. Failed: `_email.template.footer` does not carry custom text.
- Formspark docs, read 2026-10-15 (https://documentation.formspark.io/customization/notification-email.html): `_email.template.footer` is a switch, "Set it to `false` to remove the footer and Formspark logo", and only `false` is documented. `_email.template.title` takes text: "You can change the title of the notification email template." `_email.subject` sets the subject. No plan or guest limit is stated for title or subject. Custom templates exist (visual editor or API) with plan and per-form scope not stated. The Q2 footer line rested on a misread of this page.

## Taken
Operator 2026-10-15: "1a | 2a | 3a | 4a |"

Q1, 1a: anyone holding the random link can open the file until it expires. The owner reads links in the Formspark email and often forwards them, so a link-based scheme is the only one that fits without a login. Binding:
- The bucket stays private, with no public bucket access, no r2.dev domain and no listing. Files are served only by the site Worker's download path.
- Object keys are `YYYY-MM-DD/<uuid>.<ext>`. The sanitized display name lives in object metadata and is used only in the `Content-Disposition` filename, so client names stay out of links, logs and the Formspark field.
- Downloads keep `attachment`, `nosniff`, `x-robots-tag: noindex`, `cache-control: private, no-store` and a server-chosen Content-Type.
- Object keys and file contents are never logged.
- Foreclosed: Cloudflare Access or password login, R2 presigned URLs, HMAC-signed links.

Q2, 2a: files live 30 days. This keeps normal storage at cents and caps how long junk from an attack stays. Binding:
- Bring-up adds one bucket-wide lifecycle rule with `wrangler r2 bucket lifecycle add <bucket> <rule-name> --expire-days 30 --force`, following the list, add if absent, re-list pattern in `admin-emdash-fleet/scripts/run-setup.ts:66-88,135-142`, and halts when the rule is absent after adding.
- The download route refuses a file whose key date is more than 30 days old, because physical deletion is asynchronous with no published maximum.
- Every notification email from an upload form carries a footer, via the Formspark control field `_email.template.footer`, saying attachments are deleted after 30 days.
- The retention days, the lifecycle rule, the download check and the footer text read one framework constant.
- Amended 2026-10-15 by [retention notice](retention-notice.md) Taken: `_email.template.footer` takes no text (failed read-back in Findings), so the notice is the email heading set by `_email.template.title`, built from the same constant.
- Required probe, done 2026-10-15 (Findings, P1): lifecycle add and list read-back on a throwaway bucket, with bucket delete and an absence read-back as cleanup.
- Foreclosed: 90 days, no lifecycle rule.

Q3, 3a: no code deletes uploaded files or buckets. The lifecycle rule empties leftover storage, so a delete path would add risk without need. Binding:
- When a recorded `worker.uploads` matches no declaration, prep halts naming the bucket and both causes: the field was removed, or forms.yaml is missing or stale. The operator confirms removal by clearing the recorded `worker.uploads`. The next deploy drops the upload paths and bindings, and old links stop working then. Deleting the empty bucket stays an optional manual step.
- Shutdown (`dev-cf-pages-deploy/scripts/shutdown-core.ts`) and teardown (`admin-satellite-network-decommission`) are unchanged.
- Uploads are unavailable while Lens review mode is on. The workers.dev host can still issue links outside review mode (bring-up before review, the pre-DNS upload probe), so it takes test submissions only and the review handoff says so. If a real lead used it, the operator saves that lead's files before go-live turns workers.dev off. Go-live tests a production-issued link. Amended 2026-10-15 by [review composition](review-composition.md) Taken.
- Foreclosed: the operator deleting the bucket before the halt clears, a retire-uploads mode, a shutdown export-and-delete step, forcing workers.dev to stay on.

Q4, 4a: rate limits, no bot check and no new secret. It's the smallest control that holds a single script, and the type and size checks stay. Binding:
- The rendered upload config adds Workers `ratelimits` bindings: 10 uploads per 60 seconds per visitor IP, 30 uploads per 60 seconds per site, and a looser per-IP download limit. Keys include the host, so sites sharing a namespace don't share counters. Over the limit returns 429. Wrangler 4.36.0 or later is required, and the deploy skill pins 4.143.1 (`dev-cf-workers-deploy/data/wrangler-version.txt`). The prototype ran 4.54.0.
- Kept prototype checks: the same-origin Origin check as a browser filter, the extension allowlist pdf, jpg, jpeg, png, webp, dwg, dxf, Content-Type from a server map, the actual-bytes size check, empty-body rejection and 405/404 handling. A malformed name or key returns 400 instead of throwing.
- Limits are framework constants in one module read by the Worker handler and the generated browser script: 15 MiB per file in bytes, with the shown text derived from it, and 5 files per form, enforced in the browser only.
- On any failed upload (429, any other non-2xx status, a non-JSON body or a network failure) the browser script shows an upload failure and the form still submits without the files. Widened 2026-10-15 by [review composition](review-composition.md) Taken, because review returns an asset error, not 429.
- Amended 2026-10-15 at the handoff review, operator "1a | 2a |" (Q2, 2a): when one file of a selection uploads and another fails, the links that succeeded stay in the field, the script names the files that failed, and submit is allowed. Reason: the lead keeps the drawing that worked and the client sees what to retry. Foreclosed: clearing every link on any failure.
- Done-criterion: throttling observed under sequential traffic from one key, with no exact rejection count, since the binding is per location and approximate.
- Required probe, done 2026-10-15 (Findings, rate-limit proof, and deploy-shape P3): a throwaway Worker deployed with the `ratelimits` key in its wrangler config returns 429 on the deployed host, joined to the deploy-shape Workers Builds probe.
- Accepted cost: a many-IP attack can reach the Free account cap of 100,000 requests a day, writing about 1.5 TB a day and, sustained, about $675 a month of storage at the published $0.015/GB-month. It can also 429 the account's other Workers for the rest of that day. On Workers Paid there is no daily stop. The operator did not state the plan.
- Foreclosed: a Durable Object daily quota ledger, Botpoison verification in the Worker, Turnstile, WAF rules.
- Not added: an unscanned-files warning in the footer, `zip` in the allowlist, an EU-jurisdiction bucket and a billing alert. Each was offered and not chosen.
