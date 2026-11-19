# Review B: gate-input-scope

Date: 2026-11-18. Phase: check.review. Verdict: **fix**.

Base: `699853b1ebb99b2351d30fa855c385664c0f69e0`.
Reviewed head: `092906e46f1f6ce3dbdae48179acc8daf44544ae`.
Worktree was clean before and after review. No code edits or commits.

## Fixes

### F1 — Required write-satellite-content artifact declarations are absent

Source: the real `.claude/skills/write-satellite-content/verification-gates.json`, gates at lines 6, 16 and 26. All three pass `${network_root}`, declared as a path by the skill, but none declares `artifacts`. This file is absent from the implementation diff despite the report claiming it changed.

Consequence today: the repository-wide criterion 6 check fails on the reviewed head. The explicit home-display deliverable binding required by brief item 2 and design binding E is also missing. The display-copy fixture currently retains its separate work-item artifact protection, so this finding does not claim criterion 2 silently passes.

Required repair: add `artifacts: []` to `chrome-copy-complete` and `editorial-direction-complete`, and `artifacts: ["${network_root}/${site_id}/04-content/home-display.json"]` to `home-display-complete`, as plan D7 already specifies. Rerun the criterion file after saving the repair and update the report with that result.

Evidence: after the configured dependency setup under the git-path install lock, ran `akrogon run-check --name review-b-criteria -- bun test ./.claude/hooks/tests/gate-input-scope.test.ts`.

`check review-b-criteria: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/gate-input-scope/gate-input-scope/implementation/check-review-b-criteria-1795031736885-1549393.log`

Read back with `akrogon log`. Result: **7 pass, 1 fail**. The failure names exactly `write-satellite-content gate chrome-copy-complete`, `write-satellite-content gate editorial-direction-complete`, and `write-satellite-content gate home-display-complete`. This is an unmet named done-criterion caused by the omitted planned config change, so no unrelated-red retry applies.

## Verification and scope

Read brief, design, full plan, report, standing design, lifecycle rules and ponytail reference. Reviewed the whole base-to-head diff, the executor/consume/currency callers, real skill declarations and config values. Directory hashing and `generated_artifacts` have no remaining caller. Remaining config changes only add the planned artifact keys and remove the two obsolete generated-artifact keys.

The current criterion run proves criteria 1, 2, 5 and 7. Criteria 3 and 4 retain the implementation evidence: `check-c-runs-outside-impl-1795031566966-1456132.log`, read with `akrogon log`, has 23 pass / 0 fail, including missing, failed, foreign-attempt and real analytics `outputs.json` drift cases. The notice/verification-gates run `check-c-notice-impl-1795031561969-1456134.log` has 58 pass / 0 fail across two files. The implementation's earlier 8-pass criterion log does not establish criterion 6 on this head, as F1's current run demonstrates.

The implementation ran the whole criterion file rather than the plan's individual filters, so all mapped cases executed. The c2 recovery-command expectation correction follows the existing completion recovery contract and preserves the changed-path and full-id assertions. The c6 deliberate-break log `check-c6-break-1795031579973-1467693.log`, read with `akrogon log`, fails naming home-display-complete after removing its key. Red-before evidence and the c2-block deliberate break are preserved in the implementation artifacts. No test or runner disabling was introduced.

Configured cheap verification is recorded green on the committed head in `check-cheap-1795031647350-1488440.log`; it does not replace the red criterion proof. No code change or concern required repeating that configured suite. No merge checks or covered operations launched in review. Readiness grants are empty and these proofs are local fixture tests. All 27 kept check logs match check_end rows in issues/timings.jsonl, with no missing logs or unfinished runs.

## Documentation

Opened docs/reference-index.md, its hooks AREA entry, hooks README and validation documentation. The changed AREA paragraph describes the intended binding and stale-report behavior, with F1 preventing its universal artifacts claim from holding yet. One shell listing checked AREA's named source and config paths from the repository root. They exist, including hooks-relative scripts/run-verification-gates.ts and the three See also paths. The absent .spec runtime paths are generated state, not dead source pointers. No lesson line was changed by this leaf.

