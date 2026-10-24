# Review A: lighthouse-floor-gate

Base: `965b2b47c` (origin/main at review time). Reviewed head: `f13c807c2`. Blind initial review; B not contacted, B's review not read.

## Scope reviewed

Full diff `965b2b47c..f13c807c2`: gate script (199 lines), registry entry, `post-build-gate.md`, `browser-default.md`, `default-browser-policy.ts`, test file + stub, `package.json` + `bun.lock`, plan and report artifacts. Checked against brief done-criteria 1-6, locked design D1-D8, plan D1-D11 and the check-issue fix bar.

## Verification evidence

- Planned suite on the reviewed head, run by A: `check lighthouse-floor-final: 0`, `implementation/check-lighthouse-floor-final-1792745761621-776484.log` — all 5 tests pass, 65.55s, covers criteria 1-6 on the exact head (run after the last code change `f13c807c2`; no proof ran on a stale head).
- `akrogon verify` receipt: `check cheap: 0`, `check-cheap-1792745794655-826443.log`, `verify leaf f13c807c2: green`.
- Worker-side targeted runs folded in: `check lighthouse-floor-slow2/small2/nopaint2/select: 0`, `check lighthouse-c6: 0`, `check browser-policy: 0`, `check contracts-verify: 0`.
- Spot-verified on live surfaces this pass: `bun.lock` pins `lighthouse@12.8.2` with `bin: cli/index.js` matching the gate's `bin.lighthouse` resolution; `libraries/performance-checklist.md` exists (recovery-table target); `serveStatic` returns `{origin, requests, close}` as consumed; registry JSON parses and the entry's routes equal `first-paint`'s.
- `Test-Change:` trailer present on `f13c807c2` for the only test-file change after planning (pathname comparison), with reason matching the diff.

## Findings

### Nits

- **N1 — doc wording says "project's Playwright install".** `verification-gates.json` description and `post-build-gate.md` bullet say Chromium resolves "from the project's Playwright install". Resolution is `await import('@playwright/test')` from the gate script, i.e. the framework install's devDependency — accurate in a consumer checkout only because the same checkout supplies both. Deferred: the wording matches how `first-paint` behaves in the same checkout and misleads no consumer today; a doc precision edit is low-value churn. Promotion evidence: a consumer shape where project and framework installs diverge in a way this line would misdescribe.
- **N2 — unguarded report field reads.** `report.environment.hostUserAgent`, `report.configSettings.throttlingMethod`, `report.categories.performance` are dereferenced without shape guards; a malformed report exits 1 via the main `.catch` with a raw TypeError instead of `LIGHTHOUSE_REPORT_MISSING`/`SCORE_MISSING`. Deferred: real Lighthouse 12.8.2 always emits these fields on exit 0, so the gap needs a malformed report produced by Lighthouse itself — no realistic source shown, and the outcome still fails closed. Promotion evidence: a Lighthouse version whose report omits one of these keys on a successful run.
- **N3 — `.claude/docs/validation.md` Static Contract Gates table not extended.** The table lists `nav-closure`, `href-gate`, `schema-conformance` but not several existing built-output gates (`first-paint`, `sitemap-shape`, `page-map`, `script-execution`, `markdown-leak-dist`, `h1-meta-content` are absent too), so `lighthouse-floor`'s omission matches an existing incompleteness rather than introducing one. Deferred: plan's affected-docs list covered the authoritative surfaces (`verification-gates.json`, `post-build-gate.md`) and blueprint tables were correctly skipped per D11; a validation.md sweep belongs to a doc-consistency pass over all gates. Promotion evidence: a consumer or agent relying on validation.md as the complete gate list.

### No Fix findings

- Gate script: `404.html` exclusion, sorted selection, home-plus-4 semantics, `serveStatic` serving, `CHROME_PATH` env passing, raw-score floor compare, `LIGHTHOUSE_RUN_FAILED` exit-code mirror, `LIGHTHOUSE_FLOOR`/`LIGHTHOUSE_FLOOR_BLOCKING` output shape, `LIGHTHOUSE_FLOOR_BIN` seam, per-run version/Chrome/throttling lines, no-retry single run, `mkdtemp` report dir cleanup, and Lighthouse-in-`finally` server close all match design D2-D8 and plan D5-D8. Async `spawn` over `spawnSync` is correct and necessary (a sync wait would freeze the loop and starve the in-process server).
- Registry entry: `blocking: true`, three routes, `timeout_ms: 300000`, args identical to `first-paint`'s shape; run order appended last (gate order in file is run order).
- Docs: `post-build-gate.md` bullet/template/recovery rows consistent with emitted codes; `browser-default.md` exception carries all four required fields; `default-browser-policy.ts` allowlist + `SANCTIONED_EXCEPTIONS` entries land and the suite's sanctioned-count assertion stays green.
- Tests: cover all six criteria at the real boundary (real Lighthouse/Chromium for 1,2,3,5; real spawn + real dist serving for 4; file read for 6); no mocks of the unit under test; fixtures are local-only and generated in `mkdtemp` per standing design; slow test sizes recorded (≤32s each, inside the 240s timeout and the 300s registry timeout).
- Report maps each criterion to a named log; no skipped or filtered planned tests; `merge_checks` not run per plan (correct — reserved for merge).
- No AREA.md in diff; no `learnings/LESSONS.md` touch; no `.env` access; no `merge_checks` expansion; no blueprint contract-table edits (D11 verified: `first-paint` absent from all three website blueprints).

## Verdict

`nits` — implementation satisfies all six done-criteria on the reviewed head with recorded green proof; only doc-precision and defensive-read nits remain, none blocking.
