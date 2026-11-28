## 1. Goal
U1, wave 1: implement D1/D2 and the handoff-schema part of D7 for per-batch-scratch.

## 2. Numbered acceptance criteria
1. C1: create, rewrite, repair carry `.temp/batch-scratch/<handoff id>/` in `outputs.scratch_dir` and the validator accepts the child. Omitted is allowed; supplied empty, root, dot-root alias, or outside paths are refused. The full `bun test --isolate ./.claude/hooks/tests/batch-scratch.test.ts` criterion is A-owned.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`, `.claude/skills/_shared/scripts/batch-size-fit.ts`, `.claude/hooks/{types/index,types/contracts,validation/validate-handoff-schema,infrastructure/path-security}.ts`, and `.claude/workflow/orchestrator/handoff-schema.md` Outputs. Copy the existing path-policy rules. Earlier work is available as reference `per-batch-scratch-early-implementation`; it lacks the shared helper and does not refuse empty and dot-root alias.

## 4. Change list and needed interfaces
Worktree `/home/ivan/.akrogon/worktrees/framework/per-batch-scratch-u1` created at `ac074f045e820a86a6b0c9c2525ac38f8cdef410`. No prerequisites or shared test resources. Own only the six files named in section 3 (excluding the skill guide). `HandoffOutputs` and `HandoffObject.outputs` each gain optional `scratch_dir`. Export `BATCH_SCRATCH_ROOT = '.temp/batch-scratch'` and `normalizeBatchScratchDir(value: string): string | null` from `.claude/hooks/infrastructure/path-security.ts`; return a canonical repo-relative target (no trailing slash) or null, applying existing path-security and output-path policy plus strict lexical containment. Validation and U4 cleanup use this same helper. Reject traversal, root aliases, and paths resolving outside the lane. Reuse the constant at emission if import layering permits (avoid new module cycles across skills/hooks); one constructor only. Document the optional field, admission, cleanup and no extra Write authority. The encoded output still needs its trailing `/`.

## 5. Do-not, reasons and exceptions
Do not edit tests or baseline fixtures; A owns locked tests and D6. Do not change admission/cleanup/render or invent broader enforcement. Report mismatches with evidence instead of changing the interface unless A revises this brief. Never use `git stash` in any worktree. Set work aside with a WIP commit if needed, then `git reset --soft ac074f045e820a86a6b0c9c2525ac38f8cdef410` and make the one scoped returned commit. Keep tests frozen and scope boundaries intact unless explicitly revised.

## 6. Ordered steps
Read the producer and path policy, then implement emission and validation, update Outputs docs, install and run targeted regressions. Return one commit. Advisory: six files, under 30 turns.

## 7. Commands
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` then `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch --name pbs-u1-target -- bun test --isolate ./.claude/hooks/tests/batch-size-fit.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts`. Do not run the full criterion, configured verification, or whole suite.

## 8. Done-when, evidence and report
Return one commit ID and evidence for D1/D2. Write the four contents to `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/report-u1.md`. Cite the kept check line and read it back with `akrogon log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
