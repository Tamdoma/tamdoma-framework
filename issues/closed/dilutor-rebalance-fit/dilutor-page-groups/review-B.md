# Review B: dilutor-page-groups

Date: 2026-11-04. Phase: check.review, initial blind review.

Base: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`.
Reviewed head: `707c1ffdc14a2e93edf19abcd27f5e0d1235acdd`.
Verdict: **fix**.

## Findings

### F1 — Predeploy reopens rejected groups with identical candidates

Location: `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:148–162`.

The locked `ideasFor` callback checks pending coverage, then only assigns a unique ID. It never checks rejected ideas for the same URL, group and candidate list. `rebalance-dilutors.ts` implements that check, but predeploy does not.

Source and consequence: an operator reruns the documented predeploy command after a group's valid null choice has produced `rejected/NO_REPLACEMENT_CHOSEN`. With unchanged bodies and fit, the same rejected offer becomes another pending idea, spending another choice pass instead of halting before writing. This violates brief criterion 5 and plan D3's shared opener rerun contract.

Concrete invocation through the real predeploy `main`, using its existing fixture helpers:

1. `seedThreeSites`, with site-1/page-a and site-2/page-b eligible for `[OLD_URL, NEW_A, NEW_B]` and all home/non-citing pages eligible for `[NEW_A]`.
2. Run `runOpener(repo, OLD_URL)` successfully. Preserve its actual generated ideas and change their outcomes to the null-choice outcome `{status:'rejected', reason:'NO_REPLACEMENT_CHOSEN', detail:'choice chose null'}`.
3. Save ledger bytes, rerun the same opener, and require `REBALANCE_SAME_CANDIDATES` with byte-identical ledger.

Observed: exit `0`, two new ideas with `-2` IDs, candidate lists identical to the rejected ideas, and `ledger_unchanged:false`. The criterion assertion fails. The temporary reproduction copied the existing helper setup into `$TMPDIR`, imported the worktree's real modules, and was removed with its fixture roots after the run. No product or committed test file was edited.

Evidence, read back with `akrogon log`:

`check b-predeploy-rejected-rerun: 1 implementation/check-b-predeploy-rejected-rerun-1793802814681-3536241.log`

Repair: enforce the same-group rejected-list refusal against the locked ledger in predeploy, including legacy rejected membership, and add the red-first regression at the existing opener boundary. Reuse the existing rebalance semantics rather than introducing a second contract.

### F2 — Choice instructions exclude supported legacy and already-swapped sources

Locations: `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md:16–28` and the corresponding stale-choice instruction in `subroutines/targeted/repair-links.md`.

The instructions unconditionally require `judged_sources` to equal `idea.slugs` and describe every supplied source as currently linking `replace_url`. Both claims contradict supported producer outputs:

- An existing legacy pending idea has no `slugs`. `prepare-briefs.ts:543–576` still emits its choice unit with the unchanged idea and site-wide citing `update.sources`. The writer cannot satisfy the new unconditional equality to an absent field. This is a real persisted-ledger migration path, also represented by the existing `AC4.5 dilutor idea yields one dilutor_choice unit carrying source bodies` test.
- A grouped re-judgment can contain an already-swapped member, and the plan explicitly permits a never-linked member. `prepare-briefs.ts:532–542` includes those bodies. Telling the writer to find an old link on every member gives the wrong rule for those real retry inputs. The existing new prepare test supplies exactly an already-swapped page-03.

Consequence today: the subscription writer receives instructions that cannot be followed for supported legacy units and misdescribe the sources it must retain on grouped retries. The writer/checker contract required by brief criteria 4–6 and design 3a is incomplete even though the hand-written choice fixtures pass.

Repair: describe the `slugs`-present membership rule and the `slugs`-absent site-wide source rule separately, retain all supplied grouped members when some already swapped or never linked the URL, and make the stale-choice repair instruction follow that same contract. No live model launch is needed to correct this producer/instruction mismatch.

Trace, read back with `akrogon log`:

`check b-live-contract-trace: 0 implementation/check-b-live-contract-trace-1793802841505-3538988.log`

The four green documentation tests check token presence, including `/group/i`, rather than this contract. Their green result does not establish that these instructions match the producer.

### F3 — Planned deliberate-break evidence is missing

Locations: `plan.md` C2–C5 and Red record, `implementation/report.md` Commands run and results / Known limitations and unverified criteria.

The plan explicitly assigns temporary-edit red demonstrations for linked/cap filtering, carrier reuse, halt group detail, choice-before-SOURCE_MISSING, verify source/membership scoping, never-linked application, and grouped/legacy rerun checks. The report supplies their green suite, but no kept runs for those planned demonstrations. The implementation log inventory and timing records contain only the earlier `demo-pending-skip` demonstration, which exercised the old URL-level skip during planning.

This is material verification evidence, not a request for extra cases. For example, the two new prepare tests' recorded base failures are both `PREP_LEDGER_SCHEMA_INVALID`, before either source scoping or choice ordering executes. Those failures cannot establish that the tests detect a broken ordering or a missing already-swapped source. The plan itself labels these conditions traced rather than demonstrated and assigns the implementation demonstrations to close that gap.

Consequence: the report claims no unverified criteria while planned discrimination evidence for the new branches is absent. This hits the standing-design deliberate-break requirement, plan C2–C5, and the review's material-proof rule.

Repair: use the existing tests and planned temporary edits to record the missing demonstrations through `akrogon run-check`, restore each edit, and record the restored green runs. Add the actual kept log references and accurate remaining limitations to the report. Do not add cases or proof machinery. This is a missing execution/capture with existing tools, for handoff to A under the repair split.

Evidence, read back with `akrogon log`:

- `check plan-groups-prepare: 1 implementation/check-plan-groups-prepare-1793800730165-2833864.log` — both grouped cases stop at ledger schema validation.
- `check b-live-contract-trace: 0 implementation/check-b-live-contract-trace-1793802841505-3538988.log` — leaf timing rows show planning reds, `demo-pending-skip`, and the green criterion sweep.
- `check b-diff-briefs-docs: 0 implementation/check-b-diff-briefs-docs-1793802687428-3512446.log` — complete implementation log inventory.

## Verification and scope audit

Read the brief, design, entire plan and implementation notes, report, ponytail rule, standing design, reference index, affected skill entry point and changed behavior's instruction/runbook pages. Reviewed all 21 changed files and traced opener → ledger → choice/brief → finalize/verify → assembly consumers. No `AREA.md` changed, so no changed-area path listing applies. No lesson file changed. The worktree remains clean and HEAD unchanged. No commits were made.

Existing implementation evidence was read back rather than rerun without cause:

- `check criterion-sweep: 0 implementation/check-criterion-sweep-1793802569481-3486501.log` — 338 passing tests across all nine planned files. The combined invocation retains the planned test files and cases. No skipped, disabled or filtered planned test or changed runner configuration appears in the diff.
- `check cheap: 0 implementation/check-cheap-1793802597045-3488380.log` — configured check completed green through the reported `akrogon verify` on reviewed head. No known-red disposition is needed for this check.
- `check plan-groups-predeploy: 1 implementation/check-plan-groups-predeploy-1793800680211-2824702.log` — criterion 1's base case reaches the real opener and fails `PREDEPLOY_NO_CANDIDATES`; its green counterpart is in the criterion sweep.
- `check b-live-contract-trace: 0 implementation/check-b-live-contract-trace-1793802841505-3538988.log` — `git diff --check` clean, no worktree modifications.

The additional F1 test is red for a criterion the leaf owns. It is not an unrelated base-red check and does not replace any configured check. Read-only investigation commands with exits 1/2 were missing-path searches (`lesson-rule.md` through unresolved skill aliases and a nonexistent `issue.yaml`), not failing product checks. The installed release's actual lesson-rule file was subsequently read. No launched run lacks a completed `check` line.

Readiness has `grants: []`, no env requirements, no retained resources. Review launched no live/paid proof operation and created no external IDs. Implementation's evidence lists only local fixture proofs. Temporary reproduction and fixture roots were deleted on exit.

## Test-Change trailers in base..HEAD

`61dc2f345ac46b74003c35f336edd55deb8a0dea` lists these exact trailers:

```text
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts dilutor-page-groups criteria 1,2,3,5
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts dilutor-page-groups criterion 1
Test-Change: .claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts groupCitingPages and group-keyed selector, criteria 1,2
Test-Change: .claude/skills/write-satellite-content/test/update-units.test.ts group membership and never-linked applied, criterion 5
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts group sources and choice-before-missing order, criteria 4,5
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts carrier drain, scoped repairs, per-group null, criterion 4
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts applied-idea outcome.slugs page scoping, criterion 4
Test-Change: .claude/workspaces/seo/satellite-network/test/ledger-schema.test.ts optional unique slugs on dilutor_refresh, criterion 6
Test-Change: .claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts doc literal pins, criterion 6
```

The new cases map to the cited brief outcomes. Existing selector expectation keys change because D2 changes that lookup contract, with the prior capacity, carrier-reuse and reservation expectations retained. No old regression case is deleted. The docs file is new and did not require an old-file trailer under `src/test-files.ts`.

`5335d00a1cc214bec5822e4703d8345505982211` has:

```text
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts fixture correction: NEW_X on four saved carriers made it over-cap and demanded its own idea; drop it from site-3 so the intended carrier-reuse arm holds
```

Accepted against the actual fixture: the criterion tests carrier reuse at the three-site cap, whereas four saved carriers create another over-cap target. Removing site-3's NEW_X restores the stated scenario rather than weakening an existing regression assertion. The final green sweep includes this corrected fixture. No proof-command correction is recorded or needed for combining the same planned files in one invocation.

## Operator actions and Nits

None. Request `check.repair` with verdict `fix`. No peer review was read or contacted.

## 2026-11-04 check.repair

Read both initial reviews and re-read the brief, design, plan, report and skill references. Repair started at reviewed head `707c1ffdc14a2e93edf19abcd27f5e0d1235acdd` on base `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`. No branch refresh or rebase occurred.

### Repaired findings

- **review-A F1:** restored the non-empty judged-source condition before `resolveDilutorEntry` can report an applied swap. Legacy validation remains unchanged. Reproduction commit `a2e792fc7b`, fix commit `6ccbd1f985`. The new on-disk legacy choice with `judged_sources: []` reports `applied:true` before the fix and `false` after it.
- **review-A F2:** grouped prep rejects `SOURCE_MISSING` when pruning leaves fewer source members than the declared group, instead of emitting an impossible partial choice unit. Reproduction commit `41a64f66f9`, fix commit `c6aa275ce7`. The test follows the existing real prep/prune boundary, with and without a stored choice, then repeats prep to confirm no endless re-emission. A dated implementation note was added to the authoritative plan, citing brief criteria 4–5. No locked design was changed.
- **review-B F1:** extracted rebalance's existing rejected-group predicate into `repeatsRejectedCandidates` and used it from both openers against the locked ledger. Predeploy now refuses an identical rejected offer before writing, including a legacy rejected idea's site-wide source set. Reproduction commit `700884f418`, fix commit `8d47332f62`. The existing rebalance group-keying and different-group cases also pass against the shared predicate.
- **review-B F2:** documented grouped and legacy source membership separately, retained already-swapped and never-linked members, and made `judged_sources` explicitly come from supplied `update.sources`. The stale-choice repair follows that rule, and swap repairs use `outcome.slugs` for page membership. Commit `b7c95ea081`. This also resolves review-A N2. Before: “your `judged_sources` must name exactly `idea.slugs`” unconditionally. After: “When `idea.slugs` is present” plus the explicit legacy rule and all supplied members.

Each behavior Fix has its own red reproduction commit followed by its own product fix commit. Those three reproduction cases are the only tests B added. All three changed old test files carry `Test-Change:` trailers citing their review finding and realistic source. No old assertion or fixture expectation was corrected, removed or weakened.

### Repair evidence

All logs below were read back with `akrogon log`; paths are relative to this leaf. Dependency setup used the configured frozen install under `akrogon-install.lock`. All red runs below reproduced the named leaf defects, so no unrelated-red retry or known-red disposition applies.

| Finding | Red before product fix | Green after product fix |
|---|---|---|
| review-A F1 | `check b-a1-red: 1 implementation/check-b-a1-red-1793803176952-3747549.log` — expected false, received true | `check b-a1-green: 0 implementation/check-b-a1-green-1793803186503-3754446.log` — 14 pass |
| review-A F2 | `check b-a2-red: 1 implementation/check-b-a2-red-1793803220666-3772014.log` — incomplete choice unit emitted | `check b-a2-green: 0 implementation/check-b-a2-green-1793803235553-3779764.log` — 47 pass |
| review-B F1 | `check b-b1-red: 1 implementation/check-b-b1-red-1793803265215-3797772.log` — second opener invocation returns 0 | `check b-b1-green: 0 implementation/check-b-b1-green-1793803300926-3811898.log` — 42 pass across both openers and selector |

`check b-b2-docs: 0 implementation/check-b-b2-docs-1793803341463-3815069.log` preserves the complete before/after instruction diff and the nine passing existing documentation checks. The instruction repair was also inspected against the real prep and verify source producers. These checks establish no claim about model judgment, which the design excludes.

Final repair head: `b7c95ea081`. Every planned proof file was rerun after the last code, test and instruction change:

```text
akrogon run-check --name b-repair-criteria -- bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts ./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts ./.claude/skills/write-satellite-content/test/update-units.test.ts ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/workspaces/seo/satellite-network/test/ledger-schema.test.ts ./.claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts
```

`check b-repair-criteria: 0 implementation/check-b-repair-criteria-1793803364564-3816083.log` — **343 pass, 0 fail**, including A's original planned proofs for grouped choices, both openers, prepare briefs, real finalize→verify carrier accounting and assembly. The original planned tests were not written by B and pass on the repaired head alongside the new reproductions.

`check b-repair-diff-audit: 0 implementation/check-b-repair-diff-audit-1793803361059-3816082.log` — repair diff inspected, `git diff --check` clean, worktree clean, seven repair commits. No full `akrogon verify` or merge check was run: the remaining handoff routes this pass to `check.fix`, which requires no verify receipt.

No paid/live launch, operator-only item, missing proof machinery, outstanding fixture, or incomplete capture was introduced. No retained resource changed. Initial review-A N1 and N3 remain deferred as recorded there and were not expanded into cleanup.

### Handed to A

- **review-B F3:** brief criteria 2–5 lack the plan's deliberate-break captures. This meets the missing execution/capture exception: the existing `bun test` runner, existing fixture helpers and existing planned cases can run them. Record the planned linked/cap/carrier, halt-slugs, choice-ordering, verify scope, never-linked apply, pending-group, rejected-group and legacy-coverage demonstrations and restored green runs through `akrogon run-check`, then update `implementation/report.md`. The rejected-group predicate now lives in `dilutor-opener.ts` as `repeatsRejectedCandidates`. No new case, machinery, live action or changed acceptance rule is required.

All four doable Fixes are repaired. Request `check.fix` for the remaining proof capture.

## 2026-11-04 check.review re-check after check.fix

Prior reviewed base: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`.
Prior reviewed head: `707c1ffdc14a2e93edf19abcd27f5e0d1235acdd`.
Handed-off base: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`.
Reviewed repair head: `b7c95ea08169b28ac635010d57d0235e04cee902`.
Verdict: **fix**, with **F3 partly resolved**. No new product defect found in the repair.

Scope: reviewed only `707c1ffd..b7c95ea081` and A's subsequent proof captures/report. Computed `git range-diff fe9b363b3709a61f738a3fd6aa77186c11edd4a8..707c1ffdc14a2e93edf19abcd27f5e0d1235acdd fe9b363b3709a61f738a3fd6aa77186c11edd4a8..b7c95ea08169b28ac635010d57d0235e04cee902`. All seven original commits are unchanged, followed by the seven already recorded repair commits. No main commits or conflict resolutions entered this review. A's check.fix changed no committed code or tests, and the worktree is clean. No AREA or lesson file changed.

`check b-recheck-diff: 0 implementation/check-b-recheck-diff-1793803681670-4009502.log` preserves the range comparison, repair diff, trailers and clean diff check, read back with `akrogon log`.

### Earlier findings

- **review-A F1 and F2:** confirmed repaired. Non-empty source accounting is restored and prep rejects a missing declared group member rather than issuing a partial choice. The original regression evidence remains recorded above and the final suite includes both reproductions.
- **review-B F1 and F2:** confirmed repaired. Both openers share the locked rejected-group predicate, with grouped/legacy predeploy refusal and rebalance different-group acceptance covered. Choice and repair instructions now match optional `slugs`, already-swapped sources and applied outcome membership.
- **review-B F3:** all recorded demonstrations below have real behavior failures, but the page-repair membership demonstration remains missing for the reason below. This is the existing unresolved finding, not a newly opened scope item.

### F3 remaining gap: source-scope failure masks the page-membership assertion

Plan C4 separately requires a deliberate break of pending page-repair membership at `verify-network.ts:2320`. A's `demo-verify-scope` instead reverts that expression and stale-choice source scoping at line 2334 together. Both failed tests stop on stale-choice `update.sources` assertions: the carrier test at `verify-network.test.ts:5947`, and the membership/source test at line 6000. The page-repair `update.ideas` assertion is later, at line 6009, and neither failure reaches it.

Evidence, read back with `akrogon log`:

`check demo-verify-scope: 1 implementation/check-demo-verify-scope-1793803562174-3867847.log` — actual failures are `[]` versus `['page-03']`, and `['page-01','page-02']` versus `['page-01']`, both source lists.

`check b-recheck-membership-trace: 0 implementation/check-b-recheck-membership-trace-1793803777506-4093462.log` — current producer expressions and test ordering show the source assertion before page membership.

Consequence: the planned negative proof still does not establish that the criterion-4 test detects a page repair containing a sibling group's idea. This repeats F3's original masking problem, where an earlier failure prevented the intended rule from being exercised. The green final suite proves the current outputs, but cannot supply the missing deliberate-break evidence required by plan C4 and standing design.

Required completion with existing tools: temporarily replace **only** line 2320's grouped-membership expression with `swapSources(site, entry.idea.replace_url).includes(bucket.slug)`, keep the line 2334 source expression intact, and run `akrogon run-check --name demo-verify-membership -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`. Preserve the actual red at the page-membership assertion, restore the edit, and record the restored green run and report correction. No new test, machinery, acceptance rule or live action is required. This remains a missing capture for A under the repair split.

### Accepted proof evidence

Read back all ten cited red logs and the restored final results with `akrogon log`:

| Planned condition | Kept evidence |
|---|---|
| C2 linked exclusion | `check demo-linked: 1 implementation/check-demo-linked-1793803522496-3854990.log` |
| C2 capacity filter | `check demo-cap: 1 implementation/check-demo-cap-1793803524969-3855514.log` |
| C2 carrier reuse | `check demo-carrier: 1 implementation/check-demo-carrier-1793803529635-3856986.log` |
| C3 halt slugs | `check demo-halt-slugs: 1 implementation/check-demo-halt-slugs-1793803533808-3858061.log` |
| C5 pending coverage | `check demo-pending-group: 1 implementation/check-demo-pending-group-1793803537866-3859043.log` |
| C5 legacy coverage | `check demo-legacy-coverage: 1 implementation/check-demo-legacy-coverage-1793803546998-3861776.log` |
| C5 rejected-group keying | `check demo-rejected-group: 1 implementation/check-demo-rejected-group-1793803551823-3863883.log` |
| C4 choice ordering | `check demo-choice-order: 1 implementation/check-demo-choice-order-1793803556833-3865462.log` |
| C4 stale-choice sources only | `check demo-verify-scope: 1 implementation/check-demo-verify-scope-1793803562174-3867847.log` |
| C4 never-linked application | `check demo-never-linked: 1 implementation/check-demo-never-linked-1793803572632-3873363.log` |

The pending-group and legacy demonstrations detect an incorrect `REBALANCE_NO_CANDIDATES` halt caused by reconsidering covered pages, rather than writing the duplicates described in the report. Their failures still exercise the required pending-rerun outcome. The earlier green `demo-never-linked` log (`implementation/check-demo-never-linked-1793803566737-3871272.log`) is not credited as a deliberate-break proof. The later red reaches the intended never-linked assertion.

`check criterion-sweep-final: 0 implementation/check-criterion-sweep-final-1793803585998-3877146.log` — **343 pass, 0 fail**, all nine planned files, after restoration on the reviewed head.

`check cheap: 0 implementation/check-cheap-1793803624107-3882173.log` — configured check green through A's reported `akrogon verify` on the reviewed head. No configured red, skipped planned case, runner change, stale test/helper run or proof-command correction found. The temporary demonstration failures are expected, attributed failures and need no unrelated-red handling. No redundant test rerun was needed for this review.

### Repair Test-Change trailers

The three added repair trailers are listed below. Each cites the corresponding initial finding and realistic artifact/action source. They add one reproduction per behavior Fix, retain every old expectation, and match `src/test-files.ts`'s path rule. The original base..707c1ffd trailers remain audited in the initial review above.

```text
Test-Change: .claude/skills/write-satellite-content/test/update-units.test.ts review-A F1: operator/tool-written legacy choice with no judged sources must not record an applied swap
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts review-A F2: a sitemap re-plan can prune a declared group member and leave an unresolvable choice unit
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts review-B F1: rerunning predeploy after a null-choice rejection must refuse identical candidates for the same grouped or legacy source set before writing
```

No new Nits or operator actions. No covered live/paid proof, external resource or incomplete capture appeared. The repair's documented behavior is consistent with the producer code. Request `check.repair` with verdict `fix` solely for F3's remaining page-membership capture, to be handed to A under the existing exception.

## 2026-11-04 check.repair, second pass

Re-read the latest review findings, brief, design, plan, implementation report and skill references. HEAD remains `b7c95ea08169b28ac635010d57d0235e04cee902` on base `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`, with a clean worktree. The only open Fix is review-B F3's isolated page-repair membership capture. All four product/instruction Fixes remain resolved. This pass changes no code, tests, expectations, plan or locked design and creates no commit.

The earlier capture missed this condition because reverting source scoping and membership together stopped the test on the source assertion before it inspected the page's idea list. The prior re-check already audited the other demonstrations and accepted their intended behavior failures. No additional proof gap is opened here.

### Handed to A

- **review-B F3, criterion 4 / plan C4:** missing capture with existing `bun test` and `verify-network.test.ts` helpers. Temporarily revert only the pending page-membership expression at `verify-network.ts:2320` to `swapSources(site, entry.idea.replace_url).includes(bucket.slug)`, keep the stale-choice source expression at line 2334 unchanged, and run `akrogon run-check --name demo-verify-membership -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`. Keep the red showing the sibling idea leaking into the page-repair idea list, restore the one edit, rerun the same test file green, and add both kept logs to `implementation/report.md`. This falls under the skill's missing-case/capture exception and requires no new test, machinery, operator access or live action.

No inputs to the existing 343-test green proof or green configured check changed since the latest review. Those results remain valid, so no redundant tests or full verify were run. No operator action or B-owned product repair remains. Request `check.fix` for the single capture above.

## 2026-11-04 check.review, final proof re-check

Prior and current reviewed head: `b7c95ea08169b28ac635010d57d0235e04cee902`.
Prior and current base: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`.
Verdict: **ready**. All Fixes are resolved.

