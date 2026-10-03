# U5 worker return (landed as lane commit ca0edce + follow-ups)

Commit: ca0edce13f151b14989e7c9fd60754e97a065aea (via U5r remainder; original U5 stopped on provider 503 with all edits retained)

## For U6/U7/U9

- `scripts/run-gates.ts --project <path> [--base-url <url>] [--resolve <host:443:ip>]` runs every gate in `verification-gates.json` (`${key}` substitution, `spawnSync(process.execPath)`), gate paths resolved relative to the skill dir.
- `scripts/gate-script-execution.ts` starts the project via `startLocalEmDash`, runs `verify-script-execution.js --base-url <local>`, stops the server.
- All 11 dist gates accept `--dist-dir <dir>` (default `dist`); `verify-sitemap.js` accepts `--runtime emdash` (`SITEMAP_COLLECTION_COUNT_MISMATCH`, `SITEMAP_COLLECTION_ROUTE_SERVED`); `verify-script-execution.js` accepts `--base-url`.
- Note: script-execution proof used the repo's stub browser adapter over live HTTP (same double as the gate self-tests), not a real browser. The gate's own browser behavior is unchanged by this leaf.

## Evidence

- `test/gates/`: 14 pass. Skill test dir: 110 pass total. All 14 touched gate suites/self-tests exit 0. `hooks:typecheck` exit 0. Section 7 green.
