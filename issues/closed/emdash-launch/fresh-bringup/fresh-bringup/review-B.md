# Review B — fresh-bringup

Date: 2026-10-18
Phase: check.review (initial, blind)
Base: `ea05f1d589a86c7b1484d3b76748860281b58b64`
Reviewed head: `33be7e31b5338693693104d0301cc9fa6f88c0ac`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed all seven changed files against the brief, design, plan D1–D7, implementation report, and recorded live contracts. Debate is off, so no positions/rebuttal artifacts were expected. No peer review was read. No code or tests were changed.

The launch trace proves Access before bring-up and Builds creation. Bring-up deploys the EmDash entry, checks setup with service-token headers and manual redirects, provisions and persists missing connection/production-trigger IDs, and reuses recorded IDs. Content liveness runs after the verified import and before gate close. Smoke persistence reloads the config that prep and allocation updated.

## Verification

| Criterion | Evidence and judgment |
| --- | --- |
| 1 | Current focused deploy-core run: one connection and production trigger, persisted IDs, no preview creation, and neither create on rerun. |
| 2 | Current launch-sequence run: gate failure prevents bring-up. Traced `proveGate` → policy/readback guards → `runBringUp` → connection/trigger creation. |
| 3 | Current focused deploy-core run: setup request carries Access headers and `redirect: manual`; 302 halts with `EMDASH_ENTRY_PROOF_FAILED`. The setup read precedes claim. |
| 4 | Current launch-sequence run: verified import precedes liveness, which precedes close; login redirect halts before close; configured routes and smoke are retained. Bring-up no longer probes the empty home route. |
| 5 | Read back the successful live log, `implementation/live-report.json`, and `implementation/live-launch.json`: newly persisted connection `f8bddaec-7f86-493d-a13b-3e247b6b809d`, production trigger `10a47464-8d28-4445-aaf7-e64276476d12`, trigger list count 1, D1 `26b6afb0-914e-4cf5-a1d4-4d4482111efd` in ENAM, verified import, liveness 200, then gate close. |
| 6 | Successful live cleanup records trigger list 0, terminal successful build, second connection DELETE 404/12022, Access ID/name absence, Worker 404/10007, D1 404/7404, KV/R2 list absence, and GitHub GET 404. The earlier failed readiness run also records cleanup of its allocated resources and gate. Inspected inventory recovery and cleanup ordering, including the pending-build stop. |

Current runs, performed because the earlier focused runs predated the final deploy-core retry change:

- `check review-b-final-sensors: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/fresh-bringup/fresh-bringup/implementation/check-review-b-final-sensors-1792335905139-3914165.log` — planned `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'fresh bring-up'`, 3 pass, 0 fail.
- `check review-b-final-launch: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/fresh-bringup/fresh-bringup/implementation/check-review-b-final-launch-1792335906040-3914481.log` — planned full launch-sequence file, 37 pass, 0 fail.

Both logs were read back with `akrogon log`. Dependency setup used the configured frozen install under the install lock (`check review-b-test-setup: 0`, `implementation/check-review-b-test-setup-1792335883684-3907885.log`).

Existing evidence read back with `akrogon log`:

- `check fresh-bringup-live-6: 0`, `implementation/check-fresh-bringup-live-6-1792335713228-3596281.log`. Script mtime 14:53:46Z and deploy-core mtime 14:37:24Z precede this run's 14:53:52Z start, so the run covers their final saved contents even though those changes were committed at 15:02Z. No live mutation was repeated during review. The implementation run used the readiness grant's Cloudflare/GitHub identities and throwaway inventory, with no retained external resources reported.
- Failed readiness run: `implementation/check-fresh-bringup-live-3-1792334231404-3032590.log`, showing the cold transport timeout and cleanup before the retry repair.
- Required `akrogon verify` cheap check: `implementation/check-cheap-1792335808751-3870896.log`, green in the implementation receipt/report. No required check command, runner configuration, fixture, or test was disabled or filtered by the diff. The focused criterion filter is the plan's specified command, not a replacement for the required check.
- Red criterion evidence: `implementation/check-fresh-bringup-c1-c3-deploy-core-1792332695871-2437583.log` (three actual failing tests), `implementation/check-fresh-bringup-c2-c4-launch-1792332699234-2438902.log` (missing post-import probe), and `implementation/check-fresh-bringup-c4-redirect-1792332701188-2439507.log` (launch incorrectly succeeds on redirect). The first malformed Bun invocation is not counted as red test evidence.

## Test-Change trailers

Listed from `ea05f1d589a86c7b1484d3b76748860281b58b64..HEAD`, using the installed akrogon `src/test-files.ts` path rule:

