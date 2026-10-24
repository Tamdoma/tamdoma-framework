# Fork: spawn-cost

## Question

page-measure.mjs `bc()` (lines 312-336) runs `spawn('blepsis', args)` for every browser op. One storefront capture run makes 556 such calls; each pays about 40-45 ms of process start and daemon connect, about 22-25 s of a 46.7 s run (A, measured 2026-10-19). Operator took capture-cost 3b (fix it inside suite-reshape), then moved it to this chart with suite-reshape lanes 3a (2026-10-19).

1. What replaces one process per op: a long-lived blepsis session the caller keeps open (blepsis repo change), page-measure importing the blepsis client in-process, page-measure speaking CDP itself, or fewer, larger ops (merged evals) with the spawn kept?
2. Where does the change live and in what order: blepsis repo first as a prerequisite leaf, framework only, or both?
3. What proves it: same capture output (measured JSON and PNG hashes) before and after on the fixture, the existing page-measure lifecycle, runtime and browser-owner tests unchanged, and a measured capture time?

## Findings

Full notes: slots/spawn-cost-A.md, -B.md, -C.md, merged in slots/spawn-cost-merged.md, rebuttals slots/spawn-cost-rebut-B.md, -C.md.

- better-than-training · blepsis 5126527, scripts/blepsis.mjs:349-352 and cdp-core.mjs:2202-2210, 2498-2521, 2601-2638, read 2026-10-19 (A,B,C) · each op starts two Node processes (wrapper, then engine via spawnSync) to send one NDJSON line to a per-tab daemon that already holds the CDP session and already accepts many lines per connection.
- better-than-training · B probe, Node v26.12.0, 2026-10-19 · eval via bcOk 89.31 ms/op; the same eval over the existing daemon socket 0.47 ms/op (transport headroom, not equivalence).
- better-than-training · C timing, 2026-10-19 · bare Node start about 21 ms, engine start about 30 ms.
- better-than-training · cdp-core.mjs and blepsis.mjs main paths (C) · 29 process.exit/exitCode/console sites; the one-shot dispatch must be extracted into a function before any session can call it.
- better-than-training · dev-render-satellite/test/site-nav-e2e-run.ts (C) · 10 sites run in Promise.all through one browser runtime; a session must dispatch concurrently.
- better-than-training · page-measure.mjs:23, 336, 369-395 (B,C rebuttals) · 30 s is per attempt; retryable ops get 2 more attempts with 2 s waits, so about 94 s before final failure today.
- better-than-training · cdp-core.mjs `sendCommand` (C rebuttal) · no abort message exists; a timed-out mutating op may still apply late, so a timeout is an ambiguous failure, never replayed.
- better-than-training · cdp-core main (C rebuttal), blepsis.mjs:263-267, 434-446 (B rebuttal) · launch, list/open, stop, install and migrate exit the process or write the shared pages cache; they are not session-safe by extraction alone.
- Rejected by all three: in-process import, framework speaking CDP, merged evals, framework speaking the private daemon socket, removing only the wrapper hop.
- better-than-training · A counted run (3a), 2026-10-19, framework 78dfe8c on the main checkout, idle host, PATH shim logging each blepsis call with its process chain · one `framework:verify:core` makes 7,043 blepsis calls (run 1) / 7,014 attributed (run 2): run-site-capture.ts (storefront-evidence plus repairs, meta lane) 4,764; review-variants.mjs (variant-review, 53 s core member) 1,228; playback-probe.test.ts 374; site-nav-e2e-run.ts (render-satellite, 34 s) 374; audit-satellite-network run-fixtures 122; motion-probe 106; verify-script-execution.js (direct spawner) 5. Every other page-measure user is a direct core member of 105 s or less, except variant-review-timeout-teardown.test.ts, which makes 31 calls inside the sequential rest-a lane (B transport check; A confirmed 31 rows in calls.tsv), at most about 1.4 s of fixed cost inside a test with a fixed 20 s window (variant-review-timeout-teardown.test.ts:55-60).
- Sizing from that count (A, estimate): after capture-cost 1a, meta makes about 1,430 calls; at about 45 ms fixed cost each that is about 64 s of meta's time. That shortens the suite only while meta sits in the slowest lane; once meta has its own core lane (lanes fork) the session saves about 0 s of suite wall time, at most about 1 s through rest-a, the projected next pole (B transport check; unmeasured), and the remaining savings are CPU (about 7,000 → a handful of helper starts per run) and the speed of page-measure's production users.
- Run note: both counted runs exited 1 on the main checkout. mpa-navigation also fails without the counter (SITEMAP_FINALIZER_STALE); version-migration, satellite-fixture-network, satellite-network-plan, backlink-analysis-completion and one playback-probe case also failed. The code equals the last green merge (010aa85 plus an issues-only commit), so the cause is main-checkout state, not code; not investigated (outside this chart).