Re-read the skill, references, brief, design, complete plan, latest implementation report and outstanding handoff. A's latest check.fix added the isolated membership proof and corrected the report's description of the earlier combined run. There is no new commit, rebase, changed test/helper or worktree diff from the last reviewed head. Earlier code review and trailer judgments remain applicable. No documented product behavior changed in this pass.

**F3 resolved:** read both new logs with `akrogon log`:

- `check demo-verify-membership: 1 implementation/check-demo-verify-membership-1793803943803-4167695.log` — the source-list assertions now pass, and the page-repair idea-list assertion reaches the intended failure: extra sibling `idea-g1` alongside `idea-g2` and `idea-g3`.
- `check verify-membership-restored: 0 implementation/check-verify-membership-restored-1793803953734-4176637.log` — **127 pass, 0 fail** after restoring the membership expression.

`check b-review3-proof-audit: 0 implementation/check-b-review3-proof-audit-1793804008203-59477.log`, also read back, confirms both completed timing records, both current grouped expressions restored, and no diff or new trailer since the prior reviewed head. The expected deliberate-break red is not an unrelated failing check.

Review-A F1/F2 and review-B F1/F2 remain resolved as established in the earlier repair review. The accepted 343-test planned suite and configured cheap check remain valid on this same head, with the newer restored verify run proving the only temporarily changed input. No additional rerun is needed to establish the review verdict. No pending operator action, unexplained paid/live launch, incomplete capture, changed AREA pointer or new Nit remains.

