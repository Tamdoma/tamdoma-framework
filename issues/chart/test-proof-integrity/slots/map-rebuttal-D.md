# Rebuttal D: test-proof-integrity merged map

Slot D, head `9ed11cb185`, 2026-11-18. Disagreements only. Two lines withdraw my own picks, because the merged notes list them as live positions.

## R1 F3 scope: C's blanket strip of `test/`, `tests/` and `fixtures/` breaks skill instructions and production scripts inside the consumer

Line: F3 "Scope: ... `issues`, `learnings`, all `*.test.*`, `test/`, `tests/`, `fixtures/`, in both builders (C)".

- Skill text tells the session to run files under a skill `test/` dir: `write-satellite-content/SKILL.md:151` (`bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`) and `dev-cf-domain-purchase/SKILL.md:146` (`.../test/run-fixtures.ts`). A consumer without those files changes what the recorded child does at that step.
- Production verify scripts read `fixtures/` at runtime: `test-verify/scripts/measure-text-contrast.ts:530-532`, `design-create-components/scripts/verify-stem-sampling.ts:54`, `_shared/scripts/check-font-delivery.ts:435`, `test-audit-backlink-portfolio/scripts/verify-analysis-completion.ts:16-17`. Command: `git grep -nE "join\([^)]*['\"]fixtures['\"]" -- '.claude/skills/*/scripts/*.ts' ':!*.test.ts'`.
- The merged pitfall line names only "legitimate in-consumer runs under skill `test/`". It is missing the `fixtures/` case.

Consequence for the pick: the strip set cannot be a name pattern. It needs to be the judge set: `issues/`, `.claude/hooks/tests/` minus `harness/`, and recorded-answer trees such as `kit/fixtures/recordings` (361 tracked files under `test-audit-backlink-portfolio` alone). C's evidence that children read prior outputs supports adding the recordings trees. It does not support removing all `fixtures/`.

## R2 F3: the two in-skill test commands in R1 are the same defect as F1 and belong to the F1 leaf

Line: F1 "Remove framework-development verification commands from consumer-run skill text (A,C,D)".

The list is missing `write-satellite-content/SKILL.md:151`, which sits in the same `## Verification` block as line 159. Removing only the three `bun run` lines leaves a client session running a framework test file. `meta-create-skill/SKILL.md:154` has the same three commands and is also not listed.

`test-audit-technical-seo/SKILL.md:455` is listed by C as consumer-facing. Its text says "from the framework repository", so it is scoped already. Low confidence that it triggers in client runs.

## R3 F4 lint rule: I withdraw my yes

Line: F4 "Add a scoped Biome grit rule in existing `lint` (C,D,E)" and difference 4.

#671 is a lesson-mined seed. Lock 3a as stated in this brief says such a seed fixes its instance and adds no "notices" check. The rule is a notices check. The inflow evidence (`css-layer-imports.test.ts:28`) shows recurrence, but the failure is leaked scratch directories, which does not meet "a failure that matters" without evidence of harm. Count me with B: fix the sites, no rule. The door should record the rule as an exception to 3a if it keeps it.

## R4 #671 reproduction: misattribution, and my map was wrong

Line: "Dead duplicates beside working `afterAll`: `validate-handoff-schema.test.ts:1838,3356` ... (B,C,D)".

My map listed 1838 and 3356 as live leaking sites. The merged line is correct and I was wrong: `afterAll(cleanupFixture)` is at line 2336, and the `afterAll` at 5447 calls `cleanupRouteFixtureSkill()` at 5449. The tag should read (B,C). This lowers F4 to three leaking files and three dead lines.

## R5 F5: I withdraw "close", given B's probe

Line: F5 "Close, no change (D)" and difference 5.

My close rested on drift being loud. B's probe shows a drifted declaration lets a call that was never recorded replay as success. The code agrees: `recording-replay.ts` matches `decl?.argv` and never consults the recorded argv when a declaration exists. That is a pass without proof, so it meets 3a. I move to the loader refusal (A,C,E). I do not support B's format change: it rewrites 53 committed recordings to store a fact the loader can compare today.

## R6 F2: my "fix 511 errors" should not stand as a position

Line: F2 "fix errors and run the tests project with no baseline (D)".

With about 232 of the 511 being false errors from `strict:false` (C,E), the 511 figure is not a work estimate, and running `tsconfig.tests.json` as it is would be wrong. My position is C's: hook tests under the strict hooks options, about 506 errors, and delete `tsconfig.tests.json`. One objection to C's line: deleting `tsconfig.hooks-tests-fixtures.json` and `hooks:typecheck:state-fixtures` requires changing `run-with-root-state-guard.test.ts` test "hooks core includes the focused strict fixture-helper check", which pins that script name. That pin is not in the F1 pin list and belongs in the F2 leaf.

## R7 F1 runner: C's automatic cap adds a second way for host state to decide the result

Line: F1 "pool with automatic cap `floor(MemAvailable/3.5 GiB)` plus `TAMDOMA_VERIFY_JOBS` (C)".

`MemAvailable` is read once at start and the 3.5 GiB figure is unmeasured (the merged cost line says so). On #633's host, 4 to 10 GB available gives 1 or 2 jobs, so the core stage runs near the 2450 s sequential time anyway. The outcome matches B's sequential baseline with an extra runner to own. If a cap is taken, the plain environment value (E) has fewer parts.
