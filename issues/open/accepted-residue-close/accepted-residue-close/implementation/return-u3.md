# U3 return — accepted-residue-close doc agreement

Commit: bff9523525 docs: #680 name the recheck close after residue acceptance (on top of 24fd010d7c)

Changed files and reasons:
- .claude/workflow/scripts/advance-phase.ts — header comment extended: bare `advance-phase.ts --from` runs no route-bound verification gates and no shared promotion; the close after an accepted residue is the printed `recheck_command` (`recheck-completion.ts` replay: gates, promotion, step commit). Also removed the `#!/usr/bin/env bun` shebang line 1: the test regex `/^\/\*\*/` requires the `/**` header at file offset 0, and a shebang cannot sit on any other line. The file is non-executable and every invocation already goes through `bun` or `spawnSync`, so behavior is unchanged; this is beyond the strict "header comment only" reading but is the only way to satisfy the committed test.
- .claude/workflow/orchestrator/residue-triage.md — "Recording answers" no longer claims the script "attempts the allowed transition in one checked operation"; it now states the script records acceptance and prints `recheck_command`, that running the printed `recheck-completion.ts` command is the close (skipped checks on the accepted revision, shared promotion, step commit), and that a bare `advance-phase.ts --from` runs no route-bound verification gates and no shared promotion.
- .claude/workflow/orchestrator/invoke-contract.md — Step 7 residue paragraph: names the printed `recheck-completion.ts` command as the close for an accepted residue and states a bare `advance-phase.ts --from` runs no route-bound verification gates and no shared promotion.

Tests run:
- akrogon run-check --name residue-close-docs -- bun test --isolate ./.claude/workflow/scripts/residue-close-docs.test.ts
  check residue-close-docs: 0 (6 pass, 0 fail)

Known limitations:
- `record-residue-acceptance.ts` does not yet print `recheck_command` in this worktree (that is the sibling units' code work); these docs describe the planned interface per the brief.
- Shebang removal diverges from the workflow-scripts convention (siblings keep theirs); no test asserts its presence and nothing executes the file directly.

Unverified criteria: none — C4 verified by the 6 green doc-agreement tests.
