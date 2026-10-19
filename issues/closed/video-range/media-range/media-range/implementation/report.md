# media-range implementation report

Serial-solo run (plan D11). All work inline as seat A on branch `media-range`.

## Base and head

- Prior base (plan.synthesis): `b0e66cb65`
- Rebased base (implement-end refresh): `630ddf37a` — rebased onto current `origin/main`, no conflicts
- Committed head: `1534c8bc`
- `akrogon verify`: `verify leaf 1534c8bcbbab028cd980a22839f8da4c648ad270: green`

## Changed files and reasons

- `kit/media-range.mjs` (new): `MEDIA_ROUTE_PATTERNS`, `isMediaPath`, `serveMediaRange` — counts full asset stream (O(1) memory, workerd assets omit `content-length` and ignore `Range`), then streams the window from a second fetch. 206/416/HEAD/passthrough per plan D4/D5.
- `kit/media-worker.mjs` (new): default re-export entry for non-upload static sites.
- `kit/lens-review-worker.mjs`: media paths route to `serveMediaRange` before asset fetch.
- `kit/upload-worker.mjs`: asset fallthrough becomes `serveMediaRange`.
- `scripts/deploy-core.ts`: `createRequire` import of kit patterns; renderers emit the media triple on every non-emdash site (upload folds patterns into `run_worker_first`, static gets `main: media-worker.mjs` + `ASSETS` binding + patterns); `assertStaticReviewOffConfig`/`assertStaticUploadReviewOffConfig` require the triple; `UPLOAD_KIT_INSTALLED`, `reviewInstalledFiles`, install/byte-assert/commit surfaces carry media kit; new `MEDIA_KIT_MISMATCH` asserts; exported `checkMediaRange(projectRoot, commitSha, baseUrl, phase, fetchImpl)` using `spawnSync` git (avoids stubbed `Bun.spawn`, keeps `git show` bytes binary) that lists `public/` media via `ls-tree`, does a full GET then a `bytes=1-` probe, requires 206 + exact `Content-Range` + byte-equality, halts `MEDIA_RANGE_FAILED` naming the live deployment; `wranglerGoLiveConfigFromProject` exported; `media` evidence on review_deploy/bring_up/go_live/review_off (`checked`/`none`/`not-checked`: `dry_run`, `cutover_not_confirmed`, `emdash_runtime`, `no_live_commit`).
- `libraries/contracts.ts`: `MediaCheckEvidence`, `MediaCheckResult`, `media` on all four evidence types, `static_config_proof` static member now `{main, run_worker_first}`.
- `libraries/halt-codes.ts`: `MEDIA_RANGE_FAILED`, `MEDIA_KIT_MISMATCH`.
- `data/deploy-log.schema.json`: `media` required on all four variants, `$defs/mediaCheck`, `static_config_proof` static member updated.
- `data/deploy-error.schema.json`: two new halt codes.
- `kit/quickref.md`: media delivery paragraph + halt codes.
- `test/fixtures/static-baseline/wrangler.jsonc`: baseline gained the media worker config.
- `test/media-range.test.ts`, `test/media-checker.test.ts`, `test/fixtures/.../clip.mp4` (new): criterion proofs.
- `test/deploy-core.test.ts`: media stubs, review-off assertion rewrite, `describe("media delivery")`; fixture seed commits for static review-off head-byte asserts; `uploadKitFiles`/nested-HEAD test seed `media-range.mjs`; go-live schema literal `media` field; join bring_up test `{timeout: 30000}`.

## Proofs (command — commit — result)

- `bun test test/media-range.test.ts` — 18/18 green (log `check-media-range-1792289257669`); Miniflare boots of media entry, upload worker, review wrapper incl. routing partition and streamed-cancel stub.
- `bun test test/media-checker.test.ts` — 6/6 green (`check-media-checker-1792289681995`): pass, full-200/wrong-content-range/short-body/wrong-window halts, none-without-media.
- `bun test test/deploy-core.test.ts` — 361/361 green (`check-deploy-core-1792290066540`).
- `cheap` (bun install + `akrogon guard own-modules` + `framework:verify:cheap`) — pass (`check-cheap-1792290112440`, receipt `check-cheap-1792290263434` on rebased head).
- `bun run test:cf-workers-deploy` — 503/503 across 9 files (`check-cf-workers-deploy-1792290200065`).
- `akrogon verify` on `1534c8bc` — green.

## Test-Change notes

All test-file edits carried `Test-Change:` trailers on their commits (`cf0ba5474`, `c01803e09`, `1534c8bcb`).

## check.fix: merge rejection repair (2026-10-18)

Rejected run (review-B.md, attempt `84b10057`): base `00ea78f4ceb4bc77414484f39ff8230140d59485`, tested head `774f41e042f669d0c42158709571385cda2b73ea`.

- Recorded failing command: `akrogon run-check --name 'verify' -- sh -c '... bun run framework:verify'` — 518 pass / 1 fail, `DeployHalt: BUILD_OUTPUT_MISSING` at `deploy-core.ts:3216` in `media delivery > bring_up records the media check in the build evidence`.
- Reproducing command: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'bring_up records the media check'` — red on rejected head (`check-fix-merge-red-1792316908454`), same halt. Cause: the fixture never prepared `dist/`; main `c09e4e2ed` added the assets-directory scan.
- Repair: commit `bd4c5162a` — `writeDistPages` adds the all-noindex `dist/index.html` before `runPrep`, matching every sibling live bring-up fixture. Assertions unchanged (`Test-Change:` trailer).
- Refresh after repair: fetch + rebase onto `origin/main` — already at `00ea78f4c`, no movement.
- Rerun's base `00ea78f4c`, head `bd4c5162a`: reproducing command green (`check-fix-merge-green-1792316916236`); `bun run test:cf-workers-deploy` 519/519 green (`check-fix-suite-1792317031687`); `akrogon verify` green on `bd4c5162a` (`check-cheap-1792317065487`). Wall time: suite ~102s, verify ~150s.

## Limitations / unverified

- Real production Workers asset surface is proxied by Miniflare workerd; workerd chunked-body behavior confirmed live in-test.
- `merge_checks` (verify) deferred to merge per protocol; `cheap` is covered by it.
- Existing upload sites predating this change will halt `UPLOAD_KIT_MISMATCH`/`MEDIA_KIT_MISMATCH` until prep reinstalls the kit — intended drift guard, matches plan D7.
EOF
cd /home/ivan/.akrogon/worktrees/framework/media-range && akrogon phase media-range check.review --slot A 2>&1 | tail -8