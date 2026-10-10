# Fail fast

## Question
Should merge stop at the first red stage, and where: between fast and core only, or first-failure cancellation inside core?

### Carries
- verify-speed round 3 lock: every failure shown

## Findings
- package.json:162,165,166 (B F4)
- Reopen at merge only, lane lists kept (A,B,C); boundary not settled (B F4)
- 2026-10-10 exchange: slots/fail-fast-{B,C,merged,rebuttal-B,rebuttal-C}.md
- better-than-training · records: core ran after a red fast every time. B: 24 seat runs 2026-10-08 16:14 to 10-09 19:36, 10 fast red, 14 core red. C: 142 closed merge logs, 46 red (28 fast first, 16 core first, 2 killed). Core after a red fast cost 431 s and 439 s (B, csp-effective-policy-check merge-09c8de0c/verify.log:5404,11624; local-area-facts merge-B-verify.log:6042,12362). Lanes: fast 171 s, longest core lane 445 s, wall 616 s (C, hot-suite-concurrency report.md:24-27) (B,C)
- better-than-training · independent core failures behind a red fast: csp-effective-policy-check and gate-run-receipts, both lint-first (C); finished-site-review, a fast selftest failure under load plus two core failures (review-B.md:633-637) (B rebuttal R2). 14 of 16 both-red runs were one missing install showing twice, before config.yaml:4 setup (C)
- better-than-training · `bun run --sequential` without `--no-exit-on-error` stops after the first failing script (C probe, Bun docs per B). `--parallel` without it: sibling shell script finished (A, C probes); a sibling Bun script with a child got SIGINT, skipped `finally`, left the grandchild alive (B probe). All on Bun 1.4.3-canary.1+620b50f6a, 2026-10-10. Behavior depends on script shape; unsettled
- better-than-training · time to first failure is not recorded: no timestamps, a red stage prints no `Done in` (B,C)
- better-than-training · seats run only `checks` (INTAKE.md:201, implement-issue SKILL.md:41); the merge stack top lives only in the merge worktree (merge-issue SKILL.md:37) (C rebuttal R2). verify-aliases.test.ts:253-281,340-356 asserts framework:verify by name (C)
- Differ: separate merge entry plus mandatory full diagnostic at repair (B) vs drop the outer flag on framework:verify, seats reproduce fast with their own checks (C)
- Outside this fork (C): base-red rerun repeats the whole verify (merge-issue SKILL.md:65); 6 of 46 red logs end in SIGTERM/143 with no stage line; no check that worktree node_modules matches the lockfile

## Taken
2026-10-10, operator: "1a | 2a |"

1. 1a: the merge run stops after fast when fast is red. Drop the outer `--no-exit-on-error` on `framework:verify` (package.json:165); fast, core and both rest lanes keep it, so every failure inside a stage is listed. The run prints each stage's wall time on exit, red or green, and states that core did not run when fast is red. The root-state guard still wraps the whole run and fails on sentinel change after a red child. verify-aliases.test.ts (:253-281, :340-356) is updated in the same leaf to assert the outer step stops after a red fast and that a green fast reaches every core lane. Done-criteria: a planted fast failure exits non-zero without starting core; a planted core failure after green fast exits non-zero with every core lane run. verify-gate reporting-main-run 1a "one run shows every failing step" now applies within a stage. Foreclosed: 1b first-failure cancellation inside core (no clean Bun mechanism, stray child seen in B's probe), 1c status quo.
2. 2a: one merge entry, `framework:verify`. Seats reproduce fast failures with their own checks; a core failure hidden behind a red fast shows at the next merge run. No repair-time full run, no akrogon change. Foreclosed: 2b separate merge entry plus mandatory full diagnostic on the failed stack.
3. Added by selector-lock 3a, 2026-10-10: the per-stage line names each stage's exit code or terminating signal.
