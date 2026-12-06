# Brief: deploy-settle-flake

## What

Make `capture's settle bound survives a rejected sibling registration of the same URL` (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:9523`) deterministic. Reproduce its logged red first, then fix the cause, in the test or in the capture code (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`: registrations are tracked at `:932-946`, and the capture poll merges page and frame records at `:1009-1016`).

## Why

The title was rescued by the merge rerun 10 times in 7 days, a quarter of all rescues, and 3 times after deploy-cause-fixes merged (`issues/verify-runs.jsonl`). deploy-trim-area merged on 2026-12-06 and restored it without a fix (`deploy-trim-area/implementation/report.md:13`). Each rescue is a second test run inside a merge, and each final red is a repair round.

## Done-criteria

1. The logged red (`unfinished requests: …/rejected-beacon` with no `/sw.js`, as in `issues/open/lean-tests/kept-spines/technical-seo-spine/implementation/check-verify-1796544568090-3159898.log`) is reproduced on the current head by forcing an ordering, for example the capture poll running before it has merged the page and frame records. The forcing and the red run are recorded before any fix.
2. After the fix, the same forcing is green, and the test passes 20 runs in a row (recorded).
3. A planted broken pending-registration tracker in `unchanged-output.ts` still turns the test red (recorded).
4. A product-code fix carries its reproduction red before the fix, per the fixed-bug rule. A test-only fix carries one `Test-Change` line naming the cause.
