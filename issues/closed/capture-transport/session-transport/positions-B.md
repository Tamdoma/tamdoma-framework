# Slot B position

## Recommendation

D1. Keep the transport in `page-measure.mjs`: one lazy session per canonical runtime directory, concurrent requests indexed by id, and a separate one-shot path for every argument list outside the accepted set. Preserve `bcOk`'s arguments, trimmed stdout result, and `blepsis <op> failed: ...` error prefix. No per-op fallback.

D2. Separate returned command failures from ambiguous transport failures before deciding retries. Only a returned retryable blepsis error may replay `open_tab` or `navigate`. Timeouts, session exit, and write failures must never reach today's empty-output retry heuristic. Keep the existing one-shot behavior for other lists, including the launch pin and bare stop.

D3. Use independent request deadlines and a session silence deadline. One late request must not destroy a productive session shared by the ten concurrent sites in site-nav. Closing a case context must not close its parent's transport.

The design and brief agree. The existing counted core run is recorded in the chart's spawn-cost fork, so planning does not need another whole-core run. No credentials are named or required by this position.

## Read first and live evidence

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/README.md`, `.claude/guides/testing.md`, `learnings/LESSONS.md`.
- Authoritative leaf `brief.md` and `design.md`; `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- `issues/chart/capture-session/forks/spawn-cost.md` and `production-gain.md` in the registered checkout: prior counted run, real serve proof, scratch Stopsol measurement procedure, and fixture-only value equality decision.
- `.claude/skills/_shared/libraries/page-measure.mjs`: `bc`, `bcRetryable`, `bcTransient`, launch failure cleanup, `closeBrowser`, and case contexts. `bc` currently validates the runtime and spawns once for every list. `TRANSIENT_RETRY_OPS` also contains one-shot `list_tabs` and `new_tab`, so do not globally change their behavior while fixing session ambiguity.
- `.claude/skills/_shared/libraries/page-measure.test.ts`, `page-measure-full-id.test.ts`, `page-measure-lifecycle.test.ts`, `page-measure-runtime.test.ts`, `browser-owner/{index.mjs,browser-owner.test.ts,runtime.test.ts}`, and `.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts`.
- `.claude/skills/test-verify/test/storefront-evidence.test.ts`, its storefront fixture, `.claude/skills/test-verify/scripts/run-site-capture.ts`, and `_shared/libraries/finished-site-review/site-capture.ts`.
- Delivered dependency `/home/ivan/Work/infra/blepsis/scripts/{blepsis.mjs,serve.mjs}`: accepted canonical names include `click_xy`; `stop` requires exactly one nonempty target; requests dispatch concurrently and responses are complete NDJSON lines. EOF drains pending work. Inspect this source, do not import it into framework.

Relevant lessons: run Bun tests with `./` paths, keep pass artifacts in the authoritative checkout, and prove a purported pre-existing failure at base. Existing real HTTP fixtures must remain responsive while their child operations execute. Missing lookup: `_shared/libraries/README.md` does not exist; the configured index and AREA are the available entry points. Browser-pack docs describe a different connector surface and need no change.

## Concrete changes

D4. Resolve the runtime before either transport, on every call, preserving the dead-link error naming its missing target. Key the registry by that real directory so a real path and its pm-link share a child. Spawn with the existing runtime link, quiet flag and real `browser-profile` environment. Fabricated valid runtime directories must still work without `launchIsolatedBrowser`.

D5. Route the exact canonical set from the brief by first argument, with target-scoped `stop` gated by the dependency's arity. Do not peel off flags or normalize arbitrary lists into session requests. Test each accepted name, accepted commands with extra arguments, `stop` with zero/one/multiple targets, direct `list_tabs`, and `--port <n> list_tabs`.

D6. Each session holds a child, a line buffer, an id counter, pending requests and its silence timer. Register a pending request before writing `{id,args}`. Buffer split stdout chunks until complete lines, parse response envelopes at this external boundary, and resolve by id rather than arrival order. Return each envelope's status/stdout/stderr intact to the existing callers. Capture process stderr separately for startup/exit diagnostics, never inherit it as request output. An invalid protocol response is a named transport failure, not a successful empty result or a one-shot retry.

D7. Give each dispatched request a 30-second deadline. Expiry removes that request and returns an explicitly ambiguous failure. Its eventual response is ignored and cannot settle a later request. Start the silence window when an idle session gains pending work; reset it on valid replies, not on additional submissions. After 30 seconds with pending work and no answers, remove that session from the registry, kill it and fail all remaining pending requests once as ambiguous. Exit or broken stdin has the same pending-request outcome. Clear all timers on settlement/retirement. Ensure callbacks from a retired child cannot remove a replacement session. A later independent call may create a new child, never resend a retired request.

D8. Retain two retries with two-second waits for explicit retryable returned failures on the existing retryable session ops. Cover returned permanent errors and returned empty failures as nonretryable. A session that writes an error envelope and then exits must settle that envelope once, while unanswered ids fail ambiguously.

