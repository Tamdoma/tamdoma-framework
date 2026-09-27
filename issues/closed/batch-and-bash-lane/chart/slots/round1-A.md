# Slot A: batch-and-bash-lane round 1 at e12399723

Guard probe: I called classifySpecBashMutation (classify-spec-bash-mutation.ts:1045) directly from a scratch bun script with the #56 commands, workspace `website`, repo root cwd. The classifier file is unchanged since 58f525efb.

## Q1 helper-language
- Still blocked at HEAD: `bash make-batch-handoffs.sh <workspace paths>` and `bash sync-manifest.sh <manifest>` return spec-bash-write. Only simple read-only executables and bun/node scripts under .claude/ pass (:61-63, :972-975).
- The merge added no lane runner. make-batch-slots.sh only gained `model`/`effort` pins (+2 lines) and is a dev-time generator for slot SKILL.md files, pinned by hooks/tests/skill-effort-pins.test.ts:120. run-slot-scratch.ts and check-slot-scratch-run.ts are the opus-effort-pins live proof (run-slot-scratch.ts:1-9), not scratch isolation or lane helpers.
- make-repair-handoffs.sh already shells out to bun for YAML (:37-38). The helpers are half TypeScript today.
- Recommend: port make-batch-handoffs, make-repair-handoffs and sync-manifest to one or three .ts scripts under bun. Leave make-batch-slots.sh and replay-injection.sh alone because the lane never runs them under the guard.

## Q2 completion-authority
- New since 58f525efb: rendered-variant-review is the first gate that writes a repairs file (test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md:107-135). Its shape is exactly what make-repair-handoffs.sh:7-10 reads: `{blueprint, output_dir, units_per_batch, repairs: [{unit_id, kind, items, path, ...}]}`.
- So the smallest repairs file is not a new design. It is that existing shape, named once as the lane's repairs contract and written by every gate that declares repairs_with (local-business-website.md:50,56,86,115,156,186, advertising-landing-page.md:63,85,117,145).
- Still true: parallel.md:172-174 describes the gate emitting repairs, but test-verify and test-content-quality do not write the file. Sync still marks an existing file complete (sync-manifest.sh:33-35).
- Recommend: take CD4 with the rendered-variant-review shape as the one repairs contract.

## Q3 git-add-policy
- Probe: `git add <workspace path>` and `git add -f <workspace dir>` block. The glob pathspec workaround from #56 passes. `git status` and `git diff` on workspace paths pass. So the block only costs friction and gives no safety.
- No skill, blueprint or hook runs git add (grep over .claude/skills, workflow, workspaces, hooks finds none). The operator's session and dispatched agents stage deliverables at commit time.
- Primary docs: git-add, https://git-scm.com/docs/git-add, read 2026-09-26. "Add contents of new or changed files to the index." With --chmod, "the files on disk are left unchanged." `-e` and `-p` can stage content that is not in the working tree.
- Why the guard exists: .spec writes must go through Write/Edit so schema validation runs. git add writes .git/index only, so it cannot put unvalidated bytes into a .spec file.
- Recommend: allow `git add` on .spec paths when it has no `-e`, `-p`, `-i` or `--edit`/`--patch`/`--interactive`. Git subcommands that change working tree files (checkout, restore, rm, mv, stash, reset --hard, apply) stay blocked.

## Q4 merge impact
- #56 part 3 moved: `grep -h page_type <workspace>/service-pages/*.md` now passes. A `for` loop over the same glob still blocks, and so does a pipe into `python3 -c` (opaque interpreter, kept by the bash-scan-crash.md:12 lock). The Read and Grep tools cover these reads, so this is not a new fork.
- No new material question. Q2 shrinks from designing a shape to adopting an existing one.
