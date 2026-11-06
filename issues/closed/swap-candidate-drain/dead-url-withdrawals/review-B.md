# Review B: dead-url-withdrawals

Date: 2026-11-05
Base: `5f400c0e5fd073fc3c6d6df19f184eb585939779`
Reviewed head: `ab78be53ad70004dbb9661ed01df378f51965191`
Verdict: **fix**

## F1 — Fix: sole withdrawn candidates survive successful no-idea opener runs

Locations: `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:127-150` and `scripts/rebalance-dilutors.ts:136-160` under the same skill.

Both taint predicates require a surviving non-withdrawn candidate. When the entire pending list is withdrawn and this run plans no new idea, both return success before `recordSwapIdeas`. The persisted list still offers the dead URL and `isValidChoiceFile` still accepts the old choice. This violates brief criterion 4 and design correction 3a, which require the rewrite even when no new idea opens, followed by replanning or the caller's existing exhaustion halt after persisting the empty list. The runbook's “Every run” rewrite promise is false on this path.

Source and trace: the real predeploy main first creates an OLD_URL repair with `[NEW_A]` from ordinary citing bodies and valid fit rows. Predeploy then withdraws NEW_A, which no body yet cites. Its exit is 0 and the pending list remains `[NEW_A]`. A subsequent real rebalance main with no over-cap targets also exits 0 and leaves `[NEW_A]`. The old choice, judged against the unchanged source body, remains valid. This is the exact no-new-idea scenario named by criterion 4, not an additional acceptance requirement.

Evidence: `check review-B-dc1-dc4: 1 implementation/check-review-B-dc1-dc4-1793870996091-2178077.log`, read back with `akrogon log`. The captured state is `afterPredeploy=[NEW_A], afterRebalance=[NEW_A], choiceValid=true`. Its DC4 assertion fails expecting `[]`. The scenario source is preserved in `check review-B-final-trace: 0 implementation/check-review-B-final-trace-1793871019176-2180984.log`.

Correct the taint condition in both callers. The newly added rebalance test at `test/rebalance-dilutors.test.ts:1269-1270` currently requires the contradictory predeploy success before testing the later rebalance drain. That expectation needs correction under criterion 4, with current proof for both callers when no new ideas exist. The implementation report's interpretation 1 and corresponding known limitation cannot override the locked criterion or design.

## F2 — Fix: a recorded withdrawal becomes unbound after fit refresh

Location: `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:118-120`.

The new bound check accepts only the current raw eligibility union or current citing bodies. It does not recognize the existing withdrawal record. Once the dead URL has been replaced in bodies and a refreshed fit no longer includes it, rerunning predeploy for that already withdrawn URL halts `PREDEPLOY_URL_NOT_BOUND`. Brief criterion 1 explicitly requires that an already withdrawn URL is not refused as unbound. The runbook also promises rerun acceptance and prescribes fit refresh followed by rerunning the swap.

Source and trace: run the real predeploy main on the normal three-site fixture for OLD_URL, replace its body links with the selected healthy candidates, regenerate a correctly bound eligibility fixture without OLD_URL, then rerun the same main for OLD_URL. The ledger still holds its one original withdrawal, but the rerun exits 1 with `HALT: PREDEPLOY_URL_NOT_BOUND: https://old.example/res`. The fit fixture uses the existing `writeEligibility` helper and current config/pages/citations hashes, so this is not a stale-fit refusal.

Evidence: the DC1 case in `check review-B-dc1-dc4: 1 implementation/check-review-B-dc1-dc4-1793870996091-2178077.log` fails the no-NOT_BOUND assertion. The source is preserved in `check review-B-final-trace: 0 implementation/check-review-B-final-trace-1793871019176-2180984.log`.

Preserve the existing withdrawal's authority for rerun acceptance, without using the record just added in the same invocation as proof that a previously unbound input was already withdrawn. Add the missing fit-refresh rerun observation to the existing criterion proof.

## Verification and scope

