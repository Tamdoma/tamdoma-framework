# Plan: preload-argv

## Decisions

- **D1** — `runNetworkDeploy` passes the preload as separate spawn argv. Change `cmd` from `["bun", RUN_NETWORK_SCRIPT, fixture.handoffPath]` to `["bun", "--preload", fixture.offline.preload_path, RUN_NETWORK_SCRIPT, fixture.handoffPath]` and delete `BUN_OPTIONS` from `env` (`.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts:336-356`). Cwd and the rest of the env stay.
- **D2** — `runProbe` passes the preload the same way: `cmd: ["bun", "--preload", installed.preload_path, probePath]` with no `BUN_OPTIONS` (`.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts` `runProbe`). A `preload: false` option on `runProbe` produces the refusal probe for the new test.
- **D3** — The probe child checks registration before any fetch or DNS call: `runProbe` prepends `if (!globalThis[Symbol.for('tamdoma.cloudflare.transport')]) process.exit(1)` to every probe body. Production transport selection is untouched — the refusal lives only in this test seam's probe.
- **D4** — Update the comment at `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts:15` from "pass BUN_OPTIONS=--preload <preload_path>" to the argv form. No other BUN_OPTIONS references exist under the skill.
- **D5** — No whole-suite or merge_checks additions beyond what the brief names. The brief's real-good case is proven by running the existing deploy and reconcile tests plus the self-test with `TMPDIR` set to a spaced path (verified: bun reads `TMPDIR` at call time).

Rejected (design, stays rejected): shell quoting inside BUN_OPTIONS (silently skips the preload), repo bunfig, cwd change.

## Read-first paths

- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts:336-356` — `runNetworkDeploy` spawn
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts:51-71` — `runProbe`
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts:15` — stale BUN_OPTIONS comment
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — the child consumer (offline calls it records are the criterion-1 evidence)
- `issues/chart/test-paths-with-spaces/forks/preload-argv.md` — proof context (#190)

## Interfaces

- `bun --preload <path>` argv form on `Bun.spawn` `cmd` — two elements, never one string
- `installOfflineCloudflare` return: `bin_dir`, `preload_path` (unchanged)
- `runProbe(installed, body, options?: { preload?: boolean })` — new third parameter

## Checklist — wave 1 (serial-solo: one interlocked unit)

- U1: `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts` (`runNetworkDeploy` argv, drop BUN_OPTIONS) · `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts` (`runProbe` argv + `preload` option + registration guard preamble) · `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (comment) → criteria 1, 2, 3

Every unit lives in one wave because the three files form one interlocked change — criteria 1–3 are proven by the same test run. Single-unit wave ⇒ serial-solo run, A implements.

## Doc checklist

No agent or human doc affected: `SKILL.md` has no BUN_OPTIONS reference; the only doc mention is the code comment in `index.ts` covered by D4.

## Criterion proofs

### C1 — Spaced TMPDIR: offline fetch, DNS and Wrangler records during deploy and reconcile
- **Test**: new `argv --preload loads the offline transport from a path with space, #, % and +` in `self-test.test.ts` — installs the seam under a real path holding ` #%+`, runs the real `runProbe` spawn, asserts transport registered, `BUN_OPTIONS` unset, and offline zone/DNS/NS answers.
- **Observation**: child exit 0, `has-preload true`, `bun-options unset`, zone/DNS/NS JSON on stdout; `calls.jsonl` via `readOfflineCalls` style content present on stdout.
- **Command**: `akrogon run-check --name spaced-preload -- bun test --test-name-pattern "argv --preload" ./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts` (seconds)
- **Full-suite evidence the brief names**: `TMPDIR="<spaced dir #%+>" bun run framework:verify:cheap` (minutes) — runs the existing network-deploy and redeploy-reconcile tests against real `runNetworkDeploy` with a spaced tmpdir.
- **Red evidence** (`check new-criteria: 1`): `error: Script not found "spaced"` — the BUN_OPTIONS whitespace split, exactly the #190 failure.
- **Rerun trigger**: any change to `runNetworkDeploy`/`runProbe` spawn or `installOfflineCloudflare` paths.

### C2 — Probe child checks registration before fetch/DNS and fails without the preload
- **Test**: new `the probe child refuses when started without the preload` — `runProbe(installed, body, { preload: false })` asserts `exitCode !== 0`. The guard is D3's preamble in `runProbe`.
- **Observation**: child exit code non-zero with zero fetch/DNS calls recorded.
- **Command**: `akrogon run-check --name probe-refusal -- bun test --test-name-pattern "refuses when started" ./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts` (seconds)
- **Red evidence** (`check new-criteria: 1`): probe exited 0 — no guard and no `preload` option existed.
- **Rerun trigger**: any change to `runProbe` preamble or spawn.

### C3 — Neither spawn sets BUN_OPTIONS
- **Test**: new `the test spawns pass the preload as argv and never set BUN_OPTIONS` — static absence in `network-fixture.ts` and `index.ts`; plus `bun-options unset` observed live inside the C1 child.
- **Command**: `akrogon run-check --name no-bun-options -- bun test --test-name-pattern "never set BUN_OPTIONS" ./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts` (seconds)
- **Red evidence** (`check new-criteria: 1`): both files contained `BUN_OPTIONS` literals.
- **Rerun trigger**: any env-touching change to the two spawn sites.

## Open limitations

- The static C3 check covers the two owned files; unrelated `BUN_OPTIONS` uses in `.claude/workflow/scripts` are out of scope (different feature).

## Credentials

None required — `env_names` empty, `env: []` in config.
