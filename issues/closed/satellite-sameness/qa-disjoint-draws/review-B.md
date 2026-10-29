# Review B: qa-disjoint-draws

Date: 2026-10-28
Phase: check.review (initial, blind)
Base: `708d934771de4c3ecf67003891ab6d65d2d59f6d`
Reviewed head: `f5ed6b82b3c07a2e4035b59968827de95d847397`
Verdict: **fix**

## Findings

### F1 — Correct the research instructions' preflight command and halt code

Location: `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md:29`.

The new paragraph calls this the build's `--check`/`--verify` pass and says an undersized pool produces `POOL_COUNT_INSUFFICIENT`. `build-pools.ts` supports `--check`, not `--verify`. Its frozen-pool count gate emits `FROZEN_POOLS_INVALID`; `POOL_COUNT_INSUFFICIENT` belongs to the observations build. `POOL_DRAWS_FAILED` is correct for the draw gate.

Realistic source: the `arch-discover-providers` discovery agent reads this subroutine while collecting QA pools and answering a reported shortfall. Following its named `--verify` alternative invokes the actual pool CLI with an unsupported flag and stops with usage exit 2, before checking the pools. Following its stated preflight halt code also misidentifies the frozen-count failure. This breaks criterion 5's actionable preflight guidance and contradicts the unchanged `finalize/build-pools-file.md` procedure.

Reproduction (from the worktree, after the configured locked setup):

```sh
bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config .claude/skills/arch-discover-providers/test/fixtures/config-pools.json --output-dir /nonexistent/qa-disjoint-draws-review/00-network --verify
```

Observed: exit 2, `error: missing value for --verify`. Argument parsing exits before accessing the output path, and no fixture is created.

Evidence: `check b-documented-verify: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-documented-verify-1793226892689-1042360.log`, read back with `akrogon log`. The parser and actual frozen-count gate were inspected in `b-receipt-and-cli` and `b-evidence-inventory`; the correct agent procedure is recorded in `b-doc-lines`.

Required correction: describe `build-pools.ts --check` with `FROZEN_POOLS_INVALID` for frozen pool size failures, distinguish the observations build's `POOL_COUNT_INSUFFICIENT`, and keep the shared draw gate's `POOL_DRAWS_FAILED`. Remove the unsupported build flag. If discussing `network-plan.ts --verify`, name that separate executable explicitly. The report acknowledges the flag mismatch, but neither the brief nor the design requires this incorrect command.

## Verification

