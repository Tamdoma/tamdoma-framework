# Brief: verify-half-cores

## What

`bun run framework:verify` starts at most half the machine's available cores' worth of lanes at once in any stage it expands, 16 on a 32-core host. `TAMDOMA_VERIFY_JOBS` still overrides that number. The limit reaches the core lanes again: the blueprint walk becomes its own stage between cheap and core, and `framework:verify:core` is one `bun run --parallel` list. Runner code and tests that only served the unlimited core run go.

## Why

Core starts about 120 lanes at once, so tests run out of their 10 seconds for no product reason (#1039, #1047 and plausibly #1046). One run measured 9.8 s for a test that takes 1.8 s alone. Sixteen at once took the same wall time and cut the slowest test from 7.4 s to 4.6 s. The existing limit never reached core, because `framework:verify:core` starts with `bun run test:blueprint-walk &&` and the runner only expands a script that starts `bun run --parallel`.

## Done-criteria

1. With `TAMDOMA_VERIFY_JOBS` unset, a staged run over a fixture manifest with more lanes than half the available cores never has more than half running at once, runs every lane, and keeps a failing lane's exit code. On the base more than half run at once.
2. `TAMDOMA_VERIFY_JOBS=2` still holds a run to two lanes, and `0`, `-1` and `abc` still stop it before any lane starts. Proof: `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts`.
3. The core limit cannot die unseen: `check:verify-wiring` refuses a `framework:verify:core` that is not one `bun run --parallel` list, shown red with the walk prefix put back and green on the head.
4. `framework:verify` still runs the blueprint walk once, after cheap and before core, and a red walk stops core from starting.
5. `.claude/hooks/tests/verify-aliases.test.ts` passes with `TAMDOMA_VERIFY_JOBS=16` in the environment and with it unset, `CLAUDECODE` unset both times. On the base it is red when set.
