# Implementation report: emdash-dev-waits

Serial-solo run (plan holds one unit). Base `4884e34cb7` (unchanged at refresh; fetch pulled only `origin/release`), head `f3937b5c511bfa944a877f1744da555f29cf3822`.

## Changed files

- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` — commits `f28003ca` (plan-time new case) and `f3937b5c5` (the cut): removed the `Bun.sleep` to `startedAt + CONFIG_WAIT_MS + 15_000` and the `accepts(port)` probe from the deadline test, removed the now-unused `accepts` helper, added the `LOCAL_EMDASH_START_DEADLINE_MS === 240_000` case, reworded the criterion-2 comment to name the /proc scan as the absence proof. Both commits carry `Test-Change:` trailers.

## Criterion results

**1. Changed test still fails against its guarded fault.**
Temporary product edit removed `await stopChild()` before the deadline `throw` in `kit/emdash/local-dev.ts`, on the edited test file:

- red: `bun test --test-name-pattern "rejects at its deadline" ...` → exit 1, `(fail)` at `existsSync(wrangler.local.jsonc)` (first assertion on the kill/cleanup chain), 8.3 s. `check impl-c1-test2-red: 1 implementation/check-impl-c1-test2-red-1795287633710-389323.log`. Break reverted; no stray astro dev processes.
- green after revert: same command → `(pass)` 9.2 s. `check impl-c1-test2-green: 0 implementation/check-impl-c1-test2-green-1795287646871-401137.log`.

Changed test and the behavior it still proves: `startLocalEmDash rejects at its deadline and leaves no child on the port` still proves the deadline rejection names deadline/command/path/origin/dev log, kills the child's whole process group (empty `processesIn` scan), and removes `wrangler.local.jsonc`. Dropped: the late `accepts(port)` probe, unreachable with the group SIGKILLed and cwd inside the scanned dir.

**2. Cap-crossing test keeps its real wait.**
`bun test --test-name-pattern "slower than 30 s" ...` → `(pass)` 58.6 s on head `f3937b5c5`. `check impl-c2-test1: 0 implementation/check-impl-c2-test1-1795287707336-409315.log`. `CONFIG_WAIT_MS` unchanged at 31_000; test 1 untouched.

**3. Real default value check.**
`local dev start deadline default stays 240000 ms` committed in `f28003ca`; red demo at plan (constant 60_000 → `Expected: 240000 Received: 60000`), green demo, and green inside both full-suite runs below. Logs: `check-plan-c3-default-red` (exit 1), `check-plan-c3-default-green` (exit 0), paths in plan.md.

**4. Solo times, before → after, all in this worktree.**

| Measure | Before | After |
|---|---|---|
| `rejects at its deadline` solo bun time | 48.27 s (`impl-c4-test2-before`) | 7.09 s (`impl-c4-test2-after`) |
| `bun run test:emdash-kit` solo total | 298.71 s, 145 pass (`impl-c4-script-before`) | 352.70 s, 145 pass (`impl-c4-script-after`) |

Test-level gate holds (48.3 → 7.1 s, −41.2 s). Script time recorded not gated: the +54 s is ambient load on untouched local-dev tests (`resolves after listen` 66→116 s, `same-port restart` 37→60 s, test 1 77→86 s), consistent with the leaf's recorded load-swing history; the changed test fell to 16.9 s in-suite. Logs: `check-impl-c4-test2-before-1795287313771-4062433.log`, `check-impl-c4-test2-after-1795287719906-436084.log`, `check-impl-c4-script-before-1795287614566-4102598.log`, `check-impl-c4-script-after-1795288074107-445679.log`.

## Verify

`akrogon verify` on `f3937b5c5`: green (whole `checks` set, fresh checkout).

## Wall times (minutes-sized commands)

- `impl-c4-script-before` ≈ 5.0 min; `impl-c4-script-after` ≈ 5.9 min; `impl-c2-test1` ≈ 1.0 min; verify ≈ 5 min.

## Launch/grant count lines

All runs were free local `bun test`/`bun run`/`akrogon verify`; no grants, no paid or live operations. `akrogon status` shows no `Missing:` env values.

## Known limitations

- Script-level saving did not materialize in this pair of solo runs due to load on sibling tests; per Q6 the gate is the test-level measure, and suite-lanes consumes the merge-run `Done in` line for its arithmetic.
- No unverified criteria.
