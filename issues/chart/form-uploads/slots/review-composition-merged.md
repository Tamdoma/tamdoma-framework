# review-composition, merged notes

Sources: [A](review-composition-A.md), [B](review-composition-B.md), [C](review-composition-C.md). 2026-10-15 at 28d1f011c. Paths under `.claude/skills/dev-cf-workers-deploy/` unless absolute.

## Q1 options: how uploads and Lens share the entry in review
- Composed kit entry (A,B,C). One shared handler module plus two thin entries: the review entry sends the upload and download paths to the handler and everything else to the unchanged Lens wrapper's `fetch`. The production entry sends them to the handler and everything else to `env.ASSETS.fetch` (A,B,C). Review keeps `run_worker_first: true`, and production keeps the exact path array (A,B,C).
  - Reason: Lens answers every request from ASSETS and rewrites HTML (`kit/lens-review-worker.mjs:29-57`), so upload requests must be dispatched before it (A,B,C). Plain review sites keep byte-identical wrapper bytes and configs (A,B,C).
  - Handler contract: return a `Response` for owned paths and `null` otherwise, without reading the body, so other requests fall through untouched (C, B on not consuming the body). A later video handler is one more call in two small files, with no registry (B,C).
  - Match the owned path before the method, so a wrong method gets the handler's 405, not Lens or a static 404. Upload errors and successes return directly and are never HTML-rewritten (B).
  - Production paths in `run_worker_first` are rendered from the handler module's exported path constants, so config and dispatch can't disagree, with a unit test (C).
  - Cost: two entry files, and every renderer and assert that assumes `main` is Lens learns one upload branch (A,B,C).
- Lens wrapper forwards upload paths, rejected (A,B,C): changes the wrapper bytes in every consumer repo, fails `REVIEW_WRAPPER_MISMATCH` fleet-wide until prep reruns, and puts R2 and rate-limit references into plain sites' review tool.
- One entry with a review flag, rejected (A,B,C): Lens ships in production bundles, and a wrong flag serves Lens pages to visitors.
- Dropping Lens for upload sites, rejected (C): the client tests the form during review.
- A custom ASSETS object impersonating the upload router, rejected (B).

