# Brief: verify-lane-limit

## What

`bun run framework:verify` runs each stage's direct lanes with at most `TAMDOMA_VERIFY_JOBS` lanes running at once. Unset, every lane starts at once, as today. A value that is not a positive integer stops the run before any lane starts. The lane lists stay in `package.json` (`framework:verify:cheap`, `framework:verify:core`) and are read from there. The literal runner-flag and lane-text pins in `run-with-root-state-guard.test.ts` and `verify-aliases.test.ts` are replaced by behaviour checks. (A,D,E)

## Why

#633: on a 22 GB machine, 17 heavy core lanes at once exhaust memory and the suite fails every run while each lane passes alone. Bun 1.4.4 `bun run` has `--parallel` and `--sequential` only, no limit. A consumer cannot keep a local `package.json` edit, because `framework:update` refuses or overwrites it, and the literal pins turn such an edit red. An environment setting is update-safe.

## Done-criteria

1. With `TAMDOMA_VERIFY_JOBS=2`, a staged run over a fixture manifest of more than 2 lanes never has more than 2 lanes running at once and starts every lane; when one fixture lane exits 7, its peers still finish and the run names that lane and exits 7. Unset, all lanes start without waiting. `0`, `-1` or `abc` stops the run before any lane starts, naming the variable and the value. Proof: the leaf's own test in the style of the existing "parallel --no-exit-on-error waits for slow child and preserves failing exit code" test, run with `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts`; a deliberate break (limit ignored) turns it red. (A,B,D,E)
2. SIGINT or SIGTERM during a limited run stops every running lane, starts no queued lane, and the runner ends with the existing signal result. Proof: the leaf's own test beside the existing signal tests in `run-with-root-state-guard.test.ts`.
3. Changing `framework:verify:core` from `bun run --parallel` to `bun run --sequential` over the same lanes turns no test red. Dropping a lane whose work was covered at the base still turns the existing coverage checks red, and the wrapper check still holds one root-state guard, the staged runner, cheap before core and no direct `hooks:verify`. Proof: `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/verify-aliases.test.ts` and any other suite the plan finds pinning the runner flag pass on the leaf's head and on a scratch copy with the `--sequential` form; the existing `verify-aliases.test.ts` checks "framework:verify closure preserves fast steps, base verify files and base verify names" and "a tracked test file new since the base and run by no verify step is named unless listed" stay. (A,B,C,D,E)
