## 1. Goal
A F2: confine scratch admission.

## 2. Numbered acceptance criteria
1. The real hook refuses redirected scratch ancestors before any scratch directory is created outside the repository.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`. Read path-security.ts, pretool-skill.ts mkdir loop and batch-scratch-admission.test.ts.

## 4. Change list and needed interfaces
Wave 1, no prerequisite or shared test resources. Detached worktree `/home/ivan/.akrogon/worktrees/framework/per-batch-scratch-u1` created at `77a29f36bbcac897fbb930de86317777ff9727d9`. Own `.claude/hooks/pretool/pretool-skill.ts` only. Normalize scratch with the existing `normalizeBatchScratchDir`; resolve cwd against canonical repo root; create/check one component at a time with lstat (do not recurse through links or non-directories). Keep the generic mkdir loop for log/deliverables; this path gets its own containment before creation. The admission identity unit owns declared-output-window.ts and does not edit your file.

## 5. Do-not, reasons and exceptions
Do not modify tests, unrelated paths, or lifecycle state. Existing frozen behavior remains; report any mismatch to A, who may revise this brief. Do not use `git stash` (shared across worktrees); if you need a WIP commit, use `git reset --soft 77a29f36bbcac897fbb930de86317777ff9727d9` before making the one scoped returned commit. No full checks or live calls. A owns criterion proof and fixture corrections.

## 6. Ordered steps
Trace the current path, make the scoped repair, run the named targeted test, and return one commit. Advisory: under 30 turns. Cite remaining known limits.

## 7. Commands
Install with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Run `akrogon run-check --name pbs-repair-u1 -- bun test --isolate ./.claude/hooks/tests/batch-scratch-admission.test.ts ./.claude/hooks/tests/pretool-skill.test.ts`. A owns final proof, not you.

## 8. Done-when, evidence and report
Return one scoped commit ID and write `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/repair-report-u1.md`. Include the check line and read it with `akrogon log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