1. `c36478bdf`: `Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts new tests for criteria 2 and 4 (fresh-bringup plan.synthesis, Tamdoma/tamdoma-framework#237): post-import liveness ordering, login-redirect halt, gate-proof ordering; fetch/deps stubs extended to record redirect mode and liveness routes`
2. `c36478bdf`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts new tests for criteria 1, 3 and 4 (fresh-bringup plan.synthesis, Tamdoma/tamdoma-framework#236): Builds provisioning on empty builds block, setup-readiness redirect manual, checkLiveness redirect manual`
3. `20168e59a`: `Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts corrected expectations against the new product contract: launchJson gains the liveness key (fresh-bringup criterion 4); d1-location criterion-6 stubs connectRepository/listBuildTokens/createBuildTrigger and the /_emdash/admin/setup fetch route since bring-up now provisions wiring and proves readiness (fresh-bringup criteria 1, 3), so both runs resolve instead of halting INVALID_CONFIG`
4. `33be7e31b`: `Test-Change: .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts corrected against the real launch contract after three live attempts: deploy config lives at spec/workspaces/<w>/infrastructure with the registry at the derived shared path; compatibility_date stays quoted so js-yaml never re-reads it as a Date; the kit seed drops redirects so the import TARGET_NOT_EMPTY guard holds; a local fill on localId emdash-src records real entry ids into src/emdash/entry-ids.json before export`

The first two add criterion tests and extend their boundary stubs. The third removes the obsolete missing-wiring halt expectation while retaining D1 allocation/rerun assertions, and adds the required liveness evidence key. The fourth corrects the new live fixture to the exercised launch/import contracts. The cited sources support these changes. No past-regression assertion was dropped without replacement coverage.

## Documentation and scope

Opened the reference index, affected skill documentation, and the launch, builds-wiring, and workers-dev-liveness subroutine pages. The changed skill rows describe the new provisioning and post-import liveness behavior. Generic subroutine prose remains interpreted with the parent skill's explicit EmDash exception. No AREA.md files or lesson removals occur in this diff. No reusable Nit is held.

Review inspection logs: `check review-b-context: 0`, `check review-b-diff: 0`, `check review-b-proof-files: 0`, `check review-b-runtime-context: 0`, `check review-b-boundaries: 0`, `check review-b-timing: 0`, and `check review-b-reference-check: 0`, all retained under `implementation/`. Two inspection wrappers ended nonzero because an optional `rg` found no files and an initial skill-reference path used the symlink parent; neither ran a product check. The reference was subsequently read from the resolved release path.

## Merge — 2026-10-18

Attempt: `44a6f76a-daf2-4bce-b35e-60037dc7226c`. Applied top: `8e1c875b0883258fe6ae06848ca8e830a8621d8b`, built on `93a42394de40910089e6c379c453caab337e49bc`. No members were supplied. The worktree was clean at the supplied top. B did not fetch, rebase, or commit.

`git range-diff ea05f1d589a86c7b1484d3b76748860281b58b64..33be7e31b5338693693104d0301cc9fa6f88c0ac 93a42394de40910089e6c379c453caab337e49bc..8e1c875b0883258fe6ae06848ca8e830a8621d8b` shows all eight patches unchanged. Evidence read back: `check merge-b-integration: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/fresh-bringup/fresh-bringup/implementation/check-merge-b-integration-1792336386974-4078595.log`.

Re-read the leaf brief, design, plan, implementation report, both reviews, completion owner's ISSUE.md, epic EPIC.md, and every leaf brief under the epic. A's two deferred concerns do not change the accepted review verdicts.

Operator instruction during this pass: no further `claude -p` runs, live replays, or live proofs. Use offline checks and recorded evidence only. No live proof or replay was started by this merge seat. Existing live evidence remains the proof for criteria 5–6.

`akrogon verify --attempt 44a6f76a-daf2-4bce-b35e-60037dc7226c` exited 0: `verify merge 8e1c875b0883258fe6ae06848ca8e830a8621d8b: green`. Required merge command `verify` exited 0, with log `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/fresh-bringup/fresh-bringup/implementation/check-verify-1792337225552-4052867.log`, read back with `akrogon log`. This is the configured `bun run framework:verify` under frozen dependency setup and own-modules guard. `cheap` is covered by that merge command per `merge_covers`. No advisory commands are configured. No repair or rerun was needed. Active storefront browser tests were confirmed to use committed local fixtures; the run's process group had no Claude process at inspection.

`merged --check --attempt 44a6f76a-daf2-4bce-b35e-60037dc7226c` returned `ok`. The subsequent merged call exited 0 with `rerun tested=8e1c875b0883258fe6ae06848ca8e830a8621d8b pushed=6e75ea0fe495c66f1c31c22fccde5a13b6c0ae19`: the command restacked onto the advanced remote tip and requires verification of the new head before pushing. This was not a completed merge.

Restacked base: `67686688f3790c9450e6fcbe3a1f0dae879c8b3c`. Restacked head: `6e75ea0fe495c66f1c31c22fccde5a13b6c0ae19`. Worktree remains clean, and the range-diff again shows all eight patches unchanged: `check merge-b-restack: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/fresh-bringup/fresh-bringup/implementation/check-merge-b-restack-1792337266436-914576.log`, read back with `akrogon log`. The required offline verification was started again under the same attempt.

Restack verification completed: `akrogon verify --attempt 44a6f76a-daf2-4bce-b35e-60037dc7226c` exited 0 with `verify merge 6e75ea0fe495c66f1c31c22fccde5a13b6c0ae19: green`. Required merge check: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/fresh-bringup/fresh-bringup/implementation/check-verify-1792338078750-909145.log`, read back with `akrogon log`. No live proofs, live replays, or Claude print runs were added. No repair was needed.

Final `merged --check` returned `ok`. The final merged call exited 0 and printed `moved merged` and `deployed 67686688f379..6e75ea0fe495`. The leaf is merged. No `issue complete` or `epic complete` line was emitted, so no completion broadcast was due.
