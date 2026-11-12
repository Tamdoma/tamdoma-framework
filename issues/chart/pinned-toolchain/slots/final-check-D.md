# Final-shape check, chart pinned-toolchain, slot D

2026-11-12. One defect, two notes for the leaf text. Everything else marked [new] and the Split work as written.

## Defect

1. bun-install Q3 [new]: the command `bun test .claude/hooks/tests/bun-runtime-pin.test.ts` fails on every Bun, good or bad. Without a leading `./`, Bun treats the argument as a name filter and skips dot directories.
   - Evidence, primary, run at repo root on Bun 1.4.4, 2026-11-12: "The following filters did not match any test files", exit 1. The same file with `./.claude/hooks/tests/bun-runtime-pin.test.ts` ran both tests.
   - Fix: write the path with `./`. The other `bun test` entries in root `package.json` already do.

## Notes, not defects

2. bun-install Q3 [new]: the entry keeps the name `bun:verify-pin` after the pin is gone. It works, but the name then describes nothing. The implementer also has to drop the stale `verify-bun-pin.test.ts` line from `.claude/hooks/selftest-timings.json` if that file is hand-kept (I did not check whether it is generated).
3. Split: `project-wrangler` is independent in function, confirmed. Evidence, primary, scratch run 2026-11-12: with the new manifest and lock copied over an old `node_modules`, today's `bun install --frozen-lockfile --ignore-scripts` installed the added wrangler and `wrangler --version` printed 4.54.0. So its consumer proof does not need `updater-install`. It does edit root `package.json` and `bun.lock` like `drop-bun-pin`, so whichever lands second must regenerate the lock instead of merging it by hand.

## Checked and fine

- pages-wrangler Q3 [new]: the plain file comparison covers my drift concern. The exact version in `package.json` plus a frozen lock already fixes what the install delivers, so no binary is needed in the test.
- `engines.bun` staying at `>=1.3.4` [new]: no conflict with any pick. The repro entry in the cheap lane is the detector.
- `drop-bun-pin` blocked-by `updater-install`: correct. Without the `node_modules` removal the dropped package stays (my E2).
