# Review B: link-paragraph-coverage

2026-10-28, initial check.review. Verdict: **ready**.

Base: `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`.
Reviewed head: `17ea871afcb1f0825d51839530d2b8c05d6c3d2e`.

## Findings

No Fixes, Nits, unresolved questions, or operator actions. Reviewed blind without reading the other seat's review. Code was not changed or committed.

## Contract and implementation

Read the brief, locked design, plan, implementation report, reference index, skills area, dev-build-astro skill, content-separation patterns and finalize/coverage subroutine. The live finalize contract runs this checker before saving approved data. The new header describes the added link-paragraph route accurately. No other documented behavior changed. No AREA.md or index files changed.

Traced collected concrete leaf paths through record grouping, paragraph markdown parsing, separator rejection, pair evidence, matched IDs, binding refs and auditCoverage. Nested parent record indices remain in each record identity. Key-name pseudo-values have no path and cannot supply record evidence. Distinct leaves prevent an href containing its own label from alone satisfying both sides of a pair. Embedded markdown supplies paired evidence independently. Existing direct/joint matches and the existing link pass remain unchanged, as do inventory construction and shared binding code.

The new paragraph match uses the existing link pass's empty group rather than plan D1's groupOf. This has no current consequence: group comparisons are confined to the earlier price/caption matching passes, while subsequent ref generation and direct coverage use the key and unit ID. Paragraph captions are excluded from the added route.

## Verification

Existing completed evidence is current and sufficient, so no tests were rerun.

- E1: `check test-check-extracted-entries: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-test-check-extracted-entries-1793224026622-3061365.log`. Read with akrogon log. The exact planned `bun run test:check-extracted-entries` command passed every fixture case, including all five new directories. It ran after the final code edit. Tests, runner, helpers, package configuration and lockfile have no later changes invalidating this proof.
- E2: `check link-paragraph-head: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-link-paragraph-head-1793223862722-2905130.log` and `check link-paragraph-base2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-link-paragraph-base2-1793223765508-2843689.log`. Read both logs. The pre-fix record and embedded routes report the paragraph unbound. Preserved negatives and joint form pass their expected outcomes.
- E3: `check link-paragraph-loose-pairs: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-link-paragraph-loose-pairs-1793223778911-2844013.log` and `check link-paragraph-loose-sep: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-link-paragraph-loose-sep-1793223784053-2844495.log`. Read both logs. Deliberately weakened behavior makes the crossed-pair and separator/words expectations fail.
- E4: `check review-b-green-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-review-b-green-receipt-1793224170530-3165165.log`. Read with akrogon log. Verify receipt `51818099-b01f-46a1-b476-17473a91e290` matches the reviewed SHA, has setup exit 0 and configured cheap exit 0. Read its kept `check-cheap-1793224055705-3068748.log`. No configured checks were skipped, filtered or disabled by this diff.

The fixture mapping proves criterion 1 through record, embedded-pair and preserved joint forms. Criterion 2 has missing, wrong-href, crossed-array and crossed-parent runs with exact findings. Criterion 3 has a rejected `=` separator and accepted full-text value. Criterion 4 rejects words outside links. Criterion 5 preserves one-link and no-link paragraphs. Tests exercise the actual checker CLI with literal inputs, without mocking synthesis or coverage. Existing tests and expectations were not modified. No proof-command correction was needed.

Inspection evidence: `check review-b-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-review-b-inspect-1793224102504-3097754.log`, read back with akrogon log, records the clean worktree, complete diff and commit trailers. One receipt-location inspection exited 2 because speculative receipt globs did not exist. The subsequent receipt lookup succeeded. This was an inspection error, not a failing product test or configured check.

## Test-Change trailers

`876189c6d7c1588e84d9267791b5afabe4d434f9` has:

> Test-Change: new fixture dirs under .claude/skills/dev-build-astro/test/check-extracted-entries/ (pass-link-paragraph, fail-link-paragraph, fail-link-paragraph-symbol, fail-link-paragraph-words, pass-link-forms) — pass-link-paragraph runs are red on base for the new link-record/embedded-pair routes; negative and preserved-form runs are green on base

Judgment: consistent with the brief and recorded red/green evidence. All affected fixture paths are additions. The installed akrogon `src/test-files.ts` rule matches their `test` segment, but no existing matched file was changed and therefore no per-existing-file trailer is required. The product commit has no Test-Change trailer and changes only the checker script.

## Disposition

All five done-criteria have current boundary evidence. No reusable Nit remains to record as a lesson. No live grants or external operations were needed. Request merge with verdict ready.

## Merge attempt a7847638-290f-41f8-a68c-ef8b2e92375f, 2026-10-28

