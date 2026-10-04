# Brief: verify-aliases

## What
Split the framework gate into two package.json aliases. `framework:verify:fast` runs the shared baseline: `hooks:parity`, `hooks:selftest`, `contracts:verify`, the four typecheck scopes (`hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`), whole-repo Biome (`lint`), `validators:verify-secret-env` and `validators:verify-secret-env-index`. `framework:verify` keeps the root-state guard and runs `framework:verify:fast` plus every other current `framework:verify:core` step with `bun run --sequential --no-exit-on-error`, so one run reports every failing step and still exits non-zero. Duplicate registrations of the same command are removed only after their consumers are checked. `contracts-verify.ts` alias traversal follows every script inside `--sequential` and `--parallel` lists.

## Why
#115: `framework:verify` was one `&&` chain that hid 9 red areas behind the first failure, and leaves had no fast shared gate to run on every pass.

## Done-criteria
1. A test this leaf adds reads `package.json` and proves `framework:verify:fast` composes exactly the baseline set above, and that `framework:verify` reaches `framework:verify:fast` plus every step `framework:verify:core` reached at the leaf base (`$AKROGON_BASE`), with no step lost (union preserved).
2. A test this leaf adds runs the full-run shape over a fixture script set where two steps fail. Output names both failing steps and the command exits non-zero.
3. A test this leaf adds proves `contracts-verify.ts` alias traversal reaches scripts listed after `bun run --sequential --no-exit-on-error` and `bun run --parallel --no-exit-on-error`. It fails on the base version of the traversal.
4. A test this leaf adds proves the root-state guard still wraps `framework:verify` and fails the run when the sentinel changes.
5. `bun run contracts:verify` and `bun run hooks:parity` pass.
