# Comparison record — test_changed flake (mpa-navigation)

- Check: `test_changed` — `AKROGON_BASE=1b8d3a4373f3a6b898d1634b330a83ac5465a056 bun run test:changed`
- Cwd: `/home/ivan/.akrogon/worktrees/framework/step-commit-baseline` (leaf worktree)
- First run: head `b9e010837`, exit 1. One failing unit: `framework:verify:rest-b / test:mpa-navigation` — step "astro check" reported `astro check failed` with no diagnostics; all named gates in the summary line were `pass`, and the negative phase was skipped because main gates failed. Log: `/tmp/test-changed-scb2.log`.
- Cause in diff: none. `git diff $AKROGON_BASE...HEAD` touches only `.claude/hooks/**`, `.claude/workflow/scripts/advance-phase.ts`, `.claude/docs/validation.md`; `test-mpa-navigation` exercises a generated Astro fixture and playwright, none of which reads these files.
- Retry: same head `b9e010837`... actually `b711abe73` (test-only commit on top, unrelated paths), command `bun run test:mpa-navigation`, exit 0, all gates pass. Log: `/tmp/mpa.log`.
- Outcome: `inconsistent` — first-run red, isolated retry green. No base run.
