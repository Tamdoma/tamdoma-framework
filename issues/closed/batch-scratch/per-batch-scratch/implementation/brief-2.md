## 1. Goal
U2, wave 2: create the admitted scratch directory with Skill dispatch, D3.

## 2. Numbered acceptance criteria
1. C2: `.temp/batch-scratch/<handoff id>/` exists as a directory after a valid batch handoff is admitted, before worker start. Existing Write and Bash policy is unchanged. A owns `bun test --isolate ./.claude/hooks/tests/batch-scratch-admission.test.ts`.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` and `.claude/hooks/pretool/pretool-skill.ts` near the declared-directory mkdir loop. Match the deliverable directory handling there.

## 4. Change list and needed interfaces
Own only `.claude/hooks/pretool/pretool-skill.ts`. Worktree `/home/ivan/.akrogon/worktrees/framework/per-batch-scratch-u2` created at `c7ba943930a8823b5800d205d140b3f288d8779d`. Prerequisite U1 landed: `HandoffOutputs.scratch_dir?: string` and handoff validation enforce the lane. Add the optional directory to the existing mkdir loop behind admission. No shared test resources.

## 5. Do-not, reasons and exceptions
Do not change any tests, Write/Bash policy, or output-window behavior. Report a mismatch before widening scope unless A revises the brief. Never use `git stash`; if setting changes aside, make a WIP commit, then before returning `git reset --soft c7ba943930a8823b5800d205d140b3f288d8779d` and make one scoped commit. Reuse admission and leave the locked tests alone.

## 6. Ordered steps
Check validation precedes mkdir, add the target, run the targeted hook regression, commit. Advisory one file, under 8 turns.

## 7. Commands
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` then `akrogon run-check --name pbs-u2-target -- bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts`. No full criterion or configured verification.

## 8. Done-when, evidence and report
Return a single commit ID. Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/report-u2.md` with the four contents and the kept check line, read back with `akrogon log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
