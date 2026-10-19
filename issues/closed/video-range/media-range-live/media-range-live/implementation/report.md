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

## check.fix — 2026-10-18

Reviewed head at handoff: 47adc6103 → repaired head 0346ed1e4. Base unchanged (d7fa9693a = origin/main; no refresh needed, nothing moved).

### Repairs

- F-A1 / F1 (Handed to A, test-expectation correction): `requestCase` now expects an empty body for the brief's unsatisfiable-range 416 (`c.slice === null && c.status === 416`) instead of full-fixture equality; `bytes=99999999-` → `416 bytes */624577` rows now pass `bytes_ok`. Commit `0346ed1e4` with `Test-Change:` trailer citing brief criterion 2. Evidence: `check fix-unsat-expectation: 0` — real kit `serveMediaRange` on the fixture returned `416` `bytes */624577` with `bytes_ok_old:false, bytes_ok_new:true`.
- F-A2 (repaired by B): deploy-attempt tracking — commit `a4324c5ca`, red test `fc16821fd`, green `check repair-cleanup-green: 0`.
- F2 (repaired by B): per-version single sentinel `ok:<config>:<nonce>` written inside `deploy()` — commit `5bcb38663` (+`55ba08732`), red test `33d3291ee`, green `check repair-readiness-green: 0`.

### Proof on repaired head

- `check repair-harness: 0` — B's two offline reproductions still green after my change.
- `check typecheck-live: 0`.
- `akrogon verify` on 0346ed1e4: `verify leaf 0346ed1e4ae2dca1bfecc86bea811534daf7ffc5: green`; `verify cheap: 0`.
- Live criterion rerun: not run — operator's recorded decision accepts the three existing passes and permits no further passes. The repaired harness is unproven live (recorded limit); the expectation fix is proven against the real kit handler offline.

### Operator action O1 disposition

B's O1 asked for either amended brief/design or a new authorized pass. The operator's recorded ruling (implement handoff, 2026-10-18): the three passes and their ECONNRESET/worker-first evidence are accepted as the leaf's evidence, no further live passes, finish and hand off for merge. That resolves O1 on the "accept recorded partial outcomes" arm without touching locked docs; no new pass was authorized or run. c2–c5 remain partially proven as recorded above.