Recorded the reusable proof-masking judgment under the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-11-04-deliberate-breaks-masked-by-earlier-assertions.md`, left uncommitted for the operator as the skill requires. It is not a mechanically detectable fixed pattern, so no intake issue was filed. No reusable Nit held by B remains to record.

Request `merge` with verdict `ready`.

## 2026-11-04 merge, red wake

Attempt: `c3ff3f10-22ef-4b6e-bc27-2445f098e346`.
Prior reviewed base/head: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8` / `b7c95ea08169b28ac635010d57d0235e04cee902`.
Command-applied rebase target: `ae04800dd6036f050282feeea358a8a9619c4013`.
Recorded top and tested HEAD: `24a756182902c24a23159dfe202886e1d996dd6f`.

Read the merge skill, brief, design, plan, report and reviews. Confirmed the batch is held by this seat for the supplied attempt and top. No fetch, rebase, product edit, test-expectation correction or commit was performed. The worktree is clean.

`check b-merge-red-index: 0 implementation/check-b-merge-red-index-1793804847527-565530.log`, read back with `akrogon log`, preserves the computed range comparison:

```text
git range-diff fe9b363b3709a61f738a3fd6aa77186c11edd4a8..b7c95ea08169b28ac635010d57d0235e04cee902 ae04800dd6036f050282feeea358a8a9619c4013..24a756182902c24a23159dfe202886e1d996dd6f
```

