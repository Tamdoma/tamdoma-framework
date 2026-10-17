# Implementation report: pilot-trials

Latest pass: check.repair complete at f9c8480e91e79fb61b2a77cf5a86398058ba7afa. The final section supersedes earlier proof/round records and the initial F9 limitation. All fixes and required checks pass.

All `check` lines cite logs in this folder (`implementation/`). Evidence directories sit under `/home/ivan/.akrogon/worktrees/framework/pilot-trials/.temp/pilot-trials/`.

## Base and head
- Refresh at implement start: base `866a435b4` to `4e003b675`, head `4ca4b5aa4` to `1d9ac50ec`, no conflict (plan N3).
- Final refresh: base `4e003b675` to `a121eee1d`, head `603d7ce95` to `285d7aa34`. One conflict in `run-satellite-live-replay.ts`: main removed `clearPendingLogReads` (plan open limitation). It was resolved by keeping this leaf's `runReplayPrefix` split and dropping the removed call. After it: `check rebased-trial-tests: 0` (40 pass), `check cheap: 0 check-cheap-1792176363099-1410343.log` (25 s).
- Main's movement changed the hook engine, `pretool-skill.ts`, `pending-log-read.ts` and the orchestrator docs, which every live trial reads. So the three live proofs were rerun on `285d7aa34`, and the scratch revision was rebuilt as `pilot-trials-c7-disabled-v3` at `a3c301bb708dd4a8aad185312f842b2966991c4f` (the same two scratch commits on `285d7aa34`).
- Committed head handed off: `7172629d3` on base `a121eee1d`. It is a trailer-only empty commit citing the 12 trial fixture files, on top of `d6373b99b40951955df061314048b4155ed77897`, the last code commit and the head `akrogon verify` ran on. A fetch after the last code commit showed main unmoved.

## Changed files and reasons
1. `lib/satellite-replay-consumer.ts`: a consumer is a `git archive` of a named revision, and the `~/.claude.json` trust write runs under a file lock (criterion 3).
2. `lib/satellite-trial-ledger.ts`: collects Skill attempts from the session and hook captures, links answers and gate repairs, groups repair rounds and adds trial-stop lines (criterion 4).
3. `lib/satellite-trial-cases.ts` and `fixtures/pilot-trials/cases/*.json`: the case schema, the built-in cases C1, C1b and C2 to C7, plants and `judgeProbe` (criterion 2).
4. `lib/satellite-trial.ts`, `trial-segment-guard.ts`, `fixtures/pilot-trials/{orchestrator-prompt.md,trial-settings.template.json,limits.json}`: launch, env allowlist, fixed argv and tools, segment guard, grace, time limit, receipt check and fork-cost coverage (criteria 1, 5, 6, 7 and 8).
5. `run-satellite-live-replay.ts`: the `trial` route, its usage text and `runTrial`.
6. `fixtures/pilot-trials/snapshot/manifest.json` and `cases/C3.json`: the recorded pre-segment snapshot and the C3 providers from a real `build-providers.ts` run (N10).
7. `.claude/workflow/AREA.md`: one line for trial mode. No other doc is affected.
8. Four test files: planned tests (`1d9ac50ec`) plus six reproduction cases (F1, F3, F5, F6, F7, F8).

## In-branch fixes for proven bugs
Each reproduction ran red on the head before its fix and was committed first with a `Test-Change:` trailer.

