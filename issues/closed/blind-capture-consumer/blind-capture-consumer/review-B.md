# Review B: blind-capture-consumer

Date: 2026-11-18. Phase: check.review. Verdict: **fix**.

Base: `35456f79a5c7041873f12370771a4e7d79734ca3`.
Reviewed head: `808cc871822da7e0c7108210f26b6deb814fc491`.
Worktree was clean. Initial blind review of the whole diff; no peer review read or peer contacted. No code changed or committed.

## Fixes

### F1 — Criterion 1 lacks acceptance-builder preservation proof

Location: `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts:108-131`, and its `fixture()` at lines 24-52.

Brief criterion 1 requires a consumer built by **either builder** to retain the hooks harness, a plain hooks/tests script, a production-read skill fixture, the satellite init preload, and a valid bunfig test preload, while excluding every named tree. The plan's criterion-1 mapping likewise promises the kept set for both builders.

The acceptance fixture commits only package.json and issues/note.txt. Its exclusion case adds excluded markers and checks their absence, but creates and asserts none of the named kept files or bunfig/preload pair. It also omits a marker for the backlink-portfolio recordings tree. The replay test covers these inputs through createReplayConsumer, which never calls createAcceptanceConsumer. The acceptance suite's other cases cover locks, disposal, trust, install failure and stale-file cleanup, not these retained inputs.

Consequence today: the reported complete criterion-1 proof does not establish the acceptance-builder result. An acceptance-only archive change dropping hooks/tests or skill fixtures would still pass this suite, and removing its backlink-recordings exclusion is also unobserved. This is a missing named done-criterion scenario, not a claim of an observed product failure.

Repair: extend the existing acceptance exclusion case's committed source with the criterion's kept files and a valid bunfig/preload pair, assert they survive the actual build, and include the missing backlink-recordings marker. Use the existing `bun test --isolate ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` command, with the criterion's deliberate-break evidence and a current green run. No new runner or live call is needed. Under check.repair's missing-case rule, this goes to A because the existing tool lacks only criterion cases.

## Verification evidence

Read the brief, design, whole plan and implementation report, shared lifecycle/lesson rules, ponytail guidance and referenced standing design before judging the diff. Followed docs/reference-index.md to the workflow/hooks area entries, opened the builder behavior headers and backlink fixture README, and reviewed the copied landing README. No AREA.md changed. The documented builder headers match the new exclusion/refusal behavior; no other documented behavior needs correction.

Read the following implementation logs back with `akrogon log`; these are existing runs, not review reruns:

| Proof command (`bun test --isolate` plus path) | Result | Kept log under implementation/ |
| --- | --- | --- |
| `./.claude/hooks/tests/satellite-replay-consumer.test.ts` | 13 pass, 0 fail | `check-replay-consumer-tests-1795001813769-3505152.log` |
| `./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` | 10 pass, 0 fail | `check-acceptance-consumer-tests-1795001821838-3507874.log` |
| `./.claude/hooks/tests/backlink-capture-seeds.test.ts` | 1 pass, 0 fail | `check-backlink-seeds-1795001822054-3511537.log` |
| `./.claude/hooks/tests/recording-driver-inputs.test.ts` | 4 pass, 0 fail | `check-driver-inputs-1795001825000-3513392.log` |
| `./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` | 12 pass, 0 fail | `check-cadence-test-1795001825488-3513555.log` |

Also read back the planned initial red logs: replay `1795001143653-3185432`, acceptance `1795001154505-3193476`, backlink `1795001156724-3196215`, driver-inputs `1795001161055-3197985`, cadence `1795001161271-3198221`. They show the recorded exclusion/refusal failures or missing new exports/module. Existing stale cleanup and init-preload resolution already passed before the product change.

