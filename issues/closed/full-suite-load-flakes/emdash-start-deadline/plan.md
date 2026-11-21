# Plan: emdash-start-deadline

Base `5dc02de2a`. Test commit `8c7830859` (`local-dev-deadline.test.ts`, new file, no `Test-Change` trailer needed). Logs below are under `implementation/` in this leaf folder.

## Read first

- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (the launcher) and its copy `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts`.
- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`, `fixture-dispose.test.ts` (guard: exactly three `fixture()` cases in `local-dev.test.ts`, no `afterAll`/`afterEach`), new `local-dev-deadline.test.ts`.
- Astro 7.3.3 (framework root install): `node_modules/astro/dist/cli/server.js` `background()` (30 s cap), `dist/cli/dev/index.js` `dev()` (agent detection, foreground `--force` calls `killDevServer` on a live lock before loading config, lock `background: !!ASTRO_DEV_BACKGROUND`), `dist/core/dev/lockfile.js`.
- `issues/chart/full-suite-load-flakes/forks/astro-readiness.md` (P1, P2), `issues/chart/merge-gate/forks/load-flakes.md` (Taken 2a sizing rule, foreclosed list).
- Grounding: `docs/reference-index.md` → `.claude/guides/testing.md`. `learnings/LESSONS.md`: 2026-10-15 (bun test never runs exit handlers) and 2026-10-17 (multi-file env race) are context only. No lesson covers this mechanism.

## Decisions

- D1. Command: `bunx astro dev --force --host 127.0.0.1 --port <port>` (today's command minus `--background`), env adds `ASTRO_DEV_BACKGROUND=1` to today's `EMDASH_LOCAL_WRANGLER_CONFIG`, `SITE`, `EMDASH_SITE_URL`. The env var keeps Astro out of `background()` under an agent env (V6 below) and makes the lock record `background: true`, so `astro dev stop`/`status` work (P2).
- D2. Stop-existing (design's "Open for the plan"): keep `--force`. In the foreground path Astro 7.3.3 `dev()` reads the lock and runs `killDevServer` on a live server before it loads the config. No separate `astro dev stop` call. Without `--force` the replace case exits 1 with "Another astro dev server is already running" (V4).
- D3. Child: `Bun.spawn` with `detached: true` (own process group), `stdin: "ignore"`, stdout and stderr to one fd opened `w` on `<project>/.astro/dev.log` (create `.astro/` first), fd closed in a `finally` after spawn (so a spawn that throws, as in `fixture-dispose` case c, leaks no fd), then `proc.unref()` so a caller can exit while the server runs, as with `--background` today.
- D4. Readiness: poll a TCP connect to `127.0.0.1:<port>` every 200 ms (`node:net` `createConnection`). That is the address the command binds. A `localhost` origin names the same server, and the existing "127.0.0.1 and localhost" case fetches the origin right after resolve. Resolve with `{ origin, stop }` on the first accepted connection.
- D5. Rejection: stop polling when `proc.exitCode !== null` (exit) or `Date.now() >= start + deadlineMs` (deadline). Then `process.kill(-proc.pid, "SIGKILL")` (group: bunx forks Astro as a child, observed), ignoring only `ESRCH`; `await proc.exited`; `rm` the wrangler config; throw `Error` naming the command, project path, origin, `exited <code>` or `reached its <deadlineMs> ms deadline`, and the full `.astro/dev.log` path. No retry (foreclosed 2026-10-10).
- D6. Deadline input: optional `deadlineMs?: number` on `startLocalEmDash`'s input. Default from an exported constant `LOCAL_EMDASH_START_DEADLINE_MS`. No caller changes.
- D7. Default value (design's "Open for the plan"), named source: operator's 2026-10-10 sizing rule (merge-gate load-flakes Taken 2a, "sized from measured valid runs") with the CPUQuota=15% load probe used by verify-load-flakes. Measure: with the new launcher, a cold start of the emdash-kit fixture (normal config, fresh `createFixtureRoot`) to resolve, run under `systemd-run --user --scope -p CPUQuota=15% bun <scratch script>`, three runs. Value = 2 × the slowest run, rounded up to a whole 30 s. Record the three durations, the command and the value in `implementation/report.md`. The doubling and rounding are A's margin, not operator words; B may judge it.
- D8. `stop()` unchanged: `bunx astro dev stop`, then `rm` the config.
- D9. Docstring of `startLocalEmDash` rewritten to state D1–D6 (it currently describes `--background`). Kit copy re-synced byte-identical.

Brief/design conflict: none found.

## Interfaces

```ts
export const LOCAL_EMDASH_START_DEADLINE_MS: number;
export async function startLocalEmDash(input: {
  projectPath: string; port: number; localId: string; host?: string; deadlineMs?: number;
}): Promise<LocalEmDash>; // LocalEmDash unchanged
```

## Waves

Serial-solo: one unit, A implements it with no workers.

- Wave 1, U1. Owns `kit/emdash/local-dev.ts`, `test/emdash-kit/site/src/emdash/local-dev.ts`, `implementation/report.md`. Shared test resource: the emdash-kit fixture install and local ports. Prerequisite: test commit `8c7830859`. Steps: implement D1–D9, copy to the test site, run the measurement in D7 and set the constant, run the proofs below.

Docs: no human or agent doc changes. `kit/README.md:510`, `kit/quickref.md:82` and `libraries/emdash-runtime-guide.md:47` say "runs `astro dev`", which stays true. The launcher docstring (D9) is the code doc.

## Criteria, observations and proofs

All proofs: `bun run test:emdash-kit` (the brief's named command). Narrow reruns while working: `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/<file>`. Size: minutes (the deadline file takes about 110 s, `local-dev.test.ts` about 80 s). Rerun trigger: any change to `local-dev.ts`, its copy, the fixture site's config or package versions, or the Astro version. No model or outside stage, no credential (`akrogon status` shows no `Missing:` lines, `env_names: []`). Restart boundary: each test file is independent and creates its own fixture.

### Criterion 1: start slower than 30 s resolves

- Boundary: real `bunx astro dev` on the emdash-kit fixture whose `astro.config.mjs` waits 31 s, `CLAUDECODE=1`.
- Before: base rejects after about 33 s, Astro prints `Dev server failed to start within 30s.`, launcher throws `bunx astro dev --background --force ... exited 1 ... before http://127.0.0.1:<port> listened`. After: resolves, origin answers a fetch, after `stop()` `bunx astro dev status` prints `No dev server is running`.
- Catches: Astro's fixed 30 s cap killing a slow start.
- Test: `local-dev-deadline.test.ts` › "startLocalEmDash resolves a start slower than 30 s and stop leaves no server".
- Red at base: `check c1c2-red-base-final: 1 check-c1c2-red-base-final-1795115884068-2345325.log` (fail at 36.9 s with both messages above). First run: `check-c1c2-red-base-1795115308929-2119286.log`.
- Green on a planning prototype (discarded, kept at the scratchpad path only for reference): `check proto-green: 0 check-proto-green-1795115505973-2152651.log` (58 s).
- Conditions checked:
  - Astro must not re-enter `background()` (D1 env var). Case: this test. Violation V6 (env var removed): `check v6-no-env: 1 check-v6-no-env-1795115632904-2240736.log`, exited 1 at 33.8 s.
  - Resolve only after listen (D4). Case: existing "resolves after listen on 127.0.0.1 and localhost". Violation V5 (resolve without probe): `check v5-no-readiness: 1 check-v5-no-readiness-1795115598903-2239735.log`.

