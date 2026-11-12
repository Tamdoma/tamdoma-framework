# Slot B review — 2026-11-11

Base: `38e75f1c57a0f261a6ad2fa2dc1890d93d62b541`.
Reviewed head: `5ee1256adaf835a496b963aae2af5bae3f3cb85f`.
Verdict: **fix**.

## Fixes

### F1 — A supported document CSP can block the marker and make capture fail

Location: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:899–906`.

Realistic source: a site's built HTML containing an enforced CSP meta element. The existing `REVIEW_CSP_CASES` fixture `default-only-none` supplies `default-src 'none'; frame-ancestors 'none'`; `deploy-core.test.ts`'s review-wrapper test already consumes that policy as source HTML. This is accepted site content, not an invented internal state. The join path at `deploy-core.ts:2100–2107` builds the site's recorded commits and passes their dist directories to `captureSite`. Disk capture preserves HTML meta policies when it fulfills the document.

Trace: that policy blocks the new same-origin `fetch(markerUrl)` through its `default-src` fallback. The browser emits a CSP error but no marker `request` event. The page-side catch consumes the rejection, the enclosing evaluate resolves, `inFlightMarker` remains nonzero, and `seenMarkerSeq` never reaches it. Capture waits until the settle bound despite having no unfinished page requests.

Consequence today: joining a site with this valid static document fails unchanged-output capture. The same document captures successfully on the base. This breaks the existing dist-capture contract and the replacement mechanism's ability to settle an otherwise finished page. At the normal default this costs 30 seconds before failing.

Reproduction: create a temporary dist directory with `index.html` containing `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; frame-ancestors 'none'"><h1>Static content</h1>`, using the policy directly from the existing fixture. Run `captureSite({ distDir, browser, settleTimeout: 750 })` with a real private Chromium. The reviewed head fails and the base succeeds. The base run imported an unchanged `git show <base>:<source-path>` copy, with symlinks only for module resolution. Both runs closed their browser and removed their dist directory. Review scratch was removed.

Kept evidence, read back with `akrogon log`:

- `check review-b-csp-source: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/capture-observation-order/implementation/check-review-b-csp-source-1794417433504-1050565.log`
- `check review-b-csp-base: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/capture-observation-order/implementation/check-review-b-csp-base-1794417468339-1108037.log`

Head output: `capture did not settle for route "/" at 390px within 750ms; unfinished requests:`. Base output: `captured [ "/" ]`.

Required repair: make the order proof work for supported CSP-bearing documents without widening their allowed page traffic or returning without the required proof. Add a regression at the real capture boundary. This is caused by the leaf, so no unrelated-red retry or known-red disposition applies.

## Verification and scope

- Read the brief, design, plan including implementation notes, report, affected source/header documentation, deploy skill's join-mode contract, capture callers, and test-path rule. Reviewed the entire two-file diff. No `AREA.md`, documentation index, or lesson retirement changed.
- The fixed quiet window and `Date.now` are removed from settle. Marker traffic bypasses pending, digests, responses and the route-fetch counter. Existing capture expectations are retained. The stalled-observation base log is red and the current owning-suite run passes its witness, chained fetch, current-document load, both hung-request bounds, blocked-page-work cases, continued pings, default bound, reset asset and service-worker rejection.
- The report's final selector records 26 pass. To supply current evidence after the final source/test saves and the design's required owning-suite evidence, B ran the configured package script without filtering: `akrogon run-check --name review-b-owning-suite -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun run test:cf-workers-deploy'`. Result: **578 pass, 0 fail**, 11 files. Read back: `check review-b-owning-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/capture-observation-order/implementation/check-review-b-owning-suite-1794417508872-999808.log`.
- Configured checks have a successful committed-head verify receipt: run `6858e230-87e3-4105-8387-825dfdcc2bfc`, head as above, status 0. Its cheap log was read back with `akrogon log`. No check, runner configuration, or planned case was skipped or disabled by the diff. No proof-command correction was claimed. Merge verification remains the merge seat's work.
- `grants: []`, `retained: []`. All B operations were local. No covered launch, paid call, live mutation, operator action, or reusable Nit remains.

## Test-Change trailers

The changed existing test path matches `src/test-files.ts`. Trailers in `<base>..HEAD`:

1. **T1**, `b038649539`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts two new capture cases — a stalled-observation witness on a private launchServer browser and a blocked-page-task bound case asserting the bound message names only observed requests`. Accepted: new cases implement brief criteria 1, 4, 5 and 6.
2. **T2**, `b038649539`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts stalled-observation witness reshaped for base 38e75f1c57 — the landed renderer-side fetch/XHR counters hold quiet open while counted requests are unannounced, so the witness carries the stall on an uncounted declarative request (new Image().src) initiated inside the stall and a scripted trio initiated at resume; source: criterion 1 "the same stall against the rule before this leaf loses a request" re-verified red on the rebased head (check t1-stalled-observation-witness-base2: /img, /a, /b, /loaded.txt absent at w=390)`. Accepted: the refreshed base contains the counters, and the cited base witness log fails with the 390px request missing.
3. **T3**, `5ee1256ad`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts corrected the planned witness's routeFetchCount expectation: captureSite's sitemap probes reach the server but are not route fetches, so the expectation is the exact request count; no existing expectation weakened`. Accepted: `sitemapsFromBaseUrl` runs outside the route intercept, while the counter increments only inside its real network-fetch branch. Ten is the document plus four assets at each width. The prior logs show the old count expectation failing at 12 versus 10. Current owning-suite evidence covers the corrected assertion.

No product or test edits and no commits were made during review.

## check.repair — 2026-11-11

Starting head: `5ee1256adaf835a496b963aae2af5bae3f3cb85f`.
Repaired head: `4576204ca0d298d209032e8b6fe591ff15018be1`.
Base unchanged: `38e75f1c57a0f261a6ad2fa2dc1890d93d62b541`.

**F1 repaired.** A's review contained no Fixes. B's CSP finding was the only Fix requiring repair.

- Reproduction commit `a6b373ca7d83c82a64b323fc361b3e7a781376c6` adds one real-browser dist-capture regression using the existing `default-only-none` fixture. It requires successful capture, the unchanged document digest and HTML, no blocked-image response, and zero route fetches. The commit carries its `Test-Change` trailer citing F1's site-content source. No existing test expectation changed.
- Fix commit `4576204ca0d298d209032e8b6fe591ff15018be1` sends the same nonce marker from a dedicated JavaScript world in the same main document, using the installed Playwright CDP session API. The world's policy is `default-src 'none'; connect-src <markerBase>/`. The document's policy stays enforced. The marker uses the same renderer request-observation path and local fulfill branch, while its separate global avoids touching the page's fetch counters. A cancellation check between world creation and evaluation prevents the second browser call after cancellation. Context closure owns session cleanup. The [CDP createIsolatedWorld contract](https://chromedevtools.github.io/devtools-protocol/tot/Page/#method-createIsolatedWorld) and the installed protocol types expose the per-world policy.

Fail-before evidence, read back with `akrogon log`:

`check repair-b-csp-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/capture-observation-order/implementation/check-repair-b-csp-red-1794417721959-1544981.log`

Command: `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture settles a CSP-restricted document"`, after locked setup. It fails on the pre-fix product with the expected empty-pending settle timeout at 1000ms.

Pass-after evidence on the final committed head, read back with `akrogon log`:

`check repair-b-committed-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/capture-observation-order/implementation/check-repair-b-committed-suite-1794418124951-2114894.log`

Command: `akrogon run-check --name repair-b-committed-suite -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun run test:cf-workers-deploy'`. Result: **579 pass, 0 fail**, 11 files. This includes the CSP regression and every planned capture proof, including A's stalled-observation witness, which B did not write. It covers criteria 1 and 6 through that witness, criteria 3 and 5 through the retained hung-request bounds, and criteria 4 and 5 through the blocked-page-work cases. All original capture expectations remain intact. Code reading confirms criterion 2: no quiet-time constant or `Date.now` remains, and no new settle clock was added.

Earlier green diagnostics (`repair-b-csp-green`, `repair-b-capture`, `repair-b-final-proofs`) preceded the final cancellation guard and are not substituted for the committed-head run above.

Configured verification: `akrogon verify` returned `verify leaf 4576204ca0d298d209032e8b6fe591ff15018be1: green`. Receipt run `2b7d07a7-3987-4d25-a449-b8abd4542595` records this head, leaf scope and status 0. Its cheap output is `implementation/check-cheap-1794418152954-2262081.log`, read back with `akrogon log`. No merge checks ran.

No locked brief/design change, proof-command correction, new live action, operator action, handoff to A, or reusable Nit held by B remains. A's hypothetical Nits were not expanded into work. All operations were local, with no covered or paid launch. Test fixtures use their existing cleanup paths, and all terminals B launched for this pass were removed.

## Merge wake — 2026-11-11

Attempt: `a60d601a-eb34-47f2-a344-333963bb1b75`.
Applied rebase target: `c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6`.
Prior reviewed head: `4576204ca0d298d209032e8b6fe591ff15018be1`.
Rebased/tested head: `7a80ef44c5b86fa1ba5d8208cbea43081eb868a5`.
The worktree is clean and already at the recorded top. B performed no fetch, rebase or repair.

The automatic land verify `eaf2ada1-2045-4e00-b0c4-158dd76db489` ran `bun run framework:verify` and exited red. Its output was read with `akrogon log implementation/check-verify-1794419722849-135804.log`.

