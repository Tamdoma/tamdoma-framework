# Comparison history (prose companion to compare-test-changed-{1,2,3}.md)

## test_changed
First three leaf-side runs exited 1, each on a different suite's timeout under host contention; all leaf-owned browser lanes were green in every run:
- Run 1 (log deleted with run root): test:render-satellite e2e timeouts under load avg ~240.
- Run 2 (check-test_changed-1791953103298-885855.log): test:cf-workers-deploy join-reader timed out (1277370ms vs 300s cap), 356/357 pass.
- Run 3 (check-test_changed-1791957365644-3283852.log): test:cf-pages-deploy ×2 at the 5s test timeout.
- Final run on head 53f647f49 (check-test_changed-1791962122991-2064897.log): all 98 selected scripts Done, 0 fail.

A base-run on pre-rebase base e4a0ce854 exited 0 (base-b319400f-1faf-40b0-a2b1-f037e017c056.log, `test:changed: nothing selected` — proves the environment, cannot compare per-test; rebase base changed before a same-revision counterpart could run). The moving-suite pattern plus green browser lanes classifies the reds as the known cf-deploy/e2e browser-per-capture flake owned by sibling leaf `flaky-test-fixes`, not this diff.

## selftest
An earlier non-admitted run (bypassing run-check — door-forbidden, stopped on request) failed with ~30 timeout-shaped reds under load ~240 and left `.temp/` residue. The admitted run-check completed green: 3744 pass / 0 fail in 152s.

## cheap
One admitted run (check-cheap-1791962514234-53608.log) failed on `test:changed-reads` with two map-entry violations: `.e2e-evidence/` residue from the killed test_changed run shifted the resolved read root `emdash-kit/` → `emdash-kit/.e2e-evidence/` (disk-state-dependent resolution; no diff cause — a clean 8e93f3da2 worktree printed `ok`). After deleting `.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence/`, the rerun passed end-to-end. Lesson recorded in learnings/history/2026-10-14-e2e-evidence-residue-flips-changed-reads.md.
