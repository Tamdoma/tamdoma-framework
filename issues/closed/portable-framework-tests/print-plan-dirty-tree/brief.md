# Brief: print-plan-dirty-tree

## What

The satellite live-replay driver's `--print-plan` mode builds its scratch consumer and prints the plan when the source checkout has uncommitted or untracked changes. `createReplayConsumer` gets one option that skips the dirty-tree refusal. It defaults to refusing, and only the `--print-plan` branch passes it. Replay, trial and snapshot recording, and every capture script that builds a replay consumer, still refuse a dirty tree with `dirty-worktree`.

## Why

#627: "print-plan builds the recorded research inputs before planning" (in `hooks:selftest`) fails whenever the tree is dirty: a consumer mid-blueprint with changed `.spec/`, or the framework main checkout with changed `issues/`. The refusal exists so recorded evidence carries a revision label that matches the code. Print-plan records no evidence, so the refusal adds nothing there.

## Done-criteria

1. With an untracked sentinel file at the repo root, a modified tracked root document (for example `README.md`), and a modified `.claude/README.md` (tracked, not a print-plan input), `run-satellite-live-replay.ts --print-plan` exits 0 and prints its phase plan. Only the dirty-tree refusal is bypassed: other input errors stay errors.
2. On the same dirty tree, the driver's replay mode and snapshot recording still exit with the `dirty-worktree` refusal, before building any consumer. A direct `createReplayConsumer` call without the new option still throws `DirtyWorktreeError`.
3. The driver's header comment says which modes refuse a dirty tree and that print-plan does not.