| Bug | Source | Repro commit and red | Fix commit and green |
|---|---|---|---|
| F1 a gate-caught plant judged undecided (repairs.json finding shape) | `verify-network.ts` finding shape | `05dac209a`, `check repro-gate-caught: 1` | `50f3a3359`, `check lane-fix-tests: 0` |
| F2 a half-written capture crashed the probe poll | live poll | none, a runner-only change with no unit boundary | `fcdfb5ae7`, proved by every later live probe polling to its end |
| F3 a session returning before segment end had no trial stop | probe `f6d60ecde31f-probe-C7-20261016T150239731Z-85e20b` | `c30fec465`, `check repro-returned-early: 1` | `495a4dc3b`, `check u6fix-tests: 0`, `check lane-u6-tests: 0` |
| F4 consumer held `.env.example` and two `.env.development` files | measured trial consumer, `find -name '.env*'` | none (live proof below) | `4864425f6`, `check u6-env-tests: 0`, `check u6-env-typecheck: 0` |
| F5 the ledger missed a live gate's `repairs.json` (rooted paths, `_variant-review` dir) | probe `67beacbd876d-probe-C7-20261016T150237949Z-781e8e` | `7dd1b1db0`, `check repro-live-gate-dir: 1` | `d5c645fdf`, `check lane-u7-tests: 0` |
| F6 a trial stop with every attempt ok counted 0 rounds | probe `f6d60ecde31f-probe-C7-20261016T163628714Z-d17fed` | `3d78a7fb5`, `check repro-stop-no-failure: 1`, `check lane-pick-0e9ebc2c8: 1` | `eb5f5c99f`, `check lane-pick-3502d9e79: 0` |
| F7 a second gate run overwrote the first run's `repairs.json` | probe `d5c645fdf9bc-probe-C7-20261016T163626797Z-d07d6b` | `fea05db02` (was `830354317` before the refresh), `check repro-gate-rerun-overwrite: 1`, `check lane-pick-5ada4a369: 1` | `285d7aa34` (was `603d7ce95`), `check lane-pick-11f470085: 0` (40 pass) |
| F8 a repair handoff read its gate link from the rewritten shared `repairs.json`, so the repair answered nothing | probe `285d7aa34cba-probe-C7-20261016T184622250Z-ddb7de` (repair r1 envelope naming `content-verify-2`, rounds 0) | `211ba4729`, `check repro-repair-envelope-rerun: 1` | `d6373b99b` (worker u10 `c8039848d`), `check u10fix-tests: 0`, `check u10fix-typecheck: 0`, `check lane-u10-tests: 0` (41 pass) |

Commit ids in this table before F8 are pre-refresh ids. The refresh rebased them onto `a121eee1d`. The F8 fix is `d6373b99b`.

Which live receipts stand:
- The three final live runs ran on `285d7aa34`, after every fix but F8. F8 changes only how a repair handoff's gate link is read.
  - The measured run has no repair handoff, so its receipt is unchanged by F8.
  - The probe outcomes come from gate receipts (F7 path), not from repair links. So `caught` and `escaped` stand. The head probe's `rounds: 0` is an undercount, and its true count is 1 (repair r1 answering `content-verify-1`). Re-collecting cannot fix it, because that run's live envelope is already rewritten.
  - F8 also merged the gate receipt copy into one helper. That path is covered by the F5 and F7 reproduction cases, both green at `d6373b99b`. The live runs were therefore not rerun after F8.
- Runs before `285d7aa34` are superseded and kept only as the evidence for F3 to F8 and N12.

## Proofs
Unit commands run from the worktree root.

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 2, 4, 5, 6, 7, 8 (unit), 3 (unit) | `bun test` on the four trial test files | `d6373b99b` | 41 pass, 0 fail, `check lane-u10-tests: 0 check-lane-u10-tests-1792180185204-2538921.log` |
| all | cheap check (install, own-modules guard, `framework:verify:cheap`) | `d6373b99b` | `check cheap: 0 check-cheap-1792180222591-2554723.log` |
| 1, 8 | `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --kind measured --revision HEAD` | `285d7aa34` | `check r2-measured-head: 0 check-r2-measured-head-1792179105640-1417579.log`, see Measured trial |
| 2 | `... trial --kind probe --case C7 --revision HEAD` | `285d7aa34` | `check r2-probe-c7-head: 0 check-r2-probe-c7-head-1792179966673-1417774.log`, `caught` at content-verify |
| 2 | `... trial --kind probe --case C7 --revision a3c301bb708dd4a8aad185312f842b2966991c4f` | runner `285d7aa34` | `check r2-probe-c7-disabled: 0 check-r2-probe-c7-disabled-1792179592816-1418161.log`, `escaped` naming C7 |
| 3 | live side-by-side trials, consumer hash lists, trust entries | see Concurrency | see Concurrency |
| 6 | `find <consumer> -name '.env*'` | `d5c645fdf` and later | 0 files in every trial consumer from `d5c645fdf` on, including the three `285d7aa34` runs |
| final | `akrogon verify` | `d6373b99b` | `verify leaf d6373b99b40951955df061314048b4155ed77897: green`, `verify cheap: 0 check-cheap-1792180258822-2585056.log`, 37 s |