## Q2 options: consumer files and proof
- Copy a fixed kit set into the consumer project root beside the wrapper and byte-check it like the wrapper (A,B,C).
  - Files: the shared handler, the production entry and the review entry (A,B,C). Both entries are always present, so review on, review off and go-live still flip modes by rewriting and committing only `wrangler.jsonc` (C). Files not imported by `main` are not bundled, so the idle entry is harmless (C, Wrangler bundling doc).
  - One owned-file inventory drives copy, byte check and the exact-file commit list (B, C's `uploadInstalledFiles`). A fresh-clone bundle test proves the import graph is complete (B). A dry-run bundle test for both entries with the pinned Wrangler 4.143.1, like `test/deploy-core.test.ts:1359` (A).
  - New halt `UPLOAD_KIT_MISMATCH` beside `REVIEW_WRAPPER_MISMATCH`, which stays and still runs because the review entry imports the wrapper (B,C). Checked at prep, review deploy, bring-up, review-off and go-live (A,B,C, C adds bring-up).
  - `review.wrapper_path` keeps naming Lens. The actual `main` is derived from the capability and recorded in evidence (B,C). No project-deploy schema field from this fork (C).
  - Shared limits: one constants module read by the Worker and the browser script. A puts it in one owned source used by both the build routine and the deploy kit. C puts the paths and limits inside the handler kit file. B installs a browser-safe `public/upload-policy.mjs` and `public/upload-client.mjs`, while saying form wiring belongs to the declaration routine.
  - Cost: three to five more pinned files per upload-site repo, and one new halt code (B,C).
- Install only the current mode's entry and swap files at each flip, rejected (C): flips stop being config-only commits, and a forgotten file fails the remote build instead of a local check.
- Project-owned copies without a byte check, rejected (B,C): fixes never reach live sites, and Workers Builds builds whatever the repo holds.
- Imports pointing back into framework `.claude` paths, rejected (B): a consumer build checkout has no framework.
- Generating entries from strings in deploy-core, rejected (A,C).

## Evidence
- `deploy-core.ts:419-460`: the wrapper and contract are copied to the project root and byte-checked. Prep installs at `:1905`, review deploy re-checks at `:2161` and commits `reviewInstalledFiles` at `:2117-2126` (A,B,C).
- `persistReviewOffSource` (`:2778-2812`) commits only `wrangler.jsonc`, and review-off keeps the wrapper files (A,B,C).
- `assertStaticReviewOffConfig` (`:2759-2770`) checks only absence, and `static_config_proof` is a literal (`:2854`, contracts `:589-592`, `deploy-log.schema.json:19-27`) (A,B,C).
- The static go-live branch writes the durable config without a commit or push (`:3166-3177`) (A).
- Production Builds trigger runs `npx wrangler deploy` from the repo subdirectory (`:2638-2652`) (A). Wrangler bundles `main` and its imports with esbuild (https://developers.cloudflare.com/workers/wrangler/bundling/, read 2026-10-15) (B,C). Workers Builds builds from the connected repo (https://developers.cloudflare.com/workers/ci-cd/builds/configuration/, read 2026-10-15) (B). Static asset routing: `run_worker_first` accepts `true` or a path list, and other requests can still reach the Worker on a miss (https://developers.cloudflare.com/workers/static-assets/routing/worker-script/, read 2026-10-15) (B,C).
- `integrations/lens/README.md:214`: rerunning prep is the wrapper mismatch remedy (C).
- No independent practitioner case for this composition was found (B).

## Pitfalls and what removes each
- Upload paths 404 or get rewritten in review: dispatch before Lens, tested with valid, malformed, wrong-method, expired and throttled requests, and HTML pages still get the Lens scripts exactly once (A,B,C).
- A shared module is missing from the commit, so the remote build can't resolve an import: one inventory for copy, check and commit, plus a fresh-clone bundle test (A,B,C).
- Kit files drift: `UPLOAD_KIT_MISMATCH` at every deploy step, rerun prep as the remedy (A,B,C).
- Review entry lands in production or the reverse: per-mode asserts name the expected entry, and the review-off widget-absent probe still runs (C). `assertReviewConfig` requires R2 and `ratelimits` exactly when uploads are set and forbids them otherwise (C).
- Review-off drops uploads: an upload variant of `assertStaticReviewOffConfig` and a second computed `static_config_proof` variant naming the entry, path array and bindings, with the plain-site branch untouched (A,B,C).
- `turnReviewModeOff` returns early when review is already off (`:2863`), skipping checks: go-live validates the production capability regardless (B).
- A rebuild after go-live loses the entry because the static go-live branch never commits: the review-off commit already carries the upload config, go-live adds only domains, and a repository-triggered rebuild after go-live is probed (A). The domain-attach rewrite keeps the entry, by test (C).
- R2 and rate-limit bindings change at review-off: compare them before and after, changing only entry, routing and Lens (B).
- Binding names differ between renderer and handler: asserted by the same config test as the path list (C).
- Plain sites change: static baseline fixture renders byte-identical configs and commit lists with no upload files (A,C).

## Open questions raised
- How does an upload site that never turns review on get its kit files committed before the first Workers Build (A)? B: install and commit both entries before the first build regardless of review.
- Who upgrades kit bytes on live upload sites: a fleet pass, or the next deploy's prep (B,C)?
- A site-owned asset or route already at an upload path: reject before rendering (B).
- `.mjs` (wrapper precedent) or TypeScript (prototype) for kit files (C).
- A review upload is the same object under the production host after go-live, a rescue path for a real lead caught in review (C).
- EmDash never installs Lens, so this fork builds no EmDash entry (C).

## Where slots differ
- Where the shared limits module lives and how the browser receives it: one owned source for build and deploy (A), inside the handler kit file (C), or deploy-installed browser files under `public/` (B).
- Halt code: a new `UPLOAD_KIT_MISMATCH` (B,C) vs growing the wrapper check (A).
- Byte-check points: C adds bring-up.

## Rebuttals
- B R1, accepted: unchecked copies are rejected because deploy can't prove the imported code matches the kit. Prep installs fixes, byte checks verify them, and the committed build deploys them.
- B R2, accepted: the static go-live branch writes `wrangler.jsonc` without a commit (`deploy-core.ts:3166-3177`), so the repository can keep different domain and workers.dev settings from the deployed config. That is an existing deploy gap, not an upload design question. Uploads require only that the upload entry survives the rewrite and a repository rebuild after go-live, proven after go-live. The domain-durability gap stays with existing deploy ownership.
- C RB1, accepted: browser-facing files are build-owned. Deploy prep runs after the build (`subroutines/prep/emit-deploy-config.md` step 1), so a file it installed under `public/` would miss the deployed dist. The limits module lives once in the framework, the build routine reads it when emitting the browser script, and deploy copies it into the Worker kit set. Deploy installs nothing browser-facing.
- C RB2, accepted: no evidence field records `main` again. The committed `wrangler.jsonc` names it, evidence already carries the config path and installed files, and per-mode asserts verify it.
- A on the open question of sites without review: bring-up commits nothing and only pushes HEAD (`scripts/libraries/repo-provision.ts:246-270`), so prep-installed kit files reach the repo by the same route `wrangler.jsonc` does today. The kit byte check at bring-up and later steps reads the committed HEAD bytes, not the worktree, so an uncommitted or edited kit file halts before the first build.
