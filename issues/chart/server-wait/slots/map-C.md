# Map C: server-wait

Slot C, independent. Read: INTAKE, the eight loops and their callers under `dev-build-emdash/test/`, the launcher `dev-build-astro/kit/emdash/local-dev.ts`, the five script-side copies under `dev-build-emdash/scripts/`, the three live scripts, astro 7.3.3's `--background` implementation (installed fixture copy under `/var/tmp/akr-1000/.../fixture/node_modules/astro`), package.json scripts, `akrogon config`, akrogon `docs/reference/checks.md` (What runs where), LESSONS.md, the bun-test-isolation chart. Did not read other slots or anything else under `issues/chart/server-wait/`.

## 1. Core problem and smallest change

F1. The door's framing of A1 ("retry only not-up-yet errors") treats the symptom. The wait loop exists because `startLocalEmDash` (`local-dev.ts`, function `startLocalEmDash`) fires `bunx astro dev --background` and returns before the server is up. Every caller then re-invents a readiness probe with a 180 s deadline and a swallowing `catch`.

F2. The readiness event already exists and is free. In astro 7.3.3, `astro dev --background` (`cli/server.js`, function `background`) spawns a detached child, then the foreground process itself waits until the child has written `.astro/dev.json`, which the child writes only after `devServer()` resolves with the listening address (`cli/dev/index.js`, function `dev`, the `writeLockFile` call). The foreground process then prints `Astro dev server running at <url> (pid N)` and exits 0. It exits 1 if the child dies first or 30 s pass. So the exit of the process we already spawn is "server listening". The polls are measuring something astro already told us.

F3. The smallest change: in `startLocalEmDash`, keep the `Bun.spawn` result, `await proc.exited`, throw on a non-zero code. Three lines. Then delete every poll that follows a `startLocalEmDash` call.

```ts
const proc = Bun.spawn([...], {...});
const code = await proc.exited;
if (code !== 0) throw new Error(`astro dev --background exited ${code} for ${origin}`);
```

F4. What this removes. Approximate counts from the current files:

| Site | Function | Lines gone |
|---|---|---|
| test/route-fidelity.test.ts, import.test.ts, fill-local.test.ts, crawl-compare.test.ts, client-acceptance.test.ts | `pollOrigin` x5 | ~60 + 7 call lines |
| test/helpers/content-fixture.ts, offer-hub.ts | `pollOrigin` x2 + `POLL_*` consts | ~28 + 2 calls |
| scripts/fill-local.ts, export.ts, crawl-compare.ts, spine.ts | `pollOrigin` x4 + `POLL_*` consts | ~62 + 4 calls |
| scripts/gate-script-execution.ts | `waitForOrigin` + `STARTUP_DEADLINE_MS`, `POLL_INTERVAL_MS`, the `started` try/catch | ~22 |
| test/live/fresh-bringup-live.ts, launch-recovery-live.ts, cache-proof-live.ts | inline `while (Date.now() < deadline)` + `LOCAL_POLL_MS` | ~39 |
| admin-emdash-fleet/test/live-probe.ts | `waitReady` calls (function body not read; 3 calls) | ~3 to ~15 |
| dev-build-astro/test/emdash-kit/e2e.spec.ts, dev-build-emdash/test/e2e.spec.ts | the `pollUntil(origin, () => true)` call after start (keep `pollUntil` for its other uses) | 1 to 2 each |

Roughly 230 lines removed, about 3 added per launcher. Not removed and should stay: `offer-hub-end.ts` `waitFor200` (waits for a route Vite compiles after a file write, a different event) and `offer-hub-publish.ts` `waitForRestart` (waits through an astro restart, also different).

F5. Why this also answers the door's A1 symptom. With no fetch inside the wait, a test that stubbed `globalThis.fetch` (launch-sequence.test.ts, inside its last test, with `Bun.spawn` returning a fake whose `exited` resolves 0) makes the launcher return at once and the first real request fail at once with "unexpected fetch". Seconds, not 180 s per server, and no error classification code to maintain.

F6. The 30 s window inside astro is already today's hard limit. If the child takes longer, today's astro SIGTERMs it and `pollOrigin` spins to 180 s before failing. Measured startup in leftover fixture logs is 2.6 s to 3.8 s (`astro v7.3.3 ready in 2600 ms`, `3791 ms`, `2618 ms`). Deleting the polls loses no headroom.