## Test-Change trailers

- T1: commit `25b209ef7`, `.claude/hooks/tests/completion-result-notice.test.ts`: cites design K3b/signpost 4a. Valid removal of the word-presence expectation contradicted by verbatim notice details, while preserving blocked outcome checks.
- T2: commit `25b209ef7`, `.claude/hooks/tests/gate-runs-outside-hooks.test.ts`: cites design binding C. Valid addition of stale verdict and changed-path assertions to t4c, with the old unrun protection retained.
- T3: commit `092906e46`, `.claude/hooks/tests/gate-input-scope.test.ts`: cites the plan correction to the real `recheck-completion.ts` recovery command. Valid correction of the command reference, without weakening the criterion's gate/path checks. Current criterion run includes this final test version.

Applied the installed src/test-files.ts changed-old-test path rule. These are all Test-Change trailers in base..HEAD.

## Nits and operator actions

None. F1 is repairable by B within the existing plan and needs no operator access.

## 2026-11-18 — check.repair B

Reviewed both initial reviews for head `092906e46f1f6ce3dbdae48179acc8daf44544ae`. Repaired head: `c49d42ab4d763e95229e55e811b07e496dd171f2`. Base unchanged at `699853b1ebb99b2351d30fa855c385664c0f69e0`.

- **A-F1 repaired:** commit `b30276b9800bc8428bcc92bd5598f769c47f775a` adds one regression assertion to existing boundary test t4b, checking the literal recovery command begins with its executable. Its Test-Change trailer cites review A's real missing-run dispatch source. Commit `fd84e38fa9521abe5191434a748046b523677bdb` returns the original executable command in missing/failed-run notice details while preserving the separate triage evidence format and stale-run detail. The reproduction failed before the product repair and passes afterward in the existing planned gate-runs suite.
- **B-F1 repaired:** commit `c49d42ab4d763e95229e55e811b07e496dd171f2` adds the three missing artifact declarations exactly as plan D7 requires, preserving the config's formatting. Existing A-authored c6 is the reproduction, already red on the rejected head in the review log. No duplicate test was added. The final whole criterion file passes.

Red-before evidence:

`check repair-b-notice-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/gate-input-scope/gate-input-scope/implementation/check-repair-b-notice-red-1795031908516-1580890.log`

Command: `bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts -t t4b-consume-missing`. Observed command starts `unrun: bun` instead of `bun`. Read back with `akrogon log`.

B-F1 retains the red criterion proof from `check review-b-criteria: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/gate-input-scope/gate-input-scope/implementation/check-review-b-criteria-1795031736885-1549393.log`, 7 pass / 1 fail naming all three missing declarations.

Green-after evidence, all on committed repaired head after the final input changes, all read back with `akrogon log`:

| Command after `akrogon run-check --name <label> --` | Result | Kept line |
|---|---|---|
| `bun test ./.claude/hooks/tests/gate-input-scope.test.ts` | 8 pass / 0 fail, criteria 1, 2, 5, 6, 7 | `check repair-b-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/gate-input-scope/gate-input-scope/implementation/check-repair-b-criteria-1795031940907-1588983.log` |
| `bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` | 23 pass / 0 fail, criteria 3, 4 and the command regression | `check repair-b-runs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/gate-input-scope/gate-input-scope/implementation/check-repair-b-runs-1795031946487-1589303.log` |
| `bun test ./.claude/hooks/tests/completion-result-notice.test.ts` | 17 pass / 0 fail | `check repair-b-notice: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/gate-input-scope/gate-input-scope/implementation/check-repair-b-notice-1795031946755-1591315.log` |
| `bun test ./.claude/hooks/tests/gate-input-sources.test.ts` | 14 pass / 0 fail, including executable recovery parsing | `check repair-b-input-sources: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/gate-input-scope/gate-input-scope/implementation/check-repair-b-input-sources-1795031949522-1588972.log` |

