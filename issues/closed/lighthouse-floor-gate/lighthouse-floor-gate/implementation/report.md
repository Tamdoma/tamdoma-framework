# Implementation report: lighthouse-floor-gate

## check.fix round 2 (merge attempt red, head `f1475b4e9`)

- **F3 (merge-issue red, routed to A as test-expectation correction)**: `.claude/hooks/tests/gate-route-binding-replay.test.ts` compares the committed historical build-verify recording against `enabledOrder`; the recording predates this leaf so its `deferred` set needed `scripts/verify-lighthouse-floor.js` — same exclusion pattern as the six other post-recording gates already listed there.
- Rejected tested base/head: `246f42f36` / `8b7263f7f` (merge attempt `d1ae9afa`, red run `dac077d6`, log `check-verify-1792748563115`).
- Targeted green first: `check gate-route-binding-fix2: 0` (5/5 replay tests, 8ms).
- Exact reproducing command rerun on repaired head `f1475b4e9` (base `246f42f36`): `check verify: 0`, log `check-verify-1792749074396-2897764.log` — full `framework:verify` green, `framework:verify:core` 342s.
- `Test-Change` trailer on `f1475b4e9` cites brief criterion 6 + the red log naming the missing script.

## Commits (leaf branch `lighthouse-floor-gate`, base `246f42f36`, head `f1475b4e9`)

| Commit | Files | Why |
|---|---|---|
| `817f0dbc5` | `test/lighthouse-floor.test.ts`, `test/lighthouse-floor/stub-lighthouse.js`, `package.json`, `bun.lock` | Red-before-green tests + `lighthouse@12.8.2` pin (plan.synthesis) |
| `486e06c2f` | `scripts/verify-lighthouse-floor.js` | U1: the gate (worker commit `7a44709a6`) |
| `2e5cacca1` | `verification-gates.json`, `post-build-gate.md`, `browser-default.md`, `default-browser-policy.ts` | U2: registry, docs, browser-policy exception (worker commit `7459d3c8d`) |
| `f13c807c2` | `verify-lighthouse-floor.js`, `lighthouse-floor.test.ts` | A fix: shared `serveStatic` per locked D4 (replaced a hash-derived port + copied server whose only purpose was same-port URLs across stub runs); floor compares `rawScore*100 < 85` not the rounded print value |

## Refresh record

- Base `3bd424ed8` → `87fef09cf` before wave 1 (rebase onto `origin/main`, clean).
- Base `87fef09cf` → `965b2b47c` after the wave (main advanced 3 commits during worker runs; rebase clean).
- `AKROGON_BASE` final: `965b2b47c83e86f444c3ef902083b0dd7b7a3670`.

## Proof

All criteria run the planned suite on head `f13c807c2`:
`akrogon run-check --name lighthouse-floor-final -- bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` → exit 0, 5/5 pass in 65.55s. Log: `implementation/check-lighthouse-floor-final-1792745761621-776484.log` (`check lighthouse-floor-final: 0`).

- C1: slow fixture scored < 85, `LIGHTHOUSE_FLOOR:/:score=` + `lcp_ms=` + `LIGHTHOUSE_FLOOR_BLOCKING` lines for `big.css`/`blocking.js` — pass (13.9s).
- C2: small dist exit 0 — pass (18.9s).
- C3: `display:none` page → `LIGHTHOUSE_RUN_FAILED:/:exit=1` + `NO_FCP` stderr mirrored — pass (32.3s).
- C4: stub run twice over 8-file dist → exactly 5 pathname-identical page sets, `/` present, `404` absent — pass (0.36s).
- C5: `version=12.8.2`, `HeadlessChrome` UA, `throttling=simulate` printed per measured page; `lighthouse=` line resolves under `node_modules` — pass (asserted inside C1/C2/C4 outputs).
- C6: registry entry `blocking: true`, routes equal to `first-paint`'s — pass.

