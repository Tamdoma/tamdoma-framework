Commit: `29e5a4e05ddcfc7f3fc41884a295b6148e2a4994`

Changed files and reasons: `.claude/hooks/pretool/pretool-skill.ts` now normalizes declared batch scratch paths, starts at the canonical repository root, and checks each component with `lstat` before descending. It rejects symlinks and non-directories and creates missing components without recursive `mkdir`. Log and deliverable creation still use the existing loop.

Tests run: `akrogon run-check --name pbs-repair-u1 -- bun test --isolate ./.claude/hooks/tests/batch-scratch-admission.test.ts ./.claude/hooks/tests/pretool-skill.test.ts` passed all 56 tests. The real-hook redirect case confirmed exit 2 and no scratch directory at the outside target. Read the check log with `akrogon log`.

```text
check pbs-repair-u1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/check-pbs-repair-u1-1795643143880-3839937.log
```

Known limitations: The filesystem checks and directory creation are separate operations. They do not guarantee containment if an ancestor is replaced concurrently during admission.

Unverified criteria: None in the targeted run. Final criterion proof remains with A.
