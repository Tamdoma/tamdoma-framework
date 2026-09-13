# How do workspace activation and project init write runtime state without being blocked by the spec-path hook?

## Question
`admin-activate-workspace/SKILL.md` step 3 creates `.spec/workspaces/<name>/` before step 6 sets `workspace: <name>` in the root sentinel, but `validate-spec-path.ts:75` admits workspace runtime paths only once the sentinel names that workspace, so a literal run of the steps is blocked on first activation. Separately `admin-project-init/SKILL.md:58-60` says copy template files byte-for-byte while `classify-spec-bash-mutation.ts:944` refuses schema-bound `cp` under `.spec/`. Reorder the skill and spell out Read/Write for the template copies, or widen the hook to admit scaffolding for the workspace being activated or a narrow copy lane.

### Carries
- Standing rule: hooks are the contract, skills follow it.

## Findings
- (B) Reproduced with a pure call: `decideSpecPath('.spec/workspaces/website/orchestrator/state.md', null)` is blocked, the same path with workspace `website` is allowed.
- (both) Reorder is a doc change in two SKILL.md files plus a hook fixture proving the ordered sequence passes; widening the hook is a policy change with a new admission path to test.
- (both) Byte-identical content can be written through canonical Write after a Read; no copy lane is needed for that.
- (B) Acceptance should cover first activation and switching from a different active workspace, and a failure after the sentinel is set followed by a second activation finishing the scaffold.

## Resolution
Operator 2026-09-13: "4a". Reorder admin-activate-workspace so the root sentinel is set before workspace runtime state is created, and rewrite admin-project-init to Read each template and Write the same bytes. A hook test runs the ordered sequence and passes. Foreclosed: widening validate-spec-path or adding a template copy lane.
