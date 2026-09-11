# Seeded Issue

## Observed Behavior

`bun run hooks:typecheck` failed in a fresh consumer project in two ways. First, `tsc` is not on the path, so the script exits with `command not found`. Second, running it through `bunx tsc` pulls the current TypeScript release, which rejects the project config with `TS5108: Option 'moduleResolution=node10' has been removed` (the config spells it `node`, which TypeScript treats as `node10`). The hook self-tests themselves pass, so the policy change made in the session could be verified by the test runner but not by the type-checker that `hooks:verify` runs first.

## Expected Behavior

`hooks:typecheck` should run on a fresh clone with the framework's declared dependencies alone, and the hook `tsconfig` should compile under the TypeScript version the framework pins. The verify chain should not fail before reaching the tests because of a toolchain gap outside the hooks themselves.

## Where It Happened

Consumer project bootstrapped today on Arch Linux. Scripts: `hooks:typecheck`, `hooks:verify:core`. Config: `tsconfig.hooks.json`.

## Reproduction Context

Fresh project, no global TypeScript. Run `bun run hooks:typecheck`. Fails with `tsc: command not found`. Run `bunx tsc --noEmit -p tsconfig.hooks.json`. Fails with TS5108. Recurs on every machine without a globally installed, older TypeScript.

## Urgency

Medium. `hooks:verify` is the sanctioned proof that a hook change is safe, and it cannot run on a fresh install. Workaround is running the individual `bun` test files directly.

## Recommended Direction

Pin `typescript` as a dev dependency in the framework `package.json` so `bun run` resolves the local binary, and replace `moduleResolution: node` in `tsconfig.hooks.json` with `bundler` or `node16` to match the pinned version.

## Grounding Anchors

- `tsconfig.hooks.json` — declares `moduleResolution: node`, which current TypeScript rejects as the removed `node10`
- `package.json` — `hooks:typecheck` calls bare `tsc`, and `hooks:verify:core` runs it before any test