### Criterion 2: deadline stops the child and rejects

- Boundary: same slow fixture, `deadlineMs: 5000`.
- Before: base ignores the input and rejects at about 33 s with no "deadline" in the message. After: rejects before 31 s, message names `deadline`, `5000`, `bunx astro dev`, project path, origin, `.astro/dev.log`. Config file gone. No process has a cwd inside the fixture right after rejection. At 31 s + 15 s after start nothing accepts on the port.
- Catches: a hung start with no bound, a leaked child (bunx or its Astro child) that later binds the port, a stale wrangler config.
- Test: `local-dev-deadline.test.ts` › "startLocalEmDash rejects at its deadline and leaves no child on the port".
- Red at base: `check-c1c2-red-base-final-1795115884068-2345325.log` (`Expected to contain: "deadline"`). Green on the prototype: `check proto-green-c2: 0 check-proto-green-c2-1795115765479-2280373.log`.
- Default use: a caller passing no `deadlineMs` gets `LOCAL_EMDASH_START_DEADLINE_MS` through the destructuring default (D6), seen in review. Criterion 1's test passes none and resolves after 31 s, so the default exceeds the slow start. No test waits out the default (minutes). The value and measurement are in the report (D7).
- Conditions checked:
  - Child stopped on deadline (D5). Violation V2 (no kill): `check v2-no-kill: 1 check-v2-no-kill-1795115774209-2293084.log` (process list not empty). The port probe alone stayed green under V2 because removing the config makes the leaked server fail, so the process-list check was added.
  - Kill reaches Astro, not only bunx (D5 group kill). Violation V1 (`process.kill(proc.pid)`): `check v1-kill-bunx-only: 1 check-v1-kill-bunx-only-1795115783659-2295202.log`.
  - Config removed on deadline (D5). Violation V3 (no `rm`): `check v3-keep-config: 1 check-v3-keep-config-1795115587850-2236165.log`.
  - Retry must not happen: the deadline path throws once; no loop around spawn exists to break. Traced, no case.

### Criterion 3: existing behaviors hold

- Existing `local-dev.test.ts`: "rejects a start that dies before listen" (names `bunx astro dev`, path, origin, exit code, `.astro/dev.log`, config removed), "listens on the requested origin when the project already has a server" (replace), "kit copy is byte-identical". `fixture-dispose.test.ts` case c (spawn fails with no PATH).
- Prototype: all 9 in `local-dev.test.ts` pass (`check-proto-green-1795115505973-2152651.log`), `fixture-dispose.test.ts` 5 pass (`check proto-fixture-dispose: 0 check-proto-fixture-dispose-1795115798505-2328517.log`).
- Condition: an existing server is replaced (D2). Violation V4 (no `--force`): `check v4-no-force: 1 check-v4-no-force-1795115596468-2238018.log`, `bunx astro dev --host ... exited 1`.
- Already proven by existing tests, so no new case.

## Verification at implement end

1. `bun run test:emdash-kit`: all pass, including the two new cases.
2. `bun run skills:typecheck` stays green (green on the test commit: `check skills-typecheck-testcommit: 0 check-skills-typecheck-testcommit-1795115939247-2494778.log`).
3. Report: D7 measurement and value, the proof log lines.

## Open limitations

- `astro dev logs` on the started server is not promised (design exclusion), though the lock records `background: true`.
- D7's margin (×2, round to 30 s) is A's choice over the operator's sizing rule.
- The process-list check reads Linux `/proc`. The repo's tests run on Linux.

## Implementation notes

- 2026-11-19: For brief criterion 3's existing-server replacement, verify that the Astro lock for the requested port belongs to the spawned process group before accepting the TCP readiness probe (review-B F1).
