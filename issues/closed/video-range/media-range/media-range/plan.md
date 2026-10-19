# Plan: media-range

Debate off (`debate: "no"`); synthesized directly from brief and design. Design wins over brief on any drift; none found.

## Decisions

- **D1 — Media extension set.** `aac, flac, m4a, m4v, mov, mp3, mp4, ogg, opus, wav, webm`. `kit/media-range.mjs` exports `MEDIA_ROUTE_PATTERNS = exts.flatMap(e => [/*.${e}`, `/*.${e.toUpperCase()}`])` (sorted by extension) and `isMediaPath(pathname)` as a single case-insensitive extension regex built from the same list. `deploy-core.ts` loads the pattern constant via `createRequire(import.meta.url)("../kit/media-range.mjs")`, the established kit constant mechanism at `deploy-core.ts:131`. One list drives worker matching, routing patterns, and the checker's `public/` enumeration.
- **D2 — Halt codes.** `MEDIA_RANGE_FAILED` (checker failure; message states the deployment is live; context carries url, path, range, status, content_range, commit_sha) and `MEDIA_KIT_MISMATCH` (media kit working/HEAD byte drift, same `file`/`state` context as `UPLOAD_KIT_MISMATCH`). Both appended to `halt-codes.ts`, `deploy-error.schema.json` enum, `kit/quickref.md` halt list.
- **D3 — Evidence key.** Every `review_deploy`, `bring_up`, `review_off`, `go_live` evidence gains `media`, union `{status:"checked", results:[...]} | {status:"none", commit_sha} | {status:"not-checked", reason:"dry_run"|"cutover_not_confirmed"|"emdash_runtime"}`. Per-file result: `{path, url, range, status, content_range, bytes, bytes_equal, length, commit_sha}`. One `mediaCheck` `$def` in `deploy-log.schema.json`, referenced by all four variants; `media` joins each `required` list.
- **D4 — Checker.** `checkMediaRange(projectRoot, commitSha, baseUrl, phase, fetchImpl)` in `deploy-core.ts`: `git ls-tree -r --name-only <commit> -- public/` filtered by `isMediaPath`; empty → `none` (never fetch). Per file: full GET then `Range: bytes=1-`; require 206, `Content-Range` exactly `bytes 1-<L-1>/<L>`, window byte count `L-1`, and bytes equal to `full.slice(1)` and to `git show <commit>:public/<path>` slice; file length `<L>` from the full GET body. `bytes_equal: false` is the same-length-wrong-window failure. Halt before that phase's success write so `writeFailure` is the only record. `dry_run` never calls the checker: each site records `{status:"not-checked"}` and a phase-specific reason.
- **D5 — `serveMediaRange(request, env)` in `kit/media-range.mjs`.** Fetches `env.ASSETS` without `Range`; every response it returns carries `Accept-Ranges: bytes`. Only single satisfiable `Range` on GET/HEAD windows: 206, `Content-Range`, window `Content-Length`, asset content type, validators, security and cache headers, streamed via `ReadableStream` pull with `reader.cancel()` after the window — no buffering. Full 200 passthrough on: no `Range`, malformed `Range`, multi-range, `If-Range` not byte-equal to `ETag`, non-GET/HEAD, or missing `Content-Length`. `start>end` and start ≥ length → 416 + `Content-Range: bytes */<len>`. HEAD mirrors GET status and headers with null body.
- **D6 — Wiring.** `lens-review-worker.mjs` first line in `fetch`: `if (isMediaPath(pathname)) return serveMediaRange(request, env)` (before the asset fetch); `upload-worker.mjs` fallthrough `env.ASSETS.fetch(request)` → `serveMediaRange(request, env)`; new `media-worker.mjs` = `serveMediaRange` for all requests.
- **D7 — Renderers.** `wranglerConfigFromProject` + `wranglerGoLiveConfigFromProject` (non-emdash only, upload or not): `main: "media-worker.mjs"`, `assets.binding: "ASSETS"`, `assets.run_worker_first: MEDIA_ROUTE_PATTERNS`. `uploadWranglerFields` keeps its `main` and renders `run_worker_first: [uploadPath, downloadPrefix+"*", ...MEDIA_ROUTE_PATTERNS]`. `wranglerReviewConfigFromProject` unchanged (`run_worker_first: true`). `assertStaticReviewOffConfig` now *requires* exactly that triple and halts `REVIEW_MODE_ACTIVE` on absent/foreign `main`, absent `binding`, or list != patterns. `assertStaticUploadReviewOffConfig` expects the combined list. `static_config_proof` union: `{main, run_worker_first}` for static, `{main, run_worker_first, r2_binding, ratelimit_bindings}` combined for upload — the `main_absent` member is replaced (schema + type + its `deploy-core.test.ts` literal updated).
- **D8 — Kit install and byte checks.** `MEDIA_KIT_FILES = ["media-range.mjs","media-worker.mjs"]`; `mediaInstalledFiles` helper like `uploadInstalledFiles`. `installReviewWrapper` copies the two media files for every non-emdash site; `reviewInstalledFiles` gains them. `UPLOAD_KIT_INSTALLED = [...UPLOAD_KIT_FILES, "media-range.mjs"]` drives `installUploadKit`, `assertUploadKit{Working,Head}Bytes` (`UPLOAD_KIT_MISMATCH`), and `uploadInstalledFiles` — upload configs never reference `media-worker.mjs`, so it is installed for kit parity but asserted only through the media set where the config needs it. New `assertMediaKitWorkingBytes`/`assertMediaKitHeadBytes` halt `MEDIA_KIT_MISMATCH` (same `file`/`state` context as the upload variant). Call matrix: prep + review-deploy pre-check (media working bytes); `expectedReviewCommit` post-commit (media head bytes, all sites); bring-up (non-upload static: media working+head; upload: `assertUploadKit*` already covers media-range); `persistReviewOffSource` commits `[wrangler, ...mediaInstalledFiles, ...(uploads? uploadInstalledFiles:[])]` then head asserts; `config_declared` go-live site (media working bytes).
- **D9 — Checker call sites.** review_deploy after the widget probe (`~:2544`) with `config.worker.workers_dev_url`, `commitSha`; bring_up after `assertBuildCommit`/live-commit persist (`~:3032`) with `pinnedCommit`; review-off inside `proveReviewOffDeployment` after the widget probe (`~:3216`) with `source.commitSha`; go_live after `assertReadyCustomDomain`/CSP verify (`~:3641`) with `https://${canonical_host}` and `liveCommitSha` — but only when `liveCommitSha` is defined; absent it records `{status:"not-checked", reason:"no_live_commit"}` (checker cannot prove bytes against an unidentified commit; bring_up persists the field in the real flow). Dry-run, unconfirmed-cutover and emdash sites likewise write `not-checked` without invoking the checker. `checkMediaRange` joins `ReviewDeployDependencies`, `BringUpDependencies`, `GoLiveDependencies` (review-off shares `GoLiveDependencies`) as optional `checkMediaRange?` like `probeReviewWidget`. Git reads use `node:child_process.spawnSync` (`ls-tree`/`show`), never `Bun.spawn`, so test spawn-stubs cannot corrupt the checker.
- **D10 — Open limitations carried, not fixed.** Hashed imported media routed but unchecked (recorded limit). Edge/Builds pattern behavior held to media-range-live. `start>end` treated as unsatisfiable (416) — plan-level call. Media files <2 bytes trip the checker (unsatisfiable `bytes=1-`); noted only.
- **D11 — Serial-solo.** U2 imports `MEDIA_ROUTE_PATTERNS` and asserts kit bytes (U1 output); U3 bundles U1 kit through U2's installer (both outputs). Every wave holds one unit → A implements serially, no workers.

