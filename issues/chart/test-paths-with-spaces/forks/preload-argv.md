# Preload argv

## Question
Q-preload (#190): how does the offline Cloudflare preload reach the child bun from a path with spaces?

## Findings
BUN_OPTIONS splits on whitespace. An unquoted spaced path fails with `Script not found`, a quoted one silently skips the preload (A and B probes, bun pin 1.4.2 canary). Fixture roots come from `os.tmpdir()` (`network-fixture.ts:99`), which holds the project path under Claude Code. Only the direct bun child uses the transport (`run-network.ts:173`, `:219`, `:230`). Wrangler is a self-contained stub on PATH (`offline-cloudflare/index.ts:68-88`) (A,B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md). B's rebuttal: none.

1. Pass `--preload` and its path as separate spawn argv at `dev-cf-pages-deploy/test/_helpers/network-fixture.ts:336-348` and `test/offline-cloudflare/self-test.test.ts:58-65`, and remove the BUN_OPTIONS concatenation (A,B).
2. Rejected: shell quoting in BUN_OPTIONS (A,B: silently skips the preload), a repo bunfig or cwd change (B).

## Proofs
- 2026-10-17, B (P3, P4 in [map B](../slots/forks-map-B.md)): a temporary path with space, `#`, `%` and `+`. Separate argv loaded the preload in the direct child. The real `installOfflineCloudflare` seam with argv preload answered offline DNS and spawned the generated Wrangler stub with exit 0. Scratch removed. Limits: not a full deployment-suite pass.
