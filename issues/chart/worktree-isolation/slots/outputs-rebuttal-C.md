# Outputs rebuttal, slot C, 2026-10-10

Disagreements only.

R1 Point 1, owner unit. Concede the per-run root as the unit the runner creates and removes, with one placement constraint: it is a mkdtemp inside the per-leaf scratch, not a root of its own. A runner's finally has the same failure as a test's afterAll: it runs on SIGTERM and not on SIGKILL (T2 probe today: `trap ... EXIT` printed under TERM, nothing under KILL). A per-run root anywhere else is then owned by nobody again. Inside the leaf scratch, the existing sweeps (next.ts:400 at dispatch, :731-735 removeLeafTemp, migration 2a reconciler) are the backstop with no new code. Seat hand runs keep TMPDIR at the leaf scratch (next.ts:413). With per-run roots, the per-slot TMPDIR pitfall is moot for checks and can be dropped.

R2 Point 3, sensor. Keep it as a done-criterion, not an option. The pull toward the worktree is built into the hooks: path-security.ts:98-108 tells every skill script that outputs "must target /.spec/ or /.temp/" (T3), and 44 test files followed that path with no rule against it (T2 grep). Moving five mkdtemp sites fixes today's writers; only a sensor stops the 45th. One test, `git status --ignored` before and after the run, excluding node_modules.

R3 Pitfall "size-fit copies only the closure it needs (B R6)". Not a done-criterion for this fork. On btrfs the copy is 0 B exclusive (T2 btrfs du), so narrowing saves copy time only, and that time is a test-speed concern, not an outputs-stock one. Listing it here widens the change into a fixture rewrite the mechanism does not need.