Configured-check evidence: implementation's `akrogon verify` run `bf734707-711c-4d51-b5f6-4e75c14de5f3`, status 0, ran `bun run framework:verify:cheap` after the recorded install/own-modules setup, at head `754dae3a260c97ff7bd3383e75f8862afdd9936d`; kept output is `implementation/check-cheap-1795001871356-3529437.log`. Reviewed head and verified head have the identical tree `363d5eeb271ec4420584925f8108594cb2786894`: the final commit adds trailers only. No test, helper, fixture, runner configuration or planned command changed after those green runs. No planned test was filtered or disabled. No proof-command correction was made; the sparse-worktree correction changes the cadence assertion's repository-membership lookup, not the proof command.

Traced both builders' shared pathspec use; replay refusal precedes extraction, and acceptance retains its locked delete. Traced seedTechPack to the driver-side writer, stage-2/6 staging before session launch, stage-10 staging, the retained offline preload and seedFixtureNetwork's driver-side source. Remaining production imports of trial machinery found by the search are recording/test helpers, not skill execution steps.

Read all strip-list deletion hunks and confirmed no `STRIP_RELS`, `REPLAY_TEST_RELS`, `LOCAL_TEST_RELS`, `SPINE_TEST_RELS`, `TRIAL_MACHINERY` or `CAPTURE_MACHINERY` declaration remains in non-test TypeScript. Landing inputs now resolve from the driver fixture tree. `check-chart-grep-1795001829283-3517674.log` has only the two backlink rules provenance references, no executable input path; a current executable-file search found only a comment. Lesson diff removes the targeted active line and appends Applied to its history; the shared builders stop the prior archive exposure for callers. Existing recordings were not edited or recaptured.

## Test-Change trailers

Listed from `35456f79a5c7041873f12370771a4e7d79734ca3..HEAD`, using the path classification in akrogon's `src/test-files.ts`. The design citations labelled D5/D6/D7 in the trailer commit refer to the plan's expanded decisions; their substantive sources are design decisions 3/5/6 and the staging corrections.

