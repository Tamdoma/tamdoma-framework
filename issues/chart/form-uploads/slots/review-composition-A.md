# review-composition, slot A notes

Written before reading B or C. Facts gathered 2026-10-15 at 28d1f011c. Paths under `.claude/skills/dev-cf-workers-deploy/` unless absolute.

## Q1 pick: a composed review entry that imports the unchanged Lens wrapper
- A new kit entry for upload sites in review: it sends the exact upload and download paths to the upload handler and passes every other request to the Lens wrapper's default `fetch`. The wrapper and its CSP contract stay byte-identical (`kit/lens-review-worker.mjs`, `integrations/lens/review-csp-contract.ts`).
- Production (review off and go-live) uses the upload handler alone as `main`. Its default `fetch` handles the upload paths and falls through to `env.ASSETS.fetch` for anything else, since the path array is not an access boundary (deploy-shape Taken).
- Reason: the wrapper rewrites every HTML response (`kit/lens-review-worker.mjs:29-57`) and is shared by every review site. Composing outside it keeps plain review sites byte-identical, and upload JSON and attachment responses never pass through the HTML rewriter.
- Cost: `assertReviewConfig` (`scripts/deploy-core.ts:666-693`) learns a second allowed `main`, the verified upload review entry, only when `worker.uploads` is recorded. The review renderer (`:651-661`) adds the R2 and `ratelimits` bindings in that case.

## Q2 pick: kit bytes copied into the consumer repo and byte-checked like the wrapper
- One owned source folder holds the upload Worker files: the handler, the review entry and the limits constants. Prep copies them next to the wrapper at the project root (`reviewWrapperPath`, `:419-428`), and the existing byte check (`assertReviewWrapperMatchesKit`, `:435-449`) grows into one check over every installed kit file, run where the wrapper check runs today (`:2161`) and before review-off and go-live renders.
- The files are committed by the existing exact-file commits (`reviewInstalledFiles` `:430-433` used at `:2117` and `:2190`, review-off commit `:2786`), because Workers Builds runs `npx wrangler deploy` from the repo (`:2644`) and Wrangler bundles `main` with its imports, as the wrapper's `.ts` import already relies on (test `test/deploy-core.test.ts:1359`).
- The browser upload script and the Worker read the same limits file from that owned source, so one constant drives both (storage-abuse Taken).
- Reason: this is the wrapper's proven pattern, so no new install, verify or commit mechanism is invented.
- Cost: upload sites carry three more root files. `reviewInstalledFiles` and the review-off commit list become upload-aware.

## Rejected
- Upload forwarding inside the Lens wrapper: changes the wrapper bytes for every review site, so plain sites stop being byte-identical and every installed wrapper fails `REVIEW_WRAPPER_MISMATCH` until reinstalled. Upload code would ship in every review bundle.
- One entry that switches on an env flag between review and production: a multi-mode file whose review branch imports Lens into production bundles.
- Generating the entry per site at prep: unverifiable bytes, and no owned source to compare against.
- Bundling at deploy time from the skill folder: Workers Builds builds from the repo, so the files must be committed there.

## Evidence
- better-than-training, repo: wrapper copy and byte check `scripts/deploy-core.ts:419-460`, called at prep `:1905` and review deploy `:2161`. Review commit `:2117-2126`. Review-off keeps the wrapper files and commits only `wrangler.jsonc` (`:2778-2812`). `assertStaticReviewOffConfig` checks only the absence of `main`, `assets.binding` and `assets.run_worker_first` (`:2759-2770`). `static_config_proof` is a literal (`:2854`). Production trigger deploy command `npx wrangler deploy` with the repo subdirectory as root (`:2638-2652`). Wrangler pin 4.143.1 (`data/wrangler-version.txt`).
- better-than-training, repo: the static go-live branch writes the durable config without a commit or push (`:3166-3177`), while every other config change commits. Upload sites must therefore have the upload entry committed at review-off, or a later repo build loses it.
- better-than-training, repo: the wrapper is `.mjs` importing a `.ts` contract and relies on Wrangler's esbuild bundling. Test `:1359` proves it with `wrangler@4.143.1 deploy --dry-run --outdir`.
- model-knowledge (no search run): Wrangler bundles the `main` module graph with esbuild by default unless `no_bundle` is set.

## Pitfalls and what removes each
- Upload paths 404 in review because the wrapper sends everything to ASSETS: the composed entry dispatches them first. Done-criterion: a review bundle test posts to the upload path and gets the handler, and an HTML page still gets the Lens scripts.
- Upload responses rewritten as HTML: dispatch happens before the wrapper, and a test checks the JSON and attachment bytes are unchanged.
- The bundle breaks on the `.mjs` to `.ts` import chain: a dry-run bundle test for both upload entries with the pinned Wrangler, like `:1359`.
- Kit files drift from the owned source: one byte check over all installed kit files at prep, review deploy, review-off and go-live.
- Review-off drops uploads: the upload branch of `assertStaticReviewOffConfig` requires the handler `main`, the ASSETS binding, the exact path array, R2 and `ratelimits`, and `static_config_proof` is computed from the rendered config.
- A rebuild after go-live loses the entry because the static go-live branch never commits: the review-off commit already carries the upload entry and files, and go-live only adds domains. Done-criterion: a repository-triggered rebuild after go-live still serves the upload path (deploy-shape Taken probe).
- Plain review sites change: rendered review config and installed files for a site without `worker.uploads` stay byte-identical, by test.

## Questions the fork does not ask
- How does a static upload site that never turns review on get its kit files and config committed before the first Workers Build? Today the first commit of `wrangler.jsonc` for such a site was not traced.
- Should the kit files live in a subfolder instead of the project root? The wrapper sets the root precedent.
