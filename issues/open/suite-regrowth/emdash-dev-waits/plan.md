# Plan: emdash-dev-waits

Slot A plan.synthesis. Scope: `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` only. No launcher seam needed.

## Decisions

- **D1.** In test 2 (`rejects at its deadline and leaves no child on the port`), delete the `Bun.sleep` to `startedAt + CONFIG_WAIT_MS + 15_000` and the `accepts(port)` probe. Absence stays proven by the `processesIn(fixtureDir)` empty scan: the child's whole detached process group is SIGKILLed inside `stopChild`, so no process remains in the fixture dir and nothing can bind the port (suite-cuts Q2: a negative is proven by pid, not by waiting). A daemon escaping its own cwd and binding the port late is not reachable from this launcher: spawn is `detached: true` under `cwd: fixtureDir` and SIGKILLed as a group.
- **D2.** `CONFIG_WAIT_MS` stays 31_000. Test 1 needs a real wait past Astro's 30 s background cap, which is the property under test (suite-cuts Q2). Shrinking it for test 2 saves nothing: the injected deadline rejects at ~5 s regardless.
- **D3.** New test `local dev start deadline default stays 240000 ms` asserts `LOCAL_EMDASH_START_DEADLINE_MS === 240_000` (criterion 3). Added and shown red at plan time: kit constant set to 60_000 failed, `Expected: 240000 Received: 60000`; reverted, passed. Committed in `f28003ca` before any product edit; no product edit is planned at all.
- **D4.** Keep `net` import (still used by `freePort`) and `startedAt`/`rejectedAfterMs` (still asserted). Remove `accepts` helper: after D1 it is unused.
- **D5.** Report lists the changed test with the behavior it still proves (criterion 1 wording), and records before/after `bun test` times plus solo `test:emdash-kit` `Done in` before and after (criterion 4; script time recorded, not gated).

## Read-first

- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` — the edited file; both tests, `slowFixture`, `processesIn`, `freePort`.
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — `startLocalEmDash` deadline/kill path, `LOCAL_EMDASH_START_DEADLINE_MS`, `stopChild`.
- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts:70` — byte-identity guard between kit copy and `site/src/emdash/local-dev.ts`; any kit edit must mirror to the site copy (none is kept).
- `package.json:64` — `test:emdash-kit` is `bun test --isolate` on the directory.

## Needed interfaces

- `startLocalEmDash({ projectPath, port, localId, deadlineMs })` — `deadlineMs` seam already exists; test 2 injects 5_000.
- `LOCAL_EMDASH_START_DEADLINE_MS` export — read by the new test.
- `createFixtureRoot(SITE_SOURCE, { installs: ["."] })` — unchanged.
- `bun test --test-name-pattern <name> <file>` — filter for solo runs.

## Waves (serial-solo: one unit, so A implements it, no workers)

1. **U1 — edit test 2 in `local-dev-deadline.test.ts`.** Owns: that file only. Prereqs: none (test commit `f28003ca` landed). Steps: delete the sleep and the `accepts(port)` probe, remove the now-unused `accepts` helper. Then run the criterion proofs below.

## Checklist

| Item | Criterion |
|---|---|
| Remove 46 s sleep + `accepts(port)` probe + `accepts` helper in test 2 | 1, 4 |
| Red-once demo: temporary product edit removing `await stopChild()` before the deadline `throw` fails test 2 (recorded below) | 1 |
| Test 1 untouched, still real 31 s wait, still passes | 2 |
| New default-value test committed (`f28003ca`) | 3 |
| `bun test` solo file time before/after + `test:emdash-kit` solo `Done in` before/after in `implementation/report.md`, with the still-proves list | 4 |

Docs: none affected; no agent or human doc is touched.

## Criterion proofs

**C1 — each changed test still fails against the fault it guards.**
Test 2 guards the deadline kill/cleanup path. Temporary edit in `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`: removed `await stopChild();` before the deadline throw. Command (plan demo, red): `bun test --test-name-pattern "rejects at its deadline" ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` → exit 1, `(fail)` at line 144 `existsSync(wrangler.local.jsonc)` expected false, 23.5 s. Log: `check plan-c1-test2-red: 1 implementation/check-plan-c1-test2-red-1795287193523-3849943.log`. Edit reverted; no stray process (pgrep clean).
Condition trace: the only condition the D1 deletion could break ("no surviving process after rejection") is an existing assertion (`processesIn`), which the demo above exercised on the fault chain. Implementation reruns the same fault on the edited file and lists the still-proves line in the report. Implementation command: same filtered `bun test`; observe `(fail)` under the temporary break, then `(pass)` reverted. Boundary: real launcher + real fixture dir; size: ~25 s each run; rerun trigger: any edit to the deadline path or test 2.

**C2 — the cap-crossing test still waits past the real cap.**
Existing proof: test 1 is untouched; `CONFIG_WAIT_MS` stays 31_000 > 30 s. Command: `bun test --test-name-pattern "slower than 30 s" ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` → `(pass)` with a runtime > 31 s. Boundary: real `astro dev` child under `ASTRO_DEV_BACKGROUND` unset + agent env; size: ~1 min incl. fixture install; rerun trigger: any change to `slowFixture` or `CONFIG_WAIT_MS`.

**C3 — shortened bound keeps a check on the real default.**
New test `local dev start deadline default stays 240000 ms`. Commands run at plan time:
- red (constant temporarily 60_000): `bun test --test-name-pattern "default stays" ...` → exit 1, `Expected: 240000 Received: 60000`. Log: `check plan-c3-default-red: 1 implementation/check-plan-c3-default-red-1795287163362-3815781.log`.
- green (reverted): same command → `(pass) [0.10ms]`. Log: `check plan-c3-default-green: 0 implementation/check-plan-c3-default-green-1795287166504-3830717.log`.
Boundary: imported shipped constant; size: seconds; rerun trigger: any edit to `LOCAL_EMDASH_START_DEADLINE_MS`.

**C4 — solo times drop; script time recorded.**
Commands (implementation, all solo in this worktree):
- `bun test --test-name-pattern "rejects at its deadline" <file>` before and after → compare the `(fail)`/`(pass)` bun-printed test time; before ≈ install + ~51 s, after ≈ install + ~5 s.
- `bun run test:emdash-kit` before and after → record both `Done in` values; script time is recorded, not gated.
Observe: bun's per-test `[Nms]`/`[Ns]` print and the script's `Done in` line; product failure caught: reintroduced wall time. Size: ~310 s before, ~265 s after; rerun trigger: post-edit verification.

## Launch/grant count lines

- `plan-c1-test2-red`: free local `bun test` fixture run, no grant needed; result red as planned, log `implementation/check-plan-c1-test2-red-1795287193523-3849943.log`.
- `plan-c3-default-red` / `plan-c3-default-green`: same, results red/green as planned, logs as above.

## Env

`akrogon status` reports no `Missing:` env values; `env_names: []`. No credentials are named by the design.
