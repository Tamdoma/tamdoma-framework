# Review A: humanizer-refusals

- Base: 8798ff9aaa (AKROGON_BASE). Reviewed head: 0582299733.
- Verdict: fix

## Verification evidence

- Every criterion proof ran on 0582299733 with exit 0: check-g-c1-changelog-1794604138788-338610.log, check-g-c2-proper-1794604138941-339268.log, check-g-c2-unit-1794604143212-339382.log, check-g-c2-libs-1794604143531-341654.log, check-g-c3-fixtures-1794604143703-341810.log, check-g-c3-completion-1794604143963-341911.log, check-g-c3-spine-1794604148201-342113.log, check-g-c4-session-1794604150348-345197.log, check-g-c4-tsc-1794604151095-345790.log, check-g-retirement-1794604151794-346014.log, check-g-contract-skill-1794604151930-346273.log. `akrogon verify` on 0582299733 was green.
- Whole-repo search (`git grep`, excluding fixtures and recordings): no file names run-validator, humanizer-wrapper, validation-pass-1, HUMANIZER_BLOCKED, verify-rule-consistency, validators:verify-fixtures or humanizer-validator/kit. This covers docs outside the retirement test's scope. The remaining `humanizer` mentions are the kept contract library, the kit INDEX row (D7 keeps it), test-verify imports of the kept lib, r1-r7-execution-method.md (it says the runners are not copied there, which is still true), and context-loading-coverage.md (regenerated, unchanged).
- The changelog SKILL.md steps renumber correctly ("composes steps 1-5" over steps 1-5). The fixture checker runs `source_failures` on every case and uses `SOURCE_STATEMENT_PHRASES` for UNSUPPORTED_CLAIM. Fixture 07 still fails as expected (test:backlink-validation-fixtures green).
- Grant count: one `check-c5-capture-*` log, and `issues/timings.jsonl` has one c5-capture start/end pair for this slug (exit 0, 23.5 s). That matches 1 of 1 in report.md. The receipt is under the worktree's `.temp/`, outside the consumer and the recording folder, and carries `--max-budget-usd 1.50`, subtype success and total_cost_usd 0.1832396. No overrun.
- No AREA.md in the diff. No documented behavior outside the files the plan names changed.

## Fixes

- F1. `implementation/report.md` lacks the statement criterion 5's outcome A requires. Source: brief done-criterion 5, first bullet: "The report says this shows the agent finishes the anti-ai-smell step on the new text over a seed report with no tell. It does not show that a report holding a tell is no longer failed; criterion 3 shows that." Consequence today: the report's criterion 5 section says outcome A held but does not limit what the recording proves. A reader could take the new recording as proof that a report holding a tell passes. Criterion hit: 5 (outcome A). Repair: add that sentence to the "Criterion 5: paid capture" section of report.md. No code change.

## Nits

- N1. The receipt is written only after `createAcceptanceConsumer` succeeds. A consumer build failure prints no receipt. Criterion 5 asks for a receipt before the script exits. Deferred because the build failure stops before any paid launch (launched would be false), and D13 scopes the try/finally to launch and verification. Promote to a Fix with a real run where the consumer build fails after `acceptConsumerTrust` and a paid session is still reachable.
- N2. One cross-cutting validation fixture still names `validator: anti-ai-smell` in its expected.json. It now runs only the source-citation scan. Deferred: the checker passes, and the label is data only. Promote if a checker branches on that validator value again.
- N3. The humanizer rule frontmatter keeps numeric `threshold` fields, now described as advisory guides. Deferred: no code reads them for gating (the validator runner is deleted). Promote if a reader is found that gates on them.
