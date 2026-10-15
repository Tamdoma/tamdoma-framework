# Design: flaky-test-fixes

## Binding decisions, verbatim

### Flaky tests (/home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-speed/forks/flaky-tests.md)

Operator 2026-10-12: `4a |`

One framework leaf fixes the named randomly failing units by cause. Binding: a raised time limit counts only when measured runtime shows the old limit was too short for the work. Otherwise the cause is fixed (ordering, waits, shared resources). Reason: 16 wasted red runs in about 2 days, 13 after the 30 s floor. Foreclosed: 4b leave them. B's check of this answer runs inside the leaf draft review.

### Fix order: loop first or leaves-as-chunks (/home/ivan/Work/infra/akrogon/issues/chart/leaf-speed/forks/fix-order.md)

Operator 2026-10-12: `1a`

Fix the loop first: remove duplicate checks, keep #87, cut merge-time failures that are not the leaf's fault, log when passes start. One agent builds the whole leaf only where its chunks must run one after another. Measure 20 leaves, then decide leaves-as-chunks with real numbers.

Reason: logs put the lost hours after implement, and leaves-as-chunks would multiply per-leaf overhead while it is high.

Foreclosed: 1b leaves-as-chunks now. 1c removing chunks only.

### Issue 208 owner (/home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-speed/forks/issue-208-owner.md)

Operator 2026-10-13: `1a`

flaky-test-fixes is the completion owner of #208: its `sources` carry the identity, its brief adds the in-repo scratch sites and a done-criterion. merge-gate's handed-off records stay unchanged. Reason: no leaf owned #208 and it is open. Foreclosed: 1b leave with merge-gate.

### Exclusions
- [test-changed-breadth](/home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-speed/forks/test-changed-breadth.md): not this leaf.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: these are bug fixes; each shows the unit failing before (a reproduction under load, or the recorded failing logs when no reproduction exists, with that limitation stated) and passing after. Criterion 4's proof is the inventory, not a parallel pass, since the audit walker already tolerates vanished files (`transient-fs.ts`, 6e331386d) (C). Verification repeats each unit 20 times under its suite's parallel load with the existing runners and records command, commit and results; repetitions run side by side within the suite's own parallelism, no new harness (B,C).
Slow-run rule: repair scope is the named units and the code under test they exercise; a fix outside that scope needs no locked decision change and gets a fail-first test in the owning code. Final proof is valid only at the final commit; a change after a passing repetition reruns that unit's repetitions. A unit still failing after repair rounds takes the failed exit; the leaf does not skip or quarantine it (C).

## Leaf architecture
Owned: the named test files and the code under test they exercise, scoped to each cause, and the #208 scratch-writing sites found by the resolved-root inventory, including the audit fixture's synthetic surface write (B). Excluded: global timeout defaults, suite composition, skip or quarantine lists.
