# Spawn-cost notes, seat A (blind, written before reading spawn-cost-B.md or spawn-cost-C.md)

## Evidence (better-than-training, read 2026-10-19, blepsis 5126527)

- One op today starts two node processes, the `blepsis` wrapper and then cdp-core via `spawnSync(process.execPath, [script, internal, ...tail])` (blepsis/scripts/blepsis.mjs:349-352). cdp-core then connects to the per-tab daemon's unix socket (`getOrStartTabDaemon`, cdp-core.mjs:2550), sends one NDJSON line with `id: 1` and closes after the first reply (cdp-core.mjs:2601-2638).
- The daemon already holds the CDP websocket and splits its input on newlines, so it accepts several requests per connection (cdp-core.mjs:2202-2210, :2498-2521). No client uses that. There is no stdin, session or batch mode (grep, Explore report).
- `blepsis --version` (wrapper only) takes about 20 ms. A full op floor is about 40-65 ms (A measurement). So about half the per-op cost is the second process hop.
- page-measure imports nothing from blepsis and only spawns the CLI by PATH name (page-measure.mjs:15-20, :329-331). It uses 15 distinct ops. Some tab work already goes straight to CDP over HTTP (activateTab :614-624, openBlankTab :630-631).
- Tests fake the CLI shape: page-measure.test.ts:300-411 (fake blepsis that fails eval), page-measure-full-id.test.ts:71-87 (fake that answers open_tab), journalist-pitch-scripts.test.mjs:223-238.
- 13 importers of page-measure across site capture, satellite, playback-probe, motion-probe, variant review and render-satellite (Explore report). playback-probe (105 s) and motion-probe are core members, so they gain too.

## Q1. What replaces one process per op

Pick: **a blepsis session mode**. One long-lived `blepsis` child per browser runtime reads NDJSON requests on stdin, handles each in-process (no second node hop), keeps one socket per tab daemon, and writes one NDJSON reply per request with the same envelope and exit semantics the CLI gives today. page-measure's `bc()` keeps its signature `(runtimeDir, args) → {status, stdout, stderr}` and sends a line instead of spawning. The 556 spawns per capture run become one. Cost: a new protocol surface in blepsis that must keep the CLI's error envelopes, retryable codes and timeouts exactly. page-measure keeps a child lifecycle per runtime and closes it in `closeBrowser`.

Rejected:
- page-measure speaks the daemon's unix-socket protocol directly. That couples framework to blepsis's unexported internal protocol (`sendCommand` is not exported) and duplicates daemon start and retry logic (connect retries 20 × 300 ms, cdp-core.mjs:47-48).
- page-measure imports cdp-core in-process. There is no exported client, framework has no blepsis dependency (package.json), and importing through the PATH symlink ties framework to a checkout path.
- page-measure speaks CDP itself. That duplicates blepsis, which exists to own browser control. It is the most new code.
- Merge evals into fewer, larger calls with the spawn kept. 298 evals are about half the calls, so this cuts maybe 40% at most. It rewrites measurement expressions, which risks changing measured output (precision lock), and leaves the cost class in place for every other op.
- Only delete blepsis's internal second hop (run cdp-core in-process from the wrapper). This is a real redundancy removal and roughly halves per-op cost with no framework change. But it leaves 556 spawns. It comes for free inside the session mode, so A folds it in rather than offering it alone.

## Q2. Where and in what order

Pick: two leaves in two repos. A blepsis leaf delivers session mode, with its own tests in blepsis. A framework leaf (with the 1a shared capture) switches `bc()` to the session and is `blocked-by` the blepsis leaf. The framework leaf must also pin the blepsis version it needs, as page-measure already does with "blepsis >= 8f3ec8e" (page-measure.mjs:11, :637). Cost: two merges, cross-repo ordering, and the installed `blepsis` on this host must be updated before the framework leaf's merge verify. blepsis is a link to the checkout (~/.local/bin/blepsis → /home/ivan/Work/infra/blepsis/blepsis), so a merge on blepsis main updates it once the checkout is on main.

Rejected: framework only (see Q1 rejections). blepsis only (session mode unused, no suite gain).

## Q3. What proves it

- Same output: on the storefront-capture fixture, measured JSON (minus timings) and PNG hashes match before and after, for both capture modes.
- Existing tests keep their assertions. Tests that fake the CLI (page-measure.test.ts, page-measure-full-id.test.ts) keep asserting the same behavior. The fake must answer in session form, and that change to the fake is the only edit.
- Error paths: a retryable failure, a non-retryable eval failure and an op timeout produce the same `{status, stdout, stderr}` and the same retry decisions as today (bcRetryable :350, bcTransient :369, TRANSIENT_RETRY_OPS :387).
- Lifecycle: a killed run leaves no extra live process beyond today's daemons, and browser-owner reaping still works.
- Measured time: one capture run on the fixture, recorded before and after.

## Pitfalls and what removes each

- A session child that dies mid-run turns every later op into a hang. Remove it by making each request carry the same 30 s op timeout, and treating child exit as the same non-zero result the CLI gives, never a silent restart.
- Envelope drift: session replies differ subtly from CLI output, so retry decisions change. Remove it with one shared code path in blepsis for CLI and session handling, plus the error-path tests above.
- Leaked children on killed runs (C's R7 in the map). The child is tied to the browser runtime and closed in `closeBrowser`. Browser-owner reaping covers the browser, and the session child exits when stdin closes.
- Ordering: if the framework leaf merges against an old installed blepsis, every capture fails. The framework leaf pins the version and fails loudly naming it, as today.
- Concurrency: the daemon handles requests async, and replies could interleave if several are in flight on one connection. Remove it by giving each request a unique id and keeping page-measure's ops awaited one at a time, as today.

## Questions the fork does not ask

- Should other blepsis callers in framework (non-page-measure scripts that spawn `blepsis` per op) move to the session too, or only page-measure? A says page-measure only, as the measured hot path.
