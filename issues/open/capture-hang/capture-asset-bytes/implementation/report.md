# Implementation report: capture-asset-bytes

Base: `a3d08d1e34d12959cb76b29cdda47a388fb4ca2f` (AKROGON_BASE)
Head: `f49c0e076` (three wave commits cherry-picked onto the leaf branch)
Leaf branch: `capture-asset-bytes` worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/capture-asset-bytes`

## Verdict

Implementation landed and every check that ran is green, but the pass ends `failed` for a locked-design conflict, not for code quality: the leaf's live probe falsified design premise "the browser loads the redirect target as its own request" (asset-bytes 1b / design.md "Redirects"). See Operator blocker below.

## Changed files and reasons

All in `.claude/skills/dev-cf-workers-deploy/`:

- `test/fixtures/unchanged-output/30-fetch-blob-unchanged/**` (5 files, commit `2e3888955`): compare fixture, identical `index.html` + `assets/data.json` both sides, page reads the JSON via `fetch().then(r => r.blob())`, `expect.json` pass:true. Done-criterion 1 (identical case).
- `test/fixtures/unchanged-output/31-fetch-blob-changed/**` (5 files, same commit): same shape, only `data.json` bytes differ, `expect.json` pass:false. Done-criterion 1 (changed case).
- `scripts/libraries/unchanged-output.ts` (commit `4b584ec3d`): `captureRoute`/`captureSite` rewritten to design 1b — context routes `**/*`, each request is `route.fetch({maxRedirects:0, timeout:0})`ed once, body read and hashed, fulfilled back with `content-encoding`/`content-length` stripped (decoded bytes over the wire labels). Digests keyed by `Request` object land only on `requestfinished`; redirect statuses (301/302/303/307/308) replayed with no digest; first genuine failure (`route.fetch`/`body()` rejection or `serviceworker` event) rejects via a raced deferred naming the URL; `goto` "interrupted by another navigation" tolerated per width; `captureSite` closes the context then drains every tracked handler, ignoring `Request context disposed` cancellations. Header comment updated to name the intercepted fetch as the byte source.
- `test/deploy-core.test.ts` (commit `f49c0e076`): `http`/`crypto`/`zlib` imports, `serveHttp` helper, `expectNoUnhandledRejection` settle probe, six `capture <behavior>` tests covering done-criteria 2-7.

## Fail-first proof (criterion 1, recorded)

On baseline `unchanged-output.ts` (commit `a3d08d1e3`, worktree u1):
- `gate wiring: 30-fetch-blob-unchanged` — pass (expected).
- `gate wiring: 31-fetch-blob-changed` — FAIL at deploy-core.test.ts:6772, `Expected: false, Received: true`. The wrong-pass is the defect: blob-consumed asset bodies hash as zero bytes on both sides.
After the rewrite: both green — 31 now correctly computes `pass:false`.

## Tests run (pasted results)

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fetch-blob"`: 2 pass / 0 fail [4.57s] — criteria 1, after-fix.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "URL capture equals dist capture"`: 1 pass / 14 expects [6.47s] — criterion 8 spot.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture "` (lane, final head): 7 pass / 0 fail / 28 expects [11.22s] — criteria 2-7 plus URL-equality match. Observed errors: `asset fetch failed for <baseUrl>/app.js: fetch: aborted`; `service worker registered during capture: <baseUrl>/sw.js`.
- `bun run hooks:parity`: 17 pass / 0 fail [924ms] — criterion 9.
- `bun run contracts:verify`: `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio, unrelated) — criterion 9.
- `bun run hooks:selftest`: 2059 pass / 0 fail / 13136 expects [88.69s] — criterion 9.
- Full `deploy-core.test.ts` run (criterion 8 whole-file): see Commands below; log at `$TMPDIR/full-deploy-core.log` = `/tmp/akrogon-1000/capture-asset-bytes-dbe6ca349e9a/full-deploy-core.log`.

Wall times for minutes-sized commands are the bracketed durations above; the full-file run's wall time is recorded with its result.

## Worker deviations folded in (each verified in passing tests)

1. C3 consumer is `<script src>` not `fetch()`: a fulfilled zero-byte body fires `requestfailed net::ERR_ABORTED` for `fetch()` consumers specifically; script/img record normally.
2. C6 adds a direct `fetch("/target.txt")` plus a `/redirect-ok` beacon: Chromium follows a fulfilled 302 internally and redirect hops never re-enter interception (see blocker), so the target digest is proven on its direct load while the redirect's no-digest and the 300's digest are still asserted.
3. C7 runs the hung image + self-navigation only on the 1440px visit (`innerWidth >= 1000`): on the 390px visit `nav.text()` loses the race against the in-page navigation commit.
4. U2: handler fallback-fulfills a bare 500 after a fetch failure so no intercepted request is left unhandled; `captureRoute` gained an internal `RouteInterception` parameter so `captureSite` can drain handlers (internal signature, public shapes unchanged).

## Operator blocker (locked-decision conflict)

- What the probe falsified: design.md "Redirects" asserts "the browser loads the target as its own request," so the target gets routed and digested. Live probe + installed playwright-core 1.63.0 source (`coreBundle.js:36251`: every `requestPaused` event with `redirectedFrom` is auto-continued) show redirect hops never reach user route handlers. Bytes that arrive through a redirect chain are undigestable under 1b.
- Consequence: a site that serves an asset through a redirect whose target bytes differ between live and candidate passes the gate — same defect class this leaf exists to close. Brief criterion 6's observable outcome ("the redirect records no digest and its target asset records the target's digest") can only be satisfied by a direct load of the target, not through the redirect; the through-redirect form is unprovable under 1b.
- Attempted operation: prove criterion 6 via `context.route` + `route.fetch({maxRedirects:0})` + `route.fulfill(302)`; hop request never pauses for the user handler.
- Identity reference: leaf capture-asset-bytes, slot A.
- Error/finding: redirect hops auto-continued (`coreBundle.js:36251-36256`); worker probe confirmed no route invocation on the hop.
- Why no fix inside the leaf: every remedy conflicts with locked design — refetching the `Location` URL is foreclosed verbatim ("refetching URLs after load"); `route.fetch` without `maxRedirects:0` fulfills the final response and records a digest under the request URL, contradicting "The redirect records no digest"; digesting `response().body()` on `requestfinished` reintroduces the retained-body defect for `fetch().blob()` consumers.
- Next action: operator decision — amend the design's Redirects clause (e.g. accept the gap as a documented limit, refetch the Location, or take the already-named alternative 1c CDP Fetch response-stage interception). Design note: "if a 1b property fails a leaf probe, stop and report; 1c stays the operator's alternative" — this is that stop.
- Owner: operator.

## Known limitations

- Redirect-chain bytes are invisible to the gate (the blocker above); recorded here as the preserved open limitation per plan.
- Routing disables the HTTP cache on both live and candidate captures; a never-answering server leaves its `route.fetch` pending until `context.close()` — no timer ends it sooner (design, kept).
- C2/C5 settle proof is the spec'd unhandledRejection negative; `context.close()` is what terminates the held `route.fetch`, so the flush proves no post-close fulfill escapes.

## Unverified criteria

- Criterion 6 in its through-redirect form (see blocker). The landed test proves the letter — redirect URL records nothing, target asset digest recorded — via a direct target load.
- Criterion 8 pending the full-file run result (recording alongside its output).
