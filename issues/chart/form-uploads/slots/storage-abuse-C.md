# Blind notes: form-uploads / storage-abuse (slot C)

Random links, 90-day life, no bot challenge and no new secret. Rate limits and the Workers Free daily cap bound the money, the lifecycle rule bounds the exposure, and a human deletes the bucket when uploads end.

## Q1: Who can open an uploaded file

### Pick

Anyone holding the random link, served only by the site Worker's download path. The bucket stays private: no public bucket, no r2.dev domain. The UUID in the key is the credential. The person who needs the file is the business owner reading a Formspark notification days or weeks later, often forwarding it to a supplier. There is no account or login for that reader anywhere in the system, and any scheme that starts from the stored link still reduces to "whoever holds the link" unless the clicker logs in.

Cost: a forwarded or leaked link works until the file expires (Q2). That window is the accepted risk, bounded by retention.

### Rejected

- R2 presigned URLs: expiry runs from issue time and caps at 7 days, so a link minted at upload is dead when the owner opens an older submission. Minting one at click time needs the Worker in front anyway, which adds nothing over the Worker serving the file. It also needs an R2 API token (access key and secret) that the operator must create.
- Login-protected links (Cloudflare Access or a password): per-site identity setup for a small-business owner, blocks the normal forward-to-supplier flow, and a password would travel in the same email as the link.
- Worker-minted signed links with an HMAC secret: the stored link still grants entry, so the secret buys nothing over the random key. It only adds a secret to provision and rotate.

### Evidence

- Official doc, fetched 2026-10-15, https://developers.cloudflare.com/r2/api/s3/presigned-urls/ : presigned URL expiry is 1 second to 7 days from signing, and signing requires an R2 API token (Access Key ID and Secret Access Key).
- Repo-live, 2026-10-15 at `28d1f011c`: `_shared/libraries/formspark/INDEX.md` rule `botpoison` records that the only reader-side identity in the flow is the Formspark dashboard and notification email; the framework emits no accounts for form recipients.
- Intake-reported, INTAKE F1/F10: prototype keys are `YYYY-MM-DD/<uuid>/<name>`, unguessable but public to the holder, downloads served as attachment with `nosniff`, `noindex`, `no-store`.

### Pitfalls

- The original filename sits in the key (prototype: `tus-kabina-djuric.pdf`), so a client name lands in URLs, logs, and the Formspark field. Removed by keying objects as date/UUID/extension only and carrying the display filename in R2 object metadata for the `Content-Disposition` header.
- A hostile file served back as active content. Removed by keeping the prototype binding: server-side content-type map, `attachment`, `nosniff`, `noindex`, `no-store`. SVG stays off the allowlist.
- Key guessing or scanning: UUID keys plus a uniform 404 and the Q3 download rate limit. The space is too large to scan; the limit only blunts noise.

### Questions the fork does not ask

- How is one file revoked before expiry (wrong drawing sent, erasure request)? There is no framework path. The only way today is an operator deleting the object by key in the dashboard. Decide if that manual path is the accepted answer.
- Formspark notifications can go to several recipients, and every recipient gets working links. Confirm that matches how these businesses share quote requests.

## Q2: How long files live, removal, and shutdown

### Pick

One framework-wide lifecycle rule: delete every object 90 days after upload. Set with `wrangler r2 bucket lifecycle` when the bucket is created at bring-up (deploy-shape Taken: not wrangler config), and bring-up proves the rule is present by listing it. 90 days covers a quote-to-job cycle; the submission is not an archive, the owner downloads what they keep. No per-file extension mechanism.

Field removal: prep keeps halting while a recorded bucket matches no declaration (declaration Taken). The halt clears one way only: the operator empties and deletes the named bucket outside the framework, then prep probes the bucket, finds it gone, and drops the recorded key. The framework never empties a bucket itself, because a stale or missing `forms.yaml` would otherwise destroy client files on a config mismatch. Links die at the removal deploy if the operator proceeds in the other order, so the halt text says so, with the bucket name.

Site shutdown: no new code. The existing shutdown paths delete Workers and disable workers.dev but know nothing about buckets, and with the Worker gone no new uploads arrive, so the lifecycle rule empties the bucket within 90 days of the last upload. An empty bucket costs nothing and holds no data. Someone can delete the empty bucket by hand at any point.

Review-host links: accepted dead. Links issued on workers.dev during review stop working when workers.dev is disabled at go-live. Review submissions are tests; the go-live check tests a fresh production submission link instead, and the review handoff says the review host is not for real leads.

Cost: 90 days of storage is the floor for attacker residue too (Q3 sizing), and an owner who treats Formspark as an archive loses files at day 90.

### Rejected

