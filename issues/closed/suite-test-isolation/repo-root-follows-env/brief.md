# Brief: repo-root-follows-env

## What

Two changes in the framework repo:

1. (A,B) `repo-paths` (`.claude/skills/_shared/libraries/repo-paths/index.ts`) returns an explicit `setRepoRootOverride` root first; otherwise it reuses its cached repo root only while `CLAUDE_PROJECT_DIR` holds the same value (or the same absence) it was resolved under; otherwise `detectRepoRoot` resolves again through its existing order (override, env with the checkout guard, cwd walk-up, module dir). `claudeDir()` returns the `.claude` of that current selection instead of its own older cache. An override keeps winning across env changes until `resetRepoRootCache()` clears it.
2. `arch-discover-providers/test/pool-parity.test.ts` ends by calling its existing `project.cleanup()` (which restores `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` and removes the root) instead of only deleting the root.

Observable outcome: in a plain one-process `bun test`, a file that changes `CLAUDE_PROJECT_DIR` no longer makes later files resolve the repo root, schemas or blueprints under its deleted temporary folder.

## Why

Tamdoma/tamdoma-framework#577 and #578: the plain four-directory run `bun test ./.claude/skills/arch-discover-providers/test/ ./.claude/skills/write-satellite-content/test/ ./.claude/skills/arch-plan-satellite-network/test/ ./.claude/workspaces/seo/satellite-network/test/` fails 7 satellite blueprint tests and prints 3 "Unhandled error between tests" ENOENT blocks for `<tmp>/pool-parity-<id>/.claude/schemas/operator-invariant.schema.yaml`. Every file passes alone and under `--isolate`. Cause, measured at main cbc1a8d3ba: pool-parity leaves `CLAUDE_PROJECT_DIR` pointing at its deleted root, and `detectRepoRoot` keeps any cached root even after a test restores the variable (`prepare-briefs-live-plan.test.ts` and `live-plan-run.ts` restore it and still leak). `--isolate` stays the repo's runner contract; this leaf removes the leak, it does not promise that every plain shared run is green.

## Done-criteria

1. In one process, after `repoRoot()` has resolved under one `CLAUDE_PROJECT_DIR`, changing the variable to another valid root, deleting it, or restoring it makes the next `repoRoot()` and `claudeDir()` return the root for the current value, with no `resetRepoRootCache()` call; `claudeDir()` as the first read after a restore returns the restored root's `.claude`.
2. A root bound with `setRepoRootOverride` stays the answer of `repoRoot()` and `claudeDir()` while `CLAUDE_PROJECT_DIR` changes, until `resetRepoRootCache()` is called, after which the current env decides.
3. After a root was cached, changing `CLAUDE_PROJECT_DIR` to a different git checkout than the cwd's makes the next `repoRoot()` raise the existing checkout-mismatch error naming both paths, instead of returning the old cached root.
4. (A,B) When the pool-parity fixture (`arch-discover-providers/test/pool-parity.test.ts`) ends, `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` hold the values captured when its temporary project root was created (an absent variable stays absent) and its temporary root is removed, so files run after it in the same `bun test` process resolve the repo root, the operator-invariant schema and the `satellite-network-v2` blueprint under the real repository. It fails at the base.
5. (A,B) After the live-plan pipeline test binds `CLAUDE_PROJECT_DIR` to its temporary run root and restores it, files run after it in the same process resolve the repo root under the real repository, with no cache-reset call added to that test or its helper. It fails at the base.
