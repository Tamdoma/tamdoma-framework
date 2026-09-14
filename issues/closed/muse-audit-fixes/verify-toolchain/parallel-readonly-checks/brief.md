# Brief: parallel-readonly-checks

## What
`package.json` `framework:verify:core` runs its read-only typecheck and lint steps that already exist in the chain (`skills:typecheck`, `fingerprint:typecheck`, `lint`, and `hooks:typecheck` only if lifted without duplicating it inside `hooks:verify:core`) concurrently with `bun run --parallel`, failing when any child fails, with the root state guard still wrapping the outer command only. No check is added or removed.

## Why
Audit C1, narrowed by fork verify-coverage.

## Done-criteria
1. `bun run framework:verify` (through the outer root-state guard) runs the same set of scripts as before (list both in the report).
2. A disposable package fixture in the test (not the live package.json) runs the same `bun run --parallel` form with one child failing early and one still running; the parent exits nonzero only after both children have completed or been terminated (asserted by the still-running child's side effect), so the guard's post-run state inspection sees no descendants. The chosen exit policy (`--no-exit-on-error` or not) is stated and verified.
3. `bun run hooks:verify` standalone still runs hooks:typecheck.
4. run-with-root-state-guard.test.ts passes; no nested guard invocation.
5. `bun run hooks:parity` and `bun run contracts:verify` pass.

Credentials: none. This leaf reads no env value, key or login.