The command rebased the reviewed commits onto `7ed70ac92334aa2478378b756869d587391290cf`, producing tested top `e1339b09d37ed17fbc2b5c0713c2cb671fbe7d47`. The worktree is clean. `git range-diff 565f50ed069dc24b75cdc428ad8551ffbc4b95ed..17ea871afcb1f0825d51839530d2b8c05d6c3d2e 7ed70ac92334aa2478378b756869d587391290cf..HEAD` shows both commits unchanged. Evidence: `check merge-b-red-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-merge-b-red-context-1793225345935-3912162.log`, read with akrogon log.

The land run `a12ea610-8e66-4593-b329-0c1d956f8e65` ran merge command `bun run framework:verify` on that top, exit 1. Its kept log is `/home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-verify-1793225318123-3702457.log`, read with akrogon log. Actual failure:

- R1: `test:cf-workers-deploy`, test `capture waits for the current document load after a previous document loads during goto`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259`: expected the SHA of the `/loaded.txt` response, received undefined. The test completed, with 574 passing and one failing test.

The `test:remote-image` CONNECT failure line is its deliberate proxy-control negative, not a failing suite. The control reports the attempted fetch rejected, the ordinary fixture reports all assertions passed, and the suite exits successfully.

The leaf changes only checker synthesis and five new fixture directories. Neither the failing test, browser capture code nor test runner configuration changes in this diff. There is no plausible causal path from the changed checker to the failure. Started the required unchanged-head retry with `akrogon verify --attempt a7847638-290f-41f8-a68c-ef8b2e92375f`, run `85eb31da-23c8-41af-9424-0cc67f62c202`. No repair was made. Further disposition follows below.

The unchanged-head retry completed red: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-verify-1793225607012-3912703.log`, read with akrogon log. R1 repeats at the same assertion with the same missing response SHA. The retry additionally reports `capture-verify.ts --case record keeps failure evidence at caller and default holders` in `.claude/hooks/tests/capture-failure-mode.test.ts`, where the no-new-entries assertion sees `!! seo/`. The hooks, capture implementation and package/runner configuration are untouched. Started `akrogon verify --attempt a7847638-290f-41f8-a68c-ef8b2e92375f --known-red`, run `bdcd34d3-089c-415b-b81d-a7e7a3b61ae4`, to compare the completed red head with the merge base before deciding the ending.

### Known-red judgment and repair handoff

The known-red command exited 1: `verify merge 7ed70ac92334aa2478378b756869d587391290cf: green`, then `verify known-red e1339b09d37ed17fbc2b5c0713c2cb671fbe7d47: fail`. It reused the completed green base command from receipt `5dfbc294-563e-4b4e-9252-998a154af881`. Base evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-verify-1793224362830-3098815.log`, read with akrogon log. The capture test passes there, all 575 deploy tests complete with zero failures, and the hook test passes with all 4631 hook tests completing with zero failures. Thus the logs establish runner completeness but do not establish a base red. No base-red intake was filed. Neither failure is waived as inconsistent because the required full retry was red.

The rejected command was exactly `bun run framework:verify`, invoked through `akrogon verify --attempt a7847638-290f-41f8-a68c-ef8b2e92375f` on head `e1339b09d37ed17fbc2b5c0713c2cb671fbe7d47`, based on `7ed70ac92334aa2478378b756869d587391290cf`. It has two complete red head runs and no green merge receipt. No mechanical repair is justified by this checker-only diff. The causal relationship remains unproven, but the red required check blocks merge.

Hand to A through check.fix. Reproduce each failure at its narrowest boundary through run-check rather than replaying the configured whole merge command:

```sh
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for the current document load after a previous document loads during goto'
bun test --isolate --timeout=30000 ./.claude/hooks/tests/capture-failure-mode.test.ts --test-name-pattern 'capture-verify.ts --case record keeps failure evidence at caller and default holders'
```

The second failure may depend on suite concurrency because its assertion watches checkout-wide git status while other suites run. That is a hypothesis, not a proven cause. Preserve both rejected logs, base/head identities and the actual reproducing commands/results in the implementation report as required by check.fix. Worktree and HEAD remain unchanged. No check gate, push or broadcast was attempted.

## Re-check after check.fix, 2026-10-28

Verdict: **ready**. Prior reviewed/rejected head and current reviewed head are both `e1339b09d37ed17fbc2b5c0713c2cb671fbe7d47`, on base `7ed70ac92334aa2478378b756869d587391290cf`. The worktree is clean and the repair diff is empty. Computed `git range-diff 7ed70ac92334aa2478378b756869d587391290cf..e1339b09d37ed17fbc2b5c0713c2cb671fbe7d47 7ed70ac92334aa2478378b756869d587391290cf..HEAD`: both commits unchanged. Evidence: `check recheck-b-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-recheck-b-scope-1793225820830-115443.log`, read with akrogon log. No repair introduced a defect. No documented behavior changed and no AREA.md changed.

The updated implementation report records the rejected full command, failing output, rejected base/head, and both narrow rerun commands with arguments and green results on the same head. Read both kept logs: `check-repro-capture-waits-load-1793225718271-4175697.log` and `check-repro-capture-failure-record-1793225759483-4188236.log`. Each executes its named test and completes green. No product repair or proof-command correction was made, so no new fail-before/pass-after repair evidence is required. The report's concurrency explanation remains a hypothesis. The isolated green results establish that the failures do not reproduce at those boundaries, not that the previous full merge runs passed.

Those narrow runs used Bun 1.4.4 while the merge run used the repository's pinned 1.4.3-canary.1. Resolved this evidence concern by running the same tests with `node_modules/.bin/bun`, after the configured locked install:

- E5: `check recheck-b-pinned-load: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-recheck-b-pinned-load-1793225849297-132873.log`. Command: `node_modules/.bin/bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for the current document load after a previous document loads during goto'`. One test passes, two assertions, pinned revision `620b50f6a`.
- E6: `check recheck-b-pinned-record: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-recheck-b-pinned-record-1793225873997-135470.log`. Command: `node_modules/.bin/bun test --isolate --timeout=30000 ./.claude/hooks/tests/capture-failure-mode.test.ts --test-name-pattern 'capture-verify.ts --case record keeps failure evidence at caller and default holders'`. One test passes, 22 assertions, the same pinned revision.