- Read brief, design, plan and implementation report, the installed check-issue skill, ponytail reference and standing design. Reviewed the entire initial diff. No peer review was read or requested. No code or test files were changed and no commits were created.
- Recorded configured check: verify run `822af957-e08a-48d7-b90f-083ff93bd552` is whole-green on the reviewed head, setup 0 and cheap 0, confirmed in `issues/verify-runs.jsonl`. Read `implementation/check-cheap-1793870826430-2137686.log` with `akrogon log`. `framework:verify:cheap` includes skills:scan, so the planned doc-shape gate ran. No runner or config changes skip planned checks.
- Read the current-head proof logs with `akrogon log`: `check final-targeted: 0 implementation/check-final-targeted-1793870783045-2122646.log` has 54 pass / 0 fail across the three planned files, and `check final-satellite: 0 implementation/check-final-satellite-1793870806331-2123700.log` has 675 pass / 0 fail through `bun run test:satellite-content`. These runs follow the latest test/helper changes. Read the recorded base-red predeploy and rebalance logs. Existing green evidence remains valid for the cases it actually exercises, but does not cover F1 or F2.
- New targeted proof: `akrogon run-check --name review-B-dc1-dc4 -- bun test --isolate <TMPDIR>/review-B-epslkz2u.test.ts`, 0 pass / 2 fail on the reviewed head. It reuses the existing fixture setup and real mains, with temporary imports resolved to this worktree. `check review-B-setup: 0 implementation/check-review-B-setup-1793870966292-2176146.log` ran the configured locked install first. Temporary proof source and fixture directories were removed after capture. Both failures directly exercise named done outcomes and changed code, so no unrelated-red retry or known-red procedure applies.
- Eligibility subtraction reaches grouping and selection in both callers. The frozen file and dilutors.json have no writer added. Rebalance does not append withdrawals, preserving healthy over-cap reuse. Schema accepts the optional field for both existing ledger versions. Existing exact candidate-list comparison is sufficient for choice invalidation when the drain actually persists.
- Opened the affected runbook, README and liveness procedure, and followed the reference index to the skill area entry. The runbook's rewrite and rerun claims are assessed in F1/F2. No AREA.md is changed or deleted, so no changed-area path listing is required. No lesson lines are changed. No additional Nits are held.
- `readiness.yaml` has empty grants and retained lists. This review launched no paid or live operation and created no external fixtures. Product worktree remains clean at the reviewed head.

## Test-Change trailer audit

Target range: `5f400c0e5fd073fc3c6d6df19f184eb585939779..ab78be53ad70004dbb9661ed01df378f51965191`. The installed `src/test-files.ts` rule matches all three changed existing test files. Commit `09e0c918989e90ff33ce2d5775006a9f10ea4db9` supplies:

```text
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts adds withdrawal/grouping/taint cases and rewrites the two exhausted-halt byte-identical assertions to before+withdrawal-entry, the leaf's new ledger contract; no existing expectation removed
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts adds in-place drain and unreplaned-halt cases; no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/update-units.test.ts adds a drained-list rejection assertion inside the existing mismatch case; no existing expectation changed
```

The predeploy assertion changes are justified by brief criterion 1 and design correction 1a, explicitly changing exhausted runs to persist the withdrawal. Rebalance adds cases without altering an existing expectation. Update-units adds the existing list-mismatch behavior relied on by criterion 4. No other commit changes a matched test file. Trailer coverage and sources are acceptable. F1 identifies an incorrect new expectation, independent of trailer compliance.

## Operator actions

None.

## 2026-11-05 check.repair — slot B

Starting head: `ab78be53ad70004dbb9661ed01df378f51965191`.
Handed-off head: `eb56bc4facf69baecf462df74d3735aa704dc701`.
Read both initial reviews. A reports no Fixes. B's F1 and F2 are the repair scope. No operator action is open.

### F2 repaired

The predeploy main now retains the result of the existing pre-write withdrawal lookup as `alreadyWithdrawn`. The bound check accepts that prior record after replacement and fit refresh. It still uses the raw bound set or current citing pages for a first invocation, rather than treating its newly appended withdrawal as a prior binding. No design or plan decision changes, new helper, or additional ledger read is needed.

- Test commit: `6466145a3af68b0e2eff4e4912d5f11ad1e1dafd`, one reproduction test added to the existing predeploy test file, with a `Test-Change:` trailer citing F2's operator rerun after replacement/fit refresh and brief criterion 1. No existing assertion or fixture was corrected.
- Fix commit: `eb56bc4facf69baecf462df74d3735aa704dc701`, limited to the predeploy main's prior-record binding decision and its explanatory comment.
- Before fix: `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1793871142914-2192343.log`. The planned predeploy command runs 18 tests, with only the new reproduction failing, `PREDEPLOY_URL_NOT_BOUND` instead of exit 0. Product source is the reviewed head, with only the new regression test added.
- After fix: `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1793871157773-2193466.log`, same command and test source, 18 pass / 0 fail. The new case also proves the accepted rerun leaves ledger bytes unchanged.
- Planned proof B did not write: the original 17 predeploy tests remain green, and `check repair-B-planned-rebalance: 0 implementation/check-repair-B-planned-rebalance-1793871165128-2193966.log` runs the unchanged planned rebalance file, 23 pass / 0 fail on the committed repair head.
- Current whole planned suite: `check repair-B-satellite: 0 implementation/check-repair-B-satellite-1793871182212-2194092.log`, `bun run test:satellite-content`, 676 pass / 0 fail across 35 files on the committed repair head. This reruns affected predeploy, cross-opener, grouping, taint and no-op observations, plus the unchanged update-units choice consumer. These passes do not close F1's missing/incorrect observation.

All cited proof logs were read back through `akrogon log`. The configured locked install passed before dependency-using proofs. No paid/live operation or external fixture was launched. Local test fixtures were cleaned by the existing harness. Product worktree is clean, and the repair diff has no whitespace errors. No full configured checks or merge checks were run for this check.fix handoff. No reusable Nit is held by B.

### Handed to A