- Current-head boundary regression run: `check b-boundary-regressions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-boundary-regressions-1793226923279-1045952.log`. Read back with `akrogon log`: 116 pass, 0 fail across `question-records.test.ts`, `network-plan.test.ts`, `site-draws-preview.test.ts`, `build-pools.test.ts`, and `pool-parity.test.ts`. This fills current evidence for all planned affected boundary files after the shared draw-channel implementation.
- The report's final-head criterion commands match the plan's invocations. Read back their five kept logs: `check-c1-qa-disjoint-1793226741878-893505.log`, `check-c2-geo-scope-shared-1793226742419-893790.log`, `check-c3-check-summed-need-1793226742663-893955.log`, `check-c4-topic-group-capacity-1793226742929-894097.log`, and `check-c5-research-instructions-1793226743149-894177.log`, all under `implementation/`, all green after the latest test/helper changes. The c5 fixed-reference presence test does not detect F1. Criterion 5 was also reviewed semantically against the live CLI.
- Read back the planning reds in `implementation/check-c1-qa-disjoint-1793226246595-418346.log`, `check-c2-geo-scope-shared-1793226249690-423436.log`, `check-c3-check-summed-need-1793226271387-455386.log`, and `check-c4-topic-group-capacity-1793226296071-500989.log`. They show cross-site question reuse, shared geo-scope reuse, the missing summed frozen-count refusal, and the generic capacity code respectively. The final/current green cases exercise the same outcomes. Criterion 6 is covered by byte-identical fresh and update reruns in c1.
- Configured leaf verification receipt `bf43a785-b355-4bdd-ba79-4c0deb4af2cb` records head `f5ed6b82b3c07a2e4035b59968827de95d847397`, setup 0, and cheap exit 0. Read its log through `akrogon log implementation/check-cheap-1793226761589-894329.log` using the absolute leaf path. No full-check rerun was needed and no merge check was run.
- Product tracing confirms QA identities are filtered before size checks and joint selection, peer identities are reserved before affected draws, each successful draw reserves all three QA kinds for later sites, and geo identity uses slugification across files. Existing sitemap validation requires peer `topic_slug` and `geo_scope` fields. Exclusions do not enter the PRNG seed.
- Summed QA requirements are keyed by actual shared pool path. Geography floors and non-QA sizing retain their prior behavior. Topic capacity failures retain site/kind/need/have and surface through the existing preflight draw gate.
- The changed documentation was reviewed alongside `docs/reference-index.md`, `.claude/skills/AREA.md`, the anatomy process, the network planner skill, and provider discovery's live build procedure. No `AREA.md` changed. No lesson removal or runner/configuration change appears in the diff. The cited seed-reservation lesson history was checked against the seed flow.
- `git diff --check` passes and the product worktree is clean. Inspection-only labels `b-verification-records` and `b-receipt-and-cli` returned 2 for incorrect inspection paths/search syntax, subsequently corrected in `b-evidence-paths` and `b-doc-lines`. They are not test or configured-check failures.

## Test-Change trailers

