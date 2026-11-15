# Brief: test-path-fixes

## What

Three tests stop depending on the checkout's shape:

- The retired link-plan schema check searches every tracked file except history records under `issues/`.
- The lighthouse-floor real run reads the printed Lighthouse path to the end of its line.
- The pages-deploy fixture wrappers run the bun binary that is already running, by quoted absolute path, so a PATH stripped of wrangler does not also need bun on it.

## Why

- #619: `test:satellite-network-plan` is red in the framework main checkout. 26 history files under `issues/` name the retired path, and lifecycle worktrees hide `issues/`, so merges stay green.
- #625: `/lighthouse=(\S+)/` cuts a path at its first space, so the real run fails from a checkout like `/…/Doctor Lanna/`.
- #630: the generated wrangler wrapper calls bare `bun`, and `pathWithoutWrangler` keeps only `/usr/bin` and node's directory. Wherever bun lives elsewhere, the project-local wrangler cannot start.

## Done-criteria

1. `test:satellite-network-plan` passes in the framework main checkout with `issues/` tracked. The retired-path check still fails when the retired path is written into a tracked file outside `issues/` (for example under `.claude/` or `docs/`), and passes when it is written only under `issues/`.
2. The lighthouse-floor real run passes from a checkout whose path contains a space, with Lighthouse resolved inside that spaced tree. The captured path is the whole printed path, with no trailing carriage return, and exists on disk. The real run still passes at a path with no space.
3. A per-site pages deploy in the test fixture, run with a planted decoy `bun` (writes a marker and exits non-zero) first on PATH and a planted decoy wrangler on PATH, runs the project-local wrangler stub (`--version`, then `deploy`) and calls neither decoy.
4. Every wrangler wrapper the pages-deploy test fixtures generate (`createFixture`, `createShutdownFixture`, `writeWranglerWrapper`, both sh and cmd forms) invokes the running bun by its quoted absolute path from one shared builder. None calls bare `bun`, and each wrapper keeps its own prefix lines.
