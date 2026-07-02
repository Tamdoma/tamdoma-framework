---
name: admin-pre-update-check
description: |
  Checks for uncommitted changes in .claude/ before a framework update so local improvements are not lost to git pull. Reports a SAFE verdict when the tree is clean; otherwise lists the at-risk files with stash or patch-reapply options and reminds the operator that patches stored under /.spec/learnings/patches/ survive updates even when inline .claude/ edits are lost.
disable-model-invocation: true
user-invocable: true
---

# admin-pre-update-check

Check for uncommitted changes in `.claude/` before updating the framework.

## What to Do

1. **Run `git status` focused on `.claude/`**:
   ```bash
   git status .claude/
   ```

2. **Analyze the results**:
   - If clean: Safe to update with `git pull origin main`
   - If modified: User has local improvements that may be lost

3. **Report findings to user**:

### If No Changes

```
Pre-Update Check: SAFE

No uncommitted changes in .claude/
You can safely run: git pull origin main
```

### If Changes Found

```
Pre-Update Check: ACTION REQUIRED

Found uncommitted changes in .claude/:
  - .claude/skills/meta-create-skill/SKILL.md
  - .claude/skills/test-review-code/SKILL.md

These changes will be LOST or cause CONFLICTS on git pull.

Your options:
1. Stash changes:     git stash && git pull origin main && git stash pop
2. Re-apply patches:  git checkout -- .claude/ && git pull && git apply .spec/learnings/patches/*.patch

Patches are safe - they're stored in /.spec/learnings/patches/ (gitignored).
```

4. **Check for patches**:
   - List files in `/.spec/learnings/patches/`
   - Remind user these are preserved even if inline edits are lost

## Key Points

- `.claude/` is git-tracked (framework code)
- `/.spec/` is gitignored (user state, safe)
- Corrections edit `.claude/` directly AND create patches in `/.spec/`
- Patches can be re-applied after updates
