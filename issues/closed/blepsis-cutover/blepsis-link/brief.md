# Brief: blepsis-link

## What
Every framework browser call becomes the bare command `blepsis <op>` on PATH. That covers the connector, skills, docs, spawned scripts and tests. `browser-path-policy` allows the exact `blepsis` command token and the `blepsis` skill name, and blocks visible direct script runs of browser-core or blepsis under node and bun. Its block message names `blepsis <op>` and the install message. `.claude/browser-core` is deleted. The two satellite replay Playwright specs move to `.claude/workflow/scripts/e2e/`. The `browser-core:test*` scripts and `.gitignore:40-42` go. `BROWSER_CORE_RUNTIME_DIR`/`BROWSER_CORE_QUIET` become `BLEPSIS_RUNTIME_DIR`/`BLEPSIS_QUIET`. When `blepsis` does not resolve, every framework message gives one install message:

> Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser).

## Why
GitHub Tamdoma/tamdoma-framework#110: the hook blocked the global browser tool, and enforcement depended on how the command was spelled. The operator moved the browser tool out of the framework into the standalone repo Tamdoma/blepsis (reverses lock L1). The framework must call that one tool and push agents to install it.

## Done-criteria
1. (A,B) `.claude/browser-core` does not exist, and no framework file outside `issues/` and `learnings/` routes, instructs or spawns a browser-core path. Remaining `browser-core` strings are only legacy-path rejection logic (`browser-policy.ts` recognizers) and its rejection fixtures.
2. `browser-path-policy` allows a Bash segment whose executable token is exactly `blepsis` and allows the `blepsis` skill name. It blocks `node`/`bun` runs of any `browser-core.mjs`, `blepsis.mjs` or `browser-core/` script path, and blocks a chained raw engine segment after an allowed `blepsis` segment. Its block message names `blepsis <op>` and the install message. Proven by `bun run hooks:selftest`.
3. `node "$B"` and other unresolved calls stay unclassified, and `browser-default.md` documents that limit. `echo`/heredoc text naming blepsis is not classified as execution.
4. (A,B) Every executable caller in the design's inventory reaches `blepsis` by spawning it, directly or through page-measure's helpers, with no browser-core path or `--browser-core` path flag. Against the installed blepsis each returns the result its contract in the inventory states (parsed output, exit status, error envelope handling). Teardown live verify runs on a real tab.
5. (A,B) `browser-default-chain.ts` accepts the documented chain when it names the bare `blepsis <op>` command, and rejects a chain that names a browser-core script path.
6. When `blepsis` does not resolve, a spawned caller fails with a non-zero exit and the install message. It never switches to another engine. Shown with PATH lacking blepsis.
7. The two replay specs run from `.claude/workflow/scripts/e2e/` through the existing `test:e2e:satellite-*-replay` scripts.
8. (B) A converted caller that starts its own browser leaves no Chrome process on its profile and no scratch runtime dir behind, after success and after failure.
