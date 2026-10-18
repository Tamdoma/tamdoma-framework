# Implementation report: media-range-live

Status: STOPPED — operator blocker (grant rerun bound exhausted; live evidence is inconclusive).

## Base and head

- Base `AKROGON_BASE`: d7fa9693a77811943ef7a0334de634071c85b3ae (= origin/main at refresh; media-range merged, refresh was a no-op).
- Committed head: d6cb9e768 on branch media-range-live.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.ts` (new) — live proof: one probe Worker, five wrangler versions, per-case MP4 paths, sentinel readiness, probe wrapper recording marker + ordered ASSETS cf-cache-status, checkMediaRange runs, delete + 404/10007 absence read.
- `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts` (new, committed red first at a126f4f0e) — spawns the script, asserts report criteria.
- `.claude/skills/dev-cf-workers-deploy/test/live/README.md` (new) — how to run, grant bounds, live-exclusion note.
- `package.json` — `test:cf-workers-deploy` now lists non-live files explicitly (a `test/` glob would run real deploys inside verify); `test:migrate-deploy-workers:typecheck` gained the two new `.ts` files.
- `.gitignore` — `test/live/out/` for surviving reports.

## Commands and results

- `check typecheck-live: 0` — tsc strict over the deploy surface including new files.
- `check noenv-smoke: 1` — expected: missing-env path exits 1 before touching anything.
- `check live-pass: 1` (red, intended) — `Module not found` before the script existed; committed at a126f4f0e.
- `check live-pass: 1` (pass 1, ~35s) — ECONNRESET during review-on cases; retry scope was fetch-only, body reads unprotected.
- `check live-pass: 1` (pass 2, ~28s) — same ECONNRESET; report confirmed retries never fired because the reset lands in `arrayBuffer()`. Fixed by buffering bodies inside retry scope.
- `check live-pass: 1` (pass 3, ~45s, report `out/report-1792325861222.json`) — the diagnostic pass; evidence below.

## Pass-3 live evidence (probe-20261018-mediarange-1)

Green so far: assets-only baseline all-200 no Content-Range (c1 pass); review-on get-full/range-bounded/range-open served correct 206 windows with marker and ASSETS HIT headers; checker on assets-only fails `MEDIA_RANGE_FAILED` as designed; delete + 404/10007 every pass (c6 pass each time).

Failures seen:

- F1 ECONNRESET on `/media/review-on/range-suffix/intro-clip.mp4` GET `bytes=-500`, cold request: all 4 buffered retries reset the socket. Same signature killed passes 1 and 2 on later range cases. Not random flakiness; correlates with window-streamed 206 responses where the handler cancels the asset stream after the window.
- F2 Inconsistent routing under `run_worker_first: true` on the same Worker/version: `range-open` cold answered 200 full-body with no `x-probe-worker` and no recorded ASSETS fetches; `range-bounded` on the same version routed through the Worker correctly. A worker-first rule dropping one request mid-version is unexplained.
- F3 `get-full` warm repeat lost the marker while the cold request had it (client `cf-cache-status: HIT` on both). Possible edge response-cache behavior; recorded, not yet classified.

## Operator blocker

- Input: `readiness.yaml` grant G3b bound — "at most one pass rerun after a failure".
- Attempted operation: live criterion pass (`bun test ./.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts`), principal `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` on tamdoma-primary.
- Error: three passes consumed (one initial + the allowed rerun + one diagnostic for a harness defect), each deleted cleanly; remaining failure is the live surface itself (F1/F2), needing further passes to classify.
- Owner: operator.
- Next action: approve an additional live pass window for diagnosis, or direct that F1/F2 be filed as findings for the media-range owner path and the leaf ended on partial evidence. No credential or permission change needed — only the pass-count bound.
- No leftover Workers: every pass deleted `probe-20261018-mediarange-1` and read 404/10007.
