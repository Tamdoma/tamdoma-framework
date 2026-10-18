# Brief: preload-argv

## What
The two test spawns that load the offline Cloudflare preload pass `--preload` and its path as separate argv elements, e.g. `["bun", "--preload", fixture.offline.preload_path, RUN_NETWORK_SCRIPT, fixture.handoffPath]`, and stop setting `BUN_OPTIONS: "--preload " + path`. Cwd, other arguments and the test-world env stay (A,B).

## Why
BUN_OPTIONS splits on whitespace. Fixture roots come from `os.tmpdir()`, which holds the project path under Claude Code, so a spaced consumer path fails every network-deploy test with `Script not found` (#190). Quoting the value silently skips the preload, so the offline transport would not load.

## Done-criteria
1. With TMPDIR under a path holding a space, `#`, `%` and `+`, direct bun children load the offline transport and produce the expected offline fetch, DNS and Wrangler records during deployment and reconciliation (B F1).
2. The self-test's probe child checks for the offline registration (`test/offline-cloudflare/index.ts:352`) before any fetch or DNS call and exits unsuccessfully when started without the preload. Production transport selection is unchanged (B F2).
3. Neither spawn sets BUN_OPTIONS.