## 2. Material forks

D1. Where the readiness wait lives.
- O1 (pick): in the launcher, `await proc.exited`. One place, real event, callers get a usable origin or an exception.
- O2: keep polls, classify errors (door's A1). Adds code to 16 sites, keeps 180 s clocks, violates the 2026-09-18 rule.
- O3: shared `waitForOrigin` helper imported everywhere. Fewer copies but still a poll on top of an event we already have.
- Could invite later: O1 ties the launcher to astro's `--background` contract (lock file after listen). That contract is also what `astro dev stop` already relies on, so no new dependency.

D2. The three spawn sites that are not the kit launcher.
- `client-acceptance.test.ts` `startLocalhostEmDash` spawns `astro dev` without `--background`; `spine.ts` `startLocalhostEmDash` spawns with it; `dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts` is a drifted copy of the kit launcher without `--background` (the only diff line). A foreground `astro dev` never exits, so `await exited` there would hang to the test timeout.
- O1 (pick): add an optional origin host to `startLocalEmDash` (the two localhost copies differ only in `http://localhost:` for WebAuthn RP ID and `EMDASH_SITE_URL` override) and delete both `startLocalhostEmDash` copies. About 45 lines removed, 4 added. Re-sync the kit test-site copy from the kit file.
- O2: patch all four spawn sites with `--background` + `await exited`. 12 added lines, drift kept.
- O1 touches `spine.ts`, a production script. It is the launcher, so I count it inside A1's scope, but the door decides the widening.

D3. Launcher failure message.
- O1 (pick): throw with exit code and origin. stdout/stderr are inherited, so astro's own line ("process exited before becoming ready" or "failed to start within 30s") is already on the console, and the child log is at `<project>/.astro/dev.log`.
- O2: capture stdout and parse "already running". Rejected: the one case it would catch (a stale lock in the same project root, see import.test.ts comment near its second target) now fails on the first real fetch with ECONNREFUSED in milliseconds instead of 180 s. Good enough without parsing.

D4. A4 placement. See section 4.

## 3. Practitioner questions and lifetime pitfalls

Q1. Does `Bun.spawn(...).exited` exist and resolve with the exit code? Yes, `Subprocess.exited: Promise<number>`; the launch-sequence stub already shapes its fake that way (`exited: Promise.resolve(0)`).

Q2. Is "listening" the same readiness `pollOrigin` proved? Yes. `pollOrigin` returned on any response, including 500. The lock file is written right after the listen address resolves. Callers that need more (dev-bypass returning 200) already fetch it next and fail on status.

Q3. Does the bun-test-isolation chart's `--isolate` change anything here? No. Isolation stops the stubbed fetch from leaking across files. A1 as mapped here stops the leaked stub, or any other error, from costing 180 s even within a file.

R1. Someone adds a new spawn of `astro dev` without `--background` and awaits exit: hangs. Removal: D2 O1 leaves one launcher, so there is nothing else to copy from.

R2. Astro's `isRunByAgent()` (`cli/dev/index.js`, `agentDetected`) makes a plain `astro dev` daemonize under agent terminals and stay foreground under a human one. The client-acceptance spawn has that split today. Explicit `--background` in one launcher removes it.

R3. Two servers in one project root share one `.astro/dev.json`; the second `--background` prints "already running" and exits 0 without starting ours. After the change the next fetch fails fast. Nothing to add now; if it bites, the fix is per-project-root fixtures, which the tests already use everywhere except the import test's note.

R4. The kit launcher is "copied into consumer projects at src/emdash/local-dev.ts" (file header). The test-site copy has already drifted. Removal: a one-line equality check in a test, or point the test site at the kit file. I would not add it in this chart; note it.

R5. Lesson 2026-10-08: nested `bun test --isolate` under `bun run --sequential` can stall on a zombie child of a subprocess-spawning test. This suite spawns astro, miniflare and a browser. Relevant to section 4, not to A1.

## 4. Should A4 become a configured check

F7. Cost facts. 54 test files, 11 start a real server. Isolated, one process per file: about 8.5 min (INTAKE). Merge verify today: about 20 min end to end (verify-runs.jsonl, two merge runs 04:59Z to 05:20Z and 05:35Z to 05:55Z). `framework:verify:core` already runs `hooks:selftest --parallel=8`, `test:render-satellite --parallel=4`, four sequential rest chains and playwright e2e at once, so a CPU-heavy member added in parallel stretches everything, unmeasured.

F8. Why seats ran it by hand. The leaf changed astro config loading and the suite is the only proof. That reason is legitimate and stays. The pain (65 min, 40% at 27 min, pi killing it) came from three things: shared-process stub leaks (isolation chart), 180 s swallowing waits per server after the leak (A1 here), and running through a seat's tool call. The first two are removed by the two charts. After them the by-hand run is about 8.5 min and fails fast when red.

F9. akrogon placement options (`checks.md`, What runs where; `config.ts` schema):
- `checks`: runs on every leaf and at merge. 8.5 min added to every leaf's 17 s cheap check. No.
- `merge_checks` / inside `framework:verify:core`: runs at every merge, blocks every leaf including ones that never touch emdash, adds R5's stall risk to the merge gate, adds CPU to a 20 min run. Pays only for emdash leaves.
- `advisory`: an array of commands, each wrapped as `akrogon run-check --name advisory-N -- <cmd>` (`config.ts`, function printing effective config). Seats run it next to checks, output is kept in a log, verify does not run it, a red is a Nit. One line: `advisory: ["bun run test:emdash-conversion"]`. It does not detach from the seat's shell (`run-check.ts` has no `systemd-run`; only `verify.ts` and `land.ts` do), so pi can still kill it, but at 8.5 min that is a different problem than at 65.
- `full`: only serializes named `checks` per repo. Not applicable unless it is a check.

D4 pick: not a required check. Land A1 and isolation, then measure one isolated run of `test:emdash-conversion` (wall time, CPU). If the operator wants a configured home now, `advisory` is the one-line option with zero verify cost. Revisit a merge-gate seat for the 43 non-server files only if the measured run shows the suite is cheap, and even then as its own `--parallel` member, not inside a rest chain (R5).

## 5. Evidence

E1. Operator, INTAKE 2026-10-27T15:05Z: remove code over adding, elegance first, must work, fast and cheap.
E2. Operator, akrogon rule 2026-09-18 (brief, Existing locks): no hidden clocks, polls or watchdogs; real events from the component that knows.
E3. Better-than-training, astro 7.3.3 source read 2026-10-27: `cli/server.js` `background` waits for the child's lock file then exits 0, or exits 1 on child death or 30 s; `cli/dev/index.js` `dev` writes the lock after `devServer()` resolves; `cli/dev/index.js` `agentDetected` via `am-i-vibing`.
E4. Better-than-training, fixture logs 2026-10-27: `.astro/dev.log` in three leftover fixtures show `ready in 2600`, `2618`, `3791 ms`.
E5. Practitioner, code read 2026-10-27: `local-dev.ts` `startLocalEmDash` does not await the spawn; 16 poll sites listed in section 1; `client-acceptance.test.ts` `startLocalhostEmDash` and `emdash-kit/site/src/emdash/local-dev.ts` spawn without `--background`; `launch-sequence.test.ts` stubs `Bun.spawn`, `Bun.sleep`, `globalThis.fetch` inside a test and its `afterEach` restores only env.
E6. Practitioner, INTAKE agent findings 2026-10-27: 65 min shared process vs 8.5 min isolated for 54 files.
E7. Practitioner, `issues/verify-runs.jsonl` 2026-10-27: merge verify runs of about 20 min.
E8. Practitioner, akrogon `docs/reference/checks.md` (What runs where) and `src/config.ts` schema, release 63c20f9: semantics of `checks`, `merge_checks`, `advisory`, `full`; advisory entries are commands wrapped in `run-check`.
E9. Practitioner, LESSONS.md 2026-10-08 (isolate zombie stall) and 2026-09-26 (shared process ordering).
E10. Model-knowledge: Bun `Subprocess.exited` is a `Promise<number>`; bun 1.4.4 installed, `bun test --help` confirms `--isolate` and `--parallel` flags.
