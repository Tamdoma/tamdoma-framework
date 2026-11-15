# Design: print-plan-dirty-tree

## Binding decisions, verbatim

From issues/chart/mirrored-seeds-617-630/forks/test-portability.md, Taken (A's picks under full autopilot, 2026-11-13, not operator words):

- Q5 `createReplayConsumer` gains one option that skips the dirty refusal, default refuse; the `--print-plan` branch of `run-satellite-live-replay.ts` is its only caller. Capture, replay and trial keep the refusal; the driver header names which modes refuse. Not a needs row: no evidence-producing, production or phase path changes. Pre-existing mixing of live trap/seeds with a non-HEAD `options.revision` is recorded, not changed. Reason: the destination (passes wherever it runs, including a tree with uncommitted `.claude` edits); 3a. Rejected: (a) scratch source tests HEAD and adds a checkout per selftest; B's archive-only removes the guard on live driver code for evidence runs; D's `.claude` scope still fails while a framework leaf has uncommitted `.claude` edits. Dissent: B (archive-only), D (`.claude` scope).

Carried session signposts (issues/chart/form-delivery/forks/signposts.md): 1a remove the whole class; 3a one simpler part; 4a every change to what blocks is the operator's (this change blocks nothing new and removes no gate on an evidence, production or phase path, as recorded above).

Excluded here: sourcing `TRAP_SOURCE` and `seedFixtureNetwork`'s default inputs from the archive (B's position, not taken). `context-acceptance-consumer.ts`'s separate `DirtyWorktreeError` is unchanged. Print-plan's `acceptConsumerTrust` call and its `bun install` are recorded questions only (merged notes Q5 Unasked), not changed. Other questions: update-fixture-portability, rubric-content-pin, test-path-fixes.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. How it applies here: no model or outside stage, since print-plan launches no session. Criterion 1 is proven by the existing hooks test "print-plan builds the recorded research inputs before planning" (`.claude/hooks/tests/satellite-live-replay-cases.test.ts`). It is run from a scratch `--shared` clone of the leaf head whose tree is dirtied as the criterion states. It fails there today (exit 2, `dirty-worktree`, C's T1 observation) and must pass. The dirty files are the ones criterion 1 names. The test asserts exit 0 and is not in this leaf's owned surfaces; it is run unchanged. Criterion 2 is proven by the existing dirty-tree case in `.claude/hooks/tests/satellite-replay-consumer.test.ts`, plus one driver run in replay mode on the dirty scratch tree that must exit with the refusal before any consumer exists. That run launches no session because the refusal comes first.

## Leaf architecture

Owned surfaces:

- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`:
  - `ReplayConsumerOptions` gains one boolean option (name it in the plan, for example `allowDirtySource`), absent by default.
  - `createReplayConsumer` runs `git status --porcelain` and throws `DirtyWorktreeError` unless the option is `true`.
  - Nothing else in the builder changes: the archive revision, `TRAP_SOURCE` copy and `rewriteInjectors` stay as they are.
- `.claude/workflow/scripts/run-satellite-live-replay.ts`:
  - In `main`'s `parsed.printPlan` branch, the `createReplayConsumer(scratchDir)` call passes the option.
  - The other calls (`runReplay`, `recordTrialSnapshot`, the trial path with `{ revision }`) are unchanged.
  - The header comment lists which modes refuse a dirty tree.
- `.claude/hooks/tests/satellite-replay-consumer.test.ts`: one case showing the option builds on a dirty source. The existing refusal case stays.

States the change alters, and their consumers:

- With the option, a dirty `.claude` edit to the trap preload or the fixture network reaches the print-plan consumer while the consumer is labelled with HEAD's revision, and such an edit can change the plan or cause a real input error (B). Print-plan writes no recorded evidence: `printPlan` builds inside the scratch consumer and only writes stdout, with `evidenceDir` appearing as one printed line (C, D), so nothing reads that label as provenance.
- About 40 files call `createReplayConsumer` or name `DirtyWorktreeError` (D). None passes the new option, so their behavior is unchanged.

Not changed: the refusal for every caller other than print-plan, `context-acceptance-consumer.ts`, `TRAP_SOURCE` and seed sourcing.
