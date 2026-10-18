# Design: preload-argv

## Binding decisions, verbatim

### Preload argv
Verbatim from [preload-argv](../../../../chart/test-paths-with-spaces/forks/preload-argv.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/test-paths-with-spaces/slots/forks-merged.md). B's rebuttal: none.

1. Pass `--preload` and its path as separate spawn argv at `dev-cf-pages-deploy/test/_helpers/network-fixture.ts:336-348` and `test/offline-cloudflare/self-test.test.ts:58-65`, and remove the BUN_OPTIONS concatenation (A,B).
2. Rejected: shell quoting in BUN_OPTIONS (A,B: silently skips the preload), a repo bunfig or cwd change (B).

## Proofs
- 2026-10-17, B (P3, P4 in [map B](../../../../chart/test-paths-with-spaces/slots/forks-map-B.md)): a temporary path with space, `#`, `%` and `+`. Separate argv loaded the preload in the direct child. The real `installOfflineCloudflare` seam with argv preload answered offline DNS and spawned the generated Wrangler stub with exit 0. Scratch removed. Limits: not a full deployment-suite pass.

### Other test-paths-with-spaces decisions
Excluded: owned by the sibling leaves file-url-paths, upgrade-replay.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the existing `dev-cf-pages-deploy` offline self-test and network-deploy and redeploy-reconcile tests with TMPDIR set to a path holding a space, `#`, `%` and `+`.
- Missing preload: production falls back to the real transport when nothing is registered (`_shared/libraries/cf-transport/transport.ts:28`), so the refusal lives only in the self-test's probe child, checked before its first fetch (`self-test.test.ts:153`).
- Synthetic, labelled: the old concatenated BUN_OPTIONS form as a failing probe, not kept as a fallback.
- Deterministic code and tests, so no live run.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts:336-348`, `test/offline-cloudflare/self-test.test.ts:58-65` and its probe child (`:149-162`), the comment at `test/offline-cloudflare/index.ts:15`.

Literal interfaces: `bun --preload <path>`, `installOfflineCloudflare` return fields `bin_dir` and `preload_path`.

States and their consumers: none persisted. Consumer: the direct bun child running `run-network.ts`.

Exclusions: production env propagation, a repo bunfig, cwd changes, `.pathname` sites (file-url-paths).

Dependencies: none.

Open for the plan: none.
