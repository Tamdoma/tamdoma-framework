# Intake: verify-gate

## Scope
A fast blocking gate protects named outcomes, area suites run when their area changes, every run reports all failures, and main gets full coverage after merge. Includes the satellite size-cap product defect as its own leaf. One standalone issue, completion owner for #115.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#115
- Operator: 2026-10-01 chart-issues note and split answer "1a, 2a"

## Source: Tamdoma/tamdoma-framework#115
# framework:verify drifted red in 9 places unnoticed: revamp framework testing into a lean, outcome-based gate

Source: Tamdoma/tamdoma-framework#115
URL: https://github.com/Tamdoma/tamdoma-framework/issues/115

Unverified intake.

## Observation
On 2026-10-01, leaf `emdash-conversion` sat failed at `check.fix` for hours. Its done-criterion C1 requires `bun run framework:verify` to exit 0, and `framework:verify` was red on `main` (c5ff8786e) for reasons the leaf did not cause. Running each of the `framework:verify:core` steps separately found 9 red areas on main:

| # | Step | Cause | Real product defect? |
|---|---|---|---|
| 1 | `lint` | 15 files with biome errors (forEach, return in finally, `??=`, unreachable return) | No, style drift |
| 2 | `skills:typecheck` | `CfRestClient` test fakes missing `listDeployments` and `listWorkerDomains` | No, stale fakes |
| 3 | `validators:verify-secret-env-index` | emdash env names in `deploy-accounts.example.yaml` and `EMDASH_TOKEN` not declared to the verifier | No, bookkeeping |
| 4 | `test:cf-workers-deploy` | fixture tsconfig loaded the repo's `@types` (broken `@types/markdown-it` from satellite-build). A gate-wiring test timed out at 300 s under load (see #113) | No, fixture leak and environment |
| 5 | `test:satellite-vocabulary-enums` | two new schema enums (ledger `mode`, dossier `kind`) not registered in the checker table | No, bookkeeping |
| 6 | `test:render-satellite` | `CONTACT_PAIRS_EXHAUSTED`: site-nav e2e builds a 7-site network, contact-page capped plans at 6 pairs, and the config schema has no site cap | Yes, schema accepts a network the planner rejects |
| 7 | `test:renderer-colour` | exit 1 with no message (`markdown-it` missing from node_modules in some checkouts) | Under investigation |
| 8 | `test:audit-satellite-network` | 4 separate failures, only the first visible: QA fixture wording gives sentence-length variance 0, inventory JSON re-added entries on rebase, capture file names changed by site-nav, fixture page lacks the site menu | No, stale fixtures |
| 9 | `test:satellite-update-discard` | `network-photo-gate` inserted into the blueprint shifted phase indices, and the fixture hard-codes indices 11, 8 and 12 | No, hard-coded fixture indices |

At most 1 or 2 of the 9 were real product defects. The rest were tests that broke on intended changes made by other leaves.

Fixes for all 9 are in progress outside this issue. This issue is about why it happened and how the framework should test instead.

## Systemic causes
1. **No merge gate.** `issues/config.yaml` `checks` (unchanged since 2026-09-12) runs only `hooks:parity`, `contracts:verify` and `hooks:selftest`. 69 of the 72 `framework:verify:core` steps never block a merge, so main drifted red silently.
2. **Red became normal.** 115 closed-issue files mention "pre-existing" failures next to `framework:verify`. Leaves waive red steps and move on.
3. **One `&&` chain of 72 steps.** The first red step hides every later one. Each fix round revealed one more failure (`emdash-conversion` needed several rounds to see all 9). `test:audit-satellite-network` has the same shape inside: 4 failures, 1 visible.
4. **Parallel leaves break each other.** contact-page plus site-nav, and network-photo-gate plus update-discard, each passed alone and failed together. Nothing tests the merged result.
5. **Tests pinned to incidental details.** Hard-coded phase indices, exact capture file names, fixture prose, frozen renderer goldens (11) and hand-kept enum inventories. 19 satellite commits in September only re-record, refreeze or regenerate fixtures. Agents learn to re-record instead of judging.
6. **Size without signal.** Satellite is 16 steps but owns 67 of the 101 `*.test.ts` files and about 92k lines across 713 test and fixture files. A full run takes many minutes (`hooks:verify:core` alone is 91 s, `test:cf-workers-deploy` 183 s alone and 476 s under load). Leaves that touch one area pay for every area.