Read both logs with akrogon log. Both commands ran on the current/rejected head and base recorded above. No test, helper, fixture, config or dependency file changed. The existing done-criterion evidence remains valid. The report also has a fresh green leaf verify receipt `ae390f5f-2ee6-4ff9-aec8-71ea814598b4` for the exact current head, setup 0 and cheap 0; read `/home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-cheap-1793225792292-58136.log` with akrogon log. This supplies the configured checks evidence, separately from the isolated tests.

Test-Change trailers over the current base range: `d4af5d8fbb38ae1351aae332556c2a22a3371c36` carries the same new-fixture-directories trailer quoted in the initial review, with the same cited source and unchanged contents. The product commit `e1339b09d37ed17fbc2b5c0713c2cb671fbe7d47` carries none. There are no new repair commits or changed existing test files requiring another trailer.

The initial no-Fix judgment stands. No reusable Nit or operator action remains. The previous red full merge receipts remain red and are not waived as known-red. Return to merge for a fresh attempt and its required full gate.

## Merge attempt a3b5679e-bb1f-40e5-807d-eec86a22fb4e, 2026-10-28

The command rebased the branch onto `708d934771de4c3ecf67003891ab6d65d2d59f6d`, producing top `4ebf0a257ffd656aa0ed68598a52868662755ce6`. The worktree is clean. Computed `git range-diff 7ed70ac92334aa2478378b756869d587391290cf..e1339b09d37ed17fbc2b5c0713c2cb671fbe7d47 708d934771de4c3ecf67003891ab6d65d2d59f6d..HEAD`: both leaf commits are unchanged. No grants or external actions are needed.

Land verify run `21d80ffe-b37e-4d3a-a07f-61fd6687f82d` ran `bun run framework:verify` on the top, exit 1. Read `/home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-verify-1793226729162-645383.log` with akrogon log. Its only failed test is the recurring R1, `capture waits for the current document load after a previous document loads during goto`, in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259`. Expected SHA `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received undefined. The deploy suite completed 575 tests, 574 passing and one failing.

The leaf diff still changes only checker synthesis and its fixture directories, not the capture code, failing test or runner configuration. No plausible causal path to the failure is established. Started the required unchanged-head retry, `akrogon verify --attempt a3b5679e-bb1f-40e5-807d-eec86a22fb4e`, run `7eaf8d08-7ed7-4da1-a39b-b239d62a3b32`. No repair was made. The previous isolated green result does not clear this new full-run red.

The required unchanged-head full retry completed green: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-verify-1793227006731-904413.log`, then `verify merge 4ebf0a257ffd656aa0ed68598a52868662755ce6: green`. Read the log with akrogon log. The formerly failing capture test passes, all 575 deploy tests pass, and all checker fixture cases pass. Classify the first run as **inconsistent**, using the red and green full logs above. No known-red comparison or base-red filing applies to a green retry. No code was changed, skipped or disabled.

`akrogon phase link-paragraph-coverage merged --slot B --check --attempt a3b5679e-bb1f-40e5-807d-eec86a22fb4e` returned `ok`. Gathered the owning issue's ISSUE.md and all four leaf briefs. The tested top remains `4ebf0a257ffd656aa0ed68598a52868662755ce6` with a clean worktree. Proceed to the command-owned push and move.
