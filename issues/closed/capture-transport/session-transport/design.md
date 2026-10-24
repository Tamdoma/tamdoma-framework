# Design: session-transport

## Binding decisions, verbatim

### spawn-cost (chart issues/chart/capture-session/forks/spawn-cost.md)

Operator 2026-10-19: "1a | 2a | 3a |".

- 1a: blepsis gains a long-lived session entry serving only the per-tab ops page-measure emits (open_tab, navigate, eval, press_key, click, scroll, screenshot, reload, set_viewport, emulate_media, set_script_enabled and the target-scoped stop). launch, list, stop-all, install, migrate and render stay one-shot CLI. One session child per browser runtime dir; requests carry ids and are dispatched concurrently; dispatch is shared with the one-shot CLI, no per-message subprocess. Two leaves: blepsis first, framework second (`blocked-by`). No fallback: an old blepsis fails with a named install diagnostic.
- 2a: fake-blepsis test harnesses (page-measure.test.ts lost-reply stub, page-measure-full-id.test.ts shim) are adapted to the session transport; every assertion and failure scenario stays, listed by name in done-criteria.
- 3a: one counted run of `framework:verify:core` before planning, sizing blepsis starts per member, including direct spawners outside page-measure.

Binding avoidance mechanisms (1a): 30 s per attempt with today's retry count and 2 s waits unchanged (about 94 s worst case); a timed-out request fails as ambiguous and is never replayed; a session that answers nothing is killed, all pending fail, the next request starts a fresh one; per-request stdout and stderr are captured values, never inherited stdio; the session child is closed on launch failure, normal close and owner loss, and the lifecycle, runtime and browser-owner tests keep their assertions (B); screenshots hash-identical and measured JSON equal except `timings` and the per-run loopback origin.

Named scenarios for 2a (criterion 9 states them as behavior because a done-criterion may not name tests): page-measure.test.ts "bcOk does not replay a mutating op whose reply was lost post-dispatch", "bcOk resolves non-zero without spawning on a dead runtime link", "launch registers the real dir, pins the real profile and answers ops through the link"; page-measure-full-id.test.ts "full-id ops run without pages.json", "launch and close log the runtime dir to stderr", "openBlankTab refuses a short target id naming blepsis 8f3ec8e". Added by review: storefront-evidence.test.ts "one page visit per route and width, extras folded into scroll-0 evidence" (merged with single-visit), whose PATH shim counts `open_tab` and `navigate` argv lines and must count the session's requests instead (C); the profile scenario moves from `list_tabs`, which `serve` refuses, to an accepted op so it proves the session's environment (C); a lost-reply case for `open_tab` or `navigate`, since the eval case sits outside the retry set (C).

### production-gain (same chart, forks/production-gain.md)

Operator 2026-10-19: "1a | 2a | 3a |". Measured on Stopsol (34 routes): 3,860 ops, 436.9 s, 39.8% at 45 ms per op, over the 20% bar, so the session is built.

Operator change D1 (2026-10-19): "d1 o1". Value equality (PNG bytes, measured JSON except `timings` and the loopback origin) is proven on the storefront fixture only. A Stopsol capture proves completion (exit 0, every route, width and file present) and records wall time; it compares no values. Reason: Stopsol is not repeatable on identical code (two base runs differ on 54 of 68 PNGs), and faster ops shift when animated pages are sampled.

### Delivered dependency

blepsis `op-session/serve-session` merged 2026-10-19 (blepsis bab86d5). Contract: `blepsis serve` reads `{id, args}` NDJSON on stdin and writes `{id, status, stdout, stderr}` per request in completion order; accepted ops are those in brief What; bare `stop`, `list_tabs` and every other command answer `serve_refused` (or `unknown_command`, `invalid_request`) for that request only; stdin end drains pending requests and exits 0, leaving the browser and pages running; one `serve` per `BLEPSIS_RUNTIME_DIR`. Proven by a real call (spawn-cost fork, "Operation proof: blepsis serve").

