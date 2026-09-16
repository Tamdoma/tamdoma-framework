# Brief: fixture-isolation

## What
In `.claude/hooks/tests/validate-handoff-schema.test.ts`, move two destructive sites onto a test-owned isolated root: the fixed live handoff writes at :3178 with the recursive cleanup `cleanupParkedHandoffArtifacts` at :3201-3206, and the `repoRoot()/website` removal at :4994. The isolated root is a real temp directory (`fs.mkdtempSync` under `os.tmpdir()`), created per suite and removed after; the in-file FIXTURE_ROOT/ARTIFACT_ROOT constants at :1872-1875 resolve under the repository and are not that pattern (B). Any helper under test that resolves `repoRoot()` internally receives the root by parameter or env. Other fixtures in the file are out of scope (B).

## Why
`hooks:selftest` run in a live consumer deleted `.spec/workspaces/website/orchestrator/handoffs` and its parents, and separately `website/`. The empty-parent guard at :3204 does not protect a recursive delete, and a failing assertion before cleanup leaves partial state.

## Done-criteria
1. Neither of the two sites (:3178-3206, :4994) creates, modifies or deletes any path under the real repository root; every path they touch derives from the temp root.
2. Test: with a pre-existing handoff at `<tempRepoRoot>/.spec/workspaces/website/orchestrator/handoffs/<same fixture name>.json`, unrelated files beside it, and a pre-existing unrelated file under `<tempRepoRoot>/website/` (B), running the affected tests including one deliberately failing assertion leaves those files byte-identical.
3. The affected cases pass in `bun run hooks:selftest` on the leaf worktree, no case is removed, and any remaining baseline failures are recorded in the report (they belong to the selftest-green-baseline leaves) (B).
4. `bun run hooks:parity && bun run contracts:verify` exit 0.