## Read-first

- `kit/lens-review-worker.mjs`, `kit/upload-worker.mjs` (`:121-137` fallthrough), `kit/quickref.md`, `kit/upload-settings.json`
- `scripts/deploy-core.ts`: `:94-95` shared renderer import + `createRequire` consts `:131`; `WranglerStaticAssetsConfig` types `:104-121`; wrapper install/assert `:502-540`; upload kit `:545-617`; `uploadWranglerFields` `:562-577`; renderers `:782-808`; `assertStaticReviewOffConfig`/`assertStaticUploadReviewOffConfig`/`staticReviewOffConfig` `:3108-3151`; `persistReviewOffSource`/`proveReviewOffDeployment`/`turnReviewModeOff` `:3159-3270`; review-deploy evidence `:2510-2555`; bring-up evidence `:3020-3070`; go-live flow `:3560-3675`; `checkLiveness` `:1021`; `writeDone`/`writeFailure` `:224-260`
- `scripts/libraries/contracts.ts` evidence types `:469-641`; `scripts/libraries/halt-codes.ts`; `data/deploy-log.schema.json` (`review_off` `:4-47`, `review_deploy` `:50-105`, `bring_up` `:106-168`, `go_live` `:169-207`); `data/deploy-error.schema.json`
- `test/upload-review-rejection.test.ts` (Miniflare boot to copy); `test/deploy-core.test.ts` (fixture plumbing `fixturePaths`/`createFixture`/`gitInProject`/`successfulReviewDependencies`, `reviewOff` literal `:2065-2080`, static review-off test `:1708`); `test/upload-worker.test.ts` (direct `.mjs` import); `.claude/skills/_shared/libraries/fixture-install/index.mjs` (**skips `dist/` on copy** — media fixtures live under `fixtures/upload-review-miniflare/media/` and are cp'd into `dist/` at boot); `integrations/lens/review-csp-contract.ts`

## Interfaces

- `serveMediaRange(request: Request, env: { ASSETS: { fetch(req): Promise<Response> } }): Promise<Response>`
- `isMediaPath(pathname: string): boolean`; `MEDIA_ROUTE_PATTERNS: string[]`
- `checkMediaRange(projectRoot, commitSha, baseUrl, phase, fetchImpl): Promise<MediaRangeEvidence>` — exported, injectable via deps
- `MediaRangeEvidence` union (D3) exported from `contracts.ts`; `media` field on the four evidence types
- Wrangler surface: `main`, `assets.binding`, `assets.run_worker_first: string[]` (globs, `*`→`.*` per workers-shared `generateGlobOnlyRuleRegExp`)

## Waves (serial-solo)

**W1 — kit-media** · owns `kit/media-range.mjs`, `kit/media-worker.mjs`, `kit/lens-review-worker.mjs`, `kit/upload-worker.mjs`. Proves `test/media-range.test.ts` (C1, C2, C3, C4 boot). First: none.

**W2 — deploy-wiring** · owns `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, `scripts/libraries/halt-codes.ts`, `data/deploy-log.schema.json`, `data/deploy-error.schema.json`, `kit/quickref.md`. Proves `test/media-checker.test.ts` (C6) and the new `deploy-core.test.ts` render/assert/evidence cases (C4). First: W1.

**W3 — install-consumer** · C5 cases inside `test/deploy-core.test.ts` — exercised by the W2 implementation commit; no separate product code. (Folded into W2 execution; listed for criterion traceability.)

## Criterion → proof map (tests written red-first this pass, then committed)

| C | Test and proof command | Observation | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `test/media-range.test.ts` — three Miniflare boots (review `run_worker_first:true`, upload combined list, media-entry pattern list), real 8 KiB MP4 at `/a/b/clip.mp4`; `bytes=0-1023`,`bytes=1000-1999`,`bytes=1000-`,`bytes=-500` → 206 + exact bytes + `Content-Range`; no-Range → 200 + whole file + `Accept-Ranges` — `bun test ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` | Deployed-shaped workerd responses vs fixture bytes; catches module/wiring failure on real runtime | ~20s | kit or fixture change |
| 2 | same file: `bytes=99999999-` → 416 `bytes */8208`; HEAD+Range → no body; bad `If-Range`, malformed, two-range → 200; `/index.html` through review boot still rewritten (`widget-runtime.js` present) | Response semantics + review HTML path unchanged | ~5s (same boots) | kit change |
| 3 | same file: `serveMediaRange` against a stub `ASSETS` returning 200 in 64 chunks ignoring Range; assert 206 window bytes, `pulls << 64`, `cancel` called | Catches passthrough (D8 break 1: status/body wrong) and buffering (break 2: pulls hit 64) | <1s | media-range.mjs change |
| 4 | `deploy-core.test.ts`: prep-wrangler.jsonc reads for static/upload sites (main/binding/pattern literal); `assertStaticReviewOffConfig` halts missing pattern, added path, foreign main, accepts exact triple; `assertStaticUploadReviewOffConfig` combined list; media-worker Miniflare boot: `Range` GET `/index.html` → 200 (assets-first) vs `/a/b/clip.mp4` → 206 | Rendered config bytes + real routing; catches dropped patterns (break 3) | ~10s | renderers/assertions change |
| 5 | `deploy-core.test.ts`: real `runPrep` + real `commitExactFiles` on a real-git fixture, `git worktree` clean checkout, `Bun.build` the committed entries — static-with-media, static-no-media, upload site | Installer/commit-list/byte-check chain end to end | ~15s | installers, kit lists, `reviewInstalledFiles`/`uploadInstalledFiles` |
| 6 | `test/media-checker.test.ts`: real temp git repo + real `Bun.serve` server, real `checkMediaRange`: pass 206; `MEDIA_RANGE_FAILED` on 200, wrong `Content-Range`, short body, same-length wrong window (break 4 = length-only compare fails this); `none` on media-free commit; `not-checked` literal; plus `deploy-core.test.ts` phase runs asserting `media` validates via `deployLogSchema` for review_deploy/bring_up/review_off/go_live, dry-run `not-checked`, and halt → only `deploy-error.json` written | Real git + real HTTP + schema writers; halt blocks success write | ~10s | checker, evidence types, schemas |
| 7 | `bun run test:cf-workers-deploy` | Whole skill suite | minutes | any owned file |
| 8 | breaks → C3 (2×), C4 render (1×), C6 wrong-window (1×), baked into those tests' red targets | — | — | — |

`checks`/existing coverage: none of criteria 1–6 are proven today (no media tests exist); all are new. Criterion 7 uses the existing runner. No `merge_checks` additions.

## Docs

- `kit/quickref.md`: halt-code list +2 entries; `review_deploy`/`bring_up`/`go_live` lines mention the media byte-range check; prep line notes kit media files. 
- `deploy-core.test.ts` `reviewOff` literal at `:2065-2080` updated to the new `static_config_proof` member (Test-Change trailer).
- No other agent or human doc affected.

## Red-run evidence

All recorded through `akrogon run-check` (logs under `implementation/`):

- `media-range.test.ts` (C1–C4 boot): `check media-range: 1` — `Cannot find module '../kit/media-range.mjs'`; whole file red on the missing module (C3 stub, C1/C2 Miniflare boots, C4 routing boot all unreachable until `kit/media-range.mjs` and `media-worker.mjs` exist).
- `media-checker.test.ts` (C6): `check media-checker: 1` — 6 fails, `checkMediaRange is not a function`: pass-through, the four `MEDIA_RANGE_FAILED` cases, and the `none` case all red on the missing checker.
- `deploy-core.test.ts` media cases (C4, C5, C6): `check deploy-core-media: 1` — 20 fails. Intended reds: `evidence.media`/`proof.media` undefined and `MEDIA_RANGE_FAILED` never thrown (dep ignored); `wranglerGoLiveConfigFromProject is not a function` (private renderer); clean-checkout `media-range.mjs committed: expected true, received false` (installers/commit lists don't ship media files); `static review-off assertion` first `not.toThrow` fails (assertion still rejects the media triple); prep `wrangler.jsonc` lacks `main`/patterns; commit file list lacks the two media files; `main_absent` proof literal no longer schema-valid; upload `run_worker_first` lacks the patterns.

## Notes for review

- Brief/design line-number citations map to these live sites (drift noted, no semantic change): installers `:534/:612`, commit lists `:2427/:3163/:3335`, Workers-Builds renderers `:2216/:2802/:3159`, review-off assert `:3108-3119`, checker call sites `:2544/:3032/:3216/:3641`.
- Static review-off proof drops the `main_absent`/`assets_binding_absent` member: every static site now legitimately carries `main`/`binding`/`run_worker_first`.
- Criterion-4 boot distinguishes routing by `Range`-on-HTML behavior, since `Accept-Ranges` alone cannot separate worker-served from assets-served 200s.

## Implementation notes (2026-10-18)

- `checkMediaRange(projectRoot, commitSha, baseUrl, phase, fetchImpl = fetch)` is exported from `deploy-core.ts` and injectable as `checkMediaRange` in `ReviewDeployDependencies`, `BringUpDependencies`, `GoLiveDependencies`; the plan's `fetchImpl` parameter is kept because unit tests count fetches.
- `wranglerGoLiveConfigFromProject` is exported (planned renderer assertions).
- Checker git reads (`ls-tree`, `show`) go through `node:child_process.spawnSync` binaries only: `Bun.spawn` is monkeypatched by existing deploy fixtures, and a text-decoded runner would corrupt `git show` bytes.
- `no_live_commit` joins the `not-checked` reason enum: go-live fixtures that never ran a real bring-up carry no `live_commit_sha`, and a checker without an identified commit is not-checked rather than fabricated `none`.
- `installReviewWrapper`/`assertReviewWrapperMatchesKit` cover `lens-review-worker.mjs`, `review-csp-contract.ts`, `media-range.mjs`, `media-worker.mjs` on every non-emdash site; `assertMediaKitHeadBytes` asserts the two media files while `assertUploadKitHeadBytes` asserts `UPLOAD_KIT_INSTALLED` (worker + settings + `media-range.mjs`), matching each site's committed set.
- `If-Range` compares byte-equal against the asset's `ETag`; any other value (dates, weak/invalid tags) is a non-match → full 200.
- `Range: bytes=X-Y` with `X>Y` is treated as unsatisfiable → 416; `bytes=` (empty) is malformed → full 200.

- 2026-10-18 check.repair: update the owning deploy skill invariants for retained media entries and routing, required by design Media delivery (every static site retains the media entry/ASSETS/patterns) and brief What (review media uses the range handler).
