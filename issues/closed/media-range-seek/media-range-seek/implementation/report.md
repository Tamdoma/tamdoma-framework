# Report: media-range-seek

## Base and head

- Leaf branch `media-range-seek` at head `48a9f940b` on base `a8c067be5` (origin/main).
- Refreshes during implement: base `c71f316ec` → `5ee9b5236` (pre-delegation, satellite-network commits, disjoint from leaf surfaces; tests re-shown red: `check-media-range-1792447359768-1406609.log`, `check-media-checker-1792447356546-1404805.log`) and `5ee9b5236` → `a8c067be5` (end-of-pass, hooks files, disjoint). Prior heads at each refresh: `fc0a9c70d` → `48a9f940b`.

## Changed files and reasons

Product commits (worker worktrees, cherry-picked):

- `ae9f4067f` `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs` — U1: `windowStream.pull` now loops `reader.read()` until it enqueues the overlap slice or closes; pre-window chunks `continue` instead of returning. All other functions unchanged.
- `48a9f940b` `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `kit/quickref.md` — U2: `checkMediaRange` compares the full GET to the committed `git show` bytes before ranges, then requests `bytes=S-E` (`S=floor(N/2)`, `E=min(N-1,S+1023)`) and `bytes=-min(1024,N)`, one `MediaCheckResult` row each, `MEDIA_RANGE_FAILED` on non-206 / wrong Content-Range / `!bytes_equal`. `bytes=1-` removed. quickref's stale `bytes=1-` sentence updated.

Test commits (this pass, red-first):

- `9bc4fadad` — criterion tests red on the broken kit (`check-media-range-1792447261445-1327094.log`: 4 fail via workerd hung-request kill/ECONNRESET; `check-media-checker-1792447256058-1318301.log`: 3 fail — row shape, bad-suffix, full-divergence).
- `cecf15ca6` — trailer-only citation commit (per-file `Test-Change:` lines).
- `6c2e89b54` — two test corrections returned as worker mismatches:
  - `media-checker.test.ts` `parseRequestRange`: suffix branch must force `end = length - 1` (was emitting inverted `bytes 3072-1024/4096` for `bytes=-1024`; U2 mismatch F1, real output).
  - `media-range.test.ts` socket case: window fetch now holds writes at chunk 48 until abort/close or an 8s fallback — at 4MiB the whole body drained before `reader.cancel()` reached the socket, so `cancelled` measured buffer timing (U1 control evidence: 4MiB `sent=64 cancelled=false`, 16MiB `sent=44/64 cancelled=true`). `sent < 64` now proves cancellation deterministically; still red on the broken kit via workerd's hang kill.

## Commands run

| Command | Commit | Result |
|---|---|---|
| `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` (red, broken kit) | `9bc4fadad`-era tree | 4 fail / 18 pass — `check-media-range-1792447261445-1327094.log`; re-shown red on base `5ee9b5236` — `check-media-range-1792447359768-1406609.log` |
| `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts` (red) | same | 3 fail / 5 pass — `check-media-checker-1792447256058-1318301.log`; re-red `check-media-checker-1792447356546-1404805.log` |
| `bun test -t "streams a late window"` on reworked socket test, broken kit | pre-commit | 1 fail ECONNRESET (deterministic hold didn't break the red path) |
| `akrogon run-check --name media-range -- bun test --timeout=30000 .../media-range.test.ts` | `ae9f4067f` | 22 pass / 0 fail — `check-media-range-1792447976025-1859745.log`; rerun on `48a9f940b` base `a8c067be5`: `check-media-range-1792448012105-1870808.log` (0) |
| `akrogon run-check --name media-checker -- bun test --timeout=30000 .../media-checker.test.ts` | `48a9f940b` | 8 pass / 0 fail — `check-media-checker-1792448014339-1871548.log` (0) |
| `akrogon run-check --name deploy-core-media -- bun test --timeout=30000 -t "media" .../deploy-core.test.ts` | `48a9f940b` | 20 pass / 0 fail — `check-deploy-core-media-1792448015163-1871671.log` (0); worker's earlier run `check-deploy-core-media-1792447698972-1620551.log` (0) |
| `akrogon verify` | `48a9f940b` | `verify cheap: 0` — `check-cheap-1792448045261-1872199.log`; `verify leaf 48a9f940b: green` |

## Criterion mapping

1. Multi-chunk asset through real ASSETS, late bounded/open-ended/suffix windows, all three boots, red-first then green — proven by `media-range` runs above (red log then 0-exit log).
2. Socket-backed source, late bounded window, source cancelled before all chunks sent — "serveMediaRange streams a late window and cancels the source before it ends": 206 exact bytes, `cancelled === true`, `sent < 64` under the chunk-48 hold (proves cancel, not buffer timing). Green in the runs above.
3. Existing range/416/HEAD/If-Range/malformed/multi-range and Content-Length behavior — all 18 pre-existing `media-range.test.ts` cases green unchanged.
4. `checkMediaRange` requests `bytes=S-E` + `bytes=-min(1024,N)`, no `bytes=1-`, one row per range — "checker records one row per requested range" green (4 rows / 2 files, exact `range`/`content_range`/`bytes` asserted).
5. Halts `MEDIA_RANGE_FAILED` on an origin passing `bytes=1-` but failing a mid or suffix window, and on a full GET differing outside both windows — failure-mode `test.each` (incl. `bad-suffix`) and the full-divergence test green.

## Worker returns folded in

- U1 (`media-range-seek-u1`, commit `475f83144`): correct `pull` loop per plan D1; 21/22 with the socket `cancelled` assertion red as a genuine mismatch (buffer-timing race), resolved by my test correction `6c2e89b54`, then 22/22.
- U2 (`media-range-seek-u2`, commit `e4181e296`): `checkMediaRange` rewrite + quickref per plan D2/D7; 7/8 with the rows test red due to the `parseRequestRange` suffix bug (mismatch F1), resolved by the same test correction, then 8/8.
- No operator actions needed; no credentials involved (`env_names: []`, `akrogon status` showed no `Missing:` lines).

## check.fix — review-B F1 (criterion 1 red captures)

Prior reviewed base/head: `a8c067be5` / `48a9f940b`. Handed-off base/head: `a8c067be5` / `d0ece4844` (no refresh moved the branch this pass; rebase reported up to date).

Finding: the per-boot late-window test awaited its three requests sequentially, so the bounded request's failure exited the test before the open-ended and suffix requests ran — their red results were never recorded on the broken kit. `implementation/brief`-era red logs show exactly one failure line per boot (all at the bounded request, `check-media-range-1792447261445-1327094.log`, `check-media-range-1792447359768-1406609.log`).

Repair (`d0ece4844`, test-only, `Test-Change:` trailer cites review-B F1): the per-boot test is now one `test.each` case per (boot, range) pair — nine independent cases. Deliberate break shown red before the commit: scratch worktree at `48a9f940b` with `kit/media-range.mjs` checked out from `ae9f4067f^` and the restructured test copied in — `check media-range-broken: 1 .../check-media-range-broken-1792448347459-2156352.log`, 10 fail / 18 pass, each of the nine late cases failing independently plus the socket case.

Green on repaired head `d0ece4844`: `check media-range: 0 .../check-media-range-1792448357584-2157891.log` (28 pass / 0 fail). Unaffected proofs kept: `media-checker` rerun anyway post-repair — `check media-checker: 0 .../check-media-checker-1792448365321-2159979.log` (8/0); `akrogon verify` on `d0ece4844`: `verify cheap: 0 .../check-cheap-1792448398203-2160206.log`, `verify leaf d0ece4844: green`. `deploy-core` unchanged since its green run (`check-deploy-core-media-1792448015163-1871671.log`, 20/0; B's full-file run `check-review-b-deploy-core-1792448211350-1918712.log`, 382/0).

Plan note: the restructure is recorded under `## Implementation notes` in `plan.md`.

## Known limitations

- Zero-byte media file halts via the malformed `bytes=0--1` request through the existing 206/Content-Range path — design-settled, B's empty-file dissent preserved.
- The chunk-48 hold in the socket test waits on abort/close/8s-fallback; on a hypothetical non-cancelling implementation the test takes ~8s before failing — bounded and deterministic.
- The workerd ASSETS first-chunk boundary is not directly observable; the regression net pins windows at ≥1,500,000 inside a 3MiB asset per the charting measurement.

## Unverified criteria

None.