- Keep files forever (no lifecycle): storage and exposure grow without bound, and shutdown orphans personal data permanently. This is the prototype gap.
- Short life (7 to 30 days): cheaper on paper, but the saving is cents (storage is $0.015/GB-month) and the first owner who opens a six-week-old submission to start a job hits a dead link.
- Framework empties and deletes the bucket automatically on field removal: turns any declaration mismatch into bulk deletion of client files. The human halt is the safety.
- Download-only grace mode after field removal (upload path off, download path stays): a second renderer mode and a second removal step later, to save links the operator just decided to retire. The halt already gives the operator the choice of when.
- Force `workers_dev_post_go_live: keep_enabled` on upload sites to save review links: keeps the workers.dev host serving client files after go-live to protect test submissions.

### Evidence

- Official doc, fetched 2026-10-15, https://developers.cloudflare.com/r2/buckets/object-lifecycles/ : lifecycle rules delete objects after a set age, apply per prefix or bucket-wide, objects stop being billable once deleted, managed by `wrangler r2 bucket lifecycle add|set`.
- Official doc, fetched 2026-10-15, https://developers.cloudflare.com/r2/buckets/delete-buckets/ and https://developers.cloudflare.com/r2/pricing/ : a bucket must be emptied before deletion, the dashboard Empty Bucket action handles any object count, and `DeleteObject`/`DeleteBucket` are free operations.
- Repo-live, 2026-10-15: `dev-cf-pages-deploy/scripts/shutdown-core.ts` deploys a decay build and sets `workersDev: false`; `admin-satellite-network-decommission` stage 2 deletes Worker scripts. Neither touches R2, so today a bucket would outlive both. `dev-cf-workers-deploy/scripts/deploy-core.ts:2331` already probes R2 bucket existence in the EmDash bring-up path, which is the probe the removal halt reuses.

### Pitfalls

- The lifecycle rule is never set, or someone removes it in the dashboard: files live forever and the shutdown argument collapses. Removed by bring-up listing the bucket's rules and halting when the 90-day rule is absent. The deploy-shape Taken already requires a lifecycle-add probe before handoff.
- The owner never learns files expire. Removed cheaply: upload forms set the existing Formspark control field `_email.template.footer` (library rule `control-fields`) to a line saying attachments are deleted 90 days after submission, so every notification email carries the warning.
- Same halt, two causes: field truly removed versus `forms.yaml` missing or stale. The halt text must name the bucket and both causes, so the operator fixes the declaration instead of deleting a live bucket.
- Lifecycle deletion is not instant (typically within 24 hours of expiry per the doc above): day-90 links may work a little longer. Harmless; do not promise exact timing in the email footer.

### Questions the fork does not ask

- Who owns a copy when a bucket is deleted at removal or the site shuts down? Decommission stage 1 snapshots `.spec` deliverables, not bucket contents. If the business must keep drawings, someone downloads them by hand first. State that in the halt text.
- Does any trade using these sites have a record-keeping duty longer than 90 days for submitted drawings? If yes, 90 days is wrong for that trade, and the framework constant needs a stated exception path.

## Q3: Abuse controls and framework limits

### Pick

No bot challenge on the upload endpoint, and no new secret. Controls, in order of value:

1. Server-side limits, rechecked on every request (browser checks are user feedback only): extension allowlist from the sanitized name, size checked on `content-length` and on actual bytes, empty body rejected, stored content-type from the server map. All from the prototype, kept.
2. Workers Rate Limiting binding, generated in the wrangler config with the upload capability: per-IP 10 uploads per 60 seconds, plus one site-wide fixed-key limit of 30 uploads per 60 seconds, plus a looser per-IP download limit. A real visitor uploads at most the file-count cap plus retries, so these numbers sit far above real quote-form traffic.
3. The prototype's same-origin `Origin` check, kept as a free filter. It stops other websites spending the endpoint through visitors' browsers. It is not a security control: one spoofed header defeats it outside a browser, and the design assumes that.

Framework limits stay the prototype's: types `pdf, jpg, jpeg, png, webp, dwg, dxf`, 15 MB per file, 5 files per field. One constants source in the kit stamps both the browser script's values and the Worker's checks, so the two sides cannot drift (declaration Taken: framework-wide limits).

Worst case under this pick, attacker spoofs `Origin` and rotates IPs:

- One IP in one location: 10/min is 14,400 files/day, at 15 MB about 216 GB written. If it sits for the rest of the month that is about 200 GB-months, roughly $3 of storage. Writes stay inside the 1M free Class A operations.
- Site-wide per location: 30/min is 43,200 files/day, about 648 GB/day written.
- Whole site on Workers Free: the 100k requests/day cap fails closed. 100k uploads is about 1.5 TB/day. A one-day burst costs roughly $22 in storage that month and no Worker charges; uploads and downloads fail for the rest of that day while static pages keep serving (only the upload paths run the Worker first). Sustained for 30 days, storage grows toward 45 TB until the 90-day expiry catches up: roughly $340 in storage plus about $9 of Class A operations over the free tier for that month.
- Downloads: egress is free and reads are $0.36 per million after 10M free per month. A leaked link in a loop spends Worker requests from the same capped pool, not bandwidth money.

