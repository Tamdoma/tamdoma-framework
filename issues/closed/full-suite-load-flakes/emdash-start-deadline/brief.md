# Brief: emdash-start-deadline

## What

`startLocalEmDash` (`.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`, with its byte-identical copy `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts`) starts the server with `bunx astro dev --background --force`. Astro 7.3.3's background launcher waits at most 30 s for the server and then kills it and exits 1 (`Dev server failed to start within 30s.`). A cold EmDash start under load takes longer. This leaf makes the launcher start the Astro dev child itself, through `bunx astro dev` with `ASTRO_DEV_BACKGROUND=1` and its output in `.astro/dev.log`. It stops an existing server first as today, resolves when the origin accepts a connection, and rejects on child exit or on a deadline (an optional caller input with a default, so no caller changes). [B E2] On rejection it stops the child, removes `.emdash/wrangler.local.jsonc` and names the command, project path, origin, exit code or deadline, and `.astro/dev.log`.

## Why

`startLocalEmDash resolves after listen` failed merge verifies (four times since 2026-11-15, latest 2026-11-19) with Astro's 30 s message and passed on retry. The same 30 s limit applies to every operator or agent start of a client's EmDash dev server on a busy machine. Each red costs a serial merge rerun of about 12 minutes.

## Done-criteria

1. Run with an agent env var set (for example `CLAUDECODE=1`), a project whose `astro.config.mjs` waits 31 s before exporting makes `startLocalEmDash` reject after about 30 s at base, with the launcher's `exited 1 ... before <origin> listened` message and Astro's `Dev server failed to start within 30s.` in the run's output; at head the start resolves once the origin listens, and after `stop()` `astro dev status` reports no running server. Proof: an own test through `bun run test:emdash-kit`, red at base, green at head. [B E1, C 1, B E4]
2. When no deadline is passed, the launcher uses its default; a child that neither listens nor exits before the deadline in force is stopped, and the start rejects naming the deadline, the command, the project path, the origin and `.astro/dev.log`, with `.emdash/wrangler.local.jsonc` removed, and after the slow config's 31 s have passed the origin still accepts no connection (no leaked child bound the port; Astro writes its lock only after the server starts, so `astro dev status` cannot show this). The default's value and its measurement are recorded in the report. Proof: an own test with a short deadline over the slow config, through `bun run test:emdash-kit`. [B E3, B E5, C]
3. The existing launcher behaviors still hold: a start that dies before listen rejects naming `bunx astro dev`, the project path, the origin, the exit code and `.astro/dev.log` and removes `.emdash/wrangler.local.jsonc`; a start over a project that already has a server replaces it; the kit file and its test-site copy stay byte-identical. Proof: `bun run test:emdash-kit`. [B E4, C 4]
