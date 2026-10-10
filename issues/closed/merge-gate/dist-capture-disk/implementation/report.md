# Implementation report: dist-capture-disk

Base: 5cb74c3c6002f12a5d463e5728dd5763cd828188 (AKROGON_BASE)
Head: 525b006b4 (leaf branch, 2 commits)

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (bc445c798, worker U1): extracted `resolveDistFile(root, pathname)` from `serveDistDir` — single source for candidate resolution, traversal guard (`startsWith(resolved + path.sep)`), MIME, 200/404. `serveDistDir` rewires onto it with byte-identical behavior. `captureSite({ distDir })` no longer starts a server: `baseUrl = LOCAL_ORIGIN` (`http://192.0.2.1`, unroutable TEST-NET-1 — a leaked local request fails closed). `captureRoute` fulfills local-origin requests from disk inside the Playwright handler (digesting the same bytes it fulfills, 404 body "Not found" matching the server); every other origin, and all requests when `diskRoot` is unset, keep the `route.fetch` path verbatim including redirect replay. `captureSite` accepts optional `observe?: { routeFetchCount: number }` counting fetch calls across routes. `deploy-core.ts` untouched; `Connection: close` (9a2eaadc1) stays on the remaining server path.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (525b006b4, worker U2, `Test-Change:` trailer): url-equality test gains per-route `documentStatus` equality; three new `disk capture …` tests (below).

## Done-criteria → proof

1. **Parity (digests, document statuses, missing routes, external handling)**: `gate wiring: URL capture equals dist capture` — `{ distDir }` leg now runs the disk path; per-route `htmlNormalized`, response signatures, `formKeys`, and new `documentStatus` assert equal to the `serveDistDir`+`baseUrl` leg on fixture 11. `disk capture resolves local requests without route.fetch and matches server capture` — temp dist with a cross-origin asset + `/missing.png`: external sha256 and missing-asset digest identical on disk and server legs, `documentStatus` equal. PASS.
2. **Protected-route refusal parity**: `documentStatus` 404 equality proven by both tests above; join-prep emdash refusal tests (`:6376–6475`, incl. "refuses an emdash hub on a protected route the dist server answers 404") pass unchanged on the disk path in the full suite run. PASS.
3. **No local http for local pages**: `routeFetchCount` equals exactly the external-origin response count (2, one per width); local requests including the 404 never reach `route.fetch`. `captureSite` contains no `serveDistDir` call in the dist branch. PASS.
4. **Traversal refusal**: `disk capture refuses an encoded traversal request…` — `/%2E%2E%2Fsecret.txt` reaches `resolveDistFile` decoded as `/../secret.txt`, gets the 404 "Not found" digest, secret bytes never served; the server path refuses the same spellings over `http.get`. `resolveDistFile` unit case returns 404 for `/../secret.txt` and the decoded `%2e%2e` form. PASS.

## Commands run (all in lane worktree unless noted)

| Command | Result | Wall time |
|---|---|---|
| `bun run test:cf-workers-deploy` (run 1) | 354 pass / 1 fail: `pinned Wrangler bundles…` timed out at 5s while selftest ran concurrently | 318s |
| same (rerun, no concurrent suite) | **355 pass / 0 fail** | 308s |
| same command on base worktree at 5cb74c3c6 | 352 pass / 0 fail (352 = suite minus 3 new leaf tests) — flake not reproduced on base; leaf rerun green confirms load flake, no leaf cause | 433s |
| `bun test deploy-core.test.ts -t "disk capture"` | 3 pass | ~5s |
| `bun test deploy-core.test.ts -t "URL capture equals dist capture"` | 1 pass (documentStatus parity holds) | ~8s |
| `bun test … -t "pinned Wrangler bundles"` isolated in lane | pass (1.5s) | — |
| `test_changed` gate (`bun run hooks:parity && bun run contracts:verify` with AKROGON_BASE) | parity ok, contracts ok (warnings only, pre-existing) | <60s |
| `bun run test:migrate-deploy-workers:typecheck` | clean | ~30s |
| `bun run hooks:selftest` (two runs) | 3490 pass / 1 fail both times: `video intake C8` only | ~292s, ~175s |
| base-run rule for C8 | C8 **fails at base SHA 5cb74c3c6 in a nested worktree** (`issues/worktrees/.tmp-base-check`, 0 pass/1 fail, same assertion); C8 **passes at base SHA in a `/tmp` worktree** where no parent `node_modules` exists; full base selftest under `/tmp` green 3491/0. Mechanism: C8 hides `node_modules/ffmpeg-static` in the worktree, but the spawned optimizer's `createRequire` walks up to `framework/node_modules` — nested worktrees sit inside the repo, so the package stays resolvable. Pre-existing nested-worktree incompatibility (test landed c66110984, 2026-10-09), zero leaf cause: leaf touches only unchanged-output.ts and its test | — |

