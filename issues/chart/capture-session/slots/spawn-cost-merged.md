# Merged notes: spawn-cost

Merged by A from spawn-cost-A.md, -B.md, -C.md (2026-10-19). Tags name slots whose own file states the line.

## Q1 What replaces one process per op

- Pick (A,B,C): blepsis gains a long-lived session (serve) entry, one child per browser runtime dir, NDJSON requests with ids on stdin, one response per request `{id, status, stdout, stderr}` on stdout. It dispatches through one command path shared with the one-shot CLI, with no per-message subprocess. page-measure keeps `bc(runtimeDir, args)` and everything above it (bcOk, bcTransient, retry rules, measurement order). Only the transport under bc() changes.
- Why (A,B,C): the per-tab daemon already holds the CDP session. Each op today starts two Node processes (wrapper, then `spawnSync` engine, blepsis.mjs:349-352) to send one socket line and close (cdp-core.mjs:2601-2638). The session removes a redundant process boundary and adds no new engine.
- Evidence: B's probe has eval at 89.31 ms/op through bcOk versus 0.47 ms/op over the existing daemon socket. That shows transport headroom, not equivalence (B). Bare Node start is about 21 ms and an engine start about 30 ms (C). The one-shot path is not callable as a function today, with 29 process.exit/exitCode/console sites across cdp-core.mjs and blepsis.mjs, so extracting a dispatch function is the blepsis leaf's core work (C). cdp-core binds RUNTIME_DIR at import (:124-126), so one child per runtime dir isolates browsers (B,C).
- Rejected (A,B,C):
  - page-measure imports the client in-process: no exported instance-scoped client, module-load runtime dir, cross-repo import.
  - framework speaks CDP itself: a second engine.
  - merged evals: partial gain. It changes measurement (focus order alternates real key presses with evals) and blurs error attribution (B,C).
  - framework speaks the private daemon socket: unversioned internal coupling.
  - only removing the wrapper's second hop: needs the same refactor and keeps half the waste (C). A had folded it in.
- Concurrency (B,C; A corrected): requests are dispatched concurrently with ids. site-nav-e2e-run.ts runs 10 sites in `Promise.all` through one runtime dir, so a serialized session would regress it. A's "one at a time" line was wrong.

## Q2 Where and order

- Pick (A,B,C): two leaves, blepsis first (dispatch extraction, serve entry, blepsis tests), framework second (bc() transport, `blocked-by` the blepsis leaf). The install step is updating the blepsis checkout, since ~/.local/bin/blepsis links into it.
- No fallback (B,C): a missing or old blepsis fails with a named install diagnostic, never a silent per-op fallback.
- Order against capture-cost 1a: report capture-sharing savings separately from transport savings (B,C). C prefers 1a landing first.

## Q3 Proof (A,B,C)

- Same output: real capture on the fixture before and after, both modes, both widths. PNG hashes are equal, and measured JSON is equal field by field except `timings` (A,B,C) and the per-run loopback origin (B).
- Same assertions, harness adapted: the fake-CLI stubs (page-measure.test.ts lost-reply stub, page-measure-full-id.test.ts shim) are adapted to the session transport, and every assertion and failure scenario stays. The lost-reply rule (an applied mutating op is never replayed) is re-proved on the session (A,B,C).
- Error paths: retryable error, non-retryable eval failure, op timeout, invalid target, session child death, and blepsis missing from PATH each give today's named errors with no hang past 30 s and no leaked child (A,B,C).
- blepsis side: existing suites pass, and new tests cover many commands through one process and one-shot CLI behavior unchanged (B,C).
- Measured: capture wall and spawn count before and after, with versions and host load (A,B,C). The 22-25 s estimate is a hypothesis, not acceptance (B).
- Other consumers (satellite, variant, motion, playback) run green. A demonstrated readiness defect exposed by faster ops is fixed, never hidden with sleeps or relaxed assertions (B).

## Points where slots differ

- D1 Timeout handling. C: a per-op timeout kills and respawns the session child, and daemons survive. B: on transport loss reject pending work with context, and leave restart decisions at the existing measurement boundary, with no automatic replay. A's view now: killing the shared child on one op's timeout fails every concurrent in-flight op (site-nav's 10 sites), which today's per-op processes never did. Proposal: a request timeout fails only that request inside the session, and child death fails all pending requests. The session respawns lazily on the next request, with no replay.
- D2 Scope of other direct blepsis spawners (verify-script-execution.js, run-formspark-build-wiring-proof.ts, satellite replay scripts): A says page-measure only. C asks whether that is an accepted end state.
- D3 Serve command set: C asks full vs page-measure's ops. A,B: a shared dispatch serves every command, so it is full by construction.
- D4 Suite-wide spawn count before planning (C MQ1): one counting-shim run of `framework:verify:core`. A and B did not ask for it.
- D5 Enforced minimum blepsis (C MQ5): whether the capability check guards all page-measure consumers or only serve mode.
