Changed files and reasons: `.claude/skills/_shared/scripts/context-build.ts` now adds one section for batch handoffs with `outputs.scratch_dir`. It names the exact path as the only place for temporary files and forbids deletion outside it. Handoffs without the field render unchanged.

Tests run: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` succeeded. `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch --name pbs-u3-target -- bun test --isolate ./.claude/hooks/tests/batch-library-map.test.ts ./.claude/hooks/tests/slot-render.test.ts` passed all 22 tests.

```text
check pbs-u3-target: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/check-pbs-u3-target-1795641281468-1023960.log
```

Known limitations: None known.

Unverified criteria: C3's dedicated proof (`bun test --isolate ./.claude/hooks/tests/batch-scratch-context.test.ts`) was not run because the brief assigns it to A.
