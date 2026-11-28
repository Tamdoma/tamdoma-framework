## 1. Goal

Fix Review B F2 (D2): buying guides and comparisons list the linked product records in prep's record_paths rather than copying product facts or reading the whole catalog.

## 2. Acceptance criteria

1. Both unit types get existing product record paths from their internal link targets that map to PRODUCT units. Use Step 4's mapped unit IDs, not a slug heuristic. Match route spelling through the existing route normalizer. First link order, deduplicated, no category or unlinked records. Missing record files are omitted and writer's existing missing-fact rule still applies.
2. Other unit types, including national and direct product admission, do not enter this branch. The existing prep CLI proves the new pointers without a paid capture.
3. New proof A added and existing cases pass.

## 3. Read first

Read /home/ivan/.pi/agent/skills/implement-issue/ponytail.md, map-unit-types.ts mapEntries, carry-wireframe-briefs.ts, extract-unit-specs.md Steps 2.5/4/5c, existing repo path resolver, and the new case in recording-driver-inputs.test.ts.

## 4. Owned files and interfaces

Wave 1, no prerequisites except A's tests. Worktree /home/ivan/.akrogon/worktrees/framework/specs-hold-no-copies-u2, created at f6e985466caf326071b58f85dbe5fe8c74501873. Own only .claude/skills/write-content/scripts/carry-wireframe-briefs.ts and .claude/skills/write-content/subroutines/prep/extract-unit-specs.md. No shared test resource with u1. Reuse the already-mandatory carry step, its links and stamped plan, mapEntries for real IDs, and the repo path resolver. Ecommerce core pointer <business_data_path>/business/info.md is first in record_paths, so derive the business folder from that anchor rather than adding a CLI argument. Keep language accurate on both full and selected prep. No added admission gate or product fact copy.

## 5. Do-not, reasons and exceptions

No test, fixture, unrelated cleanup or paid fixture launch. If a test expectation is wrong, return its evidence to A, don't change it. Keep all commands unattended. No sleeps, polling, editors or confirmation, and wait for command exit. Reformulate harness denials without bypassing credentials, environment or grants. Never read or name a secret env file. Never use git stash: worktrees share it. If needed use a separate base worktree or commit WIP then soft-reset to the creation SHA and return one commit. Never stop by process name. Do not start more agents.

## 6. Ordered steps

1. Wire the two relevant unit types at the carry step from the resolved product links and existing files.
2. Specify the D2 extension and that Step 5c performs it. No other model behavior changes.
3. Run §7 and commit. Expected size: two files, under 12 turns.

## 7. Commands

`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, then `akrogon run-check --name check-fix-specs-shopping-worker -- bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts`. No full verify.

## 8. Done-when, evidence and report

Commit only owned files and add the commit ID here. A reads the kept run-check log before picking. Report with `hc send t3v5 "<commit and brief or blocker>"`.

Commit: `fa03adc93e8936c45d7d67604d3c0a663df5ba10`.

Changed files and reasons:
- `carry-wireframe-briefs.ts` derives the buying-guide and comparison record list from the core pointer and final links. It uses Step 4 product unit IDs and preserves the first link to each existing record.
- `extract-unit-specs.md` records the D2 extension in Steps 2.5 and 5c for full and selected prep.

Tests run and results:
- Locked `bun install --frozen-lockfile --backend=copyfile` and `git diff --check` passed.
- `akrogon run-check --name check-fix-specs-shopping-worker -- bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts` ran on the worker changes. Seven existing cases passed. A's new case inherited `TAMDOMA_TEST_SPEC_ROOT` from the test preload and resolved the product paths outside the scratch project, so it failed with only the core path. [Kept log](check-check-fix-specs-shopping-worker-1795657013148-2830306.log).

Known limitations: The worker proof uses the original test setup at the creation commit. A corrected the fixture environment and confirmed the case fails before the product fix.

Unverified criteria: The corrected shopping case still needs a green run with the implementation. A will run it after cherry-picking this commit.

