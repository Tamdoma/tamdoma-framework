# Review A: kit-fixture-dispose

Slot A, check.review, 2026-11-11. Base `a791482f0230999cb8e8fc7bb5c58f66a4a96173`, reviewed head `f5404adbaa84cd0a10dbc88b4ffbb6cca9424f7a` (commits `0063d9e566` tests, `f5404adba` product edit). `akrogon verify` receipt on the head: green.

## Scope checked

Diff `a791482f..f5404adba`: `local-dev.test.ts` (roots/afterAll removed, per-test `try/finally` dispose added) + new `fixture-dispose.test.ts` (4-child process witness, 2 static pins). Kept surfaces untouched: `cache-response.test.ts`, `worker-response.test.ts`, `teardown-timeout.test.ts`, fixture library — confirmed by the diff. No `AREA.md` or doc files changed; no docs reference the removed pattern (grep over `docs/` + `dev-build-astro/` non-test files empty) — no documented behavior changed.

## Criteria

1. **C1** — witness `each creating test's own dispose leaves no fixture folder` runs real `bun test --isolate` children (exit 0/1/0/0), lists a private `TMPDIR` after each child process ends, asserts 0 leftovers for pass/body-fail/reject and reports `d`'s deliberate leftover. Real boundary (child process exit), real library, deliberate break in-file and demonstrated red at planning per `plan.md`'s strip-run record. ✓
2. **C2** — `afterAll`/`afterEach` absent from the file and each `fixture()`-allocating test holds `dispose(` after its last `finally`; natural red pre-edit, green on head. ✓
3. **C3** — traced: test 1 awaits `stop()` before the `finally` that disposes; test 3 stops then disposes and `--force` kills the first server inside the second start (verified in astro 7.3.3 `dist/cli/server.js` `stopExistingServer`); static pin holds `stop()` before `dispose()`. Rejection-path edge (second start throws after killing first): `stop()` is idempotent on a missing lockfile — covered by the same `finally`. ✓
4. **C4** — recorded run `local-dev-privroot` (`check-local-dev-privroot-1794414849391-1409185.log`): 9 pass / 88 s under private `TMPDIR`, post-run listing empty, no `dev.json`, no `/proc/*/cwd` daemons. ✓

## Nits

- **N1** — `chmodSync` imported in `fixture-dispose.test.ts` but unused since the `.bin` stub was replaced by the `PATH` strip. No consequence today (lint passes); promotion: only if a lint rule starts flagging unused imports.
- **N2** — the witness's `scratch` dir (generated children + `d`'s leftover) is never removed, leaving `fixture-dispose-*` under system tmp per run — a smaller instance of the pattern this leaf removes. Deferred: criteria cover fixture roots under `TMPDIR`, not the scratch; bounded per run. Promotion: repeated accumulation evidence or a tmp-pressure failure.

## Verdict

`nits` — criteria proven on the head, report matches the kept logs, no Fixes.