All 14 leaf commits are patch-equivalent after rebase. No conflict resolution changed their behavior.

### Rejected merge verification

Receipt/run `992a3be4-6982-4c9d-961d-8ce9811229bd`: `akrogon verify --attempt c3ff3f10-22ef-4b6e-bc27-2445f098e346`, configured command exactly `bun run framework:verify`, exit 1. Log: `implementation/check-verify-1793804792661-253332.log`, read with `akrogon log`.

The complete run reports two failing tests:

- `test:meta-content-coverage`, `.claude/skills/test-verify/test/storefront-evidence.test.ts:266`: `scroll-0 evidence is identical with and without card measurement`, failure comparing `b.images` with `a.images`.
- `hooks:selftest`, `.claude/hooks/tests/run-with-root-state-guard.test.ts:518`: `process-group SIGINT prints the stage line and re-raises the signal`, expected `SIGINT`, received `null`.

The satellite-content suite completed **649 pass, 0 fail**, including all page-group cases. The leaf changes neither failing test, their measurement/signal implementations, their fixtures, nor the package runner. The full changed-path list and the two real test flows were inspected in `check b-merge-cause: 0 implementation/check-b-merge-cause-1793804878289-571024.log`, read back with `akrogon log`; no plausible cause in this leaf's diff was found.