D9. Session cleanup belongs to the runtime owner. Remove the registry entry before teardown, close stdin, and bound shutdown so pending draining cannot outlive browser removal. Close the session before removing a runtime on `closeBrowser` or launch failure. Leave `closeCaseBrowser` unchanged. Child and pipe handles must be unreferenced while idle, with active request work able to keep the process alive until settlement. Verify ordinary exit without `closeBrowser`, SIGTERM and SIGKILL: stdin loss and existing ownership cleanup must leave no serve process. Prefer existing ownership tags/reaper support over a new watcher or signal-handler system.

D10. An old blepsis rejecting `serve` must yield a named session-unavailable diagnostic containing its captured error and `BLEPSIS_INSTALL`, through the first op's existing failure prefix. Include an immediate child-exit test and assert zero accepted-op one-shot launches.

Keep product changes in `page-measure.mjs`, including correcting its header's per-op-spawn claim. Adapt existing fake scripts to read requests and emit id-matched envelopes without weakening their assertions. No public type change is necessary if transport classification stays internal. No agent or human documentation change is identified beyond that source header.

## Acceptance evidence

A1. Criteria 1 and 9: extend the existing storefront op-count shim to log process starts separately from the serve input stream while forwarding requests to the real executable. Assert exactly one serve per runtime, one launch pin and one bare stop, no accepted-op process launch, and the unchanged one-page/one-navigation counts for all seven routes at both widths. A deliberate per-op routing break must fail the process assertion even when op counts remain correct.

A2. Criteria 4–6 and 8: extend the existing fake-blepsis harness at the `bcOk` boundary. Send delayed and quick requests together on different targets, return distinct stdout/stderr/status out of order, and prove caller association. Exercise split/multiple response lines, permanent failures, explicit retryable responses, empty returned failures, request timeout with continuing traffic, discarded late reply, silent-session retirement, exit with several requests pending, fresh next request, and old CLI refusal. Count dispatches for eval, open_tab and navigate after lost replies or child death. Observe the real 30-second deadline rather than add production timeout configuration. Use outer test timeouts large enough for those scenarios and retry waits. Plant replay, serialization and deadline-isolation defects separately to show the new assertions reject them.

A3. Criterion 7 and existing lifecycle scenarios: retain current launch/runtime/full-id/ownership assertions, add the serve PID to absence checks, and exercise a real session before owner death. The case-browser test should prove the parent and another case can still send accepted ops through the same serve PID after disposing the first case. A subprocess that completes an op and omits explicit cleanup must exit naturally within the test bound. Test close with pending work and failure cleanup without inventing a new lifecycle subsystem.

A4. Criterion 2: at base `c71f316ec937efa3739b8ac2e8ecf6f1863dc313` and final head run the real `run-site-capture.ts --handoff <path> --out <path>` on the storefront fixture, once normally and once with `--no-card-measure`. Preserve outputs outside disposable test roots. Compare identical file inventories, every PNG byte, and every measured JSON field recursively. Exclude only `timings` and the actual run loopback origin. Do not erase unrelated URLs, ids or other differences to make equality pass. Existing card-mode comparisons within one revision do not establish base/head equality.

A5. Criterion 3: copy `/home/ivan/Work/personal/Stopsol/website/dist` into scratch, construct build records there using the chart procedure, and run the same capture CLI at base then head back to back on this host. Both must exit zero, cover every route and both widths, and have every expected file in both outputs. Record both wall times and the complete inventory comparison in `implementation/report.md`; head must be faster. Do not compare Stopsol values or PNG hashes. The dist directory exists on this host. Preserve run outputs and commands so a failed comparison can resume without repeating unrelated runs; rerun the affected captures after changes to their product inputs. A noisy or slower result is unresolved evidence, not permission to relax the criterion.

Use existing Bun test execution (`bun test --timeout=240000 ./<explicit-test-path> ...`), the existing capture CLI, and the configured `checks.cheap`. During synthesis, add missing cases before product code and show their intended failures. Keep retained execution output through `akrogon run-check`. No extra whole-suite requirement or proof runner is needed.

## Risks and simpler alternative

R1. A globally reset or request-driven silence timer can kill healthy concurrent work or let a silent child survive indefinitely. Test continuous quick replies beside a timed-out request, then a fully silent session receiving further submissions.

R2. Unreferencing only the child leaves pipe handles alive. Unreferencing all work permanently can terminate a process before an awaited op completes. Test both active completion and idle natural exit in subprocesses.

R3. The storefront assertion currently counts command-line starts, so merely adapting fakes can leave structural acceptance unproven. Its new log must independently observe process starts and session requests.

R4. EOF drains work in blepsis. Graceful closure alone cannot establish bounded teardown when a request hangs. Test that shutdown finishes and no serve PID outlives runtime removal.

The simpler defensible implementation is one private session helper in the existing module with a pending map and explicit failure classification. A shared transport package, external manager, FIFO request queue, or changes to capture ordering add moving parts without meeting another criterion. The remaining limitation is deliberate: an ambiguous request may have changed the page, and this transport cannot undo or safely replay it. Caller measurement-boundary restarts remain responsible for recovery.
