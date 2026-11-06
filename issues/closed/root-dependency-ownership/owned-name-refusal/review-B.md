# Review B: owned-name-refusal

Date: 2026-11-05. Phase: check.review, initial blind review.

Base: `49c5e2f7c6ccc33fa9e9b9ce2632dfd34607a009`.
Reviewed head: `b30897538c0b2fe2bfe6607addd142c1a1d95fb5`.
Verdict: **ready**. No Fixes, Nits, operator actions or unresolved questions.

## Contract and implementation

Read the brief, design, plan, implementation report, reference index, skills area entry and the unchanged `admin-factory-update/SKILL.md`. No documented behavior changed. No AREA.md, index, lesson, runner configuration, package manifest or lockfile changed.

The product diff adds one reason builder and replaces only the reason argument of the two existing `planPackage` refusals. `collectKeys` creates only `dep.` and `scripts.` keys, so the builder's two routes cover its inputs. Both branches call the same builder. The real runner prints these stops as `refusal: package.json <reason>` and exits 1 before writes or the check-mode success path. The refusal helper and overwrite decisions are unchanged.

The dependency route names the site's own package.json and setting the release value. The scripts route names renaming the script and setting the release value. Ownership and the actual key appear in both.

## Verification evidence

Read the saved logs with `akrogon log`. Existing current evidence is sufficient, so no tests or full checks were rerun. Paths below are relative to this leaf's `implementation/` folder.

| Criterion | Evidence read | Result |
|---|---|---|
| C1: markerless dependency refusals | `check markerless-owned-name: 0 check-markerless-owned-name-1793898616453-181119.log` | Both dependency keys have their own refusal with ownership and dependency routes. Exit 1, tree unchanged, marker absent. |
| C2: newly claimed dependency refusal | `check marker-backed-owned-name: 0 check-marker-backed-owned-name-1793898620170-181536.log` | Shared reason, exit 1 with and without overwrite, original value and marker retained. |
| C3: both scripts cases | `check markerless-script-owned: 0 check-markerless-script-owned-1793898622941-182224.log`; `check conflict-owned-script: 0 check-conflict-owned-script-1793898620506-181863.log`; both new suites above | Ownership and script routes appear. The marker-backed suite also verifies overwrite refusal. |
| C4: unchanged merge outcomes | `check factory-fixtures: 0 check-factory-fixtures-1793898661829-183248.log` | Existing shipped/equal/consumer-only, keep/remove and both-changed/overwrite cases pass. |
| C5: existing fixtures | Same factory-fixtures log | All 54 fixture files passed, including both new files. |
| Configured checks | `check cheap: 0 check-cheap-1793898683491-202543.log` | Verify receipt `8adac9bd-247b-4284-9309-62dd67e2712e` records reviewed head, setup 0, cheap exit 0 and completed end time. |

The suite glob includes every `*.fixtures.ts` without filtering. The fixtures spawn the actual updater. The markerless entry changes only fixture genesis and calls the same exported updater. No unit under test is mocked.

Read planning red logs for markerless dependencies (`check-markerless-owned-name-1793898499649-176069.log`), marker-backed dependencies (`check-marker-backed-owned-name-1793898502701-176365.log`), markerless scripts (`check-markerless-script-owned-1793898507656-177063.log`) and marker-backed scripts (`check-conflict-owned-script-1793898504820-176633.log`). Each fails on the former refusal reason, establishing that the assertions catch the requested missing behavior.

The corrected markerless fixture and product commits were both committed at 17:10:28 UTC. The focused markerless green run at 17:10:16 preceded that commit, so it is not used alone to establish freshness. The complete suite ran at 17:10:32–17:11:01 after both commits and explicitly passed both corrected cases. No test, helper, fixture or product edit follows it in the reviewed diff. This supplies current proof for the corrected case. No proof command was replaced, skipped or disabled.

No grants, covered operations, paid launches or live proofs are required or recorded. Local proof runs and their outcomes match the report and timing records.

## Test-Change trailer audit

All five test paths match `src/test-files.ts` in the installed akrogon repository because they contain a `test` path segment. The complete trailer list in base..HEAD is:

| Commit | Exact trailer path | Cited source and judgment |
|---|---|---|
| `ece03a1f981bcaeb5f7094c17018fbc4bcba090f` | `.claude/skills/admin-factory-update/test/root-package-owned-name-markerless.fixtures.ts` | Trailer requests per-key ownership and routes. New file, covered by brief C1/C3. Accepted. |
| Same | `.claude/skills/admin-factory-update/test/root-package-owned-name-marker-backed.fixtures.ts` | Trailer requests shared dependency/script reasons and overwrite refusal. New file, covered by brief C2/C3/C4. Accepted. |
| Same | `.claude/skills/admin-factory-update/test/root-package-conflict.fixtures.ts` | Trailer adds ownership and script routes to the existing newly claimed refusal. Brief C3 requires this result. Original assertions remain. Accepted. |
| Same | `.claude/skills/admin-factory-update/test/root-markerless.fixtures.ts` | Trailer adds ownership and script routes to the existing never-shipped scripts.build refusal. Brief C3 requires this result. Original assertions remain. Accepted. |
| Same | `.claude/skills/admin-factory-update/test/fixture-harness.ts` | Trailer adds shared reason fragments for these new assertions. Brief C1–C3 and design 1a supply the source. Existing helpers are unchanged. Accepted. |
| `bf56fa2aba2c56c825fc43565461ba910834559f` | `.claude/skills/admin-factory-update/test/root-package-owned-name-markerless.fixtures.ts` | Trailer explicitly cites brief C3. Original scripts.lint was consumer-only and correctly kept, contradicting the intended owned-name refusal scenario. Corrected scripts.build is release-declared and never shipped at the consumer value. The report explains the correction and the later full suite proves it. Accepted. |

## Review traces

Kept inspection evidence, read back with `akrogon log`:

- `check review-b-inspect: 0 implementation/check-review-b-inspect-1793898731596-225834.log` — clean worktree, complete diff, commit messages and trailers, reference index.
- `check review-b-contracts: 0 implementation/check-review-b-contracts-1793898741671-226060.log` — live docs, planner, runner, suite discovery and test-path rule.
- `check review-b-evidence-index: 0 implementation/check-review-b-evidence-index-1793898756909-226561.log` — refusal control flow, unchanged runner inputs and test correction metadata.
- `check review-b-runner-and-receipt: 0 implementation/check-review-b-runner-and-receipt-1793898770225-227391.log` — actual runner boundary and complete correction diff.
- `check review-b-receipt: 0 implementation/check-review-b-receipt-1793898779514-227898.log` — recorded proof outcomes and unchanged reviewed head.
- `check review-b-final-evidence: 0 implementation/check-review-b-final-evidence-1793898786540-228442.log` — exact-head completed green receipt, commit timestamps and clean whitespace check.

No code changes or commits were made during review. No reusable Nits remain to record as lessons.
