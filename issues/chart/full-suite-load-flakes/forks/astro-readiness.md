# Astro readiness: 30 s background cap

## Question

1. How does `startLocalEmDash` stop failing when a cold Astro start under load takes longer than 30 s?
   - 1a (recommended) the launcher starts the Astro dev child itself (no `--background`), keeping the `bunx astro dev` command, stop-existing-server, `.astro/dev.log` and wrangler-config removal on rejection; ready when the origin accepts a connection, reject on child exit or on a caller-given deadline.
   - 1b keep `--background` and retry once (fails when two starts exceed 30 s; retries foreclosed).
   - 1c drop `--force` (does not warm caches; breaks the replace case).

### Carries

Signposts 3a, 4a, 5a. Earlier chart server-wait (A's autopilot pick 2026-10-27, handed off): launcher awaits `astro dev --background`; the 30 s timeout path was a stated limit. This chart is new intake against that limit.

## Findings

- better-than-training · node_modules/astro/dist/cli/server.js:148,167 (astro 7.3.3), read 2026-11-19 · `background()` waits `3e4` ms for the child's lock, then SIGTERMs and exits 1 with "failed to start within 30s" (A,B,C).
- better-than-training · impeccable-html-captures log · "Dev server failed to start within 30s." then `exited 1 ... before http://127.0.0.1:39311 listened`, no EADDRINUSE (B,C).
- B D7: `background()` also checks and stops an existing server under `--force`, and sends the child's output to `.astro/dev.log`; local-dev.test.ts asserts the log path (criterion 2) and the replace case (fb4406ee0). The lock is written only `if (serverUrl)` (astro/dist/cli/dev/index.js:161-163).
- C: keep `bunx astro dev` (local-dev.test.ts criterion 2 and fixture-dispose.test.ts assert `bunx`); keep a bounded deadline so a hung child fails loud.
- C: `--force` does not warm caches; dropping it breaks the replace case.
- 32 `startLocalEmDash(` call sites under .claude (A grep 2026-11-19).
- Final check (B X1, C 1), 2026-11-19: Astro `dev()` (astro/dist/cli/dev/index.js) sets `agentDetected = !process.env.ASTRO_DEV_BACKGROUND && isRunByAgent()` and re-enters `background()` when an agent is detected, so a plain child under Claude Code hits the same 30 s cap; the lock records `background: !!process.env.ASTRO_DEV_BACKGROUND` and `astro dev logs` refuses a non-background lock. The child must carry `ASTRO_DEV_BACKGROUND=1`.
- Final check (B X2, C 2): `bunx` prefers the project's `node_modules/.bin`, so a PATH stub never runs, and a stub has no 30 s cap at base. Proof must use real Astro with a config that awaits 31 s. B X3: run it with an agent env var set (for example `CLAUDECODE=1`).

## Proofs

- P1 base cap. Command: in a scratch project (package.json, `node_modules` linked to the framework root's install, astro.config.mjs awaiting 31 s, one page), `CLAUDECODE=1 bunx astro dev --background --force --host 127.0.0.1 --port 43917`. Identity: local user ivan, no credential. Version: astro 7.3.3, bun 1.4.4. Date 2026-11-19. Result: exit 1 after 31 s, `Dev server failed to start within 30s.` Cleanup: `astro dev stop`, scratch removed, no astro process left (pgrep). Limits: proves Astro's existing cap with a slow config; does not prove the kit launcher's behavior or the EmDash fixture's start time.
- P2 direct child. Command: same project, `CLAUDECODE=1 ASTRO_DEV_BACKGROUND=1 bunx astro dev --host 127.0.0.1 --port 43918 > .astro/dev.log`, polling the origin. Result: origin answered at 33 s; Astro wrote its lock at `.astro/dev.json`; `astro dev status` reported "running ... background"; `astro dev stop` stopped the child. Cleanup as P1. Limits: proves the env var keeps Astro out of `background()` under an agent env and keeps status and stop working; does not prove `astro dev logs` or the launcher's deadline and rejection paths.

## Taken

A's pick under full autopilot (not operator words), 2026-11-19: 1a with the final-check corrections. `startLocalEmDash` (kit file and its byte-identical test-site copy) starts the Astro dev child itself through `bunx astro dev` with `ASTRO_DEV_BACKGROUND=1`, its output to `.astro/dev.log`. It stops an existing server first as today, resolves when the origin accepts a connection, and rejects on child exit or on a caller-given deadline. On rejection it stops the child, removes `.emdash/wrangler.local.jsonc` and names the command, project path, origin, exit code or deadline, and `.astro/dev.log`. `astro dev stop` and `status` keep working on the started server. Open for the plan: the deadline default for callers that pass none and its named source. Proof: the slow-config fixture (P1 shape) under an agent env var rejects at base with Astro's 30 s message and resolves at head.
Reason: removes Astro's fixed 30 s cap, the wrong state, in the launcher that chose `--background` (signpost 3a); keeps every behavior local-dev.test.ts asserts; P1 and P2 observed.
Rejected: 1b (retries foreclosed 2026-10-10, fails when two starts pass 30 s); 1c (does not warm, breaks the replace case, C).
Standing dissent: none. Readiness by origin connection (C) over Astro's lock (A's first draft); B accepted.
Peer check: the corrections came from both peers' final checks verbatim; their re-check rides the leaf review.

## Taken (correction, 2026-11-19, leaf review)

A's correction under full autopilot (not operator words), from B E2/E3: the deadline is an optional launcher input, so no caller changes; a caller that passes none gets a default sized from a measured cold start of the emdash-kit fixture under `CPUQuota=15%` (the operator's 2026-10-10 sizing rule for deadlines), recorded in the leaf report, never no deadline. `astro dev logs` is not promised (C, P2 limits).