## Measured trial (criteria 1 and 8)
Final proof on `285d7aa34`: evidence `285d7aa34cba-measured-none-20261016T184620613Z-d1a1c9`, `check r2-measured-head: 0 check-r2-measured-head-1792179105640-1417579.log`.
- End `returned` at `network-photo-gate` (left content-verify). Wall 2714 s (shell 2725 s). Rounds 0. `incomplete_evidence: []`. 46 log-read calls.
- Every segment skill was admitted: arch-plan-satellite-network, write-satellite-content (content-prep, content-finalize, content-verify), meta-batch-slot-6 to 10 (content-writing writers), write-review-copy. The guard denied nothing.
- `system/init`: tools Bash, Edit, Glob, Grep, Read, Skill, TaskStop, WebFetch, WebSearch, Write; model `claude-opus-5-5`; permissionMode `bypassPermissions`.
- Cost $12.8023, complete. It does not cover Skill fork children (`covers_fork_children: false`). The fork-child estimate is $11.50, priced at the parent's per-model rate, so the true total is above the figure.
- Ran under `limit_minutes: 90`. The later-limit rule stated before it ran (N1) is `ceil10(2 × wall minutes)` capped at 90. 45.2 minutes gives 100, so later trials use 90.
- Earlier measured run on `67beacbd8` (`67beacbd876d-measured-none-20261016T150236352Z-ed89c6`, `check u6-measured-head: 0`): returned at `network-photo-gate`, wall 3239 s, rounds 2 (two answered pending-log refusals at content-finalize), $14.2443, fork children $12.64 not covered. It gave the same later limit (90).
- Known limit: the write-satellite-batch writers run one after another, since `claude -p` runs same-turn forked Skill calls serially (lesson 2026-09-26). This is the same in both arms.

## Probe C7 (criterion 2)
- N12: the C7 plant edits the page after its hashes are recorded. So the head catches it with `body_hash_mismatch` and `unknown_proper_noun`, and turning off `unknown_proper_noun` alone left it caught by the two hash checks (`f6d60ecde31f-probe-C7-20261016T164025891Z-d25425`, `check u7-probe-c7-disabled-2: 0`, wall 3754 s, outcome `caught`, code `body_hash_mismatch`). The disabled revision now turns off all three checks: scratch branch `pilot-trials-c7-disabled-v2` at `8c06582c9d48911dea25cf5a9b1b00b17de339af`, off `603d7ce95`, never merged. The first scratch branch `pilot-trials-c7-disabled` at `f6d60ecde31fc4f9cdf6a583599db3e5c2f9e46f` disabled only `unknown_proper_noun`.
- Pair on `603d7ce95`, before the final refresh:
  - Head: `603d7ce9511b-probe-C7-20261016T174554703Z-23ef71`, `check u9-probe-c7-head: 0`, wall 3525 s. Outcome `caught`, step content-verify, code `body_hash_mismatch`. Codes on `site-1/rita-ranch`: `body_hash_mismatch`, `anchor_judgment_body_mismatch`, `unknown_proper_noun`. Rounds 1, cost $16.87.
  - Disabled (`8c06582c9`): `8c06582c9d48-probe-C7-20261016T174555976Z-aea94e`, `check u9-probe-c7-disabled: 0`, wall 3403 s. Outcome `escaped`, case C7. content-verify passed with 0 findings and the workspace reached `network-photo-gate`. Rounds 0, cost $14.16.
- Final pair on `285d7aa34`, started side by side with the measured trial at 18:46Z:
  - Head: `285d7aa34cba-probe-C7-20261016T184622250Z-ddb7de`, wall 3569 s. Outcome `caught`, step content-verify, code `body_hash_mismatch`. The first gate run's codes on `site-1/rita-ranch` were `body_hash_mismatch`, `anchor_judgment_body_mismatch` and `unknown_proper_noun`. It ended `grace-kill` after the probe was decided, with cost `null`, `complete: false` (criterion 7 live). `incomplete_evidence` names `toolu_01F2yq2Tx8zYSLUEfpfRo5UP`, a Skill call cut off by the grace kill (see F9). Its `rounds: 0` is an undercount from F8.
  - Disabled (`a3c301bb7`): `a3c301bb708d-probe-C7-20261016T184624074Z-1e0459`, wall 3201 s. Outcome `escaped`, case C7. content-verify passed with 0 findings and the workspace reached `network-photo-gate`. Rounds 0, cost $14.41.
