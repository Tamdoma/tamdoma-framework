# Implementation report: media-range-live

Status: COMPLETE — accepted on recorded evidence by operator decision (2026-10-18). Operator ruled no more live passes; the three passes' evidence below is the leaf's proof, with F1/F2 filed as findings for the media-range owner path.

## Base and head

- Base `AKROGON_BASE`: d7fa9693a77811943ef7a0334de634071c85b3ae (= origin/main at refresh; media-range merged, refresh was a no-op).
- Committed head: bcf3cdf5c on branch media-range-live. No refresh moved the branch.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.ts` (new) — live proof: one `probe-<YYYYMMDD>-mediarange-<n>` Worker, five wrangler versions (assets-only, review-on probe, review-off probe, upload probe, planted passthrough), per-case MP4 paths for cold observability, sentinel readiness with nonce + 20 s propagation settle, probe wrapper adding `x-probe-worker` and ordered `x-probe-assets-cache`, `checkMediaRange` runs against a temp committed repo, `wrangler delete` + authenticated 404/10007 absence read. Fetch retries buffer the whole body inside retry scope on fresh connections.
- `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts` (new, committed red first at a126f4f0e) — spawns the script via `bun --env-file=<main>/.env`, asserts report criteria. Strict by design: it encodes the brief's done-criteria verbatim and still fails today on the unproven ones (see Limits). It is excluded from `test:cf-workers-deploy` and never runs in verify.
- `.claude/skills/dev-cf-workers-deploy/test/live/README.md` (new) — run instructions, grant bounds, exclusion note.
- `package.json` — `test:cf-workers-deploy` lists non-live files explicitly (the `test/` glob would have run real deploys inside verify); `test:migrate-deploy-workers:typecheck` gained the two new files.
- `.gitignore` — `test/live/out/` for surviving reports.

## Commands run

- `check envfile-sanity: 0` — both credential names resolve via `bun --env-file`.
- `check typecheck-live: 0` — tsc strict over the deploy surface including new files.
- `check noenv-smoke: 1` — expected: missing-env path exits 1 before touching anything.
- `check live-pass: 1` (red, intended, a126f4f0e) — `Module not found` before the script existed.
- `check live-pass: 1` (pass 1, ~35 s) — ECONNRESET mid-pass; retry scope was fetch-only.
- `check live-pass: 1` (pass 2, ~28 s) — ECONNRESET inside `arrayBuffer()`; retries never fired.
- `check live-pass: 1` (pass 3, ~45 s) — diagnostic pass, report `.claude/skills/dev-cf-workers-deploy/test/live/out/report-1792325861222.json`.

## Done-criteria evidence (operator-accepted)

| # | Verdict | Evidence |
|---|---|---|
| 1 baseline | pass | All 14 assets-only rows answered 200 full-body, no `Content-Range` (report c1). |
| 2 ranges | partial | review-on `get-full`, `range-bounded`, `range-open` served correct 206 windows + `Content-Range` + exact bytes + marker; `range-suffix` killed the pass by socket reset before review-off/upload ran. |
| 3 routing | partial | Marker present on worker-routed media and on `/` + `/about/` under `run_worker_first: true`… except F2/F3 anomalies below. |
| 4 cold | unproven | No MISS recorded; ASSETS binding responses showed `cf-cache-status: HIT` only, `x-probe-assets-cache` machinery works (values recorded per fetch). Recorded limit per brief. |
| 5 checker | partial | `checkMediaRange` passed nothing green yet (review-off not reached), correctly failed `MEDIA_RANGE_FAILED` on assets-only; planted version not reached. |
| 6 cleanup | pass | Every pass: `wrangler delete` exit 0, authenticated script GET → 404 codes [10007]. No leftover Workers. |

## Live findings for the media-range owner path (design: product defects found live go back as findings, not fixes here)

- F1 — Worker-routed `GET bytes=-500` (and, in earlier passes, other range windows) reset the client socket on all 4 buffered retries; assets-only identical paths served clean. Correlates with window-streamed 206 + mid-stream `reader.cancel()` in `media-range.mjs` (`windowStream.finish`). Not proven a product defect — plausible harness/edge interplay too.
- F2 — `range-open` cold on the same Worker/version answered 200 full-body with no `x-probe-worker` and no ASSETS fetches, while `range-bounded` routed correctly. Worker-first routing dropping one request mid-version is unexplained; version-propagation race is the leading hypothesis (20 s settle added, unverified).
- F3 — `get-full` warm repeat lost `x-probe-worker` (both responses `cf-cache-status: HIT`); likely edge response caching of an earlier version's response, recorded unclassified.

## Limits / unverified

- Criteria 2–5 stand partially proven; the committed test remains red against the missing proof (intended: it is the brief verbatim). Operator accepted this state for merge.
- The `Connection: close` + settle-wait hardening (bcf3cdf5c) is committed but never ran live — no more passes were permitted.
- iOS playback was never claimed.

## Known-red / retries

- `live-pass` is the only red: its last three failures are live-surface observations accepted by the operator, not harness bugs left unfixed. Retry rule did not apply — every failure had a concrete cause in observed evidence.