Per-worker targeted runs (their worktrees, before cherry-pick): U1 all four gate tests green (`check lighthouse-floor-slow2/small2/nopaint2/select: 0`); U2 criterion-6 + browser-policy + contracts-verify green (`check lighthouse-c6/browser-policy/contracts-verify: 0`).

## Verification

`akrogon verify` on committed head `f13c807c2` → `verify cheap: 0`, `verify leaf f13c807c2662879a9a113b07243fbe20d6765d9a: green` (receipt: `implementation/check-cheap-1792745794655-826443.log`).

## Deviations from plan worth review attention

- **Async `spawn`, not `spawnSync`**: `spawnSync` freezes the event loop so the in-process `serveStatic` server cannot answer Chrome. The gate runner's own `spawnSync(process.execPath, [script])` contract is unaffected — the gate process itself may run async waits inside.
- **Test fix (A, `Test-Change` trailer)**: criterion-4 comparison moved from whole URLs to pathnames; the serving port is ephemeral per `serveStatic` and determinism covers page selection, not ports. This removed the only reason for U1's port-derivation code; the gate now uses `serveStatic` verbatim per design D4.
- **Floor comparison**: prints `Math.round(score*100)`, compares raw `score*100 < 85` so 84.6 still fails.
- `lighthouse` lands in `devDependencies` (`bun add -d` default for framework deps, consistent with `@playwright/test`).

## check.fix round 1 (B review 2026-10-23, head after repair `de3165358`)

- **F1 (B repaired)**: environment details printed before Lighthouse runs so failed/no-report runs still satisfy criterion 5 — commits `6e86bba59` (reproduction test) + `d49c29fb5` (fix) → rebased as `341f07095` + `73e71af24`.
- **F2 (handed to A, corrected here)**: criterion 4's proof lacked a real measurement run — the locked standing design requires the real pinned Lighthouse for criteria 1, 2, 4, 5. Proof-command correction under the plan.synthesis rule:
  - Old: stub `LIGHTHOUSE_FLOOR_BIN` writing synthetic reports and recording URL args (never measured a page).
  - New: two real gate runs over the same >5-page dist asserting the printed `route=` set `['/','/alpha/','/beta/','/delta/','/epsilon/']` identical across runs (`version=12.8.2`, `throttling=simulate` asserted).
  - Reason: stub could not prove real measurement or determinism of the real selection.
  - Equivalence guard: the same selection outcome (home + exactly 4 sorted others, 404 excluded, identical across runs) is still proven and a deliberate selection break still fails; command stays the planned runner `bun test --timeout=240000` on the same file.
  - Test expectation corrected once: printed routes carry trailing slashes for directory index pages (`/alpha/`), real `routeFor` output — cited in the `Test-Change` trailer.
  - Dead code removed with it: `LIGHTHOUSE_FLOOR_BIN` seam and `test/lighthouse-floor/stub-lighthouse.js` (their only consumer was the stub proof).
- Refresh during the round: base `965b2b47c` → `200f6b96c` (main advanced 3 commits; clean rebase).
- Red→green evidence: `check lighthouse-floor-fix: 1` (expected-route mismatch, wrong trailing-slash expectation — test bug, not product) then `check lighthouse-floor-fix2: 0` (C4 alone, 95.7s) and `check lighthouse-floor-fix3: 0` (full suite, 161.6s, 35 assertions).
- Proof on repaired head `de3165358`: `check lighthouse-floor-recheck: 0` (5/5, 160.0s). `akrogon verify`: `verify leaf de3165358: green`, `check cheap: 0`.

## Known limitations

- Criterion 4 asserts measured *page* identity via the gate's printed `route=` lines; a real run's port is ephemeral (serveStatic, design D4).
- No whole-suite `framework:verify` run beyond `akrogon verify` (cheap) — merge_checks run at merge per plan.
- The gate runs under `bun` or `node` — both exec shapes work; the runner spawns `process.execPath`.

## Unverified criteria

None.
