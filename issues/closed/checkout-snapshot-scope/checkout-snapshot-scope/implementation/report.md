# Report: checkout-snapshot-scope

Mode: serial-solo (every plan wave held one unit). Base `a8273211f12d53f47994605bdde7d6e57bdc582b`, head `f012582730e91ad89310d02851503b84a84581f7`. One commit `f012582730` on the leaf branch; no refresh needed (already at `origin/main` tip).

## Changed files

- `.claude/hooks/tests/driver-failure-mode.test.ts` — removed `gitStatus`, `expectNoNewEntries`, all five `statusBefore` snapshots and trailing calls, and the header bullet claiming `git status --porcelain --ignored` stays unchanged. `execFileSync` kept (linked-repo git calls), `repoRoot` kept (`cwd` of the two `run-effort-guard-live` spawns).
- `.claude/hooks/tests/recorder-proof-isolation.test.ts` — removed `repoRoot`, `gitStatus`, `expectNoNewEntries`, `statusBefore` and the trailing call. `repoRoot` had no other caller after `gitStatus` went (design open question answered: delete).
- `.claude/hooks/tests/capture-failure-mode.test.ts` — removed `gitStatus` and `gitWatch`; `watch` in `runCapturePair` is now optional and `expectNoNew` runs only for a caller-passed watch (`dirWatch`); `drainPending` stays unconditional in the nested `finally`. `worktreeDirty`, `PairOptions.statusBefore`, `EntryWatch`, `expectNoNew`, `dirWatch` kept (residual and witness machinery per locked design). Header/`EntryWatch`/`PairOptions`/finally comments updated to stop claiming the checkout is watched.
- `.claude/hooks/scripts/run-with-checkout-guard.ts` — NOT touched (locked contract).
- Docs: none affected (helpers were test-internal; no outside references).

## Removed checks vs kept checks (criterion 3 record)

| File | Removed | Kept |
|------|---------|------|
| driver-failure-mode.test.ts | `gitStatus`, `expectNoNewEntries`, 5 call sites, 1 header bullet | owned-scratch removal, consumer `.temp` link removal, rebuilt-consumer emptiness, lane flock probe, failure.json evidence + state files, `--receipts`/`--scratch-root` layouts, receipt exit codes, no `batch-lane-trace-*`/`mockup-*` default roots in TMPDIR |
| recorder-proof-isolation.test.ts | `repoRoot`, `gitStatus`, `expectNoNewEntries`, 1 call site | per-repo consumer isolation, `.temp/mockup-bundle` absence, committed fixture edit + untracked note never leaving the repo, sibling blueprint bytes, no `mockup-bundle-*` scratch leak |
| capture-failure-mode.test.ts | `gitStatus`, `gitWatch`, default watch in `runCapturePair` | `expectNoNew`/`dirWatch` witness checks (2 witness tests), `worktreeDirty` + dirty-refusal branch, caller sentinel + stale-trust cleanup, kept failure evidence + root entry rules, printed default root inside TMPDIR, `drainPending` on thrown setup and failed check |

## Criterion proofs

| Criterion | Command | Commit | Result |
|-----------|---------|--------|--------|
| 1 base | `bun test ./.claude/hooks/tests/driver-failure-mode.test.ts ./.claude/hooks/tests/recorder-proof-isolation.test.ts` beside W1 | base a8273211f1 (uncommitted writer only) | RED as required: all 6 cases failed, messages named planted paths (`?? zz-foreign-write-css-*.probe`, `!! .spec/`, `!! .temp/`, `!! __pycache__/`). `check c1-base-v2: 1` → `check-c1-base-v2-1795200914745-2311008.log` |
| 1 head | same beside W1 | f012582730 | PASS 6/6 (~37 s). `check c1-driver-recorder-head: 0` → `check-c1-driver-recorder-head-1795201160386-2604750.log` |
| 2 base | `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` beside W2 | base a8273211f1 | RED as required: main case failed `gained entries: !! .spec/ !! .temp/`; witnesses passed. `check c2-capture-base: 1` → `check-c2-capture-base-1795200928353-2476282.log` |
| 2 head | same beside W2 | f012582730 | PASS 3/3 (~21 s). `check c2-capture-head: 0` → `check-c2-capture-head-1795201184946-2656808.log` |
| 3 quiet, driver+recorder | `bun test ./.claude/hooks/tests/driver-failure-mode.test.ts ./.claude/hooks/tests/recorder-proof-isolation.test.ts` | f012582730 | PASS 6/6 (~27 s). `check c3-driver-recorder-head-quiet: 0` → `check-c3-driver-recorder-head-quiet-1795201247950-2724470.log` |
| 3 quiet, capture | `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` | f012582730 | PASS 3/3 (~27 s). `check c3-capture-head-quiet: 0` → `check-c3-capture-head-quiet-1795201215285-2675709.log` |
| 4 | `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts` | f012582730 | PASS 14/14 (~1 s). `check c4-guard: 0` → `check-c4-guard-1795201216391-2717511.log` |

All sizes are seconds; `bun test` runs are captured above with their own timings. Both writer-run heads were executed immediately after the writer started (`sleep 1` inside W1/W2 guarantees plants post-date run start) and all planted paths persisted until after `bun test` exited; planted names were removed afterwards (`git status` clean).

Writer commands (run verbatim beside the tests):

```sh
# W1 — criterion 1 (untracked + ignored, each own porcelain line, held to end)
sh -c 'sleep 1; n=0; while :; do n=$((n+1)); touch "zz-foreign-write-css-$n.probe"; mkdir -p .temp/probe-css .spec/probe-css __pycache__/probe-css; touch .temp/probe-css/held .spec/probe-css/held __pycache__/probe-css/held; sleep 0.25; done'

# W2 — criterion 2 (ignored only, held to end)
sh -c 'sleep 1; mkdir -p .temp/probe-css .spec/probe-css; touch .temp/probe-css/held .spec/probe-css/held; sleep 600'
```

`.env.*.local` was not used: env-file writes are refused to lifecycle seats; ignored root-level dirs (`.temp/`, `.spec/`, `__pycache__/`) satisfy the same `!!` line requirement, verified in the base logs.

## Checks

- `bun run hooks:typecheck` on the diff before commit: clean.
- `akrogon verify` on head f012582730: **green** (`verify leaf f012582730e91ad89310d02851503b84a84581f7: green`).
- `grep -rn "expectNoNewEntries\|gitWatch\|gitStatus"` over the three files: no matches; over `.claude/` code: no references (only `gitStatusPorcelain`/fixture transcript strings).

## Grants, env, blockers

No grants (local `bun test`/`git` only), no env vars required, no paid or live launches, no blockers. Environment note: `akrogon run-check` twice failed `ENOENT` on its capture parent `/var/tmp/akr-1000/6855/18240081`; `mkdir -p` of that dir restored it (akrogon-local, not a leaf defect).

## Known limitations

- Locked residual (design): `runCapturePair`'s `worktreeDirty`/`createReplayConsumer` still read `git status --porcelain` without `--ignored`; a foreign *untracked* write during the capture case can still flip the asserted branch. By design, recorded not fixed.
- Removed property is now enforced only at suite level: a foreign write present when `hooks:selftest`'s `run-with-checkout-guard.ts` takes its final snapshot still fails the suite (locked contract; criterion 4 proves the guard unchanged).
