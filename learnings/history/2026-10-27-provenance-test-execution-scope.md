# Provenance test execution scope

Date: 2026-10-27.
Case: verify-fail-blocks, review B after check.fix, head `513fb7862225650e7879a33d896a02d781493cbe`, Nit N1.

The new receipt provenance assertion reads the original capture commit through Git. The configured checkout has that object and its test passes. A diagnostic empty Git repository makes the assertion fail, while both replay cases still pass. Archive consumers exist, but this review did not find a required invocation of the whole provenance test file inside one.

Evidence: `issues/open/progression-evidence/verify-fail-blocks/implementation/check-recheck-B-no-source-object-1793135664987-2012780.log`, the green `check-fix-B-F1-green-1793135512678-1974097.log` beside it, and `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`'s archive/init path. The complete finding and promotion condition are in the leaf's `review-B.md`.

Learning: judge a provenance test's history requirements against the checkouts that actually execute that test. A diagnostic failure in a different environment establishes a limitation, but needs a supported invocation before it blocks delivery. Replay portability and repository-test portability are separate contracts that require tracing their callers.

This is a judgment lesson, not a banned Git pattern. No new issue or test is requested for this case outside the leaf's criteria.

Transferred 2026-12-12 to /home/ivan/.akrogon/releases/7959d93afcc4827774a0f64c76de12c897bef8d0/skills/check-issue/SKILL.md § check.review "a realistic source is a real build, a" at release 7959d93afcc4827774a0f64c76de12c897bef8d0, approved by Ivan Juras
