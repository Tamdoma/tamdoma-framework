# Map A: unnamed-verify-reds

Slot A, 2026-11-11, HEAD `df3d5a85a9`. Written before reading map-B. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and only the cited lines were rechecked.

## 1. Where a failed test's name comes from

- (A) `package.json` `framework:verify`: root-state guard, then `.claude/hooks/scripts/run-verify-stages.ts` with two stages, `bun run framework:verify:cheap` and `bun run framework:verify:core`.
- (A) `run-verify-stages.ts` `runStage`: `stdio: 'inherit'`. The runner never sees a stage's output. It prints `verify-stage <name> wall_time=<s> exit_code=<n>` and, for later stages, `not_run`. It knows only "cheap" and "core".
- (A) `framework:verify:cheap` and `:core` are `bun run --parallel --no-exit-on-error <scripts>`. The four `framework:verify:rest-*` lanes are `bun run --sequential --no-exit-on-error <scripts>`. Bun prefixes every line with the script name and prints `<script> | Exited with code <n>` when a script fails. 168 leaf scripts: 43 are only `bun test`, 13 mix `bun test` with another command, 112 are custom scripts (node or bun self-tests, tsc, playwright).
- (A) akrogon `src/flaky.ts` `failedTests`: reads the recorded log and keeps every line matching `(?:^|\| )\(fail\) (.+?)(?: \[[\d.]+m?s\])?$`. That is the `bun test` failure line only. No match gives `(no test name)`. A log that cannot be found gives `(log gone)`. `(unnamed)` is bun's own name for a failure outside a test body.
- (A) akrogon `src/evidence.ts` `readLog`: looks in `issues/{open,closed,parked}/<owner>/` and then in that owner's `evidence.tar.zst`.

So a red run always names the script in its log. What is missing is a reader: the parser knows one of the four failure formats this repo prints.

## 2. The unnamed entries, traced

(A) Method: akrogon's own `flips` and `failedTests` over `issues/verify-runs.jsonl` (2,091 runs, 512 red command items, 75 flips), then each red log read from its archive.

- `(no test name)`, 12 flips, 2026-10-27 to 2026-11-09:
  - 8 are `test:remote-image`. Log line: `[FAIL] no network attempts during build: GET /; GET /`. Leaves: contact-form-fact, analytics-sink-skip, jsonld-slot-fill, recorded-fit-pages, ranking-label, about-identity-title, repair-brief-projection, providers-maps-read. Last 2026-11-09. No fix commit touches it (`git log main -- .claude/skills/dev-build-astro/test/remote-image`, newest 2026-10-29, unrelated).
  - 3 are `test:variant-parity`. Log line: `[FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:..., forced-fallback:...`. Last 2026-11-08. Fixed 2026-11-09 by `c1fafe0978` and `d40cd69cb6` (leaf variant-parity-settle).
  - 1 is `test:e2e:emdash-kit` (Playwright). `routing and SEO head`, `pollUntil timeout ... connection refused`. 2026-10-27 17:15. Fixed the same day by `fb4406ee08` (launcher-ready).
- `(unnamed)`, 2 flips (2026-10-29, 2026-11-03): `test:emdash-kit`, `(fail) (unnamed) [6139.57ms]` with `a beforeEach/afterEach hook timed out for this test`. The 2026-10-20 fix `c1db7b3c9a` (explicit teardown timeouts) predates both. Open.
- `(log gone)`, 35 flips: every one is 2026-10-14 to 2026-10-26. None since. Logs of closed leaves are now kept in `evidence.tar.zst`. Nothing left to fix here.
- (A) A trap for any parser of `[FAIL]` lines: `test:remote-image` runs `proxy-control.js` first, which makes `run.js` fail on purpose and echoes its output. Every log, green ones included, holds `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`. The real failure is the second line, `GET /; GET /`.

## 3. Which side owns each cause

- The missing names: akrogon's parser. The log already holds script and assertion.
- `(log gone)`: akrogon's log keeping, already repaired.
- This repo: the flaky tests themselves, and the hook timeout that bun reports without a name.
- This repo cannot deliver "every red run names script and test" alone without teaching its own output akrogon's one format. Under the signposts (this repo only, an akrogon finding is filed as a report) the naming half is a report to akrogon.

## 4. Other readers of failure names

- (A) akrogon `src/verify.ts` near `onCoveredBase`: a red head is excused when every failed name also failed on the merge base (`names.every((name) => baseNames.includes(name))`). Two different unnamed failures both read `(no test name)`, so a new unnamed failure on the head looks covered by any unnamed failure on the base. That is a wrong-pass risk in the merge gate, not only a reporting gap.
- (A) akrogon `src/verify.ts` near `units`: the same names decide which red units count as new.
- (agent) `.claude/guides/testing.md:9-11`: the merge owner reads new `akrogon flaky` entries at each merge. It cannot act on an entry without a name.

## 5. The named entries, by cause

(A) Flip dates per test from the script above. Full verify ran 129 times since 2026-11-03 and 46 times since 2026-11-06.