The only changed test files match `src/test-files.ts`. Commit `e80bd3982bf562a7cc925f302bdc7e2dba3f0c4b` contains these trailers in its final block:

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts writeSizedPools sizes QA pools to the summed network need with per-group capacity and spare groups (proof setup, standing design); adds criterion-1/6 disjoint-identity plus rerun test and criterion-2 shared geo-scope test
Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts adds criterion-3 summed-need preflight halt test, criterion-4 thin-topic-group capacity halt test and the criterion-5 research-instruction test
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts same-site QA capacity case expects QA_TOPIC_GROUP_CAPACITY (design correction C); record-pool cases unchanged
```

Judgment: the network fixture change is explicitly required by the standing design's proof setup and preserves existing regression assertions. The provider additions exercise criteria 3–5. The existing question-record expectation changes only the QA caller's capacity code as required by design correction C and plan D4, preserving detail assertions and record-pool behavior. No existing regression is deleted or disabled. No proof-command correction was recorded or needed.

## Operator actions

None. No missing declared environment values, external calls, paid launches, or grant-controlled resources were needed.

## Nits

None. No reusable Nit remains to record as a lesson.

## check.repair — 2026-10-28

Repair base: `f5ed6b82b3c07a2e4035b59968827de95d847397`.
Repaired head: `9cbfeb32b5c52b464ce4fe24ac7c985e07bee373`.
Result: **ready**. Both initial reviews were read. A has no Fixes; B's F1 is resolved.

F1 is repaired in its own commit, `9cbfeb32b` (`docs(qa-disjoint-draws): correct pool preflight guidance`). Only the research paragraph changes. Before, it described the build's `--check`/`--verify` pass with `POOL_COUNT_INSUFFICIENT`. After, it names `build-pools.ts --check`, identifies frozen-count failures as `FROZEN_POOLS_INVALID` with pool/size/need, preserves `POOL_DRAWS_FAILED` with site/need/have, and assigns `POOL_COUNT_INSUFFICIENT` to the observations build. These statements agree with the existing parser, frozen-count gate, and `finalize/build-pools-file.md`. No unsupported alternative remains. The initial implementation report's known-limitations entry describes the superseded text.

Before evidence remains `check b-documented-verify: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-documented-verify-1793226892689-1042360.log`. After evidence is the committed diff: `check b-repair-f1-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-repair-f1-commit-1793227022321-1086609.log`. Both logs were read back through `akrogon log`.

The planned criterion-5 proof, written by A, passes on the repaired head: `check c5-research-instructions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-c5-research-instructions-1793227028142-1087054.log` (1 pass, 0 fail), read back through `akrogon log`. The configured locked setup ran first. No test expectation or proof command was changed. Criteria 1–4 and 6 retain their prior green evidence because this documentation-only repair changes none of their product, test, helper, fixture, configuration, or lockfile inputs.

`akrogon verify` completed on `9cbfeb32b5c52b464ce4fe24ac7c985e07bee373`: `verify leaf 9cbfeb32b5c52b464ce4fe24ac7c985e07bee373: green`. Receipt `5f4a1b06-02c4-436b-bbdb-c3cf570124f4` records setup 0 and cheap 0, with log `implementation/check-cheap-1793227048608-1087272.log`. No merge check was run.

Final scope/status evidence: `check b-repair-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-repair-final-1793227059227-1098874.log` records the one-file commit, clean worktree, passing diff whitespace check, and current-head green receipt. No new tests or temporary helpers were added. No operator actions, handoffs, or reusable Nits remain.

## Merge red — 2026-10-28

Attempt: `6e134938-3ebe-499b-9bc2-d8d3543c06ca`.
Rebase target: `a61f027e07314309da5a2f4254ea571cad140dcc`.
Prior reviewed/repaired head: `9cbfeb32b5c52b464ce4fe24ac7c985e07bee373`.
Rejected/tested head: `67d8a74f3f5e45025aefc6508f37bfb5da314a0c`.
Red verify run: `b38d1a48-4f3c-4b0b-a268-38e7ef0585f1`.

The command applied the rebase. B's independent `git range-diff 708d934771de4c3ecf67003891ab6d65d2d59f6d..9cbfeb32b5c52b464ce4fe24ac7c985e07bee373 a61f027e07314309da5a2f4254ea571cad140dcc..67d8a74f3f5e45025aefc6508f37bfb5da314a0c` shows all six leaf commits unchanged (`=`), with no conflict resolution or added commit. The worktree is clean. Evidence: `check b-merge-red-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-merge-red-context-1793228266208-2035815.log`.

The failed merge orchestration was `akrogon verify --attempt 6e134938-3ebe-499b-9bc2-d8d3543c06ca`. Its receipt records setup 0 and this exact failing configured command, without additional arguments:

```sh
bun run framework:verify
```

Command exit: 1. Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-verify-1793228241573-1794397.log`, read with `akrogon log`. Its real failed test is `editorial identity end-to-end > real generator, planner, prep and repeat check over a mixed peer network`, in `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts:156`:

```text
BUILD_POOLS_FAILED: exit 1 HALT: POOL_COUNT_INSUFFICIENT: qa-topics.json: have 6 need 7
test:entity-identity: 43 pass, 1 fail
```

### F2 — The existing editorial-identity network fixture no longer supplies its QA draws

Realistic source: `test:entity-identity` in the configured full merge suite builds a five-site mixed network with two `local_qa` peers, through `buildConfig` and `buildNetworkInputs` in `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts`. It loads the real recorded fixture observations and expands page records, but leaves QA supply sized for the earlier reuse contract. `build-pools.ts` now correctly sums the two QA sites' topic need to 7; their shared observations supply 6. The fixture fails before exercising the editorial generator/planner/prep/repeat regression. This is a leaf-caused integration failure, not an unrelated base red or an inconsistent check. The configured merge check blocks.

### Handed to A

- F2: correct the existing test fixture's QA supply for its network, including sufficient topic-group questions and distinct geo-scope capacity, while preserving its editorial-identity assertions. This is a correction to existing test input/fixture expectations, outside B's permitted mechanical merge repairs under `merge-issue`'s check-issue repair exceptions. Keep the change scoped to the affected fixture, cite this changed QA contract in its `Test-Change` trailer, and do not weaken the summed preflight gate. Reproduce first through `akrogon run-check` with `bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts -t 'real generator, planner, prep and repeat check over a mixed peer network'`, then record the repaired current-head green run with its command, arguments, base and head in `implementation/report.md`.

