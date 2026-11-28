Commit: `f1cf74fb5dbfdc06b0886c280de4dfdfedc52108`

Changed files and reasons:
- F1 `.claude/hooks/pretool/declared-output-window.ts`: Normalize and record the scratch path at admission.
- F2 `.claude/hooks/infrastructure/hook-state-core.ts`: Add the optional scratch path to the attempt's work identity.
- F3 `.claude/hooks/posttool/skill-completion.ts`: Use only the recorded path on first terminal completion, even when effort verification defers progression. Keep the existing lexical and symlink checks.
- F4 `.claude/docs/validation.md`: Explain cleanup timing and effort deferral.
- F5 `.claude/workflow/orchestrator/handoff-schema.md`: Explain admission-fixed scratch ownership and when cleanup is skipped.

Tests run: `akrogon run-check --name pbs-repair-u2 -- bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` passed 20 tests with 0 failures after waiting for the land lock. The changed-handoff test confirmed the sibling survives. The effort-mismatch test confirmed the deferred record survives. Read the check log using `akrogon log`.

```text
check pbs-repair-u2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/check-pbs-repair-u2-1795643145741-3874949.log
```

Known limitations: No migration for old attempts without a stored scratch path. Completion leaves those directories in place. No tests were changed. No full checks or live calls were run.

Unverified criteria: The targeted suite did not exercise cleanup with no dispatch, a legacy attempt without a recorded scratch path, or a recheck of a completed attempt. Final criterion proof and in-process fixture updates remain with A.