## Taken

Operator 2026-10-19: "1a | 2a | 3a |" (answered the plain-language rewrite of round 2 after "elid").

- 1a: blepsis gains a long-lived session entry serving only the per-tab ops page-measure emits (open_tab, navigate, eval, press_key, click, scroll, screenshot, reload, set_viewport, emulate_media, set_script_enabled and the target-scoped stop). launch, list, stop-all, install, migrate and render stay one-shot CLI. One session child per browser runtime dir; requests carry ids and are dispatched concurrently; dispatch is shared with the one-shot CLI, no per-message subprocess. Two leaves: blepsis first, framework second (`blocked-by`). No fallback: an old blepsis fails with a named install diagnostic.
- 2a: fake-blepsis test harnesses (page-measure.test.ts lost-reply stub, page-measure-full-id.test.ts shim) are adapted to the session transport; every assertion and failure scenario stays, listed by name in done-criteria.
- 3a: one counted run of `framework:verify:core` before planning, sizing blepsis starts per member, including direct spawners outside page-measure.

Binding avoidance mechanisms (1a): 30 s per attempt with today's retry count and 2 s waits unchanged (about 94 s worst case); a timed-out request fails as ambiguous and is never replayed; a session that answers nothing is killed, all pending fail, the next request starts a fresh one; per-request stdout and stderr are captured values, never inherited stdio; the session child is closed on launch failure, normal close and owner loss, and the lifecycle, runtime and browser-owner tests keep their assertions (B); screenshots hash-identical and measured JSON equal except `timings` and the per-run loopback origin.

## Operation proof: blepsis serve (2026-10-19)

- Command: from the framework root (d73b7ba26), a scratch Node script launched a browser with page-measure `launchIsolatedBrowser()`, spawned `blepsis serve` with page-measure's `bc()` environment (`BLEPSIS_RUNTIME_DIR` = the pm- link, `BLEPSIS_QUIET=1`, `CDP_PROFILE_DIR` = real profile), wrote NDJSON requests `open_tab about:blank`, `eval <target> 1+1`, `list_tabs`, bare `stop`, then 50 concurrent `eval <target> <i>`, then `stop <target>`, closed stdin and ran `closeBrowser()`.
- Identity: operator user `ivan`, operator blepsis checkout /home/ivan/Work/infra/blepsis at bab86d5 through `~/.local/bin/blepsis` (version 0.1.0), the same binary the leaf's captures resolve from PATH.
- Result: `open_tab` status 0 with a 32-hex target; `eval` status 0 stdout `2`; `list_tabs` and bare `stop` status 1 with `serve_refused` envelopes; 50 evals answered by id in about 1.15 s on one tab (about 23 ms each); `stop <target>` status 0; `serve` exited 0 on stdin end.
- Cleanup: `closeBrowser()` removed runtime /run/user/1000/pm-dc3a29fd; no `pm-` runtime left under /run/user/1000. Scratch script deleted after handoff.
- Limits: one tab, one process, idle-ish host; does not prove timeout or silent-session behavior, owner loss, concurrent tabs or capture output equality.
