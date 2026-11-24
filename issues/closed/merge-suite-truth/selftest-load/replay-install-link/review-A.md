# Review A: replay-install-link

Base `c49b7f2f4aaf6e158715346afd339a222c6ab755`, reviewed head `49d70762bdf885adb6c81775324852dbc4fb0830`, verify receipt green on that head.

## Diff vs plan and design

- Helper matches the locked interface: `install` as argv[1] → `ln -s "<checkout>/node_modules" node_modules && exit 0` else `exit 1`; otherwise `exec "<process.execPath>" "$@"`. Both paths embedded quoted; mode 0755; `mkdirSync(folder, {recursive:true})`.
- T1: shim `scratch/bin` first on spawn `PATH`; `BUN_INSTALL_CACHE_DIR` and `homedir` gone; load comment deleted; preload untouched. Remaining `homedir` hits are the pre-existing `node:os` mock for trust-store cleanup, unrelated to the removed plumbing.
- T2: `writeLinkedInstallShim(bin)` inside `prepareRoots` after the `claude` stub; `realBunCache`, `cache` local, env spread and both cache comments deleted; header line updated to name both shims. `worktreeDirty()` and every assertion untouched.
- T3: shim under `tmpdir('replay-print-plan-')/bin` (design's open question resolved as the plan named: removed with scratch via `afterAll`); `TMPDIR` kept; selftest-in-core comment deleted.
- Spawn-PATH audit: T1 `spawnSync` env, T2 `prepareRoots` `bin`, T3 `Bun.spawnSync` env — every `createReplayConsumer` path carries the shim folder. T3's `--fixture-root` spawn fails before consumer build, no shim needed. `spawnBun`/`install` resolve through `consumer.env`/`env` which inherit the edited `process.env.PATH`.
- Base delta `c49b7f2f4a` (rebase refresh) touches only `backlink-capture-seeds.test.ts` + `LESSONS.md` — unrelated; P-decoy base observation stays representative.
- `Test-Change:` trailers on all four commits, citing the brief.
- Locked surfaces kept: `createReplayConsumer`, drivers, limits (300 s/480 s), T1 preload all unchanged; `satellite-replay-consumer.test.ts` still pins the real install.

## Evidence checked

- `check c123-t1-capture-review: 0` — 1 pass; decoy log no `install`; find-newer empty; js-yaml present; status unchanged.
- `check c123-t2-capture-failure: 0` — `clean-tree: yes` before run, 3 pass (clean branch: own `claude exited 1` asserts ran); decoy empty; find-newer empty; status unchanged.
- `check c123-t3-live-replay: 0` — 8 pass; decoy empty; find-newer empty; status unchanged.
- `akrogon verify` green on `49d70762bd`. Worker checks (`u2/u3/u4 test+typecheck`) all 0.
- C1 base side: P-decoy record in `issues/chart/merge-suite-truth/forks/replay-consumer-cost.md` (T3, `install --frozen-lockfile` logged without shim) — representative, still valid after the trivially-scoped base move.

## Docs

No documented behavior changed; the only edits were the deleted stale comments and the T2 header line, which the diff updates correctly. No AREA.md in the diff.

## Findings

Nits (non-blocking):
- `run-proof.sh` used a fixed `/tmp/replay-link-proof.*`/`/tmp/replay-link-decoy.*` via `mktemp` (unique dirs, so safe; the letter of the `$TMPDIR` rule says `$TMPDIR`, not `/tmp`). No consequence today.
- Report's `akrogon verify` wall time recorded as "≈ minutes" rather than a number; receipt exists under `verify-passes`. Cosmetic.

No Fixes: criteria 1-4 proven on the head, decoy mechanism catches silent fallthrough, trailers present, no doc or AREA pointers affected.

## Verdict

`ready`