- G1 browser connect. `font gate at the browser boundary` (5 tests, 12 flips, 10-28 to 11-08), in `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`. 2026-11-08 log: `CHAIN_FONT_REFUSED ... browser navigation failed: Error: CDP connection refused: ws://127.0.0.1:33409/devtools/browser/...`. The same red run also failed `image evidence records size...` and `scroll-0 evidence is identical...` (`.claude/skills/test-verify/test/storefront-evidence.test.ts:173`, `srcset image not recorded`). `b7a04d130d` (2026-11-08) rebound the font fixtures and does not touch the connect. Open.
- G2 capture settle. Four tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (13 flips, 10-28 to 11-05). After leaf capture-settle-trace (2026-10-30) three more flips: 11-02, 11-02, 11-05 twice. 2026-11-05 log: `capture did not settle for route "/" at 390px within 1000ms; unfinished requests: ` with an empty list where the test expects `/hang.img`. Open.
- G3 stray requests on the proxy port. `test:remote-image`, 8 flips, see section 2. `run.js` listens on port 0 and counts every request. `GET /` is not a proxied request (a proxied one carries a full URL or is `CONNECT`), so something else on the machine asked that port. Open.
- G4 hook timeout. `test:emdash-kit`, 2 flips, see section 2. Open.
- Singles, one flip each since 11-03: `assemble parity (criterion 4)` (11-08), `F5: operator redesign supersedes...` (11-04), `autoplay rejection records the reason...` (11-03). Cause not read yet.
- Quiet since 10-29 or earlier: `capture-verify.ts --case record...`, `recapture checks changed package fonts...`, `join prep ...` (2), `root-state-guard > process-group SIGTERM...`. No flip in the last 13 days.

## 6. Why the list keeps refilling

- Stock: flaky tests. Inflow: every new test that starts a browser, a server or a port inside a suite that runs about 16 lanes at once. Outflow: a fix leaf, which only starts when someone can name the test.
- Two fix leaves ran (flaky-test-fixes 2026-10-13, fixture-flakes 2026-10-24). Named flakes did drop: 33 flip-tests in the week of 10-22, 8 in the week of 11-08.
- The unnamed ones have no outflow. `test:remote-image` flaked 8 times in two weeks, more than any named test in that period, and no leaf was opened. parity-settle-wait saw it and recorded it as "one-off".
- One change that reaches the class: a name on every red. The second lever is fixing each open cause at its wait, which the lock already asks for.

## 7. Material forks

- F1 Where the missing names get fixed. (a) akrogon reads what the log already prints: a report filed there, nothing built here. (b) This repo prints a `bun test` style `(fail)` line for its 112 custom scripts. (c) The custom scripts become `bun test` files. (b) and (c) tie this repo's output to one regex in another tool. (b) needs the runner to stop inheriting output and start parsing it. (c) rewrites 51 files that print `[FAIL]`.
- F2 Which open flakes this chart fixes. All four cause groups, or only the ones with the most flips. Whether the three singles are in.
- F3 How the leaves are cut. One leaf per cause (they share no code) or one leaf for all.
- Locked, not a fork: how a fix is proven (verify-revisit cut-rules Q5): the mechanism is removed, an intact case and a broken case give the expected verdicts, the full verify is green. The door reads the named tests across later merge runs as the chart outcome. No rerun, no quarantine, no blanket timeout raise.

## 8. Practitioner questions

- Does a red log name its script? Yes, always, as `<script> | Exited with code <n>`.
- Is the stray `GET /` on the proxy port another test probing a port it does not own? Not checked. The leaf names the cause.
- Is `CDP connection refused` a browser that died or one that was not up yet? Not checked.
- How many full verify runs make "no flake since" mean something? At 8 flips in about 310 runs, `test:remote-image` fails about 1 run in 40, so 46 quiet runs prove little.

## 9. Pitfalls

- Proving a fix for a failure that does not reproduce on demand. The lock answers it: prove the mechanism, not the absence. Each leaf shows a case that forces the bad timing (a stray request on the port, a late browser endpoint, a settle list read before the request is recorded) and gets the right verdict.
- Raising a timeout instead of removing the wait on time. Locked out by Q5.
- A fix that hides a real defect. `test:remote-image` must still fail when the build makes a request. Its existing control (`proxy-control.js`) keeps proving that.
- Teaching this repo's output a second tool's format. Avoided by F1 (a).

## 10. Split

- One issue, one leaf per open cause: G1, G2, G3, G4. They share no files and each is checkable alone. No leaf depends on another.
- The akrogon report is not a leaf. It is filed under N2.
- Nothing in this chart needs a paid call, a key or a live run.

## 11. Is the working statement the right change

- Half of it. "Named flaky tests are fixed at their wait" stands. "Every red names script and test" is already true of the log. The fix belongs in the reader.
- Nothing to delete in this repo. No check, guard or lesson is added either.
- What still catches each failure: every test stays and still blocks. Only its wait changes.
