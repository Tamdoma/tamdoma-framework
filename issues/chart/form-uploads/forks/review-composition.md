# Review mode composition

## Question
Q1: During client review, how do the upload paths and Lens share the site's one Worker entry: a composed kit entry that handles the upload paths first and calls the unchanged Lens wrapper for everything else, or the Lens wrapper itself forwarding upload paths?

Q2: Which upload files does the consumer repo hold for review and production entries, and how does deploy prove they match the kit, given Workers Builds builds from the repo and the Lens wrapper is copied in and byte-checked (`installReviewWrapper`, `assertReviewWrapperMatchesKit`, `deploy-core.ts:435-455`)?

### Carries
- assertReviewConfig requires run_worker_first true and `main` equal to the verified wrapper path (`deploy-core.ts:666-693`). The wrapper is pinned to the kit bytes (`REVIEW_WRAPPER_MISMATCH`, `:435-449`).
- [deploy shape](deploy-shape.md) Taken 2026-10-15 "1a |": upload handler inside the site Worker, upload paths dispatched before Lens in review (A,B,C in its exchange).
- [storage and abuse](storage-abuse.md) Taken 2026-10-15 "1a | 2a | 3a | 4a |": the review config carries the R2 binding and the `ratelimits` bindings, the download route checks the key date, and the review host takes test submissions only.
- The two carries above that put uploads into review are superseded by this fork's Taken.

## Findings
Exchange 2026-10-15 at 28d1f011c: [brief](../slots/review-composition-brief.md), [A](../slots/review-composition-A.md), [B](../slots/review-composition-B.md), [C](../slots/review-composition-C.md), [merged with rebuttals](../slots/review-composition-merged.md).

- better-than-training · repo `dev-cf-workers-deploy/kit/lens-review-worker.mjs:29-57` · the wrapper fetches every request from ASSETS and rewrites HTML · upload paths must be dispatched before it (A,B,C).
- better-than-training · repo `dev-cf-workers-deploy/scripts/deploy-core.ts:419-460,1905,2117-2126,2161` · the wrapper and contract are copied to the project root, byte-checked and committed by exact file · the upload kit reuses this pattern (A,B,C).
- better-than-training · repo `deploy-core.ts:2759-2770,2778-2812,2854` · review-off commits only `wrangler.jsonc`, checks only absence, and writes a literal proof · upload variants needed (A,B,C).
- better-than-training · repo `deploy-core.ts:3166-3177` · the static go-live branch writes the durable config without a commit · existing gap left to deploy ownership (A, B R2).
- better-than-training · repo `scripts/libraries/repo-provision.ts:246-270` · bring-up pushes HEAD and commits nothing · kit check reads committed bytes (A).
- better-than-training · https://developers.cloudflare.com/workers/wrangler/bundling/ and https://developers.cloudflare.com/workers/ci-cd/builds/configuration/ (read 2026-10-15) · Wrangler bundles `main` and its imports, and Builds deploys from the repo · kit files must be committed, and the idle entry is not bundled (B,C).
- better-than-training · https://developers.cloudflare.com/workers/static-assets/routing/worker-script/ (read 2026-10-15) · `run_worker_first` takes `true` or a path list, and misses can still reach the Worker · production falls through to ASSETS (B,C).
- No independent practitioner case found (B).
- S5 review probe 2026-10-15, 19:32 UTC, run by the operator from seat A's scratch probe under the [deploy-shape proof grant](deploy-shape.md#proof-grant), wrangler 4.143.1 and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` / `TAMDOMA_CF_ACCOUNT_ID`. `form-uploads-probe-review` deployed with the kit Lens wrapper as `main`, ASSETS binding and `run_worker_first: true` (exit 0). After 30 s, `POST /_uploads` with a small `.dxf` returned 404 `text/plain; charset=UTF-8`, and `GET /_uploads/<key>` returned 404 `text/html`. Cleanup: script `DELETE` 200, read-back 404. Limits: one sample per method on one asset output with an HTML 404 page. A site whose asset output differs may answer 405, which the browser script treats the same way.

## Taken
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