The merge rule therefore permits one unchanged-head rerun. Started `akrogon verify --attempt c3ff3f10-22ef-4b6e-bc27-2445f098e346` as run `16bdfc2e-0ce4-4ff1-be03-505748a93b73`; its disposition is recorded below when complete. No narrow rerun substitutes for this required merge verification.

### Merge retry and known-red result

The unchanged-head retry completed red. Exact invocation:

```text
akrogon verify --attempt c3ff3f10-22ef-4b6e-bc27-2445f098e346
```

Run `16bdfc2e-0ce4-4ff1-be03-505748a93b73`, configured command `bun run framework:verify`, exit 1, log `implementation/check-verify-1793805188458-571241.log`, read with `akrogon log`. The storefront image comparison passes on retry, but the same root-state-guard SIGINT case fails again. Its complete hook suite ran: 4955 pass, 1 fail across 327 files. The failure is:

```text
process-group SIGINT prints the stage line and re-raises the signal
Expected: "SIGINT"
Received: null
run-with-root-state-guard.test.ts:518
```

The retry's satellite-content suite is again **649 pass, 0 fail**. Neither a product fix nor a test-expectation change was made at merge.

Then ran the required comparison, on the same rebased HEAD:

```text
akrogon verify --attempt c3ff3f10-22ef-4b6e-bc27-2445f098e346 --known-red
```

