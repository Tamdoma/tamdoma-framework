# Review B: anchor-peer-charge

Date: 2026-11-18. Phase: check.review. Verdict: **fix**.

Base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Reviewed head: `74100030397016249d5cb937e8e6c0f1c4bf9e5e`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/anchor-peer-charge`.

## F1: Criterion 1's one-branded-deficit case is not proven

Fix. Location: `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts:2371-2389` and the C1 proof claims in `plan.md` / `implementation/report.md`.

Criterion 1 explicitly requires drawn peers and one affected rank site with a branded deficit of **1**. The committed test instead rounds six sites to desired `{branded:4, partial_match:1, naked:1}`, supplies `usedSoFar.branded = 2`, and therefore exercises a branded deficit of **2**. Its five peers collectively supply only two anchors. This violates the real producer contract: `allocateSiteLinks` writes one anchor in each site's `anchor_summary` (`scripts/link-allocator.ts:377`), `peerState` loads every peer's recorded plan, and `runPlan` sums those summaries into `usedByPeers` before calling the allocator. Five drawn peers supply five anchors.

Consequence today: the report claims C1 is complete, but no committed test exercises the specified one-free-branded update case. A failure confined to that boundary would pass this fixture. This blocks on the named done-criterion, rather than on a hypothetical product defect. The existing fresh-plan test has no peers, the exhausted-branded case has no remaining branded token, and the spent-peer cases affect homes, so none covers C1's missing scenario.

Trace: `check t1-red-reverified: 1 implementation/check-t1-red-reverified-1794959480899-2372608.log` records `needed.branded:2`, matching the current fixture. `check anchor-criteria-head: 0 implementation/check-anchor-criteria-head-1794959754322-2487598.log` passes that same case. The earlier `anchor-criteria-red` capture with `needed.branded:1` predates the fixture correction and cannot prove the current test.

Required repair: correct the fixture to represent fully drawn peers whose summaries leave exactly one branded token for the affected rank site. Show the corrected test red against the pre-fix allocator and green against the fixed allocator, then update the C1 proof record. Existing runner and helpers suffice. This requires correction of test input/expectation and criterion proof, so B's repair split hands it to A rather than changing the locked outcome or inventing proof machinery.

## Scope and contract review

Read the brief, design, plan, implementation report, skill references, reference index, skills area, `anchor-allocation.md`, and the unchanged owning `SKILL.md` description before tracing the diff. Reviewed both commits and all three changed files. No `AREA.md` or lesson file changes are present.

The product change matches D1-D4: `usedSoFar` is the sole peer charge, the network-home clause stays, rank/footer exhaustion still halts with recovery text, and the allocation document describes the new rule. Fresh allocations have zero peer capacity, so deleting the second subtraction preserves their arithmetic. The rewritten spent-peer test checks desired counts and valid home placements. The documented drift limitation follows the unchanged snapshot page-entry comparison and the referenced drift-lock history. No additional product or documentation defect found.

## Test-Change trailers

Target for this review: the recorded base above. One trailer occurs in `<target>..HEAD`, on `b847331801f4391f041c95850a03fd2822103270`:

> Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts — brief criteria 1-4 and the design's PLAN_DRIFT question: added '#631 shape', 'peers holding every desired branded', 'partial_match deficit peer-home/no-home', 'spent peers leave the deficit' (rewrite of 'anchor fallback beyond the deficit cycles placeable types', which pinned the double charge), and 'recorded anchor differs' PLAN_DRIFT case; no other expectation changed

The path matches the installed `src/test-files.ts` rule through its `test` segment and `.test.ts` basename. The brief and design authorize replacing the old double-charge expectation with corrected counts and valid placement. The diff changes no other existing expectation. The trailer's source is valid, while F1 identifies a gap in the added C1 fixture.

## Verification evidence

Read the cited logs using `akrogon log` and matched their outcomes to the leaf's `issues/timings.jsonl` rows. All paths below are relative to this leaf.

| Evidence | Result |
| --- | --- |
| `check anchor-criteria-head: 0 implementation/check-anchor-criteria-head-1794959754322-2487598.log` | 7 pass, 106 filtered, 0 fail. Covers the selected criterion cases and drift case, subject to F1. |
| `check skill-suite-head: 0 implementation/check-skill-suite-head-1794959852892-2488281.log` | Planned whole skill suite: 290 pass, 0 fail, 13 files. |
| `check cheap: 0 implementation/check-cheap-1794959876506-2512711.log` | Configured cheap check completed, including skills typecheck. |
| `check anchor-criteria-red: 1 implementation/check-anchor-criteria-red-1794959378458-2291091.log` | Initial criterion reds for double charge and missing recovery text. C1's fixture later changed. |
| `check t1-red-reverified: 1 implementation/check-t1-red-reverified-1794959480899-2372608.log` | Current C1 fixture red before the product fix, with deficit 2. |
| `check partial-home-clause-break: 1 implementation/check-partial-home-clause-break-1794959432873-2346287.log` | Removing the kept clause makes the peer-home case halt. |
| `check plan-drift-q1-base: 0 implementation/check-plan-drift-q1-base-1794959415818-2339479.log` | Recorded-anchor divergence halts on the unchanged drift behavior. |
| `check plan-drift-q1-break: 1 implementation/check-plan-drift-q1-break-1794959420944-2342621.log` | Skipping the link-plan drift comparison lets the replan finish and fails the test. |

The configured verification receipt in `issues/verify-runs.jsonl`, run `95f4cd77-99b9-4fd3-9723-47198b2c6fd9`, records head `74100030397016249d5cb937e8e6c0f1c4bf9e5e`, setup 0 and cheap 0. The implementation criterion and suite runs postdate both commits. The diff skips or disables no planned test or runner configuration. No proof-command correction is claimed. The initial malformed filter run is discarded, and the later complete runs establish execution.

No checks were rerun: the committed head has current green evidence, and F1 is established by the fixture, producer contract, and saved red output. No known-red judgment is needed. `git diff --check <base>...HEAD` is clean, and the worktree was clean. No code was edited and no commit was made in review.

## Grants, counts, and operator actions

`readiness.yaml` has no grants or retained resources. The log/timing inventory records local fixture tests and configured setup/cheap verification, with no unexplained paid or live operation. No covered operation was launched in review, so no grant count line applies. No operator action or reusable Nit remains.

## 2026-11-18 check.repair

Read both initial reviews against unchanged head `74100030397016249d5cb937e8e6c0f1c4bf9e5e`. A recorded no Fixes. B's F1 is the only Fix and concerns a missing criterion case, not a proven product defect. The existing Bun runner and allocator test suffice, so no machinery or operator access is missing.

### Handed to A

- F1 / criterion 1: use the existing `bun test --isolate --timeout=30000 -t '#631 shape' ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` runner to correct or add the missing fully drawn-peer fixture with exactly one remaining branded token and one affected rank site. Record red before the allocator fix and green after, then correct the C1 proof claims. Exception: check.repair assigns a criterion proof missing only a case runnable with existing tools to A.

No Fix is repairable by B under this split. No product, test, plan or design file changed. No commits or proof runs were made. Existing green evidence remains applicable to unchanged inputs, with C1 still open as F1. No operator action or live/paid operation is involved. Destination: `check.fix` for A's proof repair.

## 2026-11-18 check.review after check.fix

Verdict: **ready**. F1 is resolved. No new Fix or reusable Nit.

Prior reviewed base/head: `f6d78babaae90643224328b13a5a95ee9bab769d` / `74100030397016249d5cb937e8e6c0f1c4bf9e5e`. Handed-off base/head: the same base / `3f5aac995d3e688a8ca265435717bb6f222ad3c8`. Reviewed only the repair, including the revert/reapply pairs. Independently computed `git range-diff` over those ranges, kept and read back as `check B-repair-range: 0 implementation/check-B-repair-range-1794960386158-2866286.log`: both original commits are unchanged, and six repair commits were added. No main commits or conflict resolutions entered this repair.

The net repair changes only C1's fixture summary and comment. Desired branded is 4, recorded branded is 3, and the total recorded draw is 5 for five peers. One affected rank site receives the remaining branded token. The pre-fix allocator at `f2b3286a1` has the same blob as the original base, its test blob equals the handed-off head's test blob, and the final allocator blob equals the prior reviewed head's allocator blob. Thus the red and green compare the corrected case against the actual old and fixed allocator, with no surviving product change from the temporary reverts. The updated plan and report record the corrected counts and evidence. No documented behavior changed in the repair, and no AREA or lesson file changed.

### Repair Test-Change trailers

Both trailers name `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`, matched by the installed path rule, and cite F1 / brief criterion 1:

- `13520255e6`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts — review-B F1 / brief criterion 1: the fixture supplied used.branded 2 against desired branded 4 (deficit 2) and peers drawing 2 of 5 anchors, violating the producer contract one anchor per site; corrected to used {branded:4, partial_match:1} so the branded deficit is 1`
- `f2b3286a16`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts — review-B F1 / brief criterion 1 follow-up: desired on 6 sites is {4,1,1}, so used.branded 4 closed the deficit; corrected to {branded:3, partial_match:2} for deficit 1, shown red on the pre-fix allocator`

The first correction's arithmetic was wrong and the follow-up explicitly corrects it. The final fixture satisfies the cited criterion. No other test expectation was changed, and no runner or test was skipped or disabled.

### Current proof evidence

Read the cited logs through `akrogon log` and checked the corresponding timing rows:

| Evidence | Result |
| --- | --- |
| `check t1-red-deficit1-v2: 1 implementation/check-t1-red-deficit1-v2-1794960171216-2774880.log` | Corrected case fails on the pre-fix allocator with `needed.branded:1` and `rank sites need branded`. |
| `check anchor-criteria-checkfix: 0 implementation/check-anchor-criteria-checkfix-1794960181045-2777978.log` | On committed repair head: 7 pass, 106 filtered, 0 fail, including corrected C1. |
| `check skill-suite-checkfix: 0 implementation/check-skill-suite-checkfix-1794960298493-2778736.log` | Planned whole skill suite on repair head: 290 pass, 0 fail, 13 files. |
| `check cheap: 0 implementation/check-cheap-1794960322548-2827507.log` | Configured check completed on repair head. Receipt `7ea7140f-93d2-436d-9bfb-9defb8569612` in `issues/verify-runs.jsonl` records head `3f5aac995d3e688a8ca265435717bb6f222ad3c8`, setup 0 and cheap 0. |

The current criterion and suite runs postdate the latest test commit and the final product restoration. Earlier failed intermediate fixtures and the earlier `t1-green-fixed` run are not needed as final proof. No proof command was replaced. No missing current run or known-red judgment remains. Existing unaffected criterion evidence remains valid, with the full current suite also green.

No test rerun was necessary during re-check. The worktree and repair diff whitespace check are clean. Review edited only this artifact and made no commit. No paid or live activity, grant count, operator action, or retained fixture applies. All Fixes are closed.