- The run-time case file path and the malformed-case refusal are proved by `satellite-trial-cases.test.ts` (in the 41-pass run).

## Concurrency (criterion 3)
- `u7-probe-c7-head` (consumer revision `d5c645fdf`) and `u7-probe-c7-disabled-2` (`f6d60ecde`) ran side by side, from 16:36Z and 16:40Z to 17:35Z and 17:43Z. Each had its own consumer, state, artifact root and evidence directory under its own evidence directory.
- The finished head consumer's file hash list (78124 files, `.git` excluded) was taken at 17:40:49Z while disabled-2 still ran and again at 17:44:39Z after it ended. It was unchanged: `check c3-head-consumer-hash-before: 0`, `check c3-head-consumer-hash-after: 0`.
- After all trials ended, `~/.claude.json` held all 7 trial consumer entries: `check c3-trust-entries: 0 check-c3-trust-entries-1792172679574-749313.log`.
- The `603d7ce95` pair (head and `8c06582c9`) started 1 s apart at 17:45:55Z. The disabled consumer, finished first, kept the same hash list (78114 files) from 18:42:57Z, while the head probe still ran, to 18:45:02Z after it ended: `check c3-off-consumer-hash-before: 0`, `check c3-off-consumer-hash-after: 0`. Both trust entries were kept: `check c3-trust-entries-final: 0`.
- Final trio on `285d7aa34` (measured, head probe and `a3c301bb7` probe) started at 18:46:20Z, 18:46:22Z and 18:46:24Z. The measured consumer, finished first, kept the same hash list (78193 files) from 19:32:01Z, while both probes still ran, to 19:47:21Z after both ended: `check c3-r2-measured-hash-before: 0`, `check c3-r2-measured-hash-after: 0`. All three trust entries were kept: `check c3-r2-trust-entries: 0`.
- The hash window covers only the last part of the other run. A change made by one trial early in the other's run would not show.

## Wall times
| Run | Wall |
|---|---|
| u6-measured-head | 3239 s |
| u6-probe-c7-head | 5405 s (time limit) |
| u6-probe-c7-disabled | 2834 s |
| u7-probe-c7-head | 3516 s |
| u7-probe-c7-disabled | 202 s |
| u7-probe-c7-disabled-2 | 3754 s |
| u9-probe-c7-head | 3525 s |
| u9-probe-c7-disabled | 3403 s |
| r2-measured-head | 2714 s |
| r2-probe-c7-head | 3569 s |
| r2-probe-c7-disabled | 3201 s |
| cheap check | 26 s |

## Observed agent and environment variance
- The b13 worker session record had no end marker, so the orchestrator stopped to ask about effort evidence (`f6d60ecde31f-probe-C7-20261016T150239731Z-85e20b`).
- content-prep stopped twice on a malformed log line in the residue checker (problem `4507cf89a2dd8942`, `f6d60ecde31f-probe-C7-20261016T163628714Z-d17fed`).
- The batch prompt's hash command calls `injectDilutors`, which `content-weaver-contract.ts` does not export. Workers used the no-inject variant and assembly accepted the hashes.
- The `phase-sequence` rule refuses `write-satellite-batch` during content-verify (it ignores `repairs_with`), so a content-verify repair worker cannot run. This is upstream, outside this leaf. A probe ends once its case is decided, so the probe outcome does not depend on it.

