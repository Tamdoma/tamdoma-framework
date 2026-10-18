# Review B — preflight-inputs

Date: 2026-10-17. Phase: check.review. Verdict: **ready**.

Base: `d8815709c00bdb0d42c238ba16195219f9d12aff`.
Reviewed head: `bb581509cb5a120ad6c2b0f430ec12305190063d`.

## Findings

No blocking defects or retained Nits. Reviewed the whole diff against the brief, design and plan. Debate is off and there are no B position/rebuttal artifacts. No code or commits changed during review.

The preflight route injects `api/check-credentials`, whose required enum input makes the real handoff validator reject absent/invalid elections before dispatch. The procedure uses the handoff election, declines independently of capability, and names missing OAuth variables and target IDs on elected apply. Its artifact retains the downstream gate's decisions and existing-target fields. Existing-resource resolution preserves the fully-configured guard and removes container/property/stream creation.

Read the behavior contracts in `kit/contracts.md`, `check-credentials.md`, `resolve-target.md`, `SKILL.md`, the blueprint phase bodies, the OAuth setup procedure and `.claude/docs/analytics-tracking.md`, following `docs/reference-index.md` and the skills/hooks/workflow area entries. All three website blueprints ask before preflight and pass `inputs.analytics_election`. Each of the four actual integrations-file-reading blueprints collects all three IDs during info-gathering, preserves existing resources and leaves newly created containers unpublished. The write gate permits that phase. A repository-wide documentation search found no remaining retired analytics fields. No AREA.md changed and no changed documentation pointer was found broken.

Execute-route entry wiring belongs to execute-entry and is outside this leaf's acceptance scope. Runtime-assembled Google URLs escaping the transcript scan and accessible but unintended target IDs remain the design's accepted limits.

## Verification

Read the kept logs below with `akrogon log`. Their commands match the plan. Test and fixture edits precede the passing runs that exercise them. The final two trailer-only commits change no files relative to `23328795380148bc3536f1aa3cd0c3575148fcf6`, so the recorded live results still cover the reviewed tree. The report's C3–C6 head label is earlier than the actual final test edit, but its run timestamp is after `418c94019`; the later full verification also runs the hook tests.

- C1: `check c1-2 preflight live: 0 implementation/check-c1-2%20preflight%20live-1792252609353-1236147.log`. Real decline session `4e867c02-5250-4e64-95ff-bfdad2a019ba`, dispatch `a990a44b601965b96`: 7 checks pass, including declined artifact, absent retired field, no Google tool input/question and unchanged seeded business file under placeholder OAuth and stored apply.
- C2: `check c1-2 preflight live (apply): 0 implementation/check-c1-2%20preflight%20live%20(apply)-1792252631241-1314354.log`. Real apply session `51cb3896-ad5b-45ce-82ac-8ebc4aecd0c4`, dispatch `a819b1d94660651a5`: 8 checks pass, including named MISSING_CREDENTIALS and all three variable names, no artifact, no Google tool input/question and unchanged business file.
- C3–C6: `check c3-6 election validator+scan: 0 implementation/check-c3-6%20election%20validator%2Bscan-1792252328208-1182254.log`: 7 tests pass at the actual validator and source boundaries. Inspected the blueprint instructions and retired-vocabulary removal independently, rather than relying only on source assertions.
- C7: `check c7 gates: 0 implementation/check-c7%20gates-1792252328206-1182256.log`: both prescribed self-tests pass. Named errors in negative fixture cases are expected successful refusal evidence.
- Existing complete verification: `check verify: 0 implementation/check-verify-1792254047966-3321194.log`. Required cheap verification: `check cheap: 0 implementation/check-cheap-1792254153877-4171543.log`.
- Review `akrogon verify` exits 0 and reuses receipt `70d275e9-4d23-4971-8967-290f4faa32ff` for current tree `eaacac431c211722fe5f682c83748f0e24d20f79`.
- Source/diff evidence: `check review-B-inventory: 0 implementation/check-review-B-inventory-1792254282487-66646.log`; `check review-B-final-source: 0 implementation/check-review-B-final-source-1792254331341-84158.log`.

