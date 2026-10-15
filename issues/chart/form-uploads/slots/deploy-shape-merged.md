# deploy-shape, merged notes

Sources: [A](deploy-shape-A.md), [B](deploy-shape-B.md), [C](deploy-shape-C.md). 2026-10-15 at 28d1f011c.

## Q1 options
- Site Worker with an explicit upload capability in the existing deploy skill (A,B,C). Only an upload-declaring site renders `main`, `assets.binding: ASSETS`, Worker-first upload paths and one R2 binding. Plain static sites stay unchanged and Worker-free (A,B,C).
  - Reason: same origin on workers.dev review and on the production domain, so there's no CORS and no environment-specific host (A,B,C). It's one Worker, one release and one Workers Builds trigger (A,B,C), and it matches the emdash lock that extends the existing skill (A,B,C).
  - Cost: "review off" no longer means "no Worker". `assertStaticReviewOffConfig` (`deploy-core.ts:2759-2770`), the hardcoded `static_config_proof` (`:2854`), the go-live renderer (`:641-649`) and the config rewrite at domain attach (`:3170-3174`, B) need an upload-aware branch that proves entry, binding and paths while Lens is absent (A,B,C).
- Separate upload Worker, rejected (A,B,C). Routes need a zone and can't mount on the site's workers.dev host, so review uploads go cross-origin with CORS, a review-only CSP origin and environment-specific hosts (A,B,C). It adds a second deploy, build, route, rollback and deletion lifecycle per site that the skill doesn't have (A,B,C). A service-binding proxy still needs `main` on the site Worker (A,B,C).
- Uploads inside the Lens wrapper or a hand-edited wrangler `main`, rejected: review-off and later builds regenerate the config and drop it (B).
- A third runtime or a separate deploy skill, rejected: it conflicts with the existing-skill lock. The shared renderer must not gain upload behavior, since Pages deploy and shutdown also call it (`_shared/libraries/cf-workers-deploy/index.ts:94-114`, A,B).

## Evidence
- `deploy-core.ts:626-661`: static, go-live and review renderers. Review adds `main` and `run_worker_first: true` (A,B,C). `:435-449` pins the wrapper to the kit (A,B).
- `kit/lens-review-worker.mjs:29-33`: every request goes to `env.ASSETS.fetch`, with no route table, so upload paths would 404 under the bare wrapper in review (A,C).
- `emdash-profile.ts:93-119`: emdash renders `main` and R2 without assets, and must not be overwritten by the upload entry (A,B).
- `deploy-core.ts:2325-2332`: idempotent `wrangler r2 bucket create` already exists for emdash allocation (C).
- Cloudflare static assets routing and billing (updated 2026-10-12 and 2026-04-23, read 2026-10-15): array `run_worker_first` invokes the script only for matching paths, and other assets stay free and unlimited (A,C). Matching requests count toward the Free 100k/day limit, with 429 on overflow (A).
- Cloudflare routes (updated 2026-06-01) and workers.dev (updated 2026-09-22) pages: Routes need a zone, and each Worker gets its own workers.dev host (A,B,C).
- R2 lifecycle rules are set by dashboard or `wrangler r2 bucket lifecycle`, not in wrangler config (A).
- The Cloudflare 2025-04-08 full-stack Workers post (vendor, not independent) supports frontend, API and storage in one Worker. No independent practitioner account was found for this review/go-live constraint (B).

## Pitfalls and what removes each
- Review-off or the next build drops uploads: an upload-aware branch through prep, bring-up, review, review-off, go-live and a repository-triggered rebuild, plus a live go-live probe (A,B,C).
- Upload paths 404 in review because the wrapper sends everything to ASSETS: one composed review entry dispatches the upload paths first (A,B,C). This is the narrowed review-composition fork.
- Production `run_worker_first: true` bills every page view and hits the Free limit: production uses the path array only (A,B,C). Review keeps `true` (B).
- Upload code swallows all of `/api/*`: reserve the exact upload and download paths (A,B). C used `/api/*`.
- CSP blocks same-origin uploads: once Botpoison emits an explicit connect-src (`write-policy.ts:147-158`), `default-src 'self'` no longer covers fetch, so an upload declaration must contribute `connect-src 'self'` (B, A checked). Proven in a browser with the generated enforced headers (B).
- Plain sites drift: rendered prep, review and go-live configs for a site without a file field stay byte-identical (A,C).
- The first Build fails on a missing bucket: bring-up creates or verifies the bucket before the first deploy (C).
- Worker responses don't get static `_headers`: upload responses declare their own headers (B).
- Unproven outside operations: a throwaway Worker deploy with main, assets and R2 through Workers Builds, R2 bucket create and delete, and a lifecycle rule add are required probes before handoff (A,B,C).

## Open questions raised
- video-range may also need a static-site Worker after go-live. Build one capability (path list plus handler modules) rather than two (A,B,C). B says not to build a generic plugin system or video routing here.
- What does deploy read to know a site has uploads? C suggests `worker.uploads` in project-deploy.yaml, A suggests a build-emitted manifest, and B wants one authoritative declaration. This goes to the declaration fork.
- Hub join mode (`SKILL.md:219`): is an upload site excluded from joining a shared hub Worker (A)?
- Static-to-EmDash conversion of an upload site: refuse it until emdash-scope settles (B).
- Uploaded links that point at workers.dev from review submissions stop working if workers.dev turns off at go-live. Test an issued link after go-live (B). This goes to storage-abuse.
- Bucket naming: derive `<worker.name>-uploads` so no extra input is needed (C).

## Where slots differ
- Exact upload paths (A,B) vs `/api/*` (C).
- The source of the declaration: project-deploy.yaml (C), a build manifest (A), or open (B).

## Rebuttals
- C: no disagreement.
- B R1, accepted: a separate upload Worker could expose one stable upload hostname for both review and production, so the cost is CORS plus a second lifecycle, not a review-only origin. B's option included that hostname.
- B R2, accepted: the array form runs the Worker first for matching paths, ordinary asset hits bypass the Worker, and unmatched requests can still invoke it. The entry must handle unmatched paths by falling through to ASSETS, and the array is not an access boundary.