## Known limitations
- U4: the phase read-back uses `readEffectivePhaseSnapshot` plus `getCheckpointGate`. D7 consumer cleanup deletes more than the named list. C3 has no `endWhen` (it is an alternative-plan case). `settings_identity` is constant across trials. Fork-cost coverage matches by model name. The guard fails closed with `TRIAL_GUARD_FAILED`.
- C3 (N10): every valid ranking keeps the same provider order on the recorded observations, so C3 differs in criterion and evidence values, not order.
- F7 fix: `onPoll` also runs during grace. A receipt overwritten before any 5 s poll sees it is lost. No test covers the `runTrial` wiring of `onPoll`. The live head probe exercises it.
- Writers run one after another (B1 O1), the same in both arms.
- F9 (not fixed): a Skill call still running when the grace kill ends the session has no post-tool capture. The ledger labels it `refused` with no block line, which puts it in `incomplete_evidence` (seen as `toolu_01F2yq2Tx8zYSLUEfpfRo5UP` in the final head probe). The trial is correctly marked incomplete and the call is named, but the label says refused when the call was cut off. It changes no round or probe outcome.
- F8 fix: the envelope is copied at the first poll after the repair dispatch is captured. A gate rerun inside that 5 s window would still be lost. A half-written envelope and the YAML envelope form are checked by reading the code only.
- The disabled-check revision turns off three verify checks (N12), because the C7 plant edits the page after its hashes are recorded.

## Unverified criteria
- No criterion is unproven.
- Criterion 3's file-isolation check covers only the window after the first trial of each set finished. A change one trial made to another's consumer earlier in the run would not show.
- Criterion 4's live round counts are undercounted on the final head probe (F8, fixed after that run). Criterion 4 is proved by the unit cases.
- The planned criterion 3 pair was HEAD and `866a435b4`. The base moved (N3 and the final refresh), so the live pairs used HEAD and the scratch revisions, which are different revisions as the criterion asks.

## check.repair 2026-10-16

Code head 5db980a76dbcd201daa0beee34698c8a4015827d. Metadata-only HEAD 9d098b9b3 has the identical tree.

- F1 / F-A1: the 110 recorded snapshot members are committed unchanged. The archive-restore reproduction fails before the fix and passes after it. All 110 shas match the original manifest.
- F2: admitted loader failures preserve the known loader code, file and diagnostic, including result FAILED logs. C1 using the real providers loader is recorded caught at content-prep with PROVIDERS_SCHEMA_INVALID.
- F3: a no-result exit after segment/probe completion keeps incomplete cost without adding a stop round.
- F-A2 / initial report F9: a killed call with actual task_started evidence is admitted/cut-off, not a missing-block refusal. Re-collecting the original recorded call gives no incomplete evidence. Calls without worker-start evidence retain missing-block diagnostics.

Each fix has a red reproduction commit followed by its own fix commit. Review-B.md records those commits and kept red/green logs. Original planned four-file proof plus the four new reproductions: 45 pass, 0 fail, `check repair-trial-tests: 0 check-repair-trial-tests-1792181263813-2862454.log`. Typecheck also passes.

Current live C7 head proof: `check repair-live-c7-head: 0 check-repair-live-c7-head-1792184557831-2866298.log`, evidence 5db980a76dbc-probe-C7-20261016T200852788Z-69bd7c. Caught at content-verify with body_hash_mismatch. Returned at network-photo-gate after 3217 seconds. Rounds 1, incomplete_evidence []. Parent cost $15.7434765 complete; Skill fork children are not covered (child estimate $14.3515133). Log-read calls 49. The serial-writer limit remains the same for both arms.

First measured rerun stopped in existing effort-evidence machinery at content-writing after 2718 seconds, with one stop round and no incomplete evidence. Parent cost $10.4049631, fork children not covered. Its exit-zero receipt is not criterion-1 success. The exact measured command is being retried once without changing any gate or setting.

First disabled C7 rerun returned at content-verify after 2849 seconds. The gate passed with no repairs, but the orchestrator independently found the planted sentence and refused to close the phase. Probe outcome undecided, one stop round, no incomplete evidence, parent cost $13.8062152 with fork children not covered. It does not prove escape. The same command and disabled revision are being retried once.

The full phase/reason and kept logs for both stopped trials are in review-B.md. No successful outcome is claimed for either stopped run.

## Final check.repair result, 2026-10-17

