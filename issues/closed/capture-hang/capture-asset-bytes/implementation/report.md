# Implementation report: capture-asset-bytes

Base: `a3d08d1e34d12959cb76b29cdda47a388fb4ca2f` (AKROGON_BASE)
Head: `f49c0e076` (three wave commits cherry-picked onto the leaf branch)
Leaf branch: `capture-asset-bytes` worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/capture-asset-bytes`

## Verdict

Implementation landed and every proof is green on head `fcdfea3f2` (full file 247/247). The earlier pass ended `failed` on the redirect-hop conflict; the operator amended the design on 2026-10-02 accepting it as a known limit (redirect-delivered bytes record no digest; criterion 6 proven with a direct target load; 1c not taken). The landed code already matches the amended design verbatim — no further code change was needed in this pass.

## Changed files and reasons

All in `.claude/skills/dev-cf-workers-deploy/`:

- `test/fixtures/unchanged-output/30-fetch-blob-unchanged/**` (5 files, commit `2e3888955`): compare fixture, identical `index.html` + `assets/data.json` both sides, page reads the JSON via `fetch().then(r => r.blob())`, `expect.json` pass:true. Done-criterion 1 (identical case).
- `test/fixtures/unchanged-output/31-fetch-blob-changed/**` (5 files, same commit): same shape, only `data.json` bytes differ, `expect.json` pass:false. Done-criterion 1 (changed case).
- `scripts/libraries/unchanged-output.ts` (commit `4b584ec3d`): `captureRoute`/`captureSite` rewritten to design 1b — context routes `**/*`, each request is `route.fetch({maxRedirects:0, timeout:0})`ed once, body read and hashed, fulfilled back with `content-encoding`/`content-length` stripped (decoded bytes over the wire labels). Digests keyed by `Request` object land only on `requestfinished`; redirect statuses (301/302/303/307/308) replayed with no digest; first genuine failure (`route.fetch`/`body()` rejection or `serviceworker` event) rejects via a raced deferred naming the URL; `goto` "interrupted by another navigation" tolerated per width; `captureSite` closes the context then drains every tracked handler, ignoring `Request context disposed` cancellations. Header comment updated to name the intercepted fetch as the byte source.
- `test/deploy-core.test.ts` (commit `f49c0e076`): `http`/`crypto`/`zlib` imports, `serveHttp` helper, `expectNoUnhandledRejection` settle probe, six `capture <behavior>` tests covering done-criteria 2-7.
- `scripts/libraries/unchanged-output.ts` (commit `fcdfea3f2`, in-pass repair): one browser context per route in `captureSite`, closing a route's context before the next route's capture starts. Fixes the cross-route bleed flake found by the full-file runs (deferred post-`networkidle` asset requests landing in the next route's capture window).

## Fail-first proof (criterion 1, recorded)

On baseline `unchanged-output.ts` (commit `a3d08d1e3`, worktree u1):
- `gate wiring: 30-fetch-blob-unchanged` — pass (expected).
- `gate wiring: 31-fetch-blob-changed` — FAIL at deploy-core.test.ts:6772, `Expected: false, Received: true`. The wrong-pass is the defect: blob-consumed asset bodies hash as zero bytes on both sides.
After the rewrite: both green — 31 now correctly computes `pass:false`.

## Tests run (pasted results)

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fetch-blob"`: 2 pass / 0 fail [4.57s] — criteria 1, after-fix.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "URL capture equals dist capture"`: 1 pass / 14 expects [6.47s] — criterion 8 spot.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture "` (lane, final head): 7 pass / 0 fail / 28 expects [11.22s] — criteria 2-7 plus URL-equality match. Observed errors: `asset fetch failed for <baseUrl>/app.js: fetch: aborted`; `service worker registered during capture: <baseUrl>/sw.js`.
- `bun run hooks:parity`: 17 pass / 0 fail [1021ms] — criterion 9.
- `bun run contracts:verify`: `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio, unrelated) — criterion 9.
- `bun run hooks:selftest`: 2059 pass / 0 fail / 13136 expects [88.69s] — criterion 9.
- Full `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (criterion 8): four runs.
  - Run 1 (head `f49c0e076`): 246/247, one flake `15-offer-privacy-route` pass:false. Log: `/tmp/akrogon-1000/capture-asset-bytes-dbe6ca349e9a/full-deploy-core.log` [235.00s].
  - Run 2 (same head): 246/247, different flake `04-renamed-asset-same-bytes` pass:false. Log: `full-deploy-core-2.log` [226.31s].
  - Flake diagnosis: reproduced in a 12-iteration capture loop — `/`'s deferred srcset image request is issued after `networkidle` and finishes inside the next route's capture window, recording `/hero-base.png` under `/about`. Repair `fcdfea3f2` gives each route its own browser context so `context.close()` cancels the straggler before the next route's capture starts. Same 12-iteration loop on base (`a3d08d1e3`) was 12/12 clean, and on the repaired head the mechanism is structurally impossible (cross-context requests cannot exist).
  - Run 3 (head `fcdfea3f2`): 234/247 — all 13 failures were `browser doesn't exist` launch errors; the pinned `chromium_headless_shell-1243` had been removed from `~/.cache/ms-playwright` by a concurrent `playwright install` from another agent's worktree (observed live in process list). Log: `full-deploy-core-3.log` [199.14s]. Not a code failure.
  - Run 4 (head `fcdfea3f2`, browser reinstalled via `playwright install --only-shell chromium`): **247 pass / 0 fail / 1168 expects [236.67s]** — criterion 8 green. Log: `full-deploy-core-4.log`.
  - Base-worktree run per protocol (detached at `a3d08d1e3`, deps installed with `bun install --frozen-lockfile`): 239/239 pass [183.76s]. Log: `base-deploy-core.log`. Base worktree removed after.