- F1: repair both callers' full-taint early return and correct the existing `rebalance-dilutors.test.ts` expectation that withdrawing a sole pending candidate exits 0 without draining it. Exception: check-issue assigns any correction of a test expectation to A. Brief criterion 4 and design correction 3a require the immediate drain and post-write exhaustion halt. Use the existing fixture helpers, real predeploy/rebalance mains and `isValidChoiceFile` to prove both no-new-idea paths, with a red-before/green-after reproduction. The initial review logs retain the failing scenario and its source. Refresh the implementation report's partial-taint interpretation/known limitation accordingly. F1 remains open and is not included in either F2 commit.

Next destination: `check.fix`, slot A. F2 is repaired. F1 remains blocking.

## 2026-11-05 check.review — repair re-check, slot B

Prior reviewed base: `5f400c0e5fd073fc3c6d6df19f184eb585939779`.
Prior reviewed head: `ab78be53ad70004dbb9661ed01df378f51965191`.
Repaired head reviewed: `482655ad9575fe6a20184003808b763d82abe605`.
Verdict: **ready**. F1 and F2 are closed. No new Fix or Nit.

Reviewed only `ab78be53ad70004dbb9661ed01df378f51965191..482655ad9575fe6a20184003808b763d82abe605`, covering B's two F2 commits and A's two F1 commits. No branch refresh/rebase or rejected merge is recorded, so range-diff and red-merge evidence rules do not apply. Product worktree is clean. Read the skill and its references, current brief/design/plan/report, the appended plan note and affected runbook behavior.

- F1 closed: both taint predicates now recognize every pending list containing a withdrawn URL, including lists with no survivors. A no-new-idea run reaches `recordSwapIdeas`, which persists the emptied list and returns the existing caller-specific exhaustion error naming the lost URLs. The corrected test observes that predeploy result, then independently seeds a valid recorded withdrawal plus sole-candidate pending idea with no over-cap target to observe the same drain/halt in rebalance. Idea counts remain one. Exact candidate-list matching in the unchanged choice validator invalidates choices against the persisted old list. Removing the survivor clause adds no alternate selection or writer path.
- F2 closed: predeploy retains its prior-withdrawal lookup for rerun acceptance after fit refresh. It does not use the withdrawal just appended in the same invocation as evidence of a prior binding. Its replacement/fit-refresh regression still passes on A's repaired head and proves ledger bytes unchanged on rerun.

### Evidence

Read all cited test/check logs through `akrogon log`:

- `check fix-a-f1-red: 1 implementation/check-fix-a-f1-red-1793871346024-2206247.log`: the corrected criterion-4 expectation fails before the taint fix because predeploy exits 0. This is the reviewed defect, not an unrelated red.
- `check fix-a-f1-green: 0 implementation/check-fix-a-f1-green-1793871375086-2209845.log`: 41 pass / 0 fail through the two planned opener files, with the corrected predeploy and seeded no-target rebalance arms both completed. The test revision precedes this run, and no helper/fixture change follows it.
- `check fix-a-satellite: 0 implementation/check-fix-a-satellite-1793871401780-2210359.log`: 676 pass / 0 fail through `bun run test:satellite-content` on the committed repaired head. Includes the F2 regression and unchanged choice-consumer suite. No planned runner, check, filter, or assertion is disabled.
- Configured receipt `f7c31bfe-4cc7-41ce-bc0d-8877bcac5f2d` in `issues/verify-runs.jsonl`: head `482655ad9575fe6a20184003808b763d82abe605`, setup 0, cheap 0, completed. Its `implementation/check-cheap-1793871419433-2214009.log` is green. No required check is red or blocked.
- `check recheck-B-repair-diff: 0 implementation/check-recheck-B-repair-diff-1793871481281-2228683.log` keeps the repair diff, trailers, head, clean status and receipt lookup. No AREA.md, docs, schema, dependency, or lesson file changes in the repair diff. The unchanged runbook's rewrite and rerun promises now match the repaired paths.

The existing current proof is sufficient, so this re-check reruns no tests. It launches no paid/live operation and creates no external fixture. No reusable Nit is held, and there are no operator actions.

### Repair Test-Change trailer audit

The earlier initial-range audit stands. These additional trailers cover both changed existing test files in the repair range:

```text
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts review-B F2: rerunning predeploy after replacing dead body links and refreshing fit must accept the recorded withdrawal under brief criterion 1
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts corrects the drained-to-empty case: review-B F1 (check-review-B-dc1-dc4 log, predeploy(W) exited 0 leaving [W] choosable) and brief criterion 4 require the empty list to persist and the run to halt; adds the seeded rebalance caller case
```

The F2 addition reproduces the operator rerun described in the finding. The F1 correction is justified by the recorded failing source and locked criterion 4, replacing an expectation that contradicted the immediate drain requirement. The existing rebalance drain/halt outcome remains covered by the separate seeded caller arm rather than being dropped. Both trailers are in their commits' final trailer block. No other repair commit changes a test path.
