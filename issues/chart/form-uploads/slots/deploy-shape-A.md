# deploy-shape, slot A notes

Written before reading B or C. Facts gathered 2026-10-15 at 28d1f011c plus Cloudflare docs read 2026-10-15.

## Pick: site Worker capability
Only a site whose forms declare a file field deploys `main` (a kit entry) with `assets.binding: ASSETS`, `run_worker_first: ["/api/upload", "/api/files/*"]` and one `r2_buckets` binding. Every other site renders the same static config as today.
- Reason: upload and download stay same-origin on the workers.dev review host and on the production domain, so `connect-src 'self'` already covers them (INTAKE F6), there's no CORS, and the stored links point at the host the form ran on. It's one Worker and one deploy per site, and it follows the emdash lock (an explicit capability in the existing skill, with a separate deploy skill ruled out).
- Cost: the static contract "no Worker after go-live" becomes conditional. `assertStaticReviewOffConfig` (`deploy-core.ts:2759-2770`) rejects `main`, `assets.binding` and `run_worker_first`, `static_config_proof` is a hardcoded literal (`deploy-core.ts:2854`), and the go-live renderer has no bindings (`deploy-core.ts:641-649`). All three need an upload-aware branch. Review needs one composed entry, because `main` is a single file and the Lens wrapper is pinned to the kit (`REVIEW_WRAPPER_MISMATCH`, `deploy-core.ts:435-449`).

## Rejected
- Separate upload Worker on a Route (`example.com/api/*`). In production, Routes win over a Custom Domain on the same hostname (better-than-training, https://developers.cloudflare.com/workers/configuration/routing/routes/, updated 2026-06-01, read 2026-10-15: "Routes can fetch() Custom Domains and take precedence if configured on the same hostname"). But on the review host each Worker gets its own `<name>.workers.dev` hostname (workers-dev page, updated 2026-09-22), so review uploads go cross-origin. That needs CORS, a review-only connect-src origin and links that differ between review and production. It also adds a second Worker to deploy, route, build and delete per site, and the deploy skill has none of that machinery today. Routes also need a zone, so this doesn't work before go-live.
- Service binding from the site Worker to an upload Worker. The site Worker still needs `main` to forward `/api/*`, so it pays the site-Worker cost and adds a second Worker.

## Evidence
- better-than-training, `deploy-core.ts:626-661`: the static, go-live and review renderers. Review spreads static and adds `main` plus `run_worker_first: true` (`:658-659`).
- better-than-training, `kit/lens-review-worker.mjs:29-33`: the wrapper sends every request to `env.ASSETS.fetch` and passes non-HTML through. It has no route table.
- better-than-training, `scripts/libraries/emdash-profile.ts:93-119`: emdash renders `main` and R2 but no `assets`. No renderer emits both assets and a binding today.
- better-than-training, `_shared/libraries/cf-workers-deploy/index.ts:94-114`: the shared renderer also serves Pages deploy (`dev-cf-pages-deploy/scripts/deploy-core.ts:249`) and shutdown (`shutdown-core.ts:205`), so upload fields go in the Workers path, not the shared renderer.
- better-than-training, https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ (updated 2026-04-23, read 2026-10-15): "Requests to static assets are free and unlimited". With `run_worker_first`, matching requests "will always invoke your Worker script". On Free plan overflow those requests get a 429.
- better-than-training, https://developers.cloudflare.com/r2/buckets/object-lifecycles/ (updated 2026-04-21, read 2026-10-15): lifecycle rules are set by dashboard or `wrangler r2 bucket lifecycle add|set`, not in wrangler config.

## Pitfalls and what removes each
- `run_worker_first: true` in production would bill every page view and hit the Free 100k/day limit. Fix: production uses the array form for the two upload paths only. A done-criterion checks the rendered go-live config.
- Sites without uploads drift. Fix: a done-criterion that the rendered prep, review and go-live configs for a site without a file field are byte-identical to today's.
- The proof literal lies. Fix: compute `static_config_proof` from the rendered config, with an upload variant that proves main, binding and the path list.
- Unproven outside operations (INTAKE F9). Required probes before handoff: Workers Builds deploy with main, assets and R2 on a throwaway Worker, an R2 bucket create and delete, and a lifecycle rule add.
- Adding `routes` turns off workers.dev unless it's set explicitly (workers-dev page). The renderer already sets it explicitly (`index.ts:113`). Keep it that way.

## Questions the fork doesn't ask
- Hub join mode (`dev-cf-workers-deploy/SKILL.md:219`, many offers on one Worker): is a site with uploads excluded from joining a hub, or does the hub Worker gain the capability?
- video-range's media-delivery fork may also need a Worker on static sites after go-live. Should both use this one capability (path patterns plus handler modules), so the framework doesn't grow two?
- How does deploy learn that a site declares uploads? Through a build-emitted manifest rather than reading forms.yaml, which keeps forms.yaml's single writer (declaration fork).
- Review composition narrows to the shape of one composed entry: `/api/*` goes to the upload handler and everything else to the Lens wrapper logic. The fork stays open but small.
