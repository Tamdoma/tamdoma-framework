# Merged map (A), 2026-11-29: capture-sw-settle and emdash-start-flakes

Sources: map-b.md, map-c.md, A's code read and probes. Tags name the slots that wrote a line.

## Evidence

- Field failure text: gone for every flip (closed leaves, `akrogon log` `nomatch`) (A,B,C).
- One surviving red with the A1 test: `~/.akrogon/watch/framework/consults/repair-round-bound-1/a20-evidence/real-file-before.log` (2026-11-22, an induced cascade from a "zz probe" test timeout): `Received: "async newContext: Target page, context or browser has been closed"`, 22 capture tests failing together. It shows the shared-browser cascade path, not the field flip, which failed alone in 4 of 5 runs (A).
- Probes so far, all green: A1 tests alone under `CPUQuota=15%`; the capture group 3x under 15%; 6 concurrent capture-group runs on 2 cores (A). 40 runs under 64 busy loops; whole file 7x under 96 busy loops with an `unhandledRejection` logger, none logged (B). Idle single runs (C). Queued: real `test:cf-workers-deploy` and `test:emdash-kit` scripts under 15%, behind the running land (A).
- A2 timeline: "rejects at its deadline" flipped 4x on 11-24/25 and has not flipped since commit 281bc01bfa (2026-11-25T22:27Z, waits for the process group on startup failure). Still flipping after that: "listens on the requested origin when the project already has a server" (11-28); before it "resolves after listen" (11-24) and `(script) test:e2e:emdash-kit` (11-24) (C).
- The fixture install is not a cost: 320 ms for 931 MB under load (B).

## capture-sw-settle

Causes (all code read, unproven against field text):
- K1, a clock decides the message: the refusal comes only from the context `serviceworker` event, raced against `page.goto` 30 s and the 30 s settle bound while `/hold` keeps settle open; a late worker attach yields "capture did not settle ... /hold", no `/sw.js` (B; C as C2).
- K1b, product gap: without a held request, settle can finish before the worker attaches and `captureSite` resolves a site that registers a service worker (B).
- C1, orphaned work on the failed exit: `captureRoute` returns through `interception.failed` without `settleCancel()`, without clearing the settle timer, and `captureSite` never awaits `navigate()`; the settle loop keeps calling a closing page (C). B found no uncaught promise on that path and logged no late rejection (B).
- C3, test order: `/sw.js` and `/hold` race; `holdRes?.end()` sits outside `finally` (C).

Forks:
- Q1 how the capture learns of a registration: 1a count `navigator.serviceWorker.register` in the existing init script beside the fetch/XHR counters, read in `pageTask`, keep `onServiceWorker` as a second source, and let a seen registration win over the settle-bound message (B); 1b measured-floor bounds only if the probe shows a 30 s timeout (C 1.2a); 1c test-only (rejected by B,C).
- Q2 the failed exit: 2a on `interception.failed` call `settleCancel()`, clear the timer, stop the width loop and await `navigate()` after `context.close()`, swallowing only errors after `closing` is set (C 1.1a); 2b leave it until a probe shows a late rejection (B F3).
- Q3 test order: 3a gate `/sw.js` on `/hold` in flight, `end` in `finally` (C 1.3a); with Q1a the order no longer decides the outcome (A).
Family: "capture reset asset rejects naming its URL and settles every handler" shares the C1 exit path (C) but not K1 (B).
Leaves: one leaf on `unchanged-output.ts` plus the two "settles every handler" tests and new proof tests (B,C).

## emdash-start-flakes

Causes:
- E1, test budget: three tests make two starts inside one 300 s bun timeout while one start's measured floor under 15% is 62-109 s and the first fetch costs about 2.5x a start (B,C).
- E2/E4, the success-path `stop()` runs only `astro dev stop`, which SIGTERMs and then SIGKILLs one PID after 5 s without waiting; `workerd` can outlive it while `root.dispose()` deletes its folder; `--force` replacement uses the same Astro path; the failure path (`stopChild`) and `startProductionEmDash` already end and wait for the group (B,C; A confirmed in `kit/emdash/local-dev.ts`).
- E3, port: `freePort()` releases the port seconds before Astro binds; Vite has no `strictPort`, so it moves to the next port and `ownsDevLock` waits the full 240 s (B,C).
- E2 cascade: a bun-timed-out test skips its `finally`, leaving a group that loads the next tests and `test:e2e:emdash-kit` (B).
- E5, the deadline test's 31 s clock line (B); quiet since 281bc01bfa (C).

Forks:
- Q1 success-path stop: 1a `astro dev stop` first, then end and wait for the process group with the existing `stopChild` code, then remove the config; also stop a live server from another group before a replacement start (B G1, C 2.1a); 1b leave it.
- Q2 two-start budgets: 2a one start per test where possible (split the two-host test, update `fixture-dispose.test.ts` structure check), measured-floor timeout for tests that must start twice (B G2, C 2.3a); 2b raise 300 s blind (rejected).
- Q3 port: 3a the launcher fails fast when its own child's Astro lock names another port (B G4, C 2.2a); 3b `strictPort` in the Astro config pattern (C 2.2b, wider surface).
- Q4 extras: G5 delete the 31 s line (B) against "quiet since 281bc01bfa" (C); G6 the launcher error carries the dev-log tail (B); 2.4a `startProductionEmDash` shares the hardened helper (C; B says it already stops by group); `answersHttp` after accept (C).
Leaves: launcher leaf (`local-dev.ts`, its byte-identical site copy, `local-dev*.test.ts`) and, only if needed, an `e2e.spec.ts` leaf blocked by static-head-and-urls (C); or M1 launcher stop + M2 test budgets (B).

## Where slots differ

- A1 cause weight: K1 (B) vs C1 (C).
- A1 Q2: fix the failed-exit cleanup now (C) vs wait for evidence (B).
- A2 G5, G6, 2.4a and `answersHttp`.
- A2 leaf split: one launcher leaf (C) vs stop and budgets apart (B).