| Commit | Exact path | Cited source and judgment |
| --- | --- | --- |
| d801c48e97 | `.claude/hooks/tests/satellite-replay-consumer.test.ts` | Criteria 1/2/3; new cases, prior assertions retained. Accepted. |
| d801c48e97 | `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` | Criteria 1/2; old issues assertion retained in broader case. Accepted change, incomplete proof under F1. |
| d801c48e97 | `.claude/hooks/tests/recording-driver-inputs.test.ts` | Criterion 3 stage-2/6 staging. Existing stage-10 expectations retained. Accepted. |
| d801c48e97 | `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` | Criterion 4 shared-list migration. Old driver list removed by design. Accepted. |
| ab7f92f6d7 | `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` | Sparse worktrees omit issues/. `git cat-file -e HEAD:<rel>` checks the intended committed membership. Accepted; later green log includes this correction. |
| 808cc87182 | `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` | Plan D5, design staging decision: driver-side technical pack seed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` | Plan D7, design decision 5: shared exclusions replace local strip list. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts` | Same source, local strip list removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts` | Same source, local strip list removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` | Same source, strip import/loop removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` | Plan D6/D7, design decisions 5/6: portable fixture source and strip-list removal. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts` | Plan D7, design decision 5: local strip list removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts` | Same source, strip import/loop removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` | Same source, strip import/loop removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts` | Same source, local strip list removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts` | Same source, local strip list removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` | Plan D5/D7, design staging corrections/decision 5: stage-2/6 seeds and stage-10 strip deletion. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts` | Plan D7, design decision 5: local strip list removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts` | Same source, local strip list removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts` | Same source, local strip list removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts` | Same source, local strip list removed. Accepted. |
| 808cc87182 | `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` | Same source, local strip list removed. Accepted. |

New backlink test and landing fixtures need no old-file trailer. No assertion or recorded output was deleted without a source.

## Nits and operator actions

None. No reusable Nit held. No grant entries, paid calls or live operations in this pass; the implementation evidence is offline. No count overrun or abandoned live capture to recover.

## Disposition

Request check.repair with verdict fix for F1. No product repair, live proof or new machinery is requested.

## 2026-11-18 — check.repair

Read both initial reviews, brief, design, plan and implementation report again. Current head remains `808cc871822da7e0c7108210f26b6deb814fc491`, the reviewed head, and the worktree is clean. A recorded no Fixes. B's F1 remains open: the acceptance exclusion fixture still lacks criterion 1's kept inputs and backlink-recordings marker.

No product Fix is assigned to B. No code, tests or plan changed, no commits were made, and no proof inputs changed to require reruns. No live operations or operator actions are needed. Prior green evidence remains as recorded above; it does not close F1.

### Handed to A

- F1 — Brief criterion 1; existing tool `bun test --isolate ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` and its existing `fixture()` helper. Add the missing acceptance-builder case inputs/assertions for the hooks harness, plain hooks/tests script, production-read skill fixture, satellite init preload, valid bunfig/preload pair, and excluded backlink-recordings marker. Record deliberate-break evidence and a current green run. Exception: check.repair assigns a criterion proof lacking only cases runnable by existing tools to A; no missing machinery or prerequisite work is involved.

Disposition: hand F1 to A through `check.fix`. A's Nits remain deferred; this pass makes no additional findings.

## 2026-11-18 — check.review after check.fix

Verdict: **fix**.

Prior reviewed base: `35456f79a5c7041873f12370771a4e7d79734ca3`.
Prior reviewed head: `808cc871822da7e0c7108210f26b6deb814fc491`.
Handed-off base: unchanged `35456f79a5c7041873f12370771a4e7d79734ca3`.
Reviewed repair head: `267c9d391de6b16d9bbf76cbefc349834d89cf02`.

Scope: only the repair diff `808cc87182..267c9d391d`, one commit changing the acceptance exclusion test. The report explicitly records no rebase movement, so no range-diff is required. Worktree clean. No code edited or committed by B. No documented product behavior changed, and no AREA.md changed.

### Earlier finding

F1's missing retained-path assertions and backlink-recordings marker are added. All named kept paths are now created in the source, committed, built through createAcceptanceConsumer, and asserted present. The new bunfig assertion checks its preload reference. However, the repair introduces F2 below, so the valid-preload part of criterion 1 remains unproven.

### F2 — The newly added preload fixture is invalid TypeScript

Location: `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts:124-135`.

Source: this repair adds `.claude/hooks/tests/harness/helper.ts` to `extra`, whose existing writer writes `rel + '\n'` into every entry. Thus the new file contains the literal `.claude/hooks/tests/harness/helper.ts` as its source code. The new bunfig selects that file as the test preload, and the builder preserves those bytes. The repaired test checks the path and bunfig string, never loads the preload.

Consequence today: the synthetic acceptance consumer's configured preload cannot run. Bun reports `Unexpected .` at line 1 before the test body runs. Brief criterion 1 explicitly requires a valid bunfig test preload. This finding is confined to the fixture introduced by the repair, not a claim that the framework's production preload is broken.

Proof: recreated the exact helper bytes produced by the repaired test and its exact bunfig reference in a temporary directory, then ran `bun test --isolate ./probe.test.ts` with a valid minimal test. `akrogon run-check --name review-f1-preload-load -- python3 -c <inline reproduction>` printed:

`check review-f1-preload-load: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/blind-capture-consumer/blind-capture-consumer/implementation/check-review-f1-preload-load-1795002487806-3864670.log`

Read that log back with `akrogon log`: `0 pass`, `1 fail`, `1 error`, `Unexpected .` at the selected helper's first character. The standard-library TemporaryDirectory context removed the reproduction files on exit. This is a named criterion scenario and a leaf-caused failure, so no retry or known-red disposition applies. The earlier `review-f1-preload` invocation (`check-review-f1-preload-1795002471704-3838312.log`) had an empty log because run-check did not forward the here-document; it executed no proof and is not evidence of passing behavior. The corrected invocation passes the script as an argument.

Repair: seed the selected preload with valid minimal TypeScript, such as `export {};`, rather than a pathname. Use the existing Bun runner to show that the fixture's configured preload loads, and rerun the planned acceptance suite after the final fixture edit. No product change, new runner, live action or paid call is needed. This is a test-fixture correction for A.

### Repair evidence audited

Read back `implementation/check-f1-break-1795002355175-3738614.log`: adding the harness to exclusions fails the new kept-path assertion (9 pass, 1 fail). Read back `implementation/check-f1-acceptance-green-1795002362038-3740289.log`: planned acceptance command passes 10 tests after the committed repair. These prove preservation, not preload executability. No test was filtered, skipped or disabled.

Configured verification run `5437b71b-a0df-4ec2-9bef-63c07df5dae7` records `sha: 267c9d391de6b16d9bbf76cbefc349834d89cf02`, tree `dee6d3dda4fb284d3f7f718bc150d8c22fe87d66`, command `bun run framework:verify:cheap`, and completed status 0. It follows the final test change. No runner, proof command, product file, helper outside this test, or lockfile changed in the repair. Earlier unchanged criterion proofs remain applicable. No proof-command correction or red merge ending is involved.

New Test-Change trailer: commit `267c9d391de6b16d9bbf76cbefc349834d89cf02`, path `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`, source `review F1: brief criterion 1 kept-set proof for the acceptance builder plus the missing backlink-recordings marker, on the existing fixture() helper`. The citation authorizes these added cases and preserves earlier expectations. Accepted as to scope; F2 concerns the new fixture's actual validity.

No additional Nits or operator actions. No grants, paid calls or live operations used. Request check.repair with verdict fix for F2.

## 2026-11-18 — check.repair, F2

Read the latest re-check findings, brief, design, plan, implementation report and skill references again. Head remains `267c9d391de6b16d9bbf76cbefc349834d89cf02`; worktree clean. F2 is the only open Fix. The acceptance fixture still writes pathname text into the selected preload and checks only its presence/reference. The preceding repair missed this because its assertions verified preservation without exercising the preserved preload.

### Handed to A

- F2 — Brief criterion 1's valid test preload. Existing tools are the acceptance test's `fixture()` helper and Bun CLI through `bun test --isolate ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`. Correct the generated preload bytes to valid minimal TypeScript and add the missing load check against the built consumer. Show that check red with the current invalid fixture, then green after correction, and rerun the acceptance suite after its final edit. Exception: the criterion proof lacks only a case the existing tools can run, which check.repair explicitly assigns to A. No new machinery or prerequisite work is needed.

No product Fix remains for B to implement. No files in the worktree, proof inputs or plan changed; no commits or test reruns in this handoff pass. The current red preload evidence is already kept and cited in the preceding entry. No live or paid operations, operator actions, or additional findings. Request `check.fix` for F2.

## 2026-11-18 — check.review after check.fix round 2

Verdict: **ready**. F1 and F2 are closed. No new Fixes, Nits or operator actions.

Base remains `35456f79a5c7041873f12370771a4e7d79734ca3`. Prior reviewed head: `267c9d391de6b16d9bbf76cbefc349834d89cf02`. Reviewed repair head: `ba3eeb2ef50da4c08f618a682cf93b00f2e222fe`. The report records no rebase movement; review covers only `267c9d391d..ba3eeb2ef5`, one commit changing the acceptance exclusion test. Worktree clean. B made no code changes or commits.

The repair overrides the selected helper's marker bytes with valid `export {};` before committing the source fixture. After the real acceptance build and preservation assertions, the same test writes a minimal probe inside the consumer and invokes `process.execPath test --isolate ./probe.test.ts` there. This uses the real Bun binary and the consumer's preserved bunfig/preload pair. A preload load failure propagates through execFileSync and fails the criterion case. Existing exclusion, kept-path, lock and recovery assertions remain intact.

Evidence read back with `akrogon log`:

- `implementation/check-f2-preload-red-1795002621984-4036465.log`: the new load check exercised the built consumer with the rejected fixture bytes, failed with `Unexpected .` in helper.ts, and failed the containing acceptance case (9 pass, 1 fail).
- `implementation/check-f2-acceptance-green-1795002634090-4045016.log`: the nested consumer probe passes, and the planned acceptance command passes 10/10 after correction. This run includes the final test and fixture changes.

Configured verification run `b5c292bc-d6a9-44ea-b6bd-8675278bd305` has completed status 0, head `ba3eeb2ef50da4c08f618a682cf93b00f2e222fe`, tree `ad43b578cd9d30c076548ccda48b9c7376b2df25`, and command `bun run framework:verify:cheap`, with the configured install/own-modules setup. No proof command, runner configuration, product code or dependency changed. Other criterion proofs retain their previously audited evidence. No planned test was skipped, filtered or disabled; no proof-command correction or red merge ending applies. No rerun was needed in this review.

New Test-Change trailer: commit `ba3eeb2ef50da4c08f618a682cf93b00f2e222fe`, path `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`, source `review F2: brief criterion 1 valid preload - real bun test inside the built consumer; fixture preload bytes corrected to valid TypeScript`. Accepted: the cited observed syntax failure justifies correcting these fixture bytes, and the new load assertion proves the named criterion without weakening earlier expectations.

Re-read the required skill references, brief, design, plan and implementation report. No documented behavior or AREA.md changed in this repair. No reusable Nit is held, so no lesson entry is required. No covered live or paid operation ran, and no operator action remains. Request merge with verdict ready.

## 2026-11-18 — merge wake=red

Attempt: `07441b6b-870e-4604-91a9-ef73915f5f33`.
Rebase target / merge base: `797448e0d4da27fa4d9833c942fe1d7f265a4d12`.
Prior reviewed head: `ba3eeb2ef50da4c08f618a682cf93b00f2e222fe`.
Applied top / rejected tested head: `9079bbe70266a3d87a831bf2cdcf1c1fe392c179`.
Rejected verify run: `48048f05-cf12-438c-851c-b7cfc8ac31af`.

The command already applied the rebase; HEAD matches its recorded top and the worktree is clean. No fetch, rebase, repair commit or push by B. Read the merge skill/shared rules, leaf brief/design, plan, report and reviews before judging the red run.

The completed merge receipt records setup exit 0 and failing command **`bun run framework:verify`**, exit 1. Kept failing output read through `akrogon log`:

`/home/ivan/Work/infra/tamdoma/framework/issues/open/blind-capture-consumer/blind-capture-consumer/implementation/check-verify-1795011172544-3639253.log`

The full command reached its own summary: hooks:selftest has 5488 passing tests and 20 named failures; framework:verify:core and framework:verify exit 1. This is completed red evidence, not an interrupted or killed run. Leaf changes cause the following failures, so the unrelated-red retry/known-red exception does not apply. The earlier leaf checks did not include hooks:selftest and therefore did not establish these integrations.

### F3 — Print-plan reads an excluded consumer fixture

Real source: the existing `--print-plan` CLI, exercised by `satellite-live-replay-cases.test.ts`'s `print-plan builds the recorded research inputs before planning`. `buildResearchOutputs` at `run-satellite-live-replay.ts:1296-1299` still resolves `RECORDED_00_REL` under `consumer.root`; that directory is now excluded by the shared builder. It fails copying `.../consumer/.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/operator-ranking.json` with ENOENT. The same consumer-relative recorded-source expression occurs in `buildOwnershipWhenAbsent` immediately below it.

Consequence: the real offline plan-printing command exits 1 before printing its plan. This is caused by the leaf's new archive exclusion and violates the staged-input coupling contract as well as the blocking merge check. Keep exclusions intact and make this preparation consume its intended driver-side fixture inputs. Repair the whole shared source assumption, including the later ownership step.

### F4 — Copied consumer modules lack their new dependency

Real source: existing sandbox subprocess tests copy `context-acceptance-consumer.ts` (and, in the proof test, satellite-replay-consumer.ts) into temporary trees. Their new `./consumer-exclusions` import has no corresponding copied module. The rejected run reports `Cannot find module './consumer-exclusions'` from the copied module, before reaching the guard or trust behavior under test.

Affected failed tests: the 16 root-state-guard subprocess scenarios in `run-with-root-state-guard.test.ts`, including both `.guard/consumer.ts` and its public-package fixture copy, plus the clean/dirty trust cases in `extract-worker-reads-proof.test.ts`. Source locations include `sandboxGuard()` and the later public-wrapper fixture in the former, and the copied-file list in the latter.

Consequence: these regression tests no longer exercise their intended behavior, and merge verification fails. Update the fixtures' dependency wiring without weakening their expectations. Search other copies of these modules for the same missing dependency.

### F5 — Composition cleanup harness omits the new stage dependency

Real source: `recording-driver-cleanup.test.ts`'s `successful composition capture reports evidence that survives disposal` extracts the real `stage2` function into a generated runner, with only `fail`, `writeJson`, `copyFile` and `copyDir`. The leaf added `seedFamilyConsumer(ROOT, CONSUMER)` to stage2; the runner does not define it. The rejected run reports `ReferenceError: seedFamilyConsumer is not defined` at the generated stage2 call.

Consequence: the success/disposal regression stops before producing its evidence and blocks merge. Include the real new dependency and its required input fixture in this existing harness, preserving the assertions that evidence survives disposal.

### Recovery handoff

Small reproducing commands for A, each through `akrogon run-check` after the configured setup:

- F3: `bun test --isolate ./.claude/hooks/tests/satellite-live-replay-cases.test.ts`
- F4: `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/extract-worker-reads-proof.test.ts`
- F5: `bun test --isolate ./.claude/hooks/tests/recording-driver-cleanup.test.ts`

These are narrow reproductions of the actual red tests, not replacements for the required merge receipt. Record red on rejected head `9079bbe70266a3d87a831bf2cdcf1c1fe392c179`, repairs and current green proof in implementation/report.md, including the old/new base and head. Preserve the rejected full-run command and log above. No proof-command correction, test-expectation change, paid launch, live action or operator access is needed.

F3 requires a product code repair rather than a mechanical merge repair. Route this red verification and the related harness fixes to A via `check.fix` under this attempt. No retry of the unchanged full suite is warranted for these traced leaf-caused failures. Merge has not occurred.

## 2026-11-18 — check.review after merge repair

Verdict: **fix**, for missing recovery evidence F6 below. No additional product defect found.

Reviewed base: `797448e0d4da27fa4d9833c942fe1d7f265a4d12`.
Prior reviewed/rejected rebased head: `9079bbe70266a3d87a831bf2cdcf1c1fe392c179`.
Handed-off/reviewed head: `43f9aaa7e41b7cdd79e4de115d197b6ab5dec1e3`.
The report records no branch refresh during this check.fix, so this re-check covers only `9079bbe702..43f9aaa7e4`. The two repair commits change four files. Worktree clean. B changed no code or tests and made no commits.

Read the skill and references, brief, design, plan and implementation report. Opened the live-replay driver's unchanged documentation header: the repair restores its documented offline print-plan behavior. No AREA.md or other documented public behavior changed.

### Prior findings

- F3 code repair accepted: both recorded observation readers now resolve from driver ROOT, retaining consumer exclusions. Existing print-plan test passes 8/8 in `implementation/check-f3-print-plan-1795011437790-4091336.log`, read with `akrogon log`. Acceptance of its red-merge recovery record is gated by F6.
- F4 closed: both root-guard module-copy paths now include consumer-exclusions.ts, and the extract-worker proof includes it in its copied sources. `implementation/check-f4-copied-modules-1795011448463-4099751.log` shows 51/51 passing, including all prior failed guard/trust scenarios.
- F5 closed: the cleanup harness extracts the real seedFamilyConsumer, and its extractor now recognizes exported functions. `implementation/check-f5-composition-harness-1795011458026-4105189.log` shows 13/13 passing. Read the earlier `implementation/check-f5-composition-harness-1795011448993-4103089.log` too: the intermediate extraction failure was corrected before the final green run. Existing cleanup/evidence assertions are unchanged.

Configured leaf verify `7bb02c6d-edc8-4758-a135-29018735bfe9` records completed status 0 on head `43f9aaa7e41b7cdd79e4de115d197b6ab5dec1e3`, tree `e28884c23fe970e58c6c600e92214caf170a8e7d`, with `bun run framework:verify:cheap` after configured setup. No planned test, runner configuration or check was skipped, filtered or disabled. No proof-command correction occurred. The changed test/helper bytes match the repairs exercised in the green logs; no later source edits are present. No reruns by B.

### F6 — Required rejected-head reproduction is missing from merge-recovery evidence

The report's check.fix round 3 cites the original full merge failure (`bun run framework:verify` on 9079bbe702) and green focused runs after repair. It does not record a red focused reproduction of the F3 product defect on the rejected head, and does not state the focused rerun commands with their full arguments. The leaf's kept logs and timing records contain one f3-print-plan launch, exit 0; there is no rejected-head run of that reproducing command.

Consequence: the required product-repair recovery evidence is incomplete. Check-issue's re-check rule explicitly requires the reproducing command's red result on the rejected head for a product repair, plus the rerun command/arguments, bases, heads and green result. The original full-suite failure remains valid evidence but does not supply that missing focused rejected-head invocation. This is a verification-record Fix, not another product-code finding.

Repair: using the existing runner, run `bun test --isolate ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` through akrogon run-check at rejected head `9079bbe70266a3d87a831bf2cdcf1c1fe392c179`, keeping its failing output. Record that command, exact head/base and log in implementation/report.md alongside the same command's existing green repaired-head evidence. Record the full F4/F5 rerun commands and arguments too, citing their already-kept green logs. No new test, product change, machinery or full merge-suite run is requested. This missing existing-tool proof/record belongs to A under the check.repair missing-case/capture rule.

### New Test-Change trailers

Commit `43f9aaa7e41b7cdd79e4de115d197b6ab5dec1e3` adds the following trailers, each accepted against the actual red merge output and the matching repair, without changing existing expectations:

- `.claude/hooks/tests/run-with-root-state-guard.test.ts`: merge F4, copied context-acceptance-consumer.ts needs its new ./consumer-exclusions import present.
- `.claude/hooks/tests/extract-worker-reads-proof.test.ts`: merge F4, copied satellite/context consumer modules need consumer-exclusions.ts present.
- `.claude/hooks/tests/recording-driver-cleanup.test.ts`: merge F5, generated stage2 runner needs the real seedFamilyConsumer dependency.

No new Nits or operator actions. No paid or live operation ran. Request check.repair with verdict fix for F6.

## 2026-11-18 — check.repair, F6

Read the latest re-check entry and required context again. F6 is the only open Fix; the product repairs for F3–F5 were accepted in the preceding review. Current head remains `43f9aaa7e41b7cdd79e4de115d197b6ab5dec1e3`, with a clean worktree. No new code repair is required.

### Handed to A

- F6 — Existing-tool proof capture and implementation-report correction. Use `akrogon run-check` to capture `bun test --isolate ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` failing at rejected head `9079bbe70266a3d87a831bf2cdcf1c1fe392c179` on base `797448e0d4da27fa4d9833c942fe1d7f265a4d12`. Record the exact command, revision/base, failure and log beside the existing repaired-head green evidence. Add the exact F4/F5 command arguments to the report using their existing green runs. Exception: check.repair sends proof lacking only a capture runnable by the existing tools to A. No machinery, new test, product edit, full merge-suite run or operator action is needed.

No code, test or plan changes and no commits or proof reruns by B in this handoff pass. No paid/live operation or additional finding. Request check.fix for F6.

## 2026-11-18 — check.review, F6 evidence completed

Verdict: **ready**. F6 is closed, completing acceptance of F3's recovery record. F1–F5 remain closed. No new Fixes, Nits or operator actions.

Base: `797448e0d4da27fa4d9833c942fe1d7f265a4d12`. Prior reviewed and current head: `43f9aaa7e41b7cdd79e4de115d197b6ab5dec1e3`. Worktree clean; the repair diff is empty, with no new commits, trailers or branch refresh. This pass reviews only the new F6 report section and proof capture. Required context and skill references were re-read. No documented product behavior or AREA.md changed.

Read with `akrogon log` the newly captured `implementation/check-f3-print-plan-rejected-1795011736164-131455.log`: the reported rejected-head run at `9079bbe70266a3d87a831bf2cdcf1c1fe392c179` has 7 pass, 1 fail. Its print-plan case fails at buildResearchOutputs with the same excluded consumer fixture path and ENOENT as the original merge run. This completed narrow run supplies the missing rejected-head reproduction.

Read again `implementation/check-f3-print-plan-1795011437790-4091336.log`: the same `bun test --isolate ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` command passes 8/8 on the repaired inputs. The report now records the exact command and arguments, rejected/repaired heads, base, failure and log, plus full F4/F5 rerun commands linked to their previously audited green logs. The differing run-check labels do not change the executed Bun command or cases. No proof-command correction is involved.

The rejected full merge command and failing output remain recorded above and in the report. Configured leaf verification `7bb02c6d-edc8-4758-a135-29018735bfe9` remains completed with status 0 on the unchanged reviewed head and tree `e28884c23fe970e58c6c600e92214caf170a8e7d`, running framework:verify:cheap after configured setup. No code, test, fixture, helper or runner changed since the accepted green runs, so no new run is necessary in this review. Full merge verification remains the merge command's responsibility.

No reusable Nit held and no lesson write needed. B ran no paid/live operation and made no code changes or commits. Request merge with verdict ready.

## 2026-11-18 — merge attempt 4c7e1dd1, mechanical repair

Attempt: `4c7e1dd1-f34e-4d25-a8fa-92d5245965cf`.
Rebase target: `9a4b547287e48f9faf58fa5dd1b4bffbc03e8c16`.
Applied top / rejected head: `0704cb6faeb0a887ffc72367919101dd3d00291b`.
Prior reviewed head: `43f9aaa7e41b7cdd79e4de115d197b6ab5dec1e3`.
Rejected verify: `f49f34c6-c70f-4c95-b69d-02ecb5342fbb`.

Read the merge skill/shared rules, brief, design, plan, report and reviews. HEAD matched the command-applied top, and the worktree was clean. No fetch/rebase by B. The red receipt records setup 0 and `bun run framework:verify` exit 2. Read the kept output using akrogon log:

`implementation/check-verify-1795021903500-561905.log`

F7: hooks:typecheck reports `.claude/hooks/tests/backlink-capture-seeds.test.ts(6,37): error TS2307: Cannot find module '../workflow/scripts/lib/satellite-replay-consumer' or its corresponding type declarations.` The rebased compiler config now includes hook tests; the leaf's new type-only import resolves under `.claude/hooks/workflow`, but the real library lives under `.claude/workflow`. This is a leaf-caused mechanical path error, so no unrelated-red retry/known-red exception applies. The cheap stage ended by its own verdict and the staged runner did not proceed to core.

B repaired the import to `../../workflow/scripts/lib/satellite-replay-consumer` in commit `e5f8edf38`, preserving all test expectations and runtime behavior. Its Test-Change trailer cites the rejected compiler run and exact path. The merge skill permits this mechanical compiler repair. No new test, dependency, live operation or paid call is needed. Next run: `akrogon verify --attempt 4c7e1dd1-f34e-4d25-a8fa-92d5245965cf` on the repaired committed head.

Verification completed green: run `f6bf76dc-dbfa-484a-a66c-8dfb41b08abd`, command `akrogon verify --attempt 4c7e1dd1-f34e-4d25-a8fa-92d5245965cf`, repaired head `e5f8edf389f225d0588e51449fb39f9e35b9945c`, same base `9a4b547287e48f9faf58fa5dd1b4bffbc03e8c16`. Setup passed, and full `bun run framework:verify` exited 0. Kept result: `verify verify: 0 .../implementation/check-verify-1795022631753-585428.log`; log read back with akrogon log. The compiler check and backlink seed case both pass within this real merge run. F7 is closed. The retired capture-child lesson line remains removed with its Applied history on the rebased branch. No advisory failure or remaining operator action. Proceed to merged --check under this attempt.
