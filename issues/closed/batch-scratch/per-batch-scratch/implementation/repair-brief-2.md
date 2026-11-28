## 1. Goal
A F1 and A F3/B F1: bind terminal cleanup to admission.

## 2. Numbered acceptance criteria
1. Terminal stop removes its admission-fixed own scratch even with a changed handoff or deferred effort. Preserve sibling and deferred record. No dispatch/old attempts without a recorded target grant deletion authority.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`. Read declared-output-window.ts workIdentityFor, hook-state-core.ts WorkIdentity, skill-completion.ts terminal branches/finalization, existing SubagentStop proof.

## 4. Change list and needed interfaces
Wave 1, no prerequisite or shared test resources. Detached worktree `/home/ivan/.akrogon/worktrees/framework/per-batch-scratch-u2` created at `77a29f36bbcac897fbb930de86317777ff9727d9`. Own `.claude/hooks/pretool/declared-output-window.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/posttool/skill-completion.ts`, `.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`. Store canonical optional `work_identity.scratch_dir` via normalizeBatchScratchDir at admission. Complete only using that field on fresh terminal closure; skip already completed attempts and do not gate cleanup on deferred progression. Keep the old cleanup lexical and symlink checks before removal. Simplify the finalizer arguments now that it no longer needs mutable handoff. Docs explain admission-fixed ownership and effort deferral. A will adjust in-process fixture seeding after handoff; do not edit tests.

## 5. Do-not, reasons and exceptions
Do not modify tests, unrelated paths, or lifecycle state. Existing frozen behavior remains; report any mismatch to A, who may revise this brief. Do not use `git stash` (shared across worktrees); if you need a WIP commit, use `git reset --soft 77a29f36bbcac897fbb930de86317777ff9727d9` before making the one scoped returned commit. No full checks or live calls. A owns criterion proof and fixture corrections.

## 6. Ordered steps
Trace the current path, make the scoped repair, run the named targeted test, and return one commit. Advisory: under 30 turns. Cite remaining known limits.

## 7. Commands
Install with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Run `akrogon run-check --name pbs-repair-u2 -- bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts`. A owns final proof, not you.

## 8. Done-when, evidence and report
Return one scoped commit ID and write `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/repair-report-u2.md`. Include the check line and read it with `akrogon log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