Base worktree `/tmp/akrogon-1000/base-2hkZ` created per protocol, suite run, removed with `git worktree remove --force`.

Deliberate-break proof (worker U2, in its worktree): removing the `startsWith(resolved + path.sep)` guard turned both traversal tests red (secret.txt served); guard restored, `git diff` on unchanged-output.ts empty.

## Known limitations

- `observe.routeFetchCount` is a running total; callers needing per-capture counts pass a fresh object (only tests use it).
- ~~`hooks:selftest` C8 red in nested worktrees~~ — superseded: B's check.repair commit b723c8c79 fixed the C8 fixture (isolates the optimizer into per-package temp projects instead of renaming shared `node_modules`); selftest 3491/0 green at repair head. Evidence in review-B.md.
- `worker-report.md` files existed only in the (now removed) worker worktrees; their content is folded into this report.

## Unverified criteria

None — all four done-criteria proven above.

## check.fix (2026-10-10) — F2

B repaired F1 in b723c8c79 (C8 fixture isolation; selftest 3491/0 green at that head). F2 handed to A: run full parallel `framework:verify` at final head and record result + Bun revision + loadavg + pressure.

### framework:verify at final head b723c8c79

- Command: `bun run framework:verify`, after locked `bun install --frozen-lockfile`. Head: b723c8c795e2025f100c0923616a08b355c33ac6.
- Environment at start: Bun 1.4.2, revision `744846f844374847c902b5e7fd59b4342a51ef99`; `/proc/loadavg` `7.53 12.54 14.74`; `/proc/pressure` cpu `some avg10=0.00 avg60=0.87 avg300=3.13 total=6136127759`, memory `some avg60=0.02`, io `some total=1106398593 full total=1009336211`.
- Result: exit 1. `framework:verify:fast` all green (selftest 3491/0, parity, contracts, typecheck). `framework:verify:core`: every stage green except **`test:motion-probe` exit 1** — `MISMATCH reveal/reveal-section after.visible: expected true, got false`. `test:cf-workers-deploy` inside the run: 355/0.
- Log: `/tmp/akrogon-1000/dist-capture-disk-407c169f415c/framework-verify.log` (VERIFY_EXIT=1).

### Base-run rule outcome

- Isolated leaf rerun `bun run test:motion-probe`: identical mismatch, deterministic.
- Base worktree at AKROGON_BASE 5cb74c3c6 (`/tmp/akrogon-1000/base3-WyLx`, locked install): `bun run test:motion-probe` → identical failure, exit 1. The leaf diff touches only unchanged-output.ts and deploy-core.test.ts; motion-probe shares no code with them.
- Conclusion: `test:motion-probe` is red on base — a pre-existing machine-level failure of the probe's scroll-visibility comparison, independent of this leaf. Under the base-run rule this pass ends `failed`; the green final verify F2 requires a motion-probe/environment fix outside this leaf's owned surface. Base worktree removed.


## check.fix round 2 (2026-10-10) — motion-probe root cause established

Reproduced and diagnosed the red-on-base `test:motion-probe` failure end to end. It is a shared-infrastructure defect, not this leaf's bug, and its fix lives outside this leaf's owned surface.

Mechanism (verified step by step with a standalone blepsis repro):

