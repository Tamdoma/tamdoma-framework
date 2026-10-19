# media-range implementation summary

Serial-solo run (plan D11). Two units, landed on branch `media-range`.

## Commits

- `6be90949e` kit: `kit/media-range.mjs` (`MEDIA_ROUTE_PATTERNS`, `isMediaPath`, `serveMediaRange`, default entry), `kit/media-worker.mjs` (re-export), routing edits in `lens-review-worker.mjs` and `upload-worker.mjs`.
- `cb06e8749` test fix: stage `media-range.mjs` beside the review wrapper in `upload-review-rejection.test.ts` (new import dependency).
- `9f478b0ad` deploy-core + contracts: renderers emit the media triple on every non-emdash site (upload folds patterns into `run_worker_first`, static gets `main: media-worker.mjs` + `ASSETS` binding + patterns); review-off asserts now require the triple; `UPLOAD_KIT_INSTALLED`/`installUploadKit`/commit lists carry `media-range.mjs` (uploads) or both media files (static); new `assertMediaKitWorkingBytes`/`assertMediaKitHeadBytes` under `MEDIA_KIT_MISMATCH`; exported `checkMediaRange(projectRoot, commitSha, baseUrl, phase, fetchImpl)` (spawnSync `git ls-tree`/`git show`, full GET then `bytes=1-` probe, 206 + `Content-Range` + byte-equality, halts `MEDIA_RANGE_FAILED` with "deployment is live"); exported `wranglerGoLiveConfigFromProject`; `media` evidence on all four actions (`checked`/`none`/`not-checked` with `dry_run`, `cutover_not_confirmed`, `emdash_runtime`, `no_live_commit`); halt codes, contracts, both schemas, `quickref.md`, `static-baseline` fixture.

## Runtime findings vs plan

- workerd asset responses never emit `content-length` (probed GET and HEAD) and ignore `Range`; the module counts the full stream at O(1) memory, then streams the window from a second asset fetch. No buffering.
- workerd chunks streamed bodies and drops `content-length`; the window byte count is proven by the body + `content-range`, asserted that way in tests.
- HEAD + Range answers 206 headers-only, computed via a GET-side count.

## Test changes (Test-Change trailers on commits)

- `uploadKitFiles` seeds `media-range.mjs`; nested-HEAD test seeds it too.
- Static review-off fixtures `commitFixtureProject` so head-byte asserts see the kit.
- go-live schema literal + baseline `wrangler.jsonc` gained media fields.
- Join bring_up test bumped to `{timeout: 30000}` for added git spawns.

## Checks (all green, logged under implementation/)

- `bun test media-range.test.ts` 18/18; `media-checker.test.ts` 6/6; `deploy-core.test.ts` 361/361.
- `cheap` (bun install + guard own-modules + framework:verify:cheap): pass.
- `bun run test:cf-workers-deploy`: 503/503 across 9 files.
