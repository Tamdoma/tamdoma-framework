# Design: upload-kit

## Binding decisions, verbatim
Source chart: issues/chart/form-uploads (CHART.md, INTAKE.md). Each fork's Taken section that touches this leaf follows verbatim. Taken lines that call a probe "pending" or "required before handoff" ran on 2026-10-15. Their records are in the fork Findings and in deploy-shape Proofs, linked from readiness.yaml `proofs`. The operator dropped the custom-domain host of the proof grant ("1a", botpoison-csp Findings).

Exclusions for this leaf: deploy renders, review-off and go-live proofs, bucket creation, the lifecycle rule, the go-live probe, kit copy and byte checks belong to upload-deploy-record and upload-deploy-config. The browser script, the declared field and the email heading belong to upload-form-declaration. Scope halts belong to upload-scope-guards. The composed review entry and the separate handler file were dropped (review-composition Q1 and Q2). The later EmDash dispatch in emdash-scope is not built.

### Fork: deploy-shape (issues/chart/form-uploads/forks/deploy-shape.md)

#### Taken
Operator 2026-10-15: "1a |"

Q1, 1a: the upload handler runs inside the site Worker as an explicit capability of the existing deploy skill, only for sites whose forms declare a file field. Uploads and downloads stay same-origin on the workers.dev host and the production domain, with one Worker and one deploy per site. Uploads are unavailable while Lens review mode is on. Binding:
- A site without a file field renders prep, review and go-live configs byte-identical to today's, with no Worker, binding or bucket.
- An upload site keeps its entry, ASSETS binding, upload paths and R2 binding through prep, bring-up, review-off, go-live and a repository-triggered rebuild. Review renders today's Lens config unchanged. The review-off assertion (`deploy-core.ts:2759-2770`), `static_config_proof` (`:2854`), the go-live renderer (`:641-649`) and the domain-attach rewrite (`:3170-3174`) prove these for upload sites. The shared renderer (`_shared/libraries/cf-workers-deploy/index.ts:94-114`) stays unchanged.
- Production `run_worker_first` lists only the exact upload and download paths. Any other request that reaches the entry falls through to ASSETS.
- An upload declaration contributes `connect-src 'self'` to the generated CSP.
- Required probes before handoff, done 2026-10-15 (Findings P1 to P3): a throwaway Worker with main, assets and R2 deployed through Workers Builds, R2 bucket create and delete, and an R2 lifecycle rule add.
- Amended 2026-10-15 by [review composition](review-composition.md) Taken: review was removed from the phases that carry uploads, and the composed review entry was dropped.
- Foreclosed: a separate upload Worker, a service-binding proxy, uploads inside the Lens wrapper or a hand-edited `main`, a third runtime or a separate deploy skill.

### Fork: storage-abuse (issues/chart/form-uploads/forks/storage-abuse.md)

#### Taken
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

### Fork: review-composition (issues/chart/form-uploads/forks/review-composition.md)

#### Taken
Operator 2026-10-15, after asking "But why would the client even upload anything there? They only upload to lens.": "1a | 2a"

Final shape checked by B and C: [brief](../slots/review-composition-final-check-brief.md), [B](../slots/review-composition-final-check-B.md), [C](../slots/review-composition-final-check-C.md). All their points were accepted into the binding below.

Q1, 1a: no uploads during Lens review. The owner gives feedback in Lens and has no reason to send drawings through the site form during review, so review stays exactly as today and the composed review entry is not built. Binding:
- Review renders today's Lens config for every site: `main` is the Lens wrapper, ASSETS binding, `run_worker_first: true`, no R2 and no `ratelimits`. The review renderer builds from the plain static shape, so an upload site's review config is byte-identical to a plain site's. `assertReviewConfig` and the wrapper install and check are unchanged.
- Upload fields (the upload entry as `main`, ASSETS binding, exact path array, R2 and `ratelimits` bindings) go into both deploy-core renderers for upload sites. Prep, bring-up and review-off use the pre-cutover render with no routing keys (`wranglerConfigFromProject`, `deploy-core.ts:626-638`). Go-live and the domain-attach rewrite use the go-live render (`:641-649`, `:3170-3174`). Review-off never uses the go-live render, so domains don't attach early and workers.dev stays up for the probe.
- During review an upload request reaches Lens, which returns the ASSETS error (404 page or 405, depending on the asset output). The browser script treats any failed upload as a failure and still allows submit without files (storage-abuse Taken Q4, widened). A test runs this through the real Lens config, and the pre-handoff probe records the observed status.
- Before the first DNS mutation, go-live runs one upload probe whether review was on, already off or never enabled: POST a small allowed file to `config.worker.workers_dev_url` with `Origin` set to that origin, then GET the returned link and check the download headers. With review on, it runs after the fresh review-off build and the existing widget-absent probe. The probe object stays until the lifecycle rule removes it. After domain attach, the production-issued link test stays.
- Review-off and go-live prove the upload config: an upload variant of `assertStaticReviewOffConfig` and a computed `static_config_proof` variant naming the entry, path array and bindings. The plain-site branch and proof stay unchanged.
- Foreclosed: a composed review entry, uploads inside the Lens wrapper, a review flag inside one entry, dropping Lens for upload sites.

