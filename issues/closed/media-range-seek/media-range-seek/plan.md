# Plan: media-range-seek

## Decisions

D1. `windowStream`'s `pull` in `kit/media-range.mjs` loops reads until it enqueues a slice or closes: `for (;;) { if (closed) return; const { done, value } = await reader.read(); if (done) { closed = true; controller.close(); return; } const chunkStart = offset; const chunkEnd = offset + value.byteLength; offset = chunkEnd; if (chunkEnd <= start) continue; if (chunkStart > end) { await finish(controller); return; } controller.enqueue(value.subarray(Math.max(start - chunkStart, 0), Math.min(end - chunkStart + 1, value.byteLength))); if (chunkEnd > end) await finish(controller); return; }`. Every path that emits a slice or terminates exits the loop; only a fully-discarded pre-window chunk iterates again. `cancel`, `finish`, `parseRange`, `countLength`, `serveMediaRange`, `fullAssetRequest`, `passthrough` keep their contracts. No whole-file buffering: O(1) chunks in flight.

D2. `checkMediaRange` in `scripts/deploy-core.ts` requests per media file of length N: `bytes=S-E` with `S=floor(N/2)`, `E=min(N-1,S+1023)`, then `bytes=-min(1024,N)` (design Q1 pick 1a). `bytes=1-` is gone. The full GET body must equal `git show <sha>:./<repoPath>` in length and every byte, checked before the ranges and halting `MEDIA_RANGE_FAILED` via `mediaLiveHalt` (B rebuttal R1, adopted). Each range fetch produces one `MediaCheckResult` row (2 rows per file) requiring status 206, `content-range` equal to `bytes S-E/N` (or `bytes (N-L)-(N-1)/N` for the suffix), and `bytes_equal` where the body equals both the full GET slice and the committed slice. Signature, `MediaCheckResult`, `MediaCheckEvidence` and `$defs.mediaCheck` unchanged. Zero-byte file: `S=E=0` emits `bytes=0--1`, malformed, no new branch — the origin's response fails the 206/Content-Range halt (design-settled limitation; B's empty-file dissent preserved).

D3. Multi-chunk asset for criterion 1 (design "Open for the plan"): generated deterministic bytes at boot, not a committed file — `new Uint8Array(3 * 1024 * 1024)` with `i % 251` pattern staged by `stageAssets` as `dist/a/b/long.mp4`, so all three existing Miniflare boots (review wrapper, upload worker, media entry) serve it through the real ASSETS binding. Sizes mirror the charting measurement (c71f316ec, 3,145,851-byte asset hung at `bytes=1500000-1500999`, `bytes=-1000`, `bytes=2000000-`; workerd ASSETS first chunk < 1,500,000). Windows: `bytes=1500000-1500999`, `bytes=2000000-`, `bytes=-1000`. Red-run stall bounded by `AbortSignal.timeout(5000)` per request: green returns in well under a second; a hang fails the test as `AbortError` instead of stalling the suite.

D4. The socket-backed streaming proof keeps its 4MiB/64-chunk fixture but changes the request from `bytes=0-1023` to `bytes=2097152-2098175` (late bounded window, lands in chunk 33 of 64, well before EOF). Cancellation still observed via `request.on("aborted")` and `sent < 64` after a 250ms settle. A client `AbortSignal.timeout(15000)` bounds the red run.

D5. `media-checker.test.ts`'s `Bun.serve` fixture generalizes from the literal `bytes=1-` branch to parsing any `bytes=<start>-<end>` (empty start = suffix `length - end`), plus a new `bad-suffix` mode that serves the mid window correctly and corrupts the suffix — proving each of the two rows is independently gated. The existing modes (`full-200`, `wrong-content-range`, `short-body`, `wrong-window`) apply to every range request.

D6. `deploy-core.test.ts`'s `stubCheckedMedia` (only fixture modeling the old `bytes=1-` row) is updated to the new two-row shape for a length-100 file: `bytes=50-99` and `bytes=-100`. Schema unchanged, so every consumer assertion (`toEqual(stubCheckedMedia)`, persisted-file equality, `validateWithSchema`) stays valid.

D7. `kit/quickref.md:10` claims deploy verification requests an exact `bytes=1-` window. One-line update to "a bounded mid-file window and a suffix window" — the only doc carrying the stale claim (`grep -rn "bytes=1-"` over the skill).

## Read-first

- `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs` — `windowStream` pull bug at the `chunkEnd <= start` early-return (~:71); `serveMediaRange` calls it after `parseRange`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1357-1418` — `checkMediaRange`, `mediaLiveHalt`, `mediaGit` helpers.
- `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` — boot harness (`bootWorker`, `stageAssets`, `allBoots`), socket-backed streaming test.
- `.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts` — `checkMediaRange` fixture server and failure-mode table.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:11209` — `stubCheckedMedia`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:485` — `MediaCheckResult`/`MediaCheckEvidence`.
- `issues/chart/media-range-seek/forks/range-check.md` (registered checkout) — measurement record for D3 sizes.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md:10` — stale `bytes=1-` claim.

