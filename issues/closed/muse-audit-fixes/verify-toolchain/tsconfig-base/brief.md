# Brief: tsconfig-base

## What
A `tsconfig.base.json` holds only the five options shared by all six configs (target ES2022, strict, esModuleInterop, skipLibCheck, noEmit); `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.ahrefs.json`, `tsconfig.fingerprint.json` and `tsconfig.hooks-tests-fixtures.json` extend it and restate their differing module, moduleResolution, lib, isolatedModules, resolveJsonModule and types; `tsconfig.tests.json` keeps extending hooks. Every include and exclude stays in its own file.

## Why
Audit S24. The closed hooks-reports-import chart defers the moduleResolution change to a toolchain bump, so node and bundler differences are preserved.

## Done-criteria
1. `tsc -p <cfg> --showConfig` for each of the six configs, normalized, is identical before and after (diff attached to the implementation report).
2. `bun run hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck` and `ahrefs:typecheck` produce the same exit codes and error counts as on the base commit.
3. `bun run hooks:parity` and `bun run contracts:verify` pass.

Credentials: none. This leaf reads no env value, key or login.