## Expected behavior
A lean test system that catches the biggest problems and nothing for its own sake:

1. **Every test protects a named outcome.** It fails only when a required behavior, security boundary, money or spend gate, or data guarantee breaks. Tests of wording, prose style, file-name spelling, array indices or bookkeeping tables are deleted or made advisory. This matches akrogon's realistic-review-bar (2026-09-30).
2. **One fast blocking gate on every merge.** Hooks, contracts, typecheck, lint and secret-env index, measured in seconds to low minutes.
3. **Area suites block only when their area changes.** Satellite, deploy, website and analytics suites run when the diff touches their paths or the shared libs, schemas or vocabularies they depend on.
4. **No first-failure masking.** The runner executes every step and reports all failures in one summary, both in the chain and inside suites that halt early.
5. **Main is checked after merge.** A nightly or post-merge run of the full set on main, reporting all failures, so drift shows within a day and is never inherited by an unrelated leaf.
6. **Fixtures survive intended changes.** Fixtures derive indices, names and phases from the source of truth (blueprint, schemas) rather than hard-coding them.
7. **Leaf criteria stay narrow.** A leaf's done-criteria name the gate and the area suites it touches, never "the whole framework is green".

## Charting requirement
Before planning the revamp, the chart must research current testing methodology and record the choices with sources. Examples: test selection by changed paths, test impact analysis, run-all-and-report runners, contract tests vs snapshot tests, property-based tests for schema and planner limits, and post-merge main checks. The plan should start with an audit of the existing 72 steps and 101 test files, keeping, merging, moving to advisory or deleting each with a one-line reason.

## Location
- `package.json` (`framework:verify`, `framework:verify:core`)
- `issues/config.yaml` (`checks`)
- `.claude/workspaces/seo/satellite-network/` and the `*satellite*` skill tests
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`

## Related
- #113 (deploy-core gate-wiring 300 s timeouts under load)
- akrogon issues on oversized leaves (#45) and handing off with C1 red attributed to base (#47)

## Urgency
High. Every leaf whose criteria include `framework:verify` can stall on failures it did not cause. `emdash-conversion` and its 6 dependent leaves were blocked overnight. Workaround: fix main's red steps by hand, as was done on 2026-10-01.

## Source: operator 2026-10-01
Let's chart everything that we need to chart. Use slot B conusltant (exists).

Split answer: "1a, 2a" (six charts, one per seed, the satellite size defect as a leaf under #115, browser-core-path first).

## Agent findings
- (A,B) `framework:verify:core` is a 72-step `&&` chain (`package.json:94`). `issues/config.yaml` checks: parity, contracts, test, test_changed (no path selection), selftest. No merge_checks (e9b0104bd parked framework:verify until this issue). 283 tracked `*.test.ts`, not 101. (A) No CI runs tests (`.github/workflows/release-branch.yml` only publishes).
- (A) All 9 red areas have fix commits on main (c5ff8786e, 653e3c604). (B) In this checkout lint stops on nested worktree Biome config, and typecheck and renderer-colour fail on missing markdown-it, so a dependency-clean baseline comes before classifying failures.
- (A,B) Satellite size defect still open: package sizes 5, 10, 15 (`.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:67`) against 6 contact pairs (`lib/satellite-vocabulary.ts:36,66`, planner halt `arch-plan-satellite-network/scripts/network-plan.ts:703-705`). No-replacement allocation is locked (`issues/closed/publisher-identity-contact/contact-page/design.md:8`). The red-step fix shrank the test instead.
- Locks (A,B): Biome whole-repo, "Foreclosed: changed-files-only gating" (`issues/closed/legacy-scripts-retirement/root-linter/design.md:9`). (A) akrogon test bar 1a/2a/3a (akrogon `issues/chart/realistic-fix-bar/forks/test-bar.md:39-43`), failed checks and named criteria always block (`forks/fix-bar.md:32`). 4 open emdash briefs name framework:verify. (B) config.yaml changes are an operator step on main, not a leaf.
- Seed requirement (A,B): research testing methodology with sources before planning.

Territory map: chart/browser-core-path/slots/map-A.md, map-B.md, map-merged.md, map-rebuttal-B.md (all six seeds).
