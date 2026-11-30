# Signposts: capture-sw-settle

Original for the 2026-11-29 door session (t1xr). Copies: issues/chart/emdash-start-flakes/forks/signposts.md.

## Question

Draft: slots/signposts-draft.md. Missed angles: slots/signposts-b.md, slots/signposts-c.md.

1. Scope beyond the two handed tests? 1a fix the handed mechanisms; 1b chart every 48 h flake.
2. What kind of fix counts? 2a remove the cause only; 2b allow raised deadlines with a measured floor.
3. How is "fixed" proven? 3a forced red-first reproduction; 3b repeated runs under load.
4. Where may the fix land? 4a wherever the cause lives; 4b test files only.
5. Can a test be deleted instead of fixed? 5a yes with a named surviving catcher; 5b never.
6. Chart order? 6a capture-sw-settle then emdash-start-flakes; 6b reverse.
7. (B M1, C Q7) Are suite lanes, parallelism flags and shared test harnesses fix surfaces? 7a yes when the map shows starvation or a shared harness is the cause; 7b per-test only.

## Taken

A's picks under full autopilot (signposts: A), 2026-11-29, not operator words:

- 1a, widened per B M4 and C 1: the unit of scope is the handed mechanism and its family, not one test name. capture-sw-settle covers the capture tests that share the service-worker refusal and handler settling path (`captureSite`, `sharedCaptureBrowser`, `expectNoUnhandledRejection`), including "capture reset asset rejects naming its URL and settles every handler" (flip 2026-11-23). emdash-start-flakes covers `startLocalEmDash` and its emdash-kit callers, and `startProductionEmDash` where the same fix removes the same cause. Every other flake is recorded only. Reason: the handed list is the operator's; the family is one cause. Rejected 1b: widens the handed list, which A may not do.
- 2a with C's measured-floor exception: remove the cause (wait on a real event, own resources per test, end every handle). No retries, no global `--timeout`, no blind raise of a timeout. A per-test or deadline budget changes only when a measured floor under the repo's `systemd-run --user -p CPUQuota=15%` rule shows the budget is tighter than the work it wraps, after a race or leak is ruled out; the existing per-script `--timeout` values fall under the same rule (B L2). Reason: operator 2026-10-10 foreclosed retries and a global `--timeout`, while the 240 s start deadline was itself sized by the measured-floor rule (`full-suite-load-flakes/forks/astro-readiness.md`). Rejected 2b alone: invites blind raises.
- 3a after diagnosis (B M2, C 2): the door first reproduces the real failure under load in a charting probe and records the failure text, because every red log is gone. The leaf then proves its fix with a deterministic red-first test aimed at that recorded cause, red on main and green after, plus the existing merge verify. Repeated runs are the diagnosis tool, never the proof. When charting cannot reproduce, the fork records the mechanism the code read supports and says the link to the field failure is unproven. Rejected 3b as proof: a count of quiet runs proves little at 1 flip in 21-29 verifies (B M3).
- 4a: the fix lands where the cause lives, product code included. Production contracts are never weakened: `captureSite` still refuses naming the registered service worker URL and settles every handler; `startLocalEmDash` keeps a bounded deadline, removes `.emdash/wrangler.local.jsonc` and leaves no live child (C limits).
- 5a with B L3: a test may be deleted only when a named surviving test is shown red on the reintroduced bug.
- 6a: capture-sw-settle first, then emdash-start-flakes. Reason: handed order; no dependency.
- 7a: lane, parallelism and shared harness edits are fix surfaces when the map shows starvation or a shared harness is the cause. Reason: removes the cause where it lives (B M1).

Account: the session prioritizes finding the real failure before fixing, whole-family fixes at the cause, and deterministic red-first proofs; it gives up charting the other one-off flakes this session and gives up any retry or blind timeout as a fix.

Hard limits:
- The in-run rerun (`framework:rerun`) stays as it is; a rerun pass never counts as fixed and no leaf widens it (B L1).
- `kit/emdash/local-dev.ts` stays byte-identical to its kit mirror and runs under the Node shim used by `e2e.spec.ts` (no unshimmed `Bun.*` API) (C Q9).
- Every test and proof ends its child processes and removes its scratch outside the repo; no consumer repo edit, no live deploy, no outside network beyond the package installs verify setup already does.
- emdash leaves stay off files owned by open leaf static-head-and-urls, or take `blocked-by` on it (C Q8).
- Load probes are the door's, run one at a time on this host; the noise they add to live merges is accepted and kept short.

Recorded only: akrogon drops red logs when a leaf closes, which is why both charts start blind (B N3; an akrogon-repo matter outside the handed list). Session goal check after landing: `akrogon flaky` shows no new flip of either family over the following merge verifies (B M3), for the operator's watcher.

## Needs

- N1 none: both charts run local `bun test`, Playwright Chromium already installed and the Bun package cache verify setup uses; no key, account, approval, paid launch or outside write. Status: none needed.