Q2, 2a: the upload kit is copied into the site repo and checked like the Lens wrapper. Binding:
- Two files at the project root beside the wrapper: one upload Worker file (handles the exact paths, else `env.ASSETS.fetch`) and one upload settings file it imports. The operator was shown three files. The separate handler existed only for the review entry.
- The settings file is the single home for the exact upload and download paths, the R2 and `ratelimits` binding names, the file types, the per-file size in bytes, the file count and the 30 retention days. The deploy renderer reads paths and binding names from it, bring-up reads the retention days for the lifecycle rule, the Worker imports it, and the build routine reads the framework's copy to emit the browser script and email footer. Deploy installs nothing browser-facing.
- Amended 2026-10-15 by [retention notice](retention-notice.md) Taken: the email notice is the heading set by `_email.template.title`, not a footer.
- Prep copies both files for upload sites only. One owned-file inventory drives copy, byte check and the exact-file commit lists (review deploy, review-off).
- New halt `UPLOAD_KIT_MISMATCH`, registered beside `REVIEW_WRAPPER_MISMATCH`. Working-file bytes are checked against the framework originals before every local deploy or staging step (prep, bring-up, review deploy, review-off, go-live). Committed HEAD bytes are checked before every push or remote build the skill starts (bring-up, review deploy, review-off).
- Bring-up commits nothing and pushes HEAD (`scripts/libraries/repo-provision.ts:246-270`), so the kit files reach the repo by whatever commits prep's `wrangler.jsonc` today. Bring-up's HEAD check halts naming any uncommitted kit file before its first local deploy (`deploy-core.ts:2627-2638`) and push.
- Plain sites render byte-identical configs and commit lists in every phase, by test.
- Foreclosed: unchecked project-owned copies, imports into framework `.claude` paths, entries generated from strings.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- Tests call the Worker module's `fetch(request, env)` directly in the repo's bun test runner, with in-memory fakes for the R2 binding (`put`, `get`, `head` with custom metadata), the `ratelimits` bindings (`limit({ key })` returning `{ success }`) and ASSETS. Real bindings, Workers Builds and the 429 on a deployed host were proven at charting (P2, P3), so the leaf deploys nothing.
- No auth exists to mock. The `Origin` check is a browser filter, and possession of the random link is the access model (storage-abuse Q1).
- Done-criterion 3 asserts that 429 appears once the fake limiter reports the limit and that the keys include the host. It asserts no exact count.
- Each refusal in done-criteria 2 and 4 is a written criterion, not a planning-time addition.

## Leaf architecture
Owned surfaces, all under `.claude/skills/dev-cf-workers-deploy/`:
- `kit/upload-settings.json` and `kit/upload-worker.mjs`. Deploy later copies both to the project root beside the Lens wrapper, where Wrangler bundles `main` and its JSON import, so the Worker imports `./upload-settings.json`. (C)
- Settings keys, stable because three other leaves read them (C): `uploadPath`, `downloadPrefix`, `r2Binding`, `rateLimits` (`uploadIp`, `uploadSite`, `downloadIp`, each `{ binding, namespaceId, limit, period }`: 10 per 60 s, 30 per 60 s, and a looser download limit), `types` (extension to Content-Type), `maxFileBytes` (15728640), `maxFiles` (5), `retentionDays` (30).
- One way to read the settings everywhere: a JSON import. Wrangler bundles it into the Worker, and deploy-core and the build import the framework copy at `kit/upload-settings.json`. (C)
- Upload wire format: raw body plus URI-encoded `x-file-name`, as the prototype (`issues/chart/form-uploads/INTAKE.md:30,157,264`). The charting probe's multipart stand-in is not the contract. The size check counts bytes while streaming the body and stops at the cap, so an oversized body is never buffered whole. (A,C)
- Rate-limit keys: `<host>:<ip>` per IP and `<host>` per site, with the IP from `cf-connecting-ip`.
- Retention check: the key's `YYYY-MM-DD` against the request's UTC date, refused when older than the retention days.
- Tests in `test/`, run by `bun run test:cf-workers-deploy`, which `framework:verify:core` includes.

Open for the plan:
- The path values, binding names, namespace IDs and download limit value. The charting probe used `/_uploads` and `/_uploads/*`, `UPLOADS`, `UPLOAD_IP_LIMIT` 911101 and `UPLOAD_SITE_LIMIT` 911102.
- The display-name sanitizing rule and the status codes for refusals other than 400, 404, 405 and 429.
