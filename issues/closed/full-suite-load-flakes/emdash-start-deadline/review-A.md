# Review A: emdash-start-deadline (check.review)

Base `994130bdd`. Reviewed head `0ae08c46c` (test `9c8ab3a25`, product `063756217`, trailer-only `0ae08c46c`).

Diff: `kit/emdash/local-dev.ts`, its test-site copy, new `test/emdash-kit/local-dev-deadline.test.ts`. No `AREA.md` or doc in the diff.

## Against plan and brief

- D1–D6, D8, D9 are in the diff as planned. D7: `LOCAL_EMDASH_START_DEADLINE_MS = 240_000`, from measured runs 108.6/68.3/61.9 s under CPUQuota=15% (`check-measure-cold-start-cpuquota15-1795116297887-2516979.log`), 2 × slowest rounded up to 30 s.
- Criterion 1: new test passes no deadline, slow config, `CLAUDECODE=1`. It is red at base with Astro's 30 s message and the launcher's `exited 1 ... before <origin> listened` (`check-c1c2-red-base-final-1795115884068-2345325.log`), green at head (`check-test-emdash-kit-1795116487533-2611581.log`, 54.2 s).
- Criterion 2: `deadlineMs: 5000`. The message names deadline, ms, command, path, origin and log. Config is removed, no process has a cwd in the fixture, and the port refuses at start + 46 s. Green at head (47.7 s). Violations V1–V3 were shown red in `plan.md`. Default use is the destructuring default, read in the diff.
- Criterion 3: the existing `local-dev.test.ts` cases and `fixture-dispose.test.ts` pass in the same run (143 pass, 0 fail). The copy is byte-identical (test "kit copy is byte-identical").
- Design exclusions hold: no retry, no `astro dev logs` promise, no caller change (all `startLocalEmDash(` call sites still type-check: `check-skills-typecheck-1795116495207-2636042.log`).
- Docs: kit `README.md:510`, `quickref.md:82` and `libraries/emdash-runtime-guide.md:47` say the launcher "runs `astro dev`", which is still true. No documented behavior changed.
- `akrogon verify` green on `063756217`. The receipt was reused for `0ae08c46c` (same tree).

## Concrete scenario run

The worry: resolve on port accept could come before Astro writes its lock (`dev.js` runs `runHookServerStart` after `viteServer.listen`), so an immediate `stop()` could miss the server. I started the fixture on the head, then called `stop()` at once. The lock existed at resolve, status said `No dev server is running.`, and the port refused after 3 s (`check review-a-lock-gap: 0 check-review-a-lock-gap-1795116709867-2861562.log`).

## Findings

No Fix.

- N1 (Nit). Readiness is "port accepts", not "this child's lock written". A start that reuses a port another live server holds would resolve early. A `stop()` landing between listen and lock write would miss the server. Deferred because every caller (`content-fixture.ts:83`, `offer-hub.ts:148`, `launch-recovery-live.ts:476`, `spine.ts:470`, the shipped scripts) takes a `freePort()` or caller port and sends a request before `stop()`. Also, base had the same wrong-occupant outcome (Vite moves to the next port while the old launcher returned the requested origin). The window was not seen in one run. To promote: a real caller that restarts on an occupied port or stops right after resolve, with output showing a leaked server.
- N2 (Nit). If `Bun.spawn` throws (no `bunx` on PATH, `fixture-dispose` case c), the wrangler config stays in `.emdash/`. Same as base. To promote: a real run where a leftover config causes a wrong local config read.

## Verdict

nits
