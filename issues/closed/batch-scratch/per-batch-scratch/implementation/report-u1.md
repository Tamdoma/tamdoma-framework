Changed files and reasons:
- D1: `.claude/skills/_shared/scripts/batch-size-fit.ts` emits `outputs.scratch_dir` with its trailing slash in `batchHandoffJson`, the single constructor that `emitHandoffs` uses for create, rewrite, and repair.
- D2: `.claude/hooks/types/index.ts` and `.claude/hooks/types/contracts.ts` declare the optional field. `.claude/hooks/infrastructure/path-security.ts` exports the shared root and canonicalizer. `.claude/hooks/validation/validate-handoff-schema.ts` validates every supplied value through that helper.
- D7: `.claude/workflow/orchestrator/handoff-schema.md` documents the field, creation at admission, guarded cleanup, and lack of extra Write or Edit authority.

Tests run:
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` succeeded.
- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch --name pbs-u1-target -- bun test --isolate ./.claude/hooks/tests/batch-size-fit.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts`: 341 passed, 0 failed. Read back with `akrogon log`.
  `check pbs-u1-target: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/check-pbs-u1-target-1795641349933-1062357.log`
- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch --name pbs-u1-boundary -- bun -e '<D1/D2 assertions>'`: the constructor emitted `.temp/batch-scratch/u1-smoke-r1-b1/`. The validator accepted omission and valid descendants, and rejected 15 invalid values including empty, root, dot-root alias, traversal, and outside paths. The helper normalized accepted paths without a trailing slash. Read back with `akrogon log`.
  `check pbs-u1-boundary: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/check-pbs-u1-boundary-1795641389221-1081341.log`

Known limitations: The helper checks lexical containment only. U4 owns filesystem containment during cleanup.

Unverified criteria: The full C1 end-to-end test (`bun test --isolate ./.claude/hooks/tests/batch-scratch.test.ts`) is A-owned and was not run.
