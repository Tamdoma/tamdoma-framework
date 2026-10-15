# `form-uploads` / `deploy-shape` — Slot C Blind Notes

## Q1: Does the upload handler live in the site Worker through an explicit deploy capability, or in a separately deployed upload Worker?

### 1. Pick, reason, and cost

- **Pick — `1a`: Put the upload handler in the site Worker through an explicit deploy capability (e.g. `worker.uploads` in `project-deploy.yaml`).**
- **Reason:** Cloudflare Workers Static Assets natively supports selective Worker invocation via `assets.run_worker_first: ["/api/*"]` alongside an `r2_buckets` binding (`UPLOADS`) in the same Worker. Keeping `/api/upload` and `/api/files/*` in the site Worker preserves a single Worker, a single Workers Builds trigger, and a single origin (`connect-src 'self'`, same-origin `Origin` check, zero CORS) across `localhost`, `*.workers.dev` review, and the production custom domain.
- **How `1a` behaves across the four surfaces:**
  1. **Sites without an upload field:** `worker.uploads` is absent. `wranglerConfigFromProject` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:626-639`) and `wranglerGoLiveConfigFromProject` (`:641-649`) remain assets-only (`main_absent: true, assets_binding_absent: true` at `:2854`), creating no R2 bucket and running no Worker script.
  2. **`*.workers.dev` review host (`bring_up` and `review_deploy`):** `bring_up` idempotently creates the R2 bucket (`wrangler r2 bucket create`, matching `allocateEmdashResources` at `deploy-core.ts:2325-2332`) and writes `r2_buckets: [{ binding: "UPLOADS", bucket_name }]`. In `review_deploy` (`review.mode: "on"`), `assets.run_worker_first` is `true` (`deploy-core.ts:659, 683`) so HTML routes receive the Lens widget while `/api/upload` and `/api/files/*` execute against `env.UPLOADS` on the same `<worker>.<subd>.workers.dev` origin.
  3. **At `go_live`:** `turnReviewModeOff` (`deploy-core.ts:2759-2888`) removes the Lens review wrapper and switches `wrangler.jsonc` to the production upload config (`main` = upload worker entry, `assets: { directory, not_found_handling: "404-page", binding: "ASSETS", run_worker_first: ["/api/*"] }`, `r2_buckets: [{ binding: "UPLOADS", bucket_name }]`), triggers the production Workers Build, proves the Lens widget is absent on `workers_dev_url` (`probeReviewWidget(..., "absent")` at `:2834`), and attaches the custom domains.
  4. **Production custom domain:** Static pages and assets do not match `run_worker_first: ["/api/*"]` and are served directly from Cloudflare's static-asset edge with zero Worker invocations; only `POST /api/upload` and `GET /api/files/*` invoke the Worker and read/write `env.UPLOADS`.
- **Effect on `review-composition`:** Does **not** remove `review-composition`; it tee-ups `review-composition` as a narrow composition choice inside the single site Worker (how `main` combines Lens HTML rewriting and `/api/*` during `review_deploy`).
- **Cost:** Revises the static `review_off` proof (`assertStaticReviewOffConfig` at `deploy-core.ts:2759-2770` and `static_config_proof` at `:2854`) so that when `worker.uploads` is declared, `go_live` asserts the upload `main`, `r2_buckets`, and `run_worker_first: ["/api/*"]` instead of `{ main_absent: true, assets_binding_absent: true }` (paralleling the locked `runtime: emdash` entry proof in `emdash-profile.ts:190-232`).

### 2. Rejected option and reason

- **Rejected — `1b`: A separately deployed upload Worker.**
- **Reason:** Fails the same-origin model on `*.workers.dev` and doubles deployment and lifecycle machinery:
  1. **On the `*.workers.dev` review host:** Cloudflare Workers Routes (`example.com/api/*`) require a Cloudflare zone and cannot be mounted onto a `*.workers.dev` subdomain. A separate Worker on `*.workers.dev` lives at a different origin (`https://<upload-worker>.<subd>.workers.dev`), which breaks `connect-src 'self'` (`INTAKE.md` F6), breaks the server's same-origin `Origin` check (`INTAKE.md:150`), requires CORS preflight (`OPTIONS`) handling, and forces the client script to know environment-specific upload hostnames — unless the site Worker proxies `/api/*` via a Service Binding, which still puts a Worker `main` and `run_worker_first: ["/api/*"]` on the site Worker anyway.
  2. **On the production custom domain and at `go_live`:** Requires either a separate subdomain (`uploads.<domain>` with extra DNS cutover, TLS certificate readiness, CORS, and CSP `connect-src` rules) or a zone Route (`<domain>/api/*`) pointing to a second Worker that `dev-cf-workers-deploy` must separately create, deploy, bind to R2, and roll back outside the site's Workers Builds trigger (`deploy-core.ts:2638-2668`).
  3. **For sites without an upload field:** No advantage over `1a`, which already leaves upload-free sites 100% static and Worker-free.

### 3. Evidence

- `operator` · `issues/chart/form-uploads/INTAKE.md:30-36, 85-101, 533` (read 2026-10-15) · The working prototype uses a single Worker with `main: "src/worker.ts"`, `assets: { directory, binding: "ASSETS", run_worker_first: ["/api/*"] }`, and `r2_buckets: [{ binding: "UPLOADS", bucket_name }]`, keeping uploads same-origin under `connect-src 'self'`.
- `operator` · `issues/closed/emdash-cms/emdash-runtime/emdash-deploy-profile/design.md:6-11` (read 2026-10-15) · Locked `deploy-runtime` `1a` foreclosed separate deploy skills and established extending `dev-cf-workers-deploy` while keeping static default unchanged and replacing `main_absent` with an entry proof when a Worker runtime/capability is active.
- `better-than-training` · `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:626-693, 1898-1912, 2325-2332, 2759-2888, 3144-3188` and `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts:94-114` (read 2026-10-15) · `deploy-core.ts` already owns idempotent R2 bucket creation (`wrangler r2 bucket create`), `wrangler.jsonc` rendering for `prep` / `review_deploy` / `go_live`, and `turnReviewModeOff`.
- `better-than-training` · Cloudflare Workers Static Assets — Configuration and Bindings (<https://developers.cloudflare.com/workers/static-assets/binding/index.md>, updated 2026-10-12, read 2026-10-15) · `assets.run_worker_first` accepts an array of glob patterns such as `["/api/*"]`; requests matching `/api/*` invoke the Worker script first, while all other requests follow default asset-first routing without invoking the Worker.
- `better-than-training` · Cloudflare Workers — Routes and Domains & Custom Domains (<https://developers.cloudflare.com/workers/configuration/routing/index.md>, updated 2026-04-23; <https://developers.cloudflare.com/workers/configuration/routing/custom-domains/index.md>, updated 2026-09-29; read 2026-10-15) · Custom Domains attach all paths of a hostname to one Worker, and path-based Routes only exist within a Cloudflare zone (never on `*.workers.dev`), so a second Worker cannot share the `*.workers.dev` review origin without a Service Binding.

### 4. Pitfalls and what removes each

1. **`turnReviewModeOff` at `go_live` strips `main`, `assets.binding`, and `r2_buckets` (`deploy-core.ts:2759-2776`), which would delete the upload Worker on cutover:**
   - *What removes it:* When `worker.uploads` is declared in `project-deploy.yaml`, `turnReviewModeOff` and `wranglerGoLiveConfigFromProject` render the upload Worker config (`main` = upload worker entry, `assets.run_worker_first: ["/api/*"]`, `r2_buckets: [{ binding: "UPLOADS", ... }]`) and assert that `main` is the upload entry (not `lens-review-worker.mjs`) and ` probeReviewWidget(workers_dev_url, "absent")` passes, proven by a unit test on `turnReviewModeOff` and a live `go_live` probe before handoff.
2. **In `review_deploy`, `lens-review-worker.mjs:31` calls `env.ASSETS.fetch(request)` first on every request (`run_worker_first: true`), which returns `404` for `POST /api/upload` and `GET /api/files/*`:**
   - *What removes it:* Settled in the `review-composition` fork so `/api/upload` and `/api/files/*` are dispatched before `env.ASSETS.fetch(request)` whenever `review.mode === "on"` on an upload-enabled project.
3. **Workers Builds remote build fails if `wrangler.jsonc` references an R2 bucket that does not exist yet on the Cloudflare account:**
   - *What removes it:* `bring_up` creates/verifies the R2 upload bucket via `wrangler r2 bucket create` (`deploy-core.ts:2325-2332`) before the initial `wrangler deploy` and before triggering the first Workers Build (`deploy-core.ts:2677`).
4. **Interaction with `video-range` (`issues/chart/video-range/forks/media-delivery.md`) if static sites also need a post-`go_live` Worker for MP4 `Range` requests:**
   - *What removes it:* Designing the static Worker capability in `deploy-core.ts` as an additive route/handler list (e.g. `run_worker_first: ["/api/*"]`, extendable to media paths if `video-range` picks a post-`go_live` Worker) avoids two competing static Worker paths in `deploy-core.ts`.

### 5. Questions the fork does not ask

1. **Bucket naming and lifecycle ownership:** Should `prep` derive `worker.uploads.bucket_name` deterministically from `worker.name` (e.g. `<worker.name>-uploads`, matching `<worker.name>-media` in EmDash) so no extra handoff input is required?
2. **Shared static-Worker contract with `video-range`:** If `video-range` (`#266`) also keeps a narrow Worker after `go_live` on static sites, do `form-uploads` and `video-range` share one kit static Worker entry in `dev-cf-workers-deploy`?
