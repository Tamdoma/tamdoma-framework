# Implementation report: release-drops-tests

Base: `5da5558ba7e542f3989bfdeaa16966ff0a5c252f` (origin/main at pass start and at pass end; refresh fetched, branch already current, no rebase move).
Head: `4b9c62c03fdaa91a149a23860522815c0ef81488`. Refreshes: start (no move, HEAD = base) and end (no move, origin/main unchanged).

## Changed files and reasons

- `.claude/skills/admin-factory-update/scripts/release-build.ts`: imports `CONSUMER_EXCLUDED_DIRS/_GLOBS/_RELS` from `consumer-exclusions.ts` and drops them with `:(glob)` pathspecs; `RELEASE_DROPS` gains `.claude/hooks/tests`, `.claude/test-growth`, the five granted recorder scripts (`record-fixture-weave`, `record-homepage-chain`, `record-satellite-write-stage`, `record-topic-ownership`, `capture-chain-evidence`), every skill `test/` folder plus `scripts/test` folders, `.claude/workflow/scripts/test`, the satellite workspace `test/`, `integrations/tests`, and `fix-A-report.md`. `dropScoreboardRefs` replaced by `rewriteReleasePackage` (forbidden keys, `test:*`/`check:*`/`replay:*`, `bun test`, dropped interpreter paths, then token fixpoint) and `rewriteReleaseBunfig` (only the `[test]` preload line leaves). Explicit `drops` keeps its old meaning so fixture legacy releases still ship what the new release removes.
- `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts`: `assistantUsage` (with `Json`/`TokenUsage`/`isRecord`) copied in; the `satellite-trial` import is gone because that file no longer ships.
- `CLAUDE.md`: the `bun run hooks:verify` bullet leaves the shipped framework block (G1).
- `.claude/hooks/tests/README.md` (new): the framework-checkout pointer to `bun run hooks:verify`; the folder drops from the release.
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts`: builder-check stages `consumer-exclusions.ts` at its normal path in the disposable repo (plan G6, no expectation changed; commit carries the `Test-Change:` trailer).
- Shipped markdown (24 files in the docs commit): each hit for a dropped path or removed script rewritten to kept checks or framework-repository prose; the three context-loading-coverage instructions removed from `meta-create-blueprint/SKILL.md`; the Update-Loop Replay and Live replay sections removed from the satellite runbook; the two reference-index lines for dropped fixture/test paths removed; `hooks/AREA.md` and `workflow/AREA.md` commands/key-files pruned to shipped surfaces.

## Proof runs

All criteria take the one recorded run `release-check.ts` (leaf folder, outside the worktree) through `akrogon run-check` at the committed head named in each log.

F1. Final criteria run at head `4b9c62c03fdaa91a149a23860522815c0ef81488`: `check criteria-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tests/release-drops-tests/implementation/check-criteria-check-1797153658502-1742687.log`. Lines: PASS C1, PASS C2 (1213 shipped code files), PASS C3 static, PASS C5 (1473 shipped md files), PASS C4, PASS C3 contracts:verify exit 0, PASS C3 hooks:typecheck exit 0, PASS C6, release-check-ok. Wall time: minutes (install + typecheck inside the script).

F2. C2 deliberate break (plan requirement): at temp commit `f25f41a648` pointing `record-design-step.ts` back at `lib/satellite-trial`, the same script named exactly that import under FAIL C2 and passed every other criterion (`check criteria-break: 1 .../check-criteria-break-1797153476654-1692031.log`). Break reverted in `b826077e38`; F1 rerun green after the revert and after the later lint fix.

F3. Kept fixtures: `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` via run-check at `b826077e38`: 62 passed, 0 skipped, 0 failed (`check factory-fixtures: 0 .../check-factory-fixtures-1797153493359-1700526.log`). Includes release-strip builder-check with the staged exclusions file.

F4. `bun test ./.claude/hooks/tests/record-design-step-timing.test.ts`: 4 pass, 0 fail (`check record-design-step: 0 .../check-record-design-step-1797153487046-1699885.log`).

F5. `akrogon verify` at head `4b9c62c03fdaa91a149a23860522815c0ef81488`: green (`verify cheap: 0 .../check-cheap-1797153693389-1757774.log`). An earlier verify at `b826077e38` was red only on biome `noAssignInExpressions` in the new interpreter-path loop; fixed by `matchAll` in `4b9c62c03f`, criteria rerun (F1) and verify rerun green. No known-red or retry judgment was needed.

## Notes and limits

- Proof corrections recorded in plan.md `## Implementation notes` (2026-12-13): C5 counts only fully-dropped dirs as dropped paths; the package rule drops scripts giving an interpreter a dropped file, not a merely absent path; `fix-A-report.md` drops via `RELEASE_DROPS`.
- Kept test change: only the builder-check staging in `release-strip.fixtures.ts` (above). No fixture expectation changed.
- Not run: the full framework core lanes (`framework:verify:core`) and merge checks; those are the land run's (`akrogon verify --attempt <id>`), per the skill. The cheap verify and the factory-update fixture suite both ran.
- The branch history contains the deliberate-break commit and its revert (net zero); the reviewed diff vs base is 28 files.
- After F5, the phase move refused the new `.claude/hooks/tests/README.md` without a `Test-Change:` citation; trailer-only empty commit `5913b03bbe` added it (same tree). `akrogon verify` reused the green receipt for that tree, and the move to check.review succeeded. Branch head at handoff: `5913b03bbe`.