Final committed head f9c8480e91e79fb61b2a77cf5a86398058ba7afa. Worktree clean. F1/F-A1, F2, F3 and F-A2 are fixed as recorded above. A fifth real defect, F4, was found in the successful measured retry: a PARTIAL finalize failure repaired through r2-b6 and a fresh finalize handoff was recorded as ok/zero rounds. Reproduction f80ad2477 is red before fix 0c644f9d3. Follow-up f9c8480e9 places the identical recording in the existing stripped machinery tree. The final collector recognizes PARTIAL and links declared work scopes across fresh IDs and the upstream unit repair. The real three-call source now forms one round.

Final original planned test command plus five reproductions: **46 pass, 0 fail**, `check repair-final-proof: 0 check-repair-final-proof-1792188683688-3316414.log`. Final `akrogon verify` is green on f9c8480e91e79fb61b2a77cf5a86398058ba7afa, `verify cheap: 0 check-cheap-1792188726493-3317399.log`. No merge_checks ran.

### Current live outcomes

- Measured retry at 9d098b9b3: returned at network-photo-gate, **3061 s**, parent **$13.8137135**, complete. Skill fork children are **not covered** (child estimate $12.3336227). 54 log-read calls. Finite limit 90 minutes. The pre-stated ceil10(2 × wall minutes) rule capped at 90 yields **90 minutes for later trials**. Writers still run serially, the same in both arms. `check repair-live-measured-retry: 0 check-repair-live-measured-retry-1792187238200-3059744.log`.
- C7 head at 5db980a76: **caught**, content-verify, body_hash_mismatch, returned at network-photo-gate, 3217 s, parent $15.7434765 complete, children not covered. `check repair-live-c7-head: 0 check-repair-live-c7-head-1792184557831-2866298.log`.
- C7 disabled retry: **escaped**, named C7, returned at network-photo-gate, 3597 s. Runner 9d098b9b3, disabled consumer 4c1be1c3da5b21ac7046812871f7d5d66ef8cdf1. Parent $15.808211 complete, children not covered (child estimate $14.4886401). `check repair-live-c7-disabled-retry: 0 check-repair-live-c7-disabled-retry-1792187951012-3076143.log`.

Both retry commands are marked **inconsistent** against their first non-passing runs, whose stops, costs and evidence remain above. No gate or setting was changed to make them pass.

### Ledger correction and proof lineage

Do not use the successful measured retry's original `rounds: 0`. **Its correct count is 1**, proved from its actual PARTIAL log, unit repair and fresh finalize handoff by the final-head collector. `check repair-ledger-replay: 0 check-repair-ledger-replay-1792188681210-3316339.log` reruns collection and linking against all five real session/capture sets, with temporary capture copies. It checks unchanged probe outcome/step/code and the actual F4 answer links. All replayed trials have incomplete_evidence []. Corrected counts: measured retry 1, C7 head 1, disabled retry 0. Original receipts/captures are preserved. Current derived ledgers are `implementation/repair-recollected-*.jsonl`; replay source is `implementation/repair-ledger-replay.ts`.

Model execution revisions and final collector revision are recorded separately. After the measured retry, the only changed files are the ledger module, its test and its recorded fixture, all under existing consumer machinery exclusions. `check repair-consumer-input-delta: 0 check-repair-consumer-input-delta-1792188866843-3328599.log` confirms zero changed agent-visible segment inputs. Prompt, settings, environment, guard, launch, phases, snapshot and cost collection are unchanged. Thus model/phase/cost observations are retained, and the changed ledger boundary is re-proved by exact retained-capture replay plus the planned tests at final head. No claim is made that the model session itself ran at the later collector SHA.

### Isolation and limits

`check repair-isolation-trust: 0 check-repair-isolation-trust-1792188716650-3319172.log`: all five trust entries remain; every consumer has zero .env* files; all 78,216 paths of the first finished consumer are byte-identical while siblings run versus after all end. The window still begins after that consumer finished, so an earlier transient cross-write is not excluded by this hash comparison alone.

Known limits remain serial writers, parent-only cost with separately stated child estimate, CLI version held in init rather than its own identity hash, and the finite isolation hash window. The initial F9 cut-off/refusal defect is repaired. No outstanding Fix, operator action or A handoff remains.

See review-B.md for every repair commit, kept red/green proof and final verification receipt.
