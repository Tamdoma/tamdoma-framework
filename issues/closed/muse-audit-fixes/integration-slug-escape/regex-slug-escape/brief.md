# Brief: regex-slug-escape

## What
`assertImportBoundary` in `integrations/verify.ts` escapes regex metacharacters in the integration slug before building its pattern.

## Why
Audit B3: a future slug containing `.` or `+` would silently change the check.

## Done-criteria
1. A test in `integrations/tests` exercises the production check, either by invoking the verify CLI on a fixture integration the way hyperframes.test.ts:69 does, or by exporting `assertImportBoundary` from verify.ts behind a main guard. For a slug containing a metacharacter (such as `a.b`) it asserts: an allowed index import passes, an internal import is rejected, and a lookalike slug (`axb`) is not treated as that slug. The rejection case fails on the pre-change code.
2. `integrations/tests/hyperframes.test.ts` and `bun run contracts:verify` pass.
3. `bun run hooks:parity` and `bun run contracts:verify` pass.

Credentials: none. This leaf reads no env value, key or login.
