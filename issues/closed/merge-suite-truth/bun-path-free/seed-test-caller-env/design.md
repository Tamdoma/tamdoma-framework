# Design: seed-test-caller-env

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### verify-load (forks/verify-load.md), heading `## Taken`, A's pick under full autopilot (signposts: A), 2026-11-23

- **Q3: O1** (A,B,C). `process.execPath` in place of `"bun"` at the two spawns under `scriptEnv(consumer)`, `capture-audit.ts:196` (`seedTechPack`) and `:313` (`promote-deliverable.ts`). The `:594` spawn and `run-verify-stages.ts:77` and `verify-history-free.test.ts:33` inherit `PATH` and are outside the class (A, B R4). Done-criterion proof: the P-851 command (system bun hidden by bwrap) passes after the change. It fails on HEAD. Rejected: O2 shared helper (two callers), O3 `build.error` branch (guards a removed failure). C's rebuttal 4 is met: P-851 hides `/usr/bin/bun` itself, so the POSIX default path no longer finds it.

- Correction 2026-11-23 after the final-shape checks (A's pick, one batch):
  - Q3 now: the test's hand-built consumer takes the caller's env, `env: { ...process.env }` at `backlink-capture-seeds.test.ts:24`, as `createReplayConsumer` builds it (`satellite-replay-consumer.ts` copies `process.env` and strips four keys, PATH kept). No spawn changes. Reason: the PATH-less env exists only in this test's cast `as ReplayConsumer`, so the whole class goes with that one illegal state, while spawn edits would chase every hop (`:196`, `build-slice-technical-pack.ts:65`, `:313`, `promote-deliverable.ts:37`). Proven by P-851-fix. Done-criterion proof: the P-851-fix command passes on the leaf's tree, bun only in a folder outside the default search path and that folder on PATH, the #851 reproduction (correction checks B and C, 2026-11-23: the P-851 command keeps bun off PATH and stays red after this change). Replaces the earlier Q3 O1 (spawn edits). B's earlier objection, that PATH defeats the test's empty env, is answered by the test's own comment: it proves a consumer without its fixture tree, and the env plays no part.
  - Q1 now also deletes `verify-history-free.test.ts:131-150`, the test of `materializeFramework`, and the door's pre-cut read covers every deleted test body (the nested rerun, the marker test, and the two history readers).

The earlier Q3 O1 (spawn edits at `capture-audit.ts`) is superseded by the correction above. Exclusions: Q1 belongs to history-free-without-rerun, replay-consumer-cost to replay-install-link. No spawn in `capture-audit.ts`, `build-slice-technical-pack.ts` or `promote-deliverable.ts` changes.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a bug fix shows its test failing before and passing after. The existing test is the reproduction. P-851-head (red on the base) and P-851-fix (green after) in verify-load `## Charting proofs` are that pair, rerun in the leaf report from the worktree. No test is added.

## Leaf architecture

- Owned surface: `.claude/hooks/tests/backlink-capture-seeds.test.ts`, the hand-built consumer object.
- The consumer that relies on the changed state: `scriptEnv` in `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` returns `consumer.env` plus `BUN_OPTIONS`. `seedTechPack` in `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` spawns `bun` under it, and `build-slice-technical-pack.ts` spawns `bun` again under the inherited env. With the caller's env every hop finds bun on `PATH`.
- The test reads no env key itself. The seed chain reads none either (B, verify-load correction check).
- `bwrap` is present on the host (P-851, P-851-fix, P-851-head). It is used only for the report proof, not by the test.