1. `run.js` drives the real probe (`motion-probe.mjs` → `page-measure.mjs` → `blepsis` CLI) against system Chrome in `--headless=new`.
2. `openBlankTab` creates the tab `background: true` (cdp-core.mjs:2882) then `/json/activate`s it; the tab reports `document.visibilityState === "visible"` right after `navigate`.
3. ~500ms after navigation completes, the headless window's single visible slot is taken by another page target (on this machine a `claude.ai/oauth` page plus force-installed extension pages that exist even under a fresh `--user-data-dir`). The probe tab flips to `visibilityState === "hidden"` — verified: `v:"hidden"` at t+500ms, persists.
4. `IntersectionObserver` delivery stalls in a hidden page: `scrollIntoView` runs, `scroll_y` advances, but `motion-visible` is never added. `checkVisibility` then reports false (ancestor `#reveal` stays `opacity: 0`), so `checks.after.visible === false`.
5. Playwright's independent observer keeps its own page visible, records `after: true`, and `run.js` compares probe `false` vs Playwright `true` → `MISMATCH reveal/reveal-section after.visible`. Deterministic on this machine (isolated leaf run, isolated base run, 3× direct probe CLI runs all identical).
6. Control: activating the probe tab and scrolling immediately yields `cls:"motion-visible", cv:true` — measurement is correct when the tab is foregrounded at scroll time.

Fix shape (for the follow-up leaf): foreground the probe target inside the scrolled-measurement path — e.g. `activateTab(browser.port, target)` before `measureTarget(..., true)` in `motion-probe.mjs`/`page-measure.mjs`, or a `blepsis` `activate`/foreground command consumed by `probeItem`. A deterministic fail-first test exists: open a second page tab and activate it, then run `probeItem` on a scrolled-state map — the probe flips hidden within one settle window. The fix touches shared capture infra consumed by `page-measure` callers beyond this check, which is why it is outside this leaf's "no lock, feature or acceptance rule changes" repair allowance.

Repro scripts: `$TMPDIR/repro{2..9}.mjs` under the leaf tmpdir.

Outcome: `akrogon phase ... failed` — `test:motion-probe` red on base, leaf blocked pending a `page-measure`/`blepsis` foreground-at-measure repair.

## check.fix round 3 (2026-10-10) — F2 resolved, framework:verify green

The lane was rebased onto `4584cf7cb` (motion-probe repair: re-activate probe tab before scrolled snap + poll post-scroll visibility — the same diagnosis recorded in round 2) plus sibling fixes `ffaa233f4` (C8 ancestor-isolation) and `7a9c7f892`. New AKROGON_BASE: 4584cf7cb3f09041f99a22251b2fe2cf08342d7c. Leaf commits are df98cba52 + 9341260bb on top (same diffs, new SHAs).

### framework:verify runs at head 9341260bb

Run A (`framework-verify-2.log`, VERIFY_EXIT=1): `framework:verify:core` fully green — **motion-probe passed** (53.7s) confirming the rebase fix. `framework:verify:fast` red once: `hooks:selftest` failed 3 `batch-size-fit` tests, all at `size-fit-copy.ts:25` `git init -q` inside `.temp/size-fit-*` fixture copies — a load race while the whole `.claude` tree is copied per case under parallel suite load. Isolated rerun: `bun test ./.claude/hooks/tests/batch-size-fit.test.ts` → 22/22 pass. Unrelated to the leaf diff (no fixture/git/test code touched).

Run B (`framework-verify-3.log`, **VERIFY_EXIT=0**): one full parallel `framework:verify` green at final head — design Taken 5a's required proof. Recorded per requirement:

- Head: 9341260bb2c0bc9c56859e48540a21673ee03ffe
- Bun launcher: `/usr/bin/bun`, version 1.4.2, revision `744846f844374847c902b5e7fd59b4342a51ef99`.
- Bun test runtime: `node_modules/bun/bin/bun.exe`, log banner `1.4.3-canary.1`, revision `620b50f6abea3413a30235c5885bfe8cbffd592d`. The successful log records prefix `620b50f6a` for parity, selftest, deploy and render tests; the installed project binary reports the full revision.
- `/proc/loadavg` at end: `3.37 21.48 20.19` (start: `5.17 4.30 5.13`)
- `/proc/pressure` totals at end: cpu some total=6386158199; memory some total=36027553 / full total=33967926; io some total=1115534554 / full total=1016105321
- Wall time: fast 259.5s + core 347.8s ≈ 10.1 min; log `$TMPDIR/framework-verify-3.log`

All four done-criteria remain proven (suite results inside the green verify: deploy 355/0, selftest 3491/0). F2 is resolved: required run executed at final head and passed.