No unchanged-head retry or known-red comparison is appropriate because the failing topic sum follows directly from this leaf's `expectedFiles` change. No repair was committed during this merge pass. The remote-image failure text belongs to its deliberate proxy-control negative case; the same log confirms `remote-image proxy control: attempted fetch rejected` and `remote-image: all assertions passed`.

Focused failure inventory and final head/status: `check b-merge-handoff-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-merge-handoff-evidence-1793228308358-2041335.log`. Both cited inspection logs were read back with `akrogon log`. No operator action or new live action is needed. Merge gates and push were not attempted on the red head.

## check.review re-check — 2026-10-29

Prior reviewed base/head: `a61f027e07314309da5a2f4254ea571cad140dcc` / `67d8a74f3f5e45025aefc6508f37bfb5da314a0c`.
Handed-off base/head: `1c483c89806ed0b929cc5531ff8d4d6df0d5cfba` / `e0373a6d5a02c3262b5720a75e2b63bf08420e0b`.
Verdict: **ready**. F1 remains resolved. F2 is resolved. No new findings or operator actions.

B independently ran `git range-diff a61f027e07314309da5a2f4254ea571cad140dcc..67d8a74f3f5e45025aefc6508f37bfb5da314a0c 1c483c89806ed0b929cc5531ff8d4d6df0d5cfba..e0373a6d5a02c3262b5720a75e2b63bf08420e0b`. All six earlier leaf commits are unchanged (`=`). The sole added repair commit is `e0373a6d5`, touching only `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts`. Main's commits were excluded from repair review. Evidence: `check b-recheck-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-recheck-scope-1793228695332-2460823.log`.

The repair follows the existing fixture's cloning approach: each recorded QA topic receives one distinct clone, and that topic's questions receive unique cloned slugs with `group` set to the cloned topic value. Source metadata is retained. Original topics/questions and all editorial assertions remain intact. The existing five-site mixed network now exercises the real pool build, plan, prep, and repeat checks with sufficient QA supply. No product gate, runner configuration, filter, or assertion was weakened. No documented behavior changed; no `AREA.md` or lesson file changed.

Repair trailer, checked against F2's real merge failure:

```text
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts merge red F2 (review-B): the leaf's summed QA preflight makes the fixture's single-site-sized QA pools insufficient; one clone round of topics+questions restores supply for both local_qa peers, no assertion or existing expectation changed
```

Accepted: the changed fixture is matched by `src/test-files.ts`, and the trailer cites the observed summed-need failure that invalidated its prior supply. Earlier trailers retain their prior judgment because their commits are unchanged.

The report records the rejected merge command `bun run framework:verify`, its failure, and rejected base/head. It also records this exact narrow reproducer and its current rerun, without a proof-command correction:

```sh
bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts -t 'real generator, planner, prep and repeat check over a mixed peer network'
```

Read-back evidence:

- `check fix-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-fix-repro-1793228357478-2070840.log`: the rejected head fails the named test with `qa-topics.json: have 6 need 7`.
- `check fix-repro-rerun: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-fix-repro-rerun-1793228620878-2342485.log`: the repaired current head passes the same test, 539 assertions. The report gives its base/head explicitly. No fixture/helper changed afterward.
- Current-head c1–c5 logs `check-c1-qa-disjoint-1793228634931-2355160.log`, `check-c2-geo-scope-shared-1793228636268-2359825.log`, `check-c3-check-summed-need-1793228636588-2362439.log`, `check-c4-topic-group-capacity-1793228637031-2362882.log`, and `check-c5-research-instructions-1793228637334-2363904.log`, all under `implementation/`, each show 1 pass and 0 fail. Criterion 6 remains included in c1.
- Leaf receipt `d2901ad6-c6ee-4772-b5bf-265463dd32c9` records `e0373a6d5a02c3262b5720a75e2b63bf08420e0b`, setup 0 and cheap 0. Its log `implementation/check-cheap-1793228665067-2368327.log` was read through `akrogon log`.

