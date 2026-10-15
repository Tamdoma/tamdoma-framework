# Blind notes: form-uploads / review-composition (slot C)

One handler module, two thin kit entries, Lens bytes untouched. Production entry falls through to ASSETS, review entry falls through to Lens, and mode flips still rewrite only `wrangler.jsonc`.

## Q1: How upload paths and Lens share the entry in review

### Pick

A composed kit entry. Three new kit files beside the existing wrapper:

- `kit/form-uploads.mjs` — the handler plus the framework constants (paths, types, size, retention days). Exports `handleUploadRequest(request, env)` returning a `Response` for `/api/upload` and `/api/files/<key>`, and `null` for everything else.
- `kit/form-uploads-worker.mjs` — production entry: handler first, else `env.ASSETS.fetch(request)`.
- `kit/form-uploads-review-worker.mjs` — review entry: handler first, else the Lens wrapper's `fetch`, imported unchanged from `./lens-review-worker.mjs`.

The handler must run first for a functional reason, not ordering taste: Lens answers every request by fetching it from ASSETS, so an upload POST reaching Lens would go to static assets and fail. Review keeps `run_worker_first: true` (Lens needs every HTML page); the review config adds the `r2_buckets` and `ratelimits` bindings (storage-abuse Taken), which Lens simply ignores. Production keeps the exact-path `run_worker_first` list from deploy-shape Taken, rendered from the handler module's path constants so config and dispatch cannot disagree.

The `Response | null` contract is the whole extensibility story: if video-range later needs a media handler in the same entries, it is one more call in two five-line files. No registry, no plugin system.

Cost: two entry files to keep instead of one, and every renderer and assert that assumes `main` is the Lens wrapper learns one upload branch.

### Rejected

- Lens wrapper forwards upload paths itself: prep installs that wrapper into every non-EmDash site and byte-pins it, so editing it changes bytes in every consumer repo, forces a prep rerun fleet-wide, and puts R2 and rate-limit references inside the review tool of plain sites that have no such bindings. Lens stays a review-only CSP/HTML tool.
- One entry for both modes with a config flag to skip Lens in production: Lens code and its contract ship inside the production bundle, and one wrong flag value serves Lens-injected pages to real visitors. Two thin entries make the wrong mode a wrong `main`, which the asserts below catch by name.
- Production entry in review too, Lens dropped for upload sites: upload sites lose client review, which is the phase where the client tests the form.

### Evidence

