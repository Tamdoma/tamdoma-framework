# Plan: capture-settle-trace

Scope: tests only in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Product code `unchanged-output.ts` is unchanged. Serial-solo leaf: one unit, one wave.

## Decisions

- D1 — One helper `captureTrace()` in `deploy-core.test.ts`, placed immediately before the chained-fetch case, returning `{ attach(page), mark(label), render() }`. It records ordered Node-side page events with `Date.now()` millisecond timestamps: `goto start <url>`, `main-document request <url>` vs `request <url>` (main-document = `isNavigationRequest() && resourceType() === "document" && frame() === page.mainFrame()`, matching `docNavSinceFramenav`'s predicate in `unchanged-output.ts`), `requestfinished <url>`, `requestfailed <url> (<errorText>)`, main-frame `framenavigated <url>`, `load`, `page close`, plus free `mark()` for `captureSite returned`.
- D2 — `attach(page)` is called inside each case's `context.on("page")` spy, so its listeners register before `captureRoute`'s on the same emitter and record Node-side arrival order. `captureRoute` removes only its own listeners in `finally`; ours stay attached and catch `page close` at `context.close()`, then the test's `mark("captureSite returned")` after `captureSite` resolves.
- D3 — Trace reaches failure output as the second (message) argument to the existing digest `expect(...)`: `expect(record?.sha256, trace.render()).toBe(...)`. Verified on bun 1.4.4: the message prints only when the assertion fails, and the failure still shows `Expected: <digest>` / `Received: undefined`. This answers the design's "Open for the plan:" question — assertion message, not a thrown error.
- D4 — Timestamps render as `+Nms` offsets from listener attach under the header `capture trace (ms from listener attach):`. Same-millisecond events print in push order (single-threaded emit order), which is the order the follow-up chart on #495 needs. The grep marker for the no-output check is `capture trace`.
- D5 — Page events after `page close` are dropped (`pageClosed` flag; `mark()` unaffected): `context.close()` can emit teardown `requestfailed`s after the close, which are post-visit and would nondeterministically sit between the two required end events. Criterion 1 requires the trace to end `page close`, then `captureSite returned`.
- D6 — In the doc-load case, `trace.attach(page)` is called before the existing `/previous` `page.goto` wrapper inside the same `page` listener, so the wrapper's inner `originalGoto` calls are the traced ones: both real navigations (`/previous` then the route URL) record `goto start` chronologically per width. The chained case gains a `newContext` spy that only calls `trace.attach(page)` — no extra goto wrapping beyond the trace.
- D7 — The deliberate-break proof for criterion 1 is a working-tree edit to `unchanged-output.ts` `settle()` (`return;` at its head, marked `DELIBERATE-BREAK`), run uncommitted and reverted. It is never part of a commit, per the design's standing-design reading.
- D8 — No new `test(...)` cases and no new proof machinery: the two named cases are modified in place (helper, spy, `mark`, message argument). This leaf's committed artifact is the changed test file; the criterion proofs that need a broken product run uncommitted at planning (D7).
- D9 — Wrapper-vs-listener ordering note for reviewers: `attach`'s `goto` wrapper marks `goto start` before the real `goto` issues its request, so the mark precedes the navigation's request events — the label reads `goto start`, not `goto`.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the two cases (chained ~line 10060, doc-load ~line 10215 at HEAD), `serveHttp` (~9651), `sharedCaptureBrowser` `beforeAll` (~10504).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `captureRoute` listeners and `settle()` (~680–800), `captureSite` context/page lifecycle (~870–910). Read only; never edited in a commit.
- `docs/reference-index.md` — grounding index (consumed).
- `learnings/LESSONS.md` lines 55, 94 — fixture-typing and `Bun.spawn`-capture lessons; neither pattern is used here (no fixture types touched, no spawn).
- `issues/chart/capture-settle-order/forks/settle-boundary.md` — binding design source (in the chart repo, consumed via design.md).

## Interfaces used (no new interfaces)

- Playwright `Page` events: `request`, `requestfinished`, `requestfailed`, `load`, `framenavigated`, `close`; `Page.goto` (wrapped); `Request.isNavigationRequest/resourceType/frame/url/failure`; `Frame.url`.
- `bun:test` `expect(actual, message)` — message prints on failure only (verified).
- `spyOn(sharedCaptureBrowser, "newContext")` + `context.on("page")` — existing pattern in the doc-load case.
- Imports added to the existing `@playwright/test` line: `type Frame`, `type Page`, `type Request as PlaywrightRequest` (aliased: DOM `Request` and the `request` value import already occupy that name).

## Checklist

### Wave 1 — U1 (serial-solo; the only unit)

Owns: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (helper + both cases + import line). Shared test resource: `sharedCaptureBrowser` — already shared by every capture test in the file; serial-solo so no intra-leaf conflict. Depends on: nothing.

- [ ] Add `captureTrace()` helper before the chained case (D1–D5).
- [ ] Chained case: add `const trace = captureTrace()`, a `newContext` spy calling `trace.attach(page)`, `trace.mark("captureSite returned")` after `captureSite`, and `trace.render()` as the digest-expect message in all four digest assertions (D3, D6).
- [ ] Doc-load case: add `const trace = captureTrace()`, call `trace.attach(page)` before the existing goto wrapper inside the same `page` listener, `trace.mark("captureSite returned")`, and `trace.render()` as the digest-expect message in both assertions (D3, D6).
- [ ] `unchanged-output.ts` unchanged in the commit (criterion 3); the deliberate break exists only as a reverted working-tree edit (D7).
- [ ] Docs: none. One test file only; `deploy-core.test.ts` is not in any typecheck list (`skills:typecheck`, `test:migrate-deploy-workers:typecheck` do not name it), so no doc/tsconfig edit is needed.

## Checked conditions (per-criterion trace)

- C1 "fails … lists the recorded events in order with timestamps, ending with the page close and the `captureSite` return": D1 records `page close` on `page.on("close")` (fires inside `context.close()` in `captureSite`'s `finally`) and D2's `mark("captureSite returned")` runs after `captureSite` resolves, so both are reachably ordered last. Case shown red under the deliberate break in run `capture-trace-break` (exit 1): both failures' traces end `+Nms page close` then `+Nms captureSite returned`, all events carry `+Nms`, listed in push order. "In order" is guaranteed by synchronous single-threaded emit; timestamps are monotonic `Date.now` deltas.
- C1 "print them in the failure only when an expected digest is missing": D3 keeps the existing digest `expect` unchanged apart from the message argument; only a missing digest triggers the print. Traced: `settle` timeouts and `goto` failures surface before `mark`, so a no-return path cannot print a `captureSite returned` mark — no case needed beyond the mechanism itself.
- C1 "with a deliberate break … not committed": D7 confines the break to the working tree; committed product code stays green, proven by `capture-trace-green` after revert.
- C2 "a passing run prints no recorded-event text": D3 makes the trace the expect message, which bun prints only on failure. Case: `capture-trace-green` exits 0 and greps the full output for `capture trace` — absent.
- C3 "keep their existing fixtures and digest assertions, and `unchanged-output.ts` is unchanged": no condition a decision can reachably break — every fixture line and digest assertion is untouched (message argument appended only); `git diff` on the commit shows test file only.
- D5's post-close drop: condition "the trace ends with page close then captureSite return" is what a post-close `requestfailed` could break; the `pageClosed` flag removes the violation class, and `capture-trace-break` shows the required tail on both cases.
- D6 ordering: condition "the `/previous` navigation is part of the recorded order" holds because attach runs before the `/previous` wrapper is installed; `capture-trace-break` shows `goto start /previous` then `goto start /` per width in arrival order.

## Verification map

- Criterion 1 (break fails with ordered, timestamped trace ending page close → captureSite return; restored code passes):
  - Boundary: `bun test` stderr of the two cases.
  - Red at planning (missing trace behavior, unmodified tests under the break): `check capture-trace-break-before: 1` — both cases fail with `Received: undefined` and no trace text.
  - Green of the new behavior (break still applied, traced tests): `check capture-trace-break: 1` — each failure prints `capture trace (ms from listener attach):` with ordered `+Nms` events ending `page close` / `captureSite returned`, and still names the missing digest.
  - Restored code: `check capture-trace-green: 0` — both pass.
  - Command: `akrogon run-check --name <label> -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture waits for (the current document load|a fetch chained)'`; break = `return;` at the head of `settle()` in `unchanged-output.ts`, reverted by `git checkout`.
  - Size: seconds. Rerun trigger: any merge-verify red on either case (the product-facing consumer is `akrogon verify`, which runs `test:cf-workers-deploy` under `framework:verify:core`; its recording is the verify log replayed by the #495 follow-up chart).
- Criterion 2 (passing run prints no recorded-event text):
  - `check capture-trace-green: 0` — `bun test … -t '<same regex>'` exit 0 and its combined output contains no `capture trace` line. Command recorded above. Size: seconds. Rerun trigger: same as C1.
- Criterion 3 (fixtures and digest assertions kept; `unchanged-output.ts` unchanged):
  - `git diff` of the leaf commit touches only `deploy-core.test.ts`; fixtures/digest asserts read unchanged inside it. Proven by the commit diff at review (function: the merge must carry no product change). Size: seconds. Rerun trigger: any commit touching `unchanged-output.ts`.

Merge checks: none added — the brief names no whole-suite run beyond merge verify's standing `akrogon verify`.

## Recorded run evidence

- `capture-trace-baseline` exit 0: both cases pass at HEAD (pre-change), -t regex selects exactly the two cases.
- `capture-trace-break-before` exit 1: deliberate break, unmodified tests — the red proving the missing behavior (failures show only `Received: undefined`, no trace).
- `capture-trace-break` exit 1: deliberate break, traced tests — both traces printed in order with `+Nms` timestamps, ending `page close` then `captureSite returned`; missing digest still named.
- `capture-trace-green` exit 0: break reverted — both pass, zero `capture trace` lines.
- Log paths under `implementation/` beside this leaf folder (cite `akrogon log <path>`).

## Notes for review

- #495 stays out of `sources`; a pending step opens a chart on #495 once a traced red exists (binding decision).
- The chained case's `/a?w=390` never finishes under the break because `context.close()` cancels it — the trace shows it pending at `page close`, which is exactly the post-quiet-window arrival signature #495 needs.