The repair diff, fixture consumers, live editorial-identity documentation, and reference index were inspected. Scope/receipt evidence is in `b-recheck-scope`; fixture/consumer tracing and passing `git diff --check` are in `check b-recheck-fixture: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-recheck-fixture-1793228703342-2467843.log`. Both inspection logs were read back through `akrogon log`. The worktree is clean. Existing current-head evidence is sufficient, so no repeated test run or merge check was launched. No reusable Nits remain.

## Merge attempt ae893da6 — 2026-10-29

Attempt: `ae893da6-26e7-485b-937c-324ab9b4536d`.
Rebase target: `a5a3065aec8f1b39d0a1aaec0598b93070d42158`.
Prior reviewed base/head: `1c483c89806ed0b929cc5531ff8d4d6df0d5cfba` / `e0373a6d5a02c3262b5720a75e2b63bf08420e0b`.
Applied/tested head: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`.

B's independent range-diff shows all seven leaf commits unchanged (`=`), no repair or conflict resolution. The worktree is clean. Evidence: `check b-merge2-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-merge2-context-1793230642547-3890638.log`, read through `akrogon log`.

Initial merge verify run `1373a060-d2a0-43a6-b505-4b4d33a78ae1` records setup 0 and `bun run framework:verify` exit 1 (no additional arguments). Its log is `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-verify-1793230608622-3670519.log`, read via `akrogon log` and a focused failure inventory.

The failing unit is `test:cf-workers-deploy`, test `capture waits for the current document load after a previous document loads during goto` at `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259`. Its `/loaded.txt` response record is absent: expected SHA-256 `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received `undefined` (574 pass, 1 fail). `test:entity-identity` now passes all 44 tests, including F2's repaired mixed-peer scenario.

Judgment before retry: this local HTTP/browser capture timing scenario neither calls nor imports the changed QA draw/pool code, and no capture/test/runner file is in the leaf's diff. It has no plausible cause in the leaf. The skill therefore requires one unchanged-head retry: `akrogon verify --attempt ae893da6-26e7-485b-937c-324ab9b4536d`, run `9da4d945-2029-4761-bf04-74b59c6c5051`. No code or test expectation was changed.

Failure inventory: `check b-merge2-failures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-merge2-failures-1793230647320-3890869.log`, read back through `akrogon log`. Consumer/diff tracing is kept in `b-merge2-cause`. The completion owner's `ISSUE.md` and all six leaf briefs were gathered under `b-merge2-completion-briefs` before any possible completion call.

The unchanged-head retry completed **green**: `verify merge 23b07e52c4b941c41d7d2b60daaef98ebdbf305d: green`, exit 0. Receipt `9da4d945-2029-4761-bf04-74b59c6c5051` records the same head/tree, setup 0 and `bun run framework:verify` exit 0. Kept retry log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-verify-1793230890333-3891371.log`, read with `akrogon log`. It confirms the formerly failing capture test passes, `test:cf-workers-deploy` has 575 pass/0 fail, and `test:entity-identity` has 44 pass/0 fail.

Disposition: **inconsistent**, with both the original red and unchanged-head green logs retained above. No repair, base-red filing, or known-red comparison is warranted. No advisory failure or open operator action remains. Green receipt, test results and unchanged clean worktree are recorded in `check b-merge2-green-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-b-merge2-green-evidence-1793230898439-4070473.log`, read back with `akrogon log`.

`akrogon phase qa-disjoint-draws merged --slot B --check --attempt ae893da6-26e7-485b-937c-324ab9b4536d` returned `ok` on the tested head. Completion-owner briefs were gathered before the final merge call.