- Repo-live, 2026-10-15 at `28d1f011c`: `kit/lens-review-worker.mjs` default-exports one `fetch(request, env)` that calls `env.ASSETS.fetch(request)` and transforms only `text/html`. It is directly callable by a composing entry, and it already imports a sibling `./review-csp-contract.ts`, proving multi-file entries bundle from the consumer repo today.
- Repo-live, 2026-10-15: `deploy-core.ts:1905` installs the wrapper at prep for every non-EmDash site; `:651-663` builds the review config by spreading the static config and overriding `main`, `binding`, `run_worker_first`; `:666-693` `assertReviewConfig` pins `main` to the verified wrapper path.
- Official docs, fetched 2026-10-15: Wrangler bundles `main` and its imports with esbuild (https://developers.cloudflare.com/workers/wrangler/bundling/), and `assets.run_worker_first` accepts `true` or an exact path list such as `["/oauth/callback"]` (https://developers.cloudflare.com/workers/static-assets/routing/worker-script/).

### Pitfalls

- Dispatch drift: the path list in wrangler config and the paths in the handler are spelled twice. Removed by rendering both from the handler module's exported constants; `deploy-core.ts` already imports kit-adjacent code, and a unit test asserts the rendered list equals the module's paths.
- The review entry lands in production (or the reverse): removed by asserts that name the expected entry per mode (Q2 list), plus the existing widget-absent probe at review-off, which fails if Lens is still serving.
- Lens widens the served CSP at review while the browser upload script fetches same-origin: the shipped policy already carries `connect-src 'self'` for upload forms (declaration Taken), so no `integrations/lens` contract change is needed. One review-mode end-to-end upload on workers.dev is the probe; the review host takes test submissions only (storage-abuse Taken).
- A non-upload POST (the Formspark form posts cross-origin, never to the Worker) falls through composed entry to Lens exactly as today, because the handler returns `null` without consuming the request.

### Questions the fork does not ask

- Review and production share one recorded bucket, so a file uploaded during review is the same object under the production host after go-live: the workers.dev link dies, but the same key on the production domain serves for up to 30 days. That is both a rescue path for a real lead caught in review and a surprise worth stating in the review handoff, not discovering later.
- When the handler kit changes, already-live upload sites keep old bytes until someone reruns prep per site (same as today's wrapper remedy in `integrations/lens/README.md`). Is there a fleet pass for that, or do live sites only update on their next deploy?

## Q2: Files the consumer repo holds, and the kit proof

### Pick

Upload sites hold all three new files at the project root, beside `lens-review-worker.mjs` and `review-csp-contract.ts`, installed by prep on the same pattern: `form-uploads.mjs`, `form-uploads-worker.mjs`, `form-uploads-review-worker.mjs`. Both entries are always present, so review on, review-off, and go-live still flip modes by rewriting and committing only `wrangler.jsonc`, exactly as `persistReviewOffSource` does today. The entry not named by `main` is inert; Workers Builds bundles only what `main` imports.

Proof reuses the Lens mechanism, no new kind of check:

- `installUploadKit` beside `installReviewWrapper` at prep (only when `worker.uploads` is recorded), copying the three files and byte-verifying them.
- `assertUploadKitMatchesKit` beside `assertReviewWrapperMatchesKit`, halting with a new code `UPLOAD_KIT_MISMATCH`, run at prep install, `review_deploy`, bring-up worker-establish, review-off, and go-live — every place a config naming an upload entry is deployed from the repo or the local tree.
- The review commit exact-files list and review evidence `affected_files` gain the three names through one `uploadInstalledFiles` helper next to `reviewInstalledFiles`.

Config plumbing, all inside `deploy-core.ts`; the shared renderer stays unchanged (deploy-shape Taken):

- `wranglerConfigFromProject` becomes upload-aware: with `worker.uploads` it returns the production upload config (production entry as `main`, ASSETS binding, exact `run_worker_first` list, `r2_buckets`, `ratelimits`). The review renderer then only swaps `main` to the composed entry and `run_worker_first` to `true`, its existing spread shape. Entry paths are derived from constant file names at the project root, like `reviewWrapperName`; `review.wrapper_path` keeps naming the Lens wrapper, so no project-deploy schema field is added by this fork.
- `wranglerGoLiveConfigFromProject` wraps its current output the same way for upload sites, which also covers the domain-attach rewrite that calls it twice.

Cost: three more files byte-pinned per upload-site repo, and one new halt code registered in both halt tables.

### Rejected

- Install only the entry for the current mode, swapping files at review-off and go-live: mode flips stop being config-only commits, every flip gains file add/remove in the exact-files lists, and a flip that forgets a file fails the remote build instead of a local assert.
- Generate the entries into the repo from strings in `deploy-core.ts`: the kit file pattern already exists, keeps the code readable and testable as files, and byte-compare needs a source file anyway.
- Hand the entries to the consumer as project-owned code (no byte check): Workers Builds would build whatever the repo holds, and handler fixes would never reach live sites. The wrapper precedent is byte parity with prep rerun as the remedy.
- Put the handler under `src/` with the Astro project: the wrapper and its contract already sit at the project root beside `wrangler.jsonc`, and relative imports between entry, handler, wrapper, and contract only resolve as siblings. A second location splits that set for no gain.

### Evidence

- Repo-live, 2026-10-15: `installReviewWrapper` and `assertReviewWrapperMatchesKit` (`deploy-core.ts:435-461`) copy the wrapper and `integrations/lens/review-csp-contract.ts` to the project root and byte-compare both, halting `REVIEW_WRAPPER_MISMATCH`; `runReviewDeploy` re-asserts before rendering (`:2161`) and commits `reviewInstalledFiles` in the exact-files list (`:2114-2125`, `:2188-2192`). `integrations/lens/README.md:214`: rerunning prep is the stated remedy for mismatch.
- Repo-live, 2026-10-15: `persistReviewOffSource` (`:2782-2811`) commits only `WRANGLER_CONFIG_NAME`; `_shared/libraries/cf-workers-deploy/index.ts:94-114` renders name, compatibility date, assets, routes, workers_dev and nothing else, so `main`, `r2_buckets`, and `ratelimits` must be composed in `deploy-core.ts`.
- Official doc, fetched 2026-10-15, https://developers.cloudflare.com/workers/wrangler/bundling/ : Wrangler bundles the `main` module and its imports into one upload; files not reachable from `main` are not in the bundle. That is what makes the idle second entry in the repo harmless.

### Pitfalls

- A consumer repo edits or loses an upload file between prep and a later deploy: the byte assert halts before any config is written, remedy is rerun prep, same as the wrapper.
- The exact-files commit misses an upload file, so the remote build cannot resolve an import: removed by routing both the review commit list and the evidence file list through `uploadInstalledFiles`, with one deploy-core test on the committed list for an upload fixture.
- Fixed `ratelimits` namespace IDs rendered identically into every site on one account: counters are keyed and the storage-abuse Taken already puts the host in every key, so shared namespaces cannot cross-count sites. The renderer and the handler must agree on binding names, asserted by the same config test as the path list.
- Field removed later (storage-abuse Q3 flow): the three files stay in the repo inert, like the Lens wrapper file already does on production sites. No cleanup code; nothing references them once the config drops uploads.

### Questions the fork does not ask

- The handler is `.mjs` while the prototype and `deploy-core.ts` are TypeScript. The wrapper set already mixes `.mjs` with a `.ts` contract and bundles fine, but the kit should state which language consumer-repo files use and why, before a second capability (video-range) copies the choice blindly.
- EmDash sites never install the Lens wrapper (prep skips it) and declaration Taken halts EmDash plus uploads, so the composed entry never renders there. If emdash-scope later allows uploads, it inherits the handler module but needs its own entry; this fork should say it is not building that entry.

## Every halt and proof that learns the upload entry

- `assertReviewConfig` (`deploy-core.ts:666-693`): expected `main` is the composed review entry when `worker.uploads` is set, the Lens wrapper otherwise; `r2_buckets` and `ratelimits` required exactly when uploads are set, forbidden otherwise so plain review configs stay byte-identical.
- `assertStaticReviewOffConfig` (`:2759-2770`, `REVIEW_MODE_ACTIVE`): gains an upload variant proving `main` is the production entry, `run_worker_first` is the exact path list (never `true`, never the review entry), and both bindings are present. The plain-site branch is untouched.
- `proveReviewOffDeployment` `static_config_proof` (`:2854`, contracts `:589-592`, `deploy-log.schema.json:19-27`): the `{main_absent: true, assets_binding_absent: true}` shape gains a second variant naming the production entry and its exact path list, with Lens absence still proven by the widget probe.
- `REVIEW_WRAPPER_MISMATCH` (`:435-449`): unchanged and still run for upload sites, because the composed entry imports the wrapper.
- New `UPLOAD_KIT_MISMATCH`: registered in `scripts/libraries/halt-codes.ts:23` area and `data/deploy-error.schema.json` beside `REVIEW_WRAPPER_MISMATCH`, raised by `assertUploadKitMatchesKit` at prep, review_deploy, bring-up, review-off, and go-live.
- Go-live domain-attach (`:3170-3174`): covered by the go-live renderer change; a test proves the rewritten on-disk config still carries the production entry, path list, and bindings after attach.

## Files that change

- New: `.claude/skills/dev-cf-workers-deploy/kit/form-uploads.mjs`, `kit/form-uploads-worker.mjs`, `kit/form-uploads-review-worker.mjs`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — file name constants, `installUploadKit`, `assertUploadKitMatchesKit`, `uploadInstalledFiles`, upload-aware `wranglerConfigFromProject`, review and go-live renderer wraps, `assertReviewConfig`, review-off assert and proof, commit lists, Wrangler config candidate types (`:97-112`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — review-off evidence proof variant.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and `data/deploy-error.schema.json` — `UPLOAD_KIT_MISMATCH`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — second `static_config_proof` variant for `review_off`.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `subroutines/prep/emit-deploy-config.md`, `subroutines/phases/review-deploy.md` — capability, install, and assert described where the wrapper equivalents already are.
- Tests: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` plus an upload-site fixture under `test/fixtures/`; the existing static baseline fixture must render byte-identical configs and commit lists with no upload files installed.

No change: `kit/lens-review-worker.mjs`, everything under `integrations/lens/`, `_shared/libraries/cf-workers-deploy/index.ts`, `data/project-deploy.schema.json` (the `worker.uploads` field itself is declaration's leaf), `data/deploy-handoff.schema.json`, and the Lens wrapper install/assert code paths.
