Changed files and reasons:
- D5: `.claude/hooks/posttool/skill-completion.ts` runs cleanup in shared finalization after attempt evaluation. The normal verdict, review supersession failure, and terminal no-log return reach it. A failed claim or deferred completion leaves scratch alone. Missing scratch is a no-op, and filesystem errors warn without replacing the verdict. The earlier candidate compared the target with the resolved scratch root, so it could follow the root into `src/`. This implementation requires both the root and target to resolve to their exact paths under the canonical repo, so the redirected root is refused before any deletion.
- D5a: `.claude/hooks/infrastructure/deliverable-verification.ts` exempts only `outputs.scratch_dir` from the existing output-path checks.
- D7: `.claude/docs/validation.md` explains that scratch is temporary, not a verified deliverable.

Tests run:
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` succeeded.
- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch --name pbs-u4-target -- bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/deliverable-verification.test.ts`: 96 passed, 0 failed. Read back with `akrogon log`.
  `check pbs-u4-target: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/check-pbs-u4-target-1795641752312-1564029.log`

Known limitations: The filesystem checks and removal are separate operations. They reject existing redirects but do not make cleanup atomic against concurrent changes to the path.

Unverified criteria: C1 cleanup sentinel survival and C4 batch-specific removal were not verified with `batch-scratch-completion.test.ts`. The brief reserves that test for A.