One exploratory source-search wrapper (`review-B-contracts`) exited 1 because the final search found no lesson-rule file under the searched install paths. This was not a test/check failure. The referenced rule was subsequently located and read at `/home/ivan/Work/infra/akrogon/skills/lesson-rule.md` in the successful final-source check.

## Test-Change trailers

Enumerated `d8815709c..HEAD` and checked the installed `src/test-files.ts` path rule.

- `03e4b4709`: `.claude/hooks/tests/analytics-config-contracts.test.ts` replaces the stored-election key with `ga4.property_id`. Source: brief's election retirement and three-ID business-file contract. Accepted.
- `418c94019`: `.claude/hooks/tests/analytics-preflight-election.test.ts` accepts the implemented ask phrasing and excludes `test/run-fixtures.ts` from the vocabulary scan. The excluded runner uses forbidden literals to test their absence, which the brief permits in tests. No protected behavior assertion is dropped. Accepted.
- `64c5b5fcf`: `.claude/workflow/scripts/run-analytics-preflight-inputs-proof.ts` documents rerun cleanup and stale-lease release without changing cases/assertions. This new driver does not match the old-test-file path rule. Accepted.
- `bb581509c`: nine exact fixture-path trailers cover `scripts/fixtures/analytics-apply/{configured-pass,declined-pass,empty-fail,existing-incomplete-pass,offer-import-pass,plan-only-pass}/analytics-apply-branch.json` and `test/fixtures/declined-import/{clarity-disabled,clarity-enabled,missing-measurement}/analytics-apply-branch.json`. Source: brief's removal of target_mode and parent-account fields. The plan-only fixture replaces missing parent-account names with the required public-ID keys. Decisions and existing gate behavior stay intact. Accepted.

## Operator actions

None.

## Merge — 2026-10-17

Attempt: `e52cfdb0-5769-4c55-8dc8-67c4b02bbb2b`, solo.
Prior reviewed base/head: `d8815709c00bdb0d42c238ba16195219f9d12aff` / `bb581509cb5a120ad6c2b0f430ec12305190063d`.
Fetched rebase target: `543fdd95695c47b7bc84f2de5932a1865a428866` (`origin/main`, execute-entry landed).
Resolved head: `b1e9ff84d32a4737c4ef0e5f79951d544ed03138`.

Resolved three documentation conflicts, retaining main's single `apply/execute-run` entry and recorded-branch behavior alongside this leaf's existing-resource-only resolution and preflight election question. No test expectation changed. Reviewed `git range-diff d8815709c00bdb0d42c238ba16195219f9d12aff..bb581509cb5a120ad6c2b0f430ec12305190063d 543fdd95695c47b7bc84f2de5932a1865a428866..b1e9ff84d32a4737c4ef0e5f79951d544ed03138`: only the skill and blueprint commits differ, with those conflict resolutions. Other seven commits are equivalent.

Evidence read back: `check merge-B-range-diff: 0 implementation/check-merge-B-range-diff-1792254460581-134600.log`. Retirement helper returned `none`: `check merge-B-lessons-corrected: 0 implementation/check-merge-B-lessons-corrected-1792254460385-134469.log`. The first helper invocation had a shell quoting error before executing and was corrected. Worktree is clean. Review A's four Nits remain nonblocking and require no merge edits.

### Merge verification red — handed to A

`akrogon verify --attempt e52cfdb0-5769-4c55-8dc8-67c4b02bbb2b` exited 1 on tested head `b1e9ff84d32a4737c4ef0e5f79951d544ed03138`, rebase target `543fdd95695c47b7bc84f2de5932a1865a428866`.

Failing configured command, exactly:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Kept evidence read with `akrogon log`: `verify verify: 1 implementation/check-verify-1792254540142-139301.log`. Setup passed. Hook tests report 3785 pass and 1 fail. Failure:

```text
.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md must not contain retired vocabulary: target_mode
(fail) retired election and greenfield vocabulary is absent from procedures, blueprints and docs
```

F1: The real website execute dispatch now enters main's `apply/execute-run.md`, whose apply arm still passes `target_mode: branch.target_mode` (line 138) and documents the removed field as coming from the branch artifact (line 146). This leaf's preflight intentionally no longer writes it, and its existing-only resolve-target no longer accepts it. The combined tree therefore retains a retired reader and procedure contract, violating brief criterion 6 and failing the required merge check. Remove the obsolete argument and update that explanation while retaining the public-ID handoff and existing-only resolution. Keep the test expectation. This is an integration contract repair, not a mechanical merge fix or an unrelated flaky check, so no unchanged-head retry or known-red disposition applies.

No push occurred. Returning to `check.fix` for A to repair the produced procedure and rerun the reproducing checks, preserving the rejected base/head and this log in the implementation report.

## Re-check after check.fix — 2026-10-17

Verdict: **ready**. F1 resolved, no new Fixes or retained Nits.

Reviewed only `b1e9ff84d32a4737c4ef0e5f79951d544ed03138..de57114a16d9e21a94a6419903469d0be020dec3`, against base `543fdd95695c47b7bc84f2de5932a1865a428866`. There was no further branch refresh. The sole repair commit removes the obsolete target-resolution argument and corrects its explanation in `apply/execute-run.md`. The public-ID arguments, branch selection, desired-state guard and resolution order are preserved. Read the receiving resolve-target manifest and kit branch/target contract: the repaired call now agrees with both. No AREA.md, pointers, tests, fixtures or runner configuration changed. No new Test-Change trailers exist in the repair range, and none are required for this procedure-only edit; the original trailer assessment stands.

Evidence read back with `akrogon log`:

- `check recheck-B-diff: 0 implementation/check-recheck-B-diff-1792254756620-341032.log` confirms the complete repair diff and commit message.
- `check checkfix red: 1 implementation/check-checkfix%20red-1792254616206-214936.log` reproduces F1 on rejected head `b1e9ff84d`, with 6 pass / 1 fail.
- `check checkfix green: 0 implementation/check-checkfix%20green-1792254621701-215476.log` runs the same `bun test --timeout=30000 ./.claude/hooks/tests/analytics-preflight-election.test.ts` after the repair, with 7 pass / 0 fail. No assertion was changed.
- Required cheap check: `check cheap: 0 implementation/check-cheap-1792254659779-216247.log`. Review `akrogon verify` exits 0, reusing receipt `4c25def7-cf94-487d-b379-d4e83b31ff83` for repaired tree `85c8da270b17076e3293ac64c163c639ebe364e0`.

The implementation report records the rejected configured command and log, the narrower reproducing command and arguments, red rejected head/base, green repaired head/base and result. This satisfies the red-merge rerun requirement. The narrow command catches the actual failed unit using the same runner; full merge verification remains the next merge pass's responsibility. Existing live preflight and artifact gate evidence remains valid because their exercised inputs did not change in the repair. No code or commits changed in this review.

## Merge attempt 2 — 2026-10-17

Attempt `3a579206-66bd-41e9-9a59-39517b53e2b8`, prepared memberless top `ef896529d494a25c03fc4b2c5e1a80b7c2b2e6d8`, built on `43b77fab4c38d8c5699d241d64cf1e61c8d5472c`. Worktree clean. No manual fetch, rebase, code edits or commits in this pass.

`akrogon verify --attempt 3a579206-66bd-41e9-9a59-39517b53e2b8` exits 0: `verify merge ef896529d494a25c03fc4b2c5e1a80b7c2b2e6d8: green`. Full configured `framework:verify` passes on the combined tree. Evidence read back with `akrogon log`: `verify verify: 0 implementation/check-verify-1792256048271-530471.log`. No advisory commands are configured. The prior retired-field merge failure is cleared.

Gathered the analytics-apply-run owner index and both leaf briefs for completion reporting. Proceeding to the command-owned trailer/receipt check and push.
