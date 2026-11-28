## 1. Goal
U3, wave 1: implement D4, common per-batch scratch instructions in the batch worker context.

## 2. Numbered acceptance criteria
1. C3: for a batch handoff with scratch_dir, the render names the exact folder as the only place for temporary files and forbids deletion outside it. Old handoffs without the field continue to render. A owns `bun test --isolate ./.claude/hooks/tests/batch-scratch-context.test.ts`.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`, `.claude/skills/_shared/scripts/context-build.ts`, and `.claude/hooks/tests/batch-library-map.test.ts`. Prefer one conditional block following the render's existing section pattern. Earlier branch `per-batch-scratch-early-implementation` has a working render reference.

## 4. Change list and needed interfaces
Own only `.claude/skills/_shared/scripts/context-build.ts`. Worktree `/home/ivan/.akrogon/worktrees/framework/per-batch-scratch-u3` created at `ac074f045e820a86a6b0c9c2525ac38f8cdef410`. No prerequisites or shared test resources. The resolved batch handoff `outputs.scratch_dir` is optional. Read this field at the context render boundary and name its verbatim value. Example rule: `Temporary files go only in <path>. Never delete anything outside this folder.`

## 5. Do-not, reasons and exceptions
Never edit any tests. Do not touch other workers' files or per-skill prompts; every batch uses this render. Return a mismatch with evidence unless A revises the brief. Never use `git stash`; if setting changes aside, make a WIP commit then before return `git reset --soft ac074f045e820a86a6b0c9c2525ac38f8cdef410` and create the single returned commit. Keep the change in this renderer unless scope is revised.

## 6. Ordered steps
Trace the batch branch, render the scratch instruction once, run targeted render regressions, commit. Advisory: one file, under 8 turns.

## 7. Commands
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` then `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch --name pbs-u3-target -- bun test --isolate ./.claude/hooks/tests/batch-library-map.test.ts ./.claude/hooks/tests/slot-render.test.ts`. Do not run the full criterion or configured verification.

## 8. Done-when, evidence and report
Return a single commit ID. Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/report-u3.md` with the four contents and the kept check line, read back with `akrogon log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
