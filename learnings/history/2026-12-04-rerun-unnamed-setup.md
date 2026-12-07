# Unnamed setup failure prevents automatic retry

Date: 2026-12-04

## Case

The step-bench land run be796b9e-fd39-46fe-bf6f-a3c18b010404 on ce270c16b2cf1228be44c50bf13c49896bd11fe8 reported `end offer on_site via functions > (unnamed)` after an Astro fixture build failed in beforeAll. The automatic framework:rerun step could not resolve that name and exited before rerunning a test. A manual retry of the affected group passed 11 tests on the unchanged head. The Astro build cause is unknown and separate from the retry lookup failure.

## Evidence

- `.claude/hooks/scripts/rerun-named-failures.ts:77-82` takes the last title segment and requires that literal to occur in a tracked test file. Its main function recognizes a prefix-shaped `(unnamed) <script>`, not the observed suffix-shaped setup title.
- `issues/open/lean-scoreboard/step-bench/implementation/check-verify-1796365859291-2059203.log`: original build/setup failure.
- `issues/open/lean-scoreboard/step-bench/implementation/check-verify-1796365859451-2059203.log`: retry lookup exception.
- `issues/open/lean-scoreboard/step-bench/implementation/check-merge-red-end-offer-1796366012381-2554900.log`: affected test group, 11 pass / 0 fail.

## Learning

A runner-generated setup label has no corresponding source test-name literal. Retry routing must account for the runner's file/suite identity for this failure shape. The current last-segment source lookup remains reachable, so this is not an applied lesson.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/1015

Applied 2026-12-07 by .claude/hooks/scripts/rerun-named-failures.ts:setupFailureSuite: a title ending in ` > (unnamed)` resolves to the script covering the file that names the suite and reruns it whole with no -t filter, proven by rerun-named-failures.test.ts.