Exit 1: `verify known-red 24a756182902c24a23159dfe202886e1d996dd6f: fail`. The runner reused the completed red head run and the existing whole-green merge receipt on the merge-base `ae04800dd6036f050282feeea358a8a9619c4013`; it did not run an additional base suite. Base receipt `f91ba08b-72f8-440f-8e36-77516c5d01be` ran the same `bun run framework:verify` with exit 0. Its kept log, read with `akrogon log`, is:

`/home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/writer-move-duties/implementation/check-verify-1793803900031-3876866.log`

That base log contains the same real SIGINT test passing and all 4956 hook tests passing. The known-red `fail` judgment therefore agrees with the evidence. No base-red issue was filed: there is no completed base failure to file. The image subcase cleared, but the whole command did not get a green retry and cannot be treated as an inconsistent passing check.

### Merge handoff to A

The second red on the same configured command takes the merge skill's `check.fix` ending. The rejected run's base is `ae04800dd6036f050282feeea358a8a9619c4013`, rejected/tested head is `24a756182902c24a23159dfe202886e1d996dd6f`, and both full command/argument strings and failing outputs are recorded above.

A should reproduce the SIGINT failure on that rejected head through `akrogon run-check`, using the narrow file boundary and the project's pinned Bun. The configured hook runner uses `run-with-checkout-guard.ts`, `--timeout=30000 --isolate --parallel=8`; a narrow starting command is:

```text
node_modules/.bin/bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- node_modules/.bin/bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/run-with-root-state-guard.test.ts
```

The installed project runner is Bun 1.4.3, matching the merge log's 1.4.3-canary.1 revision; the ambient tool Bun is different. Diagnose the signal fixture/runner behavior before considering any expectation change. No configured `merge_checks` command should be replayed through run-check, and no whole merge-suite reproduction is needed for A's narrow proof.

No fetch, rebase, commit, push, `merged --check` or completion broadcast was performed by B. The worktree remains clean at the supplied top. Request `check.fix` under attempt `c3ff3f10-22ef-4b6e-bc27-2445f098e346`.

## 2026-11-04 check.review after merge-red narrow replay

Rejected and current head: `24a756182902c24a23159dfe202886e1d996dd6f`.
Rejected and current base: `ae04800dd6036f050282feeea358a8a9619c4013`.
Verdict: **ready for a new merge verification**. This is not a green merge receipt.

Re-read the required contracts, report, references and merge finding. A made no product, fixture, expectation, proof-command or runner change, and no commit. The diff from the rejected head is empty, so the earlier range comparison and trailer review remain applicable. No new `Test-Change:` trailer or AREA listing is needed. No documented behavior changed.

Read both kept narrow runs with `akrogon log`:

- `check sigint-repro: 0 implementation/check-sigint-repro-1793805348609-857321.log` — 39 pass, including the same SIGINT case, on the rejected head with pinned Bun revision `620b50f6a`, isolation and 8-way parallelism.
- `check sigint-repro-2: 0 implementation/check-sigint-repro-2-1793805363824-882664.log` — the same 39 tests pass again on the unchanged head.

The report identifies these as the exact suggested narrow invocation in the preceding merge handoff, under `run-with-checkout-guard`, on rejected base/head `ae04800d` / `24a7561829`:

```text
node_modules/.bin/bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- node_modules/.bin/bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/run-with-root-state-guard.test.ts
```

The report retains the original full command `bun run framework:verify`, both full failures, the rejected base/head and the green narrow results. This follows `implement-issue`'s explicit check.fix rule: “When the narrow reproducing command is green, no repair is needed”. There is no product repair requiring a new red-first reproduction and no proof-command replacement requiring an equivalence correction. The precise cause of the full-versus-narrow difference remains unproven; the report's load/race explanation is an inference.

Configured leaf verification is green on this same committed tree: receipt `c6de6413-6cac-4638-82d3-afe61a4b6e2c`, `bun run framework:verify:cheap`, exit 0, `implementation/check-cheap-1793805456786-964499.log`, read back with `akrogon log`. `check b-signal-review-receipts: 0 implementation/check-b-signal-review-receipts-1793805556759-1053517.log` preserves that receipt, both earlier red merge receipts and the applicable check.fix rule; it was also read back.

The full merge receipts remain red and are not replaced by the narrow passes or the leaf receipt. The next merge attempt must obtain its own passing verification before landing. Prior page-group Fixes remain resolved, and the completed full runs' 649 passing satellite-content cases remain valid evidence for that behavior on this unchanged head. No repeated whole merge run was launched during review.

No new blocking finding, reusable Nit, operator action, paid/live operation or incomplete capture was found. No additional lesson was added to the judgment already recorded. Request `merge` with verdict `ready` so the command can schedule the next full verification.

## 2026-11-04 merge, second attempt red wake

Attempt `5f9dec43-af42-44bf-b135-ba6f027f4ed7`, rejected run `c45d1119-f5a2-4bb6-b1f2-8a6e7fc584f4`. Rebase target remains `ae04800dd6036f050282feeea358a8a9619c4013`; recorded top and tested HEAD remain `24a756182902c24a23159dfe202886e1d996dd6f`. The batch's holder base/head equal this base/top. No new rebase, diff, commit or worktree change exists since the preceding review. Read the merge skill, required contracts, report and current reviews.

The command's full run invoked `akrogon verify --attempt 5f9dec43-af42-44bf-b135-ba6f027f4ed7`, configured command exactly `bun run framework:verify`, exit 1. Its receipt points to `implementation/check-verify-1793807045817-1652741.log`, read with `akrogon log`.

This attempt's only failure differs from the prior attempt:

```text
test:homepage-design
F5: operator redesign supersedes the exhausted review request in a new cycle
this test timed out after 5000ms
repair-regressions.test.ts:77: expected child status 0, received null
```

The test was invoking homepage `design-prep.ts repair-network` from its real fixture; its suite completed 152 pass, 1 fail. The prior SIGINT case and storefront image comparison pass in this run. All 649 satellite-content tests pass again. No changed path or plausible cause in this leaf affects the timed-out design fixture/producer or its runner. The changed-path listing and actual timed-out test were inspected in `check b-merge2-cause: 0 implementation/check-b-merge2-cause-1793807117001-1935109.log`.

Started the one permitted unchanged-head rerun of `akrogon verify --attempt 5f9dec43-af42-44bf-b135-ba6f027f4ed7` as run `7764e155-cce6-43af-9277-4e0f97713b6d`. The display filters only progress lines while `pipefail` preserves the verify exit, and verify retains its complete logs. The result is recorded below when complete. No source or expectation was edited, no fixture was re-recorded, and no push was attempted.

The unchanged-head rerun completed green, exit 0, with configured command `bun run framework:verify` and log `implementation/check-verify-1793807425485-1935364.log`, read back with `akrogon log`. Its receipt records the same HEAD and tree `f456978fd0253a0a4892519d989b65970eb16c24`. The previously timed-out homepage F5 passes, as do the SIGINT and storefront image cases. All 649 satellite-content tests pass. The first red and this green rerun are judged **inconsistent**, as required by merge Shared endings. No known-red run or base-red filing applies to a green rerun.

`check b-merge2-final-context: 0 implementation/check-b-merge2-final-context-1793807534684-2194386.log`, read back, preserves the green receipt, clean worktree, unchanged HEAD, current configuration and the completion owner's brief/design. Proceed to the final merge gates on this tested top.

`akrogon phase dilutor-page-groups merged --slot B --check --attempt 5f9dec43-af42-44bf-b135-ba6f027f4ed7` returned `ok`, exit 0. Gathered every completion-owner brief under epic `dilutor-rebalance-fit`; its only leaf is this one. Evidence: `check b-merge2-completion-owner: 0 implementation/check-b-merge2-completion-owner-1793807556087-2196418.log`, read back. The tested top is ready for the command-owned push.