## Needed interfaces

None new. `MediaCheckResult`, `MediaCheckEvidence`, `$defs.mediaCheck`, `checkMediaRange(projectRoot, commitSha, baseUrl, phase, fetchImpl)` all unchanged.

## Checklist

### Wave 1 (two units, disjoint owned paths, no shared test resource, no ordering)

U1 — kit streaming repair
- Owns: `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs`
- Replace `pull`'s early `return` on `chunkEnd <= start` with the `for(;;)` loop of D1; nothing else in the file changes.

U2 — deploy check + doc + fixture stub
- Owns: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`checkMediaRange` only), `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (`stubCheckedMedia` only)
- Per D2, D6, D7.

Tests (`media-range.test.ts`, `media-checker.test.ts`) were written and committed red in this pass before product code — they are inputs to both units, not owned by either.

## Acceptance evidence

- Criterion 1 (late bounded, late open-ended, suffix windows on a multi-chunk asset through real ASSETS, red first on current kit, per review/upload/media boots): test "ranges starting past the first source chunk stream the exact window" in `test/media-range.test.ts`, asserting 206, exact `Content-Range` and exact generated bytes for `bytes=1500000-1500999`, `bytes=2000000-`, `bytes=-1000` on all three boots. Command: `akrogon run-check --name media-range -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts`. Red observation (recorded 2026-10-19, log `check-media-range-1792447261445-1327094.log`): on the current kit each late request is killed by workerd's hung-request detector ("code had hung and would never generate a response") and the client sees ECONNRESET inside `arrayBuffer()`, well inside the 5s/15s abort bounds. Size: seconds-to-minutes (three Miniflare boots). Rerun trigger: any edit to `kit/media-range.mjs`, `kit/media-worker.mjs`, `kit/upload-worker.mjs`, `kit/lens-review-worker.mjs`, or this test file.
- Criterion 2 (socket-backed source, late bounded window before EOF, source cancelled before all chunks sent): the reworked streaming test (D4) asserting 206, exact bytes, `cancelled === true`, `sent < 64`. Same command and file as C1. Red on current kit by the same hang mechanism (same log: ECONNRESET on `bytes=2097152-2098175`). Rerun trigger: same as C1.
- Criterion 3 (existing range/416/HEAD/If-Range/malformed/multi-range and window Content-Length behavior unchanged): all pre-existing tests in `test/media-range.test.ts` (bounded/open ranges, no-Range 200, 416, HEAD, If-Range/malformed/multi-range 200s, Content-Length) green unchanged. Same command. They are green at base and must stay green.
- Criterion 4 (`checkMediaRange` requests mid `bytes=S-E` and suffix `bytes=-min(1024,N)`, no `bytes=1-`, one `results[]` row per range): the updated first test in `media-checker.test.ts` asserting 4 rows for 2 files with `range`/`content_range`/`bytes`/`bytes_equal` per D2. Command: `akrogon run-check --name media-checker -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts`. Red on current code (log `check-media-checker-1792447256058-1318301.log`): emits `bytes=1-` rows, 2 rows not 4. Seconds. Rerun: any `checkMediaRange` or fixture edit.
- Criterion 5 (halts `MEDIA_RANGE_FAILED` when an origin answers full GET and `bytes=1-` correctly but fails a mid or suffix window; halts when the full GET differs from the committed file outside both windows): the generalized failure-mode `test.each` (`full-200`, `wrong-content-range`, `short-body`, `wrong-window` applied to the mid request; new `bad-suffix`) plus the reworked full-divergence test asserting halt when the full GET body differs from `git show` bytes at an offset outside both windows while ranges are answered correctly. Same command as C4. Red on current code (same log): `bad-suffix` resolves without halting (suffix never requested) and the full-vs-commit divergence resolves without halting (comparison does not exist). Rerun: same as C4.
- Supporting (not criterion proofs): `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` for the D6 stub; `bun run framework:verify:cheap` per the leaf's checks config.

## Implementation notes

2026-10-20 (check.fix, review-B F1): the criterion-1 per-boot test is split into one `test.each` case per (boot, range) pair — sequential awaits inside one test aborted at the first late request's failure, so the open-ended and suffix reds were never observed on the broken kit. Independent cases also give per-request pass/fail granularity forever after. Executable check: `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` lists nine `... range starting past the first source chunk ...` cases and all 28 tests pass; on the deliberately broken kit all nine fail independently.

## Docs

- `kit/quickref.md:10` — one line updated per D7 (human/agent doc inside the skill).
- No other agent or human doc is affected; `MediaCheckResult` fields and schema stay literal.

## Open limitations

- Zero-byte media file halts via the malformed `bytes=0--1` request rather than a named branch — B's empty-file dissent preserved per design.
- The workerd ASSETS first-chunk boundary is not configurable or directly observable; windows start at 1,500,000+ inside a 3MiB asset, matching the measured hang. If workerd ever raises its first-chunk size past 1.5MiB the test would stop exercising the discard path — acceptable given the pin is a regression net, not a chunk-size probe.