Cost: a determined attacker can still spend the amounts above and knock out uploads for a day at a time on Free. The pick accepts that instead of buying a challenge system.

### Rejected

- Turnstile on upload: needs a widget and secret key per site created by the operator, tokens are single-use and live 300 seconds so multi-file upload needs token handling per file or batch, and it adds `challenges.cloudflare.com` to the CSP. It spends operator setup on every upload site to prevent a worst case measured in tens of dollars.
- Botpoison verification at the Worker: verifying a solution needs the Botpoison secret key on the backend. That key is operator-owned inside the Formspark dashboard today; putting it in the Worker means the operator pastes a dashboard secret into deploy env, and the solution is only produced at submit time by the SDK, after the uploads already happened. Running the challenge per upload also fights the static sole-submitter flow.
- Cloudflare WAF rate-limiting rules: they live on a zone, so they do nothing on the workers.dev review host, and setting them means zone API work outside the wrangler config the deploy skill already renders.
- Origin check as the only control: one header to spoof, and no bound on request count. It stays only as the free browser-abuse filter.

### Evidence

- Official pricing, fetched 2026-10-15, https://developers.cloudflare.com/r2/pricing/ : Standard storage $0.015/GB-month, Class A $4.50/million, Class B $0.36/million, egress free; free tier 10 GB-month, 1M Class A, 10M Class B per month; storage billed on average daily peak over the month.
- Official pricing, fetched 2026-10-15, https://developers.cloudflare.com/workers/platform/pricing/ : Workers Free allows 100,000 requests per day; Paid includes 10M requests/month then $0.30 per additional million, with no daily fail-closed cap.
- Official doc, fetched 2026-10-15, https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ : the `ratelimits` wrangler binding takes a limit and a period of 10 or 60 seconds, counted within a single Cloudflare location. So per-IP and fixed-key limits bound one location, not a world-wide botnet.
- Official doc, fetched 2026-10-15, https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ : Turnstile tokens expire after 300 seconds, are single-use, and validation requires the widget secret key. Official site, fetched 2026-10-15, https://botpoison.com/documentation/ : the secret key "will exclusively be used on your backend to verify challenge solutions."
- Repo-live, 2026-10-15: `dev-cf-workers-deploy/data/deploy-accounts.schema.json` references secrets only by env-var name, and worker secrets exist today only under the `emdash` account block. Either challenge option adds a new operator-created secret plus registry and env plumbing to the static path.
- Intake-reported, INTAKE F10: prototype already enforces the allowlist and 15 MB cap on both sides, with no challenge, rate limit, or lifecycle rule.

### Pitfalls

- Rate limiting counts per location, so a botnet spread across IPs and locations walks past both limits; the real ceiling is the account request cap. What removes the surprise, not the attack: the sizing above is stated in the client-facing terms of the feature, and the lifecycle rule stops residue accumulating past 90 days.
- Workers Paid removes the 100k/day fail-closed cap. On a Paid account the same attack is bounded only by the per-location limits times the locations used, and storage becomes the bill. Removed only by knowing the plan: if upload sites land on Paid accounts, tighten the site-wide limit and set a Cloudflare billing alert at the account. The accounts registry records no plan today.
- Legitimate visitors behind one shared office IP can hit the per-IP limit together. The browser script shows the error and re-enables submit (prototype behavior), so the failure is visible and the form still sends without the file. The limits above are set well over one visitor's 5 files for this reason.
- Browser and Worker limits drift apart (browser accepts what the server rejects). Removed by stamping both from one kit constants source, and by one test that posts an over-limit and a wrong-type file straight at the Worker, as the prototype suite already does.

### Questions the fork does not ask

- Are the Cloudflare accounts these sites deploy to on Workers Free or Paid? The whole money bound changes with the answer, and nothing in the deploy config records it.
- Who notices an attack: the first signal today is the monthly bill or a failed upload. A bucket-size or billing alert is an account setting the operator owns; decide if bring-up should require proof one exists.
- Uploaded files are unsolicited client files the owner downloads onto their own machine. No malware scanning exists anywhere in this design. Is that accepted in writing, or does the email footer also warn the owner to treat attachments as untrusted?
- Real clients may send `.zip` bundles of drawings. The prototype allowlist excludes them. Adding `zip` costs nothing in serving safety (attachment, server-set type), so ask before the first client bounces off it.