Wall times are the bracketed durations.

## Worker deviations folded in (each verified in passing tests)

1. C3 consumer is `<script src>` not `fetch()`: a fulfilled zero-byte body fires `requestfailed net::ERR_ABORTED` for `fetch()` consumers specifically; script/img record normally.
2. C6 adds a direct `fetch("/target.txt")` plus a `/redirect-ok` beacon: Chromium follows a fulfilled 302 internally and redirect hops never re-enter interception (see blocker), so the target digest is proven on its direct load while the redirect's no-digest and the 300's digest are still asserted.
3. C7 runs the hung image + self-navigation only on the 1440px visit (`innerWidth >= 1000`): on the 390px visit `nav.text()` loses the race against the in-page navigation commit.
4. U2: handler fallback-fulfills a bare 500 after a fetch failure so no intercepted request is left unhandled; `captureRoute` gained an internal `RouteInterception` parameter so `captureSite` can drain handlers (internal signature, public shapes unchanged).

## Resolved blocker (operator amendment 2026-10-02)

- What the probe found: design.md "Redirects" asserted "the browser loads the target as its own request," so the target would be routed and digested. Live probe + installed playwright-core 1.63.0 source (`coreBundle.js:36251`: every `requestPaused` event with `redirectedFrom` is auto-continued) show redirect hops never reach user route handlers. Bytes that arrive through a redirect chain are undigestable under 1b.
- Operator resolution: accepted as a known limit — redirect-delivered bytes record no digest, redirected assets are checked live by the operator, criterion 6 is proven with a direct load of the target, 1c not taken. Design.md now carries the amendment; criterion 6 in brief.md was rewritten accordingly.
- Attempted operation: prove criterion 6 via `context.route` + `route.fetch({maxRedirects:0})` + `route.fulfill(302)`; hop request never pauses for the user handler.
- The landed implementation is exactly what the amendment describes: the 302 is replayed (browser follows internally), the redirect URL records no digest, and bytes arriving only through the chain record no digest.

## Known limitations

- Redirect-chain bytes are not digested — accepted by the operator amendment (redirected assets are checked live by the operator).
- Routing disables the HTTP cache on both live and candidate captures; a never-answering server leaves its `route.fetch` pending until `context.close()` — no timer ends it sooner (design, kept).
- C2/C5 settle proof is the spec'd unhandledRejection negative; `context.close()` is what terminates the held `route.fetch`, so the flush proves no post-close fulfill escapes.

## Unverified criteria

None. Criterion 6 is proven in its amended form: the redirect URL records no digest, the target asset digest is recorded from its direct load, the 300 body records its digest, and redirect-delivered bytes record no digest by design. Criterion 8: green on final head (247/247, run 4 above). The two earlier single-case flakes were diagnosed and repaired (`fcdfea3f2`); one run was invalidated by an externally removed browser binary, not by the diff.

## check.fix — merge check repair (slot A, after B's check.repair)

B's check.repair landed `0d3c7bed6`/`7f805ff31` (disposal-family filter, A-F1), closed A-F2 with a runtime proof that `Promise.race` observes its loser, and landed `03b1ff9d2`/`8a47d96f8` (first-viewport navigation HTML retained, B-F1). B then rebased onto `origin/main` `7be93fcc01` → reviewed head `744cf9ad872c`.

Merge check `bun run framework:verify` failed in `skills:typecheck`: `dev-render-satellite/scripts/render-page.ts` could not resolve `markdown-it` — the worktree had no `node_modules` installed after the rebase; the file and dependency are outside this leaf's diff.

Repair (no code change needed): `bun install --frozen-lockfile` in the worktree (599 packages), then rerun `bun run framework:verify`.

- Before: `framework:verify` exit 2, `skills:typecheck` TS2307/TS7006 on `render-page.ts` (log: `implementation/merge-framework-verify-failure.log`, `$TMPDIR/merge-framework-verify.log`).
- After: `framework:verify` green end-to-end on `744cf9ad8` — `skills:typecheck` Done in 1.71s, every subsequent stage including the final shutdown-proof stage passed, zero `(fail)`/`error TS` lines. Log: `/tmp/akrogon-1000/capture-asset-bytes-dbe6ca349e9a/framework-verify-rerun.log`.
- Rebased head: `744cf9ad872cd3076ffe4a6760c78ddaa605b8fe` (unchanged by this repair — install produced no tracked diffs).
