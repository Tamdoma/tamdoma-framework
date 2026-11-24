# Design: replay-install-link

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### replay-consumer-cost (forks/replay-consumer-cost.md)

## Taken

A's pick under full autopilot, 2026-11-23:

- O1, one mechanism for all four installs: a link-install shim. The leaf adds one helper `.claude/hooks/tests/_linked-install-helper.ts` (the `_*-helper.ts` pattern) that writes a `bun` shim into a given folder: on `install` it links the checkout's `node_modules` into its cwd and exits 0, otherwise it execs `process.execPath`. T1, T2 and T3 put that folder first on their driver spawn's PATH. `git archive`, `tar`, `git init`, trust, every driver step and cleanup stay real, and packages resolve exactly as in the checkout. T1's existing preload stays as it is (it only passes `allowDirtySource`). The stale load comments at T1 and T3 (they describe the install) go. Reason: the copy is the one cost, and it lives in one call. One shim at that call removes the cost class for every test that reaches it, without touching what each test proves. Cost: one small helper file (necessary, since no shared helper exists) and three PATH lines. P-shim proves the shape on T3.
- The raised limits (300 s at T1 and T3, 480 s at T2) stay in this leaf. Deleting them without a readable merge measure risks a flaky test, which the operator forbade. They are reset under Off route M3.
- T3 stays (C rebuttal 5): its cost goes with the shim, and it is the only test of `--print-plan` scratch release. B's delete is rejected.
- Done-criteria proofs for the leaf report:
  - T1, T2 and T3 pass with the shim. T2 runs on a clean committed tree, and its output contains `claude exited 1` (B rebuttal 2, U2).
  - After each run the checkout's `node_modules/js-yaml/package.json` exists, and `git status --porcelain` is unchanged.
  - `grep` over the three files' spawns shows no path to `createReplayConsumer` without the shim folder on PATH.
- Rejected: O2 measure first (B withdrew it, the measure is blocked by U1). O3 in-process proofs (drivers export no orchestration). C's O1 T1 preload-linked consumer and T3 product change (two mechanisms where one shim at the install call serves all three, and the product change alters `--print-plan` for a test). C's T2 exit-0 shim (auto-install resolution, B rebuttal 2). A shared consumer cache, a skip-install option in `createReplayConsumer`, `--backend=symlink`, and any limit raise (A,B,C).
- Pitfalls removed: a link deleted through by cleanup (P-shim shows it is not, done-criterion checks it each run); a consumer write landing in the checkout (checkout status unchanged in the done-criteria, consumer `.claude` stays a real `tar` tree); T2 silently taking the dirty refusal branch (clean-tree done-criterion); no merge test running a real full-lockfile install (`satellite-replay-consumer.test.ts` pins `install --frozen-lockfile`, and every paid capture runs the real build).
- Q5 seed (1) widens (B U1, C rebuttal 2): akrogon deletes every merge verify log when a leaf closes, green and red (b9fe5027), so no per-test duration on the merge path survives. Off route M1, M2 and M3 depend on it.
- Off route M3: after both leaves merge and merge logs are kept, the door reads T1-T3 durations and the other checkout-copy tests in `hooks:selftest`: `run-effort-guard-live` (`driver-failure-mode.test.ts` and `effort-guard-export.test.ts`, `cpSync` of `.claude` and `integrations` per run) and `fixture-weave-recorder-repair.test.ts` (30 s timeouts). Counts disagree: B counts 11 failure lines for run-effort-guard-live and 27 for fixture-weave-recorder-repair (17 timeouts), C counts 23 and 26 red merges. A chart for them opens only if their reds remain, and the raised limits reset to measured need.
- Correction 2026-11-23 after the final-shape checks (A's pick, one batch, no mechanism change):
  - Done-criterion 2 now: before each of the three runs the leaf takes a marker file, and after it `find node_modules -newer <marker> -not -type l` in the checkout prints nothing, `node_modules/js-yaml/package.json` exists and `git status --porcelain` is unchanged. Reason: `node_modules/` is ignored (`.gitignore:9`), so status alone cannot see a write through the link (B D1).
  - T2's clean-branch proof now: `git status --porcelain` is empty right before the T2 run passes, so `worktreeDirty()` is false and the test's own `claude exited 1` assertions ran. Bun prints no child output on a pass (C 1).
  - The helper quotes the link target, so a checkout path with spaces works (C 2).

The 2026-11-23 correction above supersedes the earlier done-criteria bullets it names: T2's `claude exited 1` output check and the status-only checkout check (C).

Exclusions: verify-load Q1 belongs to history-free-without-rerun, Q3 to seed-test-caller-env. The 300 s and 480 s limits are not changed (Off route M3). `createReplayConsumer` and every product script stay unchanged.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no test is added. The three tests stay the proofs of what they already prove, and the helper is temporary setup inside a test, not machinery (it runs no cases). It replaces a cost, not an assertion, so no red-first case applies. The checkout checks of criteria 2 and 3 are report evidence taken around the three runs, not kept tests. The real frozen install keeps its own pin in `satellite-replay-consumer.test.ts`, and every paid capture still runs it.

## Leaf architecture

- Owned surfaces: new `.claude/hooks/tests/_linked-install-helper.ts`; `.claude/hooks/tests/capture-review.test.ts`, `.claude/hooks/tests/capture-failure-mode.test.ts`, `.claude/hooks/tests/satellite-live-replay-cases.test.ts`.
- Literal interface: one exported function taking a folder and writing `<folder>/bun`, mode 0755, a POSIX `sh` script. `install` as the first argument runs `ln -s "<checkout>/node_modules" node_modules` in its working folder and exits 0. Anything else runs `exec "<process.execPath>" "$@"`. The checkout root and `process.execPath` are written into the script when it is created, both quoted.
- The consumer that relies on the changed state: `createReplayConsumer` in `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` spawns `bun install --frozen-lockfile` by name with `cwd` the consumer root and an env copied from `process.env`, `PATH` kept, and throws on a non-zero exit. The shim exits 0. Every later consumer script spawned as `bun` by name resolves to the shim and execs the real bun. P-shim and P-shim-all observed this on all three tests.
- Cleanup of the consumer and evidence folders uses `fs.rmSync(..., { recursive: true, force: true })` (`capture-shared.ts` `cleanup`), which removes the link and not its target. P-shim-all observed the checkout's `node_modules` intact after each run.
- T2 asserts that no kept path matches `consumer/(node_modules|\.claude)`. With the shim, `consumer/node_modules` exists as a link and must be removed, so the assertion keeps its meaning.
- T2 runs its clean-tree branch only when `worktreeDirty()` is false. On a dirty tree it asserts the refusal only. Criterion 3 is taken from a clean tree.
- A shim that is not executable or sits on the wrong env object is silent: the spawn falls through to the real bun and the tests still pass (B probe). Criterion 1's decoy observation is what catches it.
- T1's preload wraps `createReplayConsumer` only to pass `allowDirtySource`. It is not changed.
- Open for the plan: T3's spawn env is `{ ...process.env, TMPDIR: scratch }`. Name where the shim folder lives so it is removed with the test's scratch.