- **M1:** `font gate at the browser boundary > corrupt font bytes with a matching manifest sha refuse` failed because it received `CHAIN_FONT_REFUSED ... browser launch failed ... A blepsis browser is already running (mode: headless, open pages: 1)`, instead of reaching its corrupt-font assertion. This leaf uses a private Playwright browser and changes neither blepsis nor this font test.
- **M2:** `design-prep home rebind > an operator redesign overrides pending review or binding repairs after the rebind saves` failed at `design-prep.test.ts:1626` (`Expected: 0`, `Received: 1`) and reported `this test timed out after 5000ms`. This leaf changes neither that homepage command nor its test.

Both failures are outside the two-file leaf diff, with no plausible functional cause in it. The stalled-observation and blocked-order-proof capture tests passed in the rejected run. Under the unrelated-red rule B reruns `akrogon verify --attempt a60d601a-eb34-47f2-a344-333963bb1b75` on the unchanged head before making any repair judgment. No existing browser or foreign process is stopped.

### Retry and ending

The unchanged-head retry ran `akrogon verify --attempt a60d601a-eb34-47f2-a344-333963bb1b75`, executing the same configured `bun run framework:verify`. Run `1733afeb-e0d1-4cc5-98aa-0b27ff00b4b4` exited 1 on the same base/head above. Read-back log: `implementation/check-verify-1794420130188-796209.log`.

**M3:** `font gate at the browser boundary > a loaded fallback font with no visible text use refuses` now failed at `chain-capture-font-gate.test.ts:112`, after 33672ms. It expected a refusal naming `Andada Pro`, but received `CHAIN_FONT_REFUSED ... browser navigation failed ... Timeout: Target.getTargets` (`cdp_timeout`, 15000ms). M1 and M2 were not failures in this retry. The leaf's stalled-observation, blocked-order-proof and CSP regression cases all passed again. The retry is still a red full check, not a green or covered result.

`akrogon verify --attempt a60d601a-eb34-47f2-a344-333963bb1b75 --known-red` then exited 1: `verify known-red 7a80ef44c5b86fa1ba5d8208cbea43081eb868a5: fail`. The merge base already has a whole-green matching-command receipt, so the command skipped a new base pass: run `f7b9a4f0-fa60-4660-98e2-897269f7260d`, SHA `c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6`, tree `193de92d30e77a5f51b35a17d947d3f5e745cd9a`, `bun run framework:verify`, exit 0. B agrees that this does not cover either red head run. There is no established base-red to file through seed-issue.

Disposition: return to `check.fix` under the second-red ending. No product repair, test expectation correction, push or merge was performed. The failing unit's narrow reproduction for A is `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts -t "a loaded fallback font with no visible text use refuses"`, run through `akrogon run-check` after configured setup. A retains both full-run logs and their tested base/head when resolving or correcting the proof. The unchanged applied rebase maps all four original leaf commits to equivalent rebased commits (`git range-diff` showed `=` for every pair).

## Re-check after check.fix — 2026-11-11

Verdict: **ready**.
Prior and handed-off base: `c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6`.
Prior reviewed merge head and current head: `7a80ef44c5b86fa1ba5d8208cbea43081eb868a5`.

A fetched without rebasing and made no product or test change. B confirmed a clean worktree, an empty repair diff and no new commits or `Test-Change` trailers. B independently ran `git range-diff c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6..7a80ef44c5b86fa1ba5d8208cbea43081eb868a5 c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6..7a80ef44c5b86fa1ba5d8208cbea43081eb868a5`; all four commit pairs are unchanged. Kept and read back: `check recheck-b-range-diff: 0 implementation/check-recheck-b-range-diff-1794420436979-1792462.log`. No documented behavior changed.

The implementation report records the rejected merge command and runs, their failing outcomes, the rejected base/head, and the exact narrow reproduction and unchanged-head retry. B read both logs with `akrogon log`:

- `check checkfix-m3-repro: 1 implementation/check-checkfix-m3-repro-1794420282490-1467590.log`: the same M3 test failed on the rejected head with `Timeout: Target.getTargets`, expecting `Andada Pro` in its font refusal. It completed its own failing verdict, with one test and four assertions.
- `check checkfix-m3-retry: 0 implementation/check-checkfix-m3-retry-1794420347413-1665750.log`: the identical command and selector ran the same test and four assertions successfully on the unchanged head. B accepts **M3 inconsistent** under the unrelated-red rule.

Command in both cases: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts -t "a loaded fallback font with no visible text use refuses"`, following locked configured setup. No product repair or proof-command correction was claimed or required. B also read the earlier merge-retry log again and confirmed explicit passing results for M1's corrupt-font test and M2's homepage test. F1 remains repaired, with its CSP regression and the stalled-observation witness passing on this same head in that log.

Configured leaf verification is green on the current head: receipt `a397b931-7914-4015-996c-0f5a4f7144bb`, `cheap`, exit 0. B read back `implementation/check-cheap-1794420381480-1682208.log`. No changed proof input requires repeating the leaf proofs. The earlier full merge runs remain red historical evidence; a new full merge verification is still required by the merge gate.

No repair-introduced defect, operator action or reusable Nit held by B remains. No code edits, commits, covered operations or live proofs ran during this re-check.