Foreclosed: page-measure importing blepsis in-process, speaking CDP or the private daemon socket, merged evals, a per-op fallback to spawn, changing what any op measures, adding waits or settle logic, widening the equality exceptions on the fixture, moving the 5 direct blepsis spawners outside page-measure (`verify-script-execution.js`, `run-formspark-build-wiring-proof.ts`, `run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `audit-io.ts`) onto the session.

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation for this leaf: criterion 1 is a structural cost criterion proven from the capture's own process stream on the fixture. Criteria 2 and 3 are end-to-end runs of the real capture (`run-site-capture.ts`) at base and head with recorded artifacts; criterion 3 uses a real built site on this host as a readiness file input and is a cost criterion against a baseline measured on the same host, before and after recorded. Criteria 4 to 8 are proven at the page-measure boundary with the existing fake-blepsis harnesses (PATH shims and stubs, which are test fixtures, not machinery) and the existing lifecycle, runtime and browser-owner tests, plus one deliberate break per new behavior. The Stopsol capture serves the build locally and may fetch the remote fonts or scripts the site links, as production-gain 1a accepts; no network restriction is added (B). No machinery.

## Leaf architecture

Owned surface: `page-measure.mjs` transport (`bc`, `bcTransient`, `bcOk`, the session registry, and session close in `closeBrowser` and launch failure), and its tests (`page-measure.test.ts`, `page-measure-full-id.test.ts`, `test-verify/test/storefront-evidence.test.ts`'s op-count shim (C), plus lifecycle, runtime and browser-owner tests only where their fakes must speak the session).

Session ownership (C): `bc()` receives only a runtime dir, and tests call `bcOk` and `openBlankTab` on fabricated runtimes with no launch, so sessions live in a registry keyed by the canonical runtime dir and start lazily on the first accepted op after the dead-link check passes. `closeBrowser` and launch failure close the session for that runtime; `openCaseBrowser` shares the parent's runtime dir (`{ ...browser, browserContextId }`), so `closeCaseBrowser` leaves the session alone. The child must not keep the owning process alive, and its stdin closing on owner death ends `serve` (exit 0 on stdin end, serve-session criterion 5).

Failure classification (B,C): today `bcRetryable` treats a nonzero result with empty stdout and stderr as retryable (engine died silently, op never ran) and `bcTransient` replays open_tab and navigate. Over a session, a timeout or a dead `serve` process cannot prove the op never ran, so those failures are ambiguous and never enter the retry path; only a returned blepsis envelope with `retryable: true` does. A per-request timeout fails that request alone; killing the process is reserved for a `serve` that answers nothing while requests are pending, or exits, because `site-nav-e2e-run.ts` drives 10 sites at once through one runtime and one slow navigate must not fail the others (C). A later independent request may start a fresh session; resending an uncertain request is not allowed (B).

Today `bc()` is the one spawn point: `bcOk` and `bcTransient` call it, and the launch pin (`--port <n> list_tabs`) and `closeBrowser`'s bare `stop` call it directly. Those two, and `variant-review-timeout-teardown.test.ts`'s bare `stop` through `bcOk`, are refused by `serve` and stay one-shot. Each request keeps today's environment (`BLEPSIS_RUNTIME_DIR` link, `BLEPSIS_QUIET=1`, `CDP_PROFILE_DIR` from the real profile) and today's dead-link check before sending.

Consumers: every `bcOk` caller (`site-capture.ts`, `playback-probe.mjs`, `motion-probe.mjs`, `review-variants.mjs`, the satellite and audit users of page-measure); their call shape and results stay the same. The site-nav run drives 10 sites at once through one runtime, so requests on one session run concurrently.

Interaction: `capture-visit/single-visit` merged 2026-10-19 (framework c71f316ec) under the same D1 rule; its storefront op-count test is adapted here (C).