The configured dependency setup ran first under the git-path install lock. These are local fixture proofs with no covered or paid operations. All seven acceptance outcomes are green through planned proofs authored by A, with the whole criterion file used as in implementation. No proof-command or test-expectation correction was needed. Temporary fixtures cleaned by existing test teardown. Diff check passes and worktree is clean.

No Fix remains, no item is handed to A, and no operator action is open. A's label and formatting Nits require no change to the accepted behavior and supply no reusable Nit held by B. No lesson file was changed. The installed phase command required a green receipt before moving, so the first move refused without changing phase. Ran `akrogon verify` on the committed repaired head, which exited 0 with `verify leaf c49d42ab4d763e95229e55e811b07e496dd171f2: green`. Configured cheap check exited 0; its kept log is `implementation/check-cheap-1795032064211-1625239.log`, read back with `akrogon log`. No merge_checks were run. Retrying the merge move with this receipt.

## 2026-11-18 — merge, applied attempt e201b70b-551f-4944-8665-c3547b80814b

Command-applied target: `513133c1e0e9aa8fab4de7d18913c5e4077a31ae`; prior reviewed/repaired head: `c49d42ab4d763e95229e55e811b07e496dd171f2`; tested/rebased head: `5c72519c8c6264d62744ebcd7a1896833bbf0377`. Worktree clean. Computed `git range-diff 699853b1ebb99b2351d30fa855c385664c0f69e0..c49d42ab4d763e95229e55e811b07e496dd171f2 513133c1e0e9aa8fab4de7d18913c5e4077a31ae..5c72519c8c6264d62744ebcd7a1896833bbf0377`: all five commits equal, no conflict repair.

Rejected verify run: `564d2576-cb4c-43ee-9194-9ba6c3146a2e`; command `bun run framework:verify`, launched by `akrogon verify --attempt e201b70b-551f-4944-8665-c3547b80814b` on the above target/head. Receipt output: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/gate-input-scope/gate-input-scope/implementation/check-verify-1795033351306-1987394.log`. Read the kept log with `akrogon log` and inspected failing contexts.

Only failed test: `chain recorded audit > a missing recording set refuses with the capture command`, in `chain-recorded-audit.test.ts`, reports `CHAIN_TEST_FAILED: a missing recording set refuses with the capture command exit null` after 8112.06ms. Its child runner (`chain-test.ts`) uses `timeout --signal=KILL 8s`; child output shows only its test-file heading before termination. The parent suite ended with its own summary: 205 pass, 1 skip, 1 fail. The full verify finished by its own verdict, exit 1.

Cause judgment before retry: no plausible cause in this leaf's diff. The unchanged missing-recording scenario prepares design fixtures and removes an audit manifest; this leaf changes gate-input binding and notices, not this runner or its deadline. The observed failure is the worker hitting its pre-existing eight-second limit, not a wrong gate assertion. Taking the shared unrelated-red rule's one unchanged-head retry using `akrogon verify --attempt e201b70b-551f-4944-8665-c3547b80814b`.


Unchanged-head retry completed green: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/gate-input-scope/gate-input-scope/implementation/check-verify-1795034114452-2434663.log`; `verify merge 5c72519c8c6264d62744ebcd7a1896833bbf0377: green`, exit 0. Command remained `akrogon verify --attempt e201b70b-551f-4944-8665-c3547b80814b`, which ran `bun run framework:verify` without scope or argument changes. Read the new kept log with `akrogon log`. The formerly failed missing-recording case passed in 2059.09ms. Disposition: **inconsistent**, original log `check-verify-1795033351306-1987394.log` versus green retry `check-verify-1795034114452-2434663.log`. No code, expectation, runner or bound was changed. No known-red cover or base-red filing is needed for a green retry. Proceeding to merged --check on the same head.

Merge gates: `akrogon phase gate-input-scope merged --slot B --check --attempt e201b70b-551f-4944-8665-c3547b80814b` returned `ok` on tested head `5c72519c8c6264d62744ebcd7a1896833bbf0377`. Gathered the standalone issue owner index and its one leaf brief for completion and broadcast context.
