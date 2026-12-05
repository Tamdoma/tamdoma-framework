# Quick check: site-build-trim-2 recovery (slot C)

**Agree with two cleanup fixes:**

1. **Orphan worktree/branch/seat:** `site-build-trim-2` still holds clean worktree `/home/ivan/.akrogon/worktrees/framework/site-build-trim-2`, local branch `site-build-trim-2`, and seat `A` (`infra/t5gb`). **Fix:** Close/verify `t5gb` is stopped, remove the worktree, delete branch `site-build-trim-2`, and clear any `~/.akrogon/stopped.yaml` entry when retiring the folder.
2. **Broken link in `test-trim/ISSUE.md`:** Moving the folder breaks the existing `[site-build-trim-2](site-build-trim-2/brief.md)` bullet. **Fix:** Replace that bullet (don't only append a note) with the retired path `issues/chart/lean-tests/retired/site-build-trim-2/implementation/report.md` so `site-build-trim-area` finds all 14 handed-on files cleanly without editing emitted briefs.

Leaving `site-build-trim-1` alone is right (apply the same retirement only if it also hits zero-diff `failed`).
