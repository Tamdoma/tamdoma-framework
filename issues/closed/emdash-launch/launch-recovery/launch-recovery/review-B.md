# Review B — 2026-10-18

Verdict: **fix**.

Base: `b996684fc554f5b5d0aa889a8be032801f3a8889`.
Reviewed head: `34d6b2228b3173c60e6472ceb4213b4489c7e40d`.
Initial blind review. No peer review read. Debate artifacts are absent as expected for `debate: no`.

## Fixes

### F1. Preserve the verified-import recovery path

Location: `.claude/skills/dev-build-emdash/scripts/launch-core.ts:1048-1079`, and the replaced verified-import case in `test/launch-sequence.test.ts:861`.

Real source: `runLaunch` writes a verified import into `launch.json` at lines 871-873, then performs liveness and config-sync work before `closeGate`. A liveness failure or process interruption in that window leaves a successfully imported Worker and an open gate. The existing recovery command is the instructed next action (`openGate` also refuses to proceed while that record is open).

Consequence: recovery now deploys the inert placeholder over that imported site, deletes its production trigger, and closes Access with the placeholder public. It previously closed the gate without replacing the imported site. `launchData` is read but never used to preserve this path.

Contract: plan D1 explicitly preserves `launch.json.import.verification === "verified"` as a straight `closeGate` early exit. The brief scopes placeholder recovery to bring-up that did **not** reach verified import. No implementation note authorizes changing this behavior.

Proof: a temporary copy of the existing recovery fixture, given an open worker gate and a verified import, expected only `closeGate`. Actual calls included `deployPlaceholder`, deployment/build reads and trigger deletion before close. Both production control flow and the probe establish the defect, rather than the fixture supplying an otherwise unreachable state.

`check review-contract-probes-actual: 1 implementation/check-review-contract-probes-actual-1792348037645-2604750.log` (read back with `akrogon log`).

Repair: restore the verified-import early exit and its worker-kind regression test. Changing the old verified-import test into a paths-kind test removed coverage of a still-required behavior. The `403fe9720` trailer's claim that all worker-kind records must run the chain contradicts D1 and is not a valid source for that expectation change.

### F2. Drain initially pending builds after disabling their trigger

Location: `.claude/skills/dev-build-emdash/scripts/launch-core.ts:1087-1090`; pending-state cases in `test/launch-recovery.test.ts:286-305`.

Real source: recovery is explicitly invoked after an interrupted bring-up, which can leave a queued, initializing or running Workers Build. The brief's criterion 2 names these states directly. A normal repository push can also leave a build running when recovery begins.

Consequence: a pending row in the first build read immediately throws before trigger deletion and before any bounded poll. Even a build that finishes on the next read cannot recover in this invocation. The trigger remains enabled and can produce more builds. The six tests labelled "pending at the poll bound" pass on that immediate refusal without reaching the bound or asserting deletion, so they do not prove the required outcome.

Contract: brief criterion 2 and design "Order at recovery" require trigger deletion and its empty read, then bounded complete build polling, with failure when a build is **still** pending at the bound. The plan's diagnostic pre-delete read does not authorize an immediate pending-state refusal.

Proof: the existing recovery fixture was supplied build reads `running -> running -> success`, representing the named in-flight-build scenario. It failed at `builds still running before trigger delete`, with no trigger deletion or sleep, instead of draining and closing. The same kept probe log above records this failure.

Repair: retain the pre-read if needed for race evidence, but delete/read back triggers and poll pending builds before deciding the bound was exceeded. Strengthen the named state cases to observe deletion and exhaustion, and cover a pending build becoming terminal within the bound.

## Verification

- Required check: read back `implementation/check-cheap-1792347851313-2498359.log`, which is green on the reviewed head. `akrogon verify --known-red` exited 0 and reused receipt `ae3b6d6c-e215-434a-84ae-555cebda377e`, tree `5f91e991b8d4c3216176f688c32359b30a3a1a4c`. No code changed during review.
- Current planned per-file evidence was read back: recovery 19 pass (`check-test-launch-recovery-green2-1792347783549-2446913.log`), launch sequence 33 pass (`check-test-launch-sequence-green2-1792347785760-2448445.log`), placeholder 1 pass (`check-test-placeholder-worker-green2-1792347785937-2454076.log`). These runs include the latest test/helper changes. Green does not cover F1/F2's missing assertions.
- CLI file: the reported `route-cli launch writes launch.json on stubbed success` failure was retried unchanged. `check review-route-cli-retry: 1 implementation/check-review-route-cli-retry-1792348012382-2593807.log`. A fresh detached checkout of the base ran the same file: `check review-route-cli-base-actual: 1 implementation/check-review-route-cli-base-actual-1792348084123-2615129.log`. Both logs were read back and contain the same real test failure, `LIVENESS_HTTP_ERROR` on `/` returning 404, with 19 pass/1 fail. The unchanged base stub omits `/`, and the unchanged liveness boundary produces the same error. This is pre-existing, not a leaf Fix. The required checks remain green. The first base attempt used an already-cleaned run directory and is not test evidence.
- Review probes: `check review-contract-probes-actual: 1 implementation/check-review-contract-probes-actual-1792348037645-2604750.log`, two contract failures grounded above. The earlier empty `review-contract-probes` log did not execute tests and is not evidence. Temporary probe files and detached checkouts were removed.
- Setup ran under the configured install lock before the actual dependency-using probes. Worktree remains clean at the reviewed head. No commits or live mutations were made.

## Criteria, docs and scope

C1/C3's placeholder/route/serving checks are covered by the current offline suite. C2 fails F2. C4's record-less claim path is covered. Existing `deploy-core.test.ts` coverage exercises real bring-up reuse of persisted resource IDs, while the recovery test observes the cleared trigger and preserved connection. The new rerun test itself stubs `runBringUp`, so its title alone is not evidence that a trigger was recreated.

The implementation report records operator O1 accepting absent C5/C6 live completion evidence. This review does not rerun live work or reinterpret the failed live attempt as successful recovery. That attempt exposed the worker-name error, and the final product code uses the script name for deploy/readback and the tag for Builds reads.

Read the changed recovery procedure and SKILL route rows, the reference index and skills area entry. The procedure's trigger-delete/poll order conflicts with current behavior as F2 describes. No AREA.md changed. No lesson lines were changed. No additional blocking doc/index defect found.

## Test-Change trailers

Examined every trailer in `b996684fc..HEAD` against the changed-file rule in the installed `src/test-files.ts`:

| Commit | Trailer path and cited source/reason | Judgment |
| --- | --- | --- |
| `d63ec1a4a` | `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`: four recovery tests superseded by the new proof-chain tests, verified-import input adapted, credentials absence added | Pre-import replacements and leak assertion fit D1/D3. Verified-import coverage was subsequently lost in F1. |
| `d63ec1a4a` | `.claude/skills/dev-build-emdash/test/route-cli.test.ts`: project flag and injected recovery/proof dependencies | Fits D7 and the new recovery contract. |
| `403fe9720` | `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts`: `artifact_authority` added for deploy-schema validation | Required fixture correction, no weakened expectation. |
| `403fe9720` | `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`: verified-import case changed to paths-kind because worker-kind always runs proof | Rejected as F1. The cited plan requires the opposite. |
| `403fe9720` | `.claude/skills/dev-build-emdash/test/route-cli.test.ts`: post-deploy placeholder deployment and marker probes | Fits the real post-placeholder surface required by D1/D2. |
| `88eb729f0` | `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts`: unexpected-call stubs for the new client methods | Interface-only adaptation, expectations preserved. |
| `88eb729f0` | `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`: same client-method stubs | Interface-only adaptation, expectations preserved. |

## Nits

None retained.

## Operator actions

None.

## check.repair — 2026-10-18

Input head: `34d6b2228b3173c60e6472ceb4213b4489c7e40d`.
Repaired head: `82f0b02206fb34fc090a54bb665c0dbdba198772`.
Read both initial reviews. References below distinguish A F1 from B F1.

### Product repairs

| Finding | Reproduction commit | Fix commit | Result |
| --- | --- | --- | --- |
| B F1 | `1c7ea8f2f` | `75a435d11` | A verified import takes the close-only path, preserves the Worker/config, removes credentials and records closure. |
| B F2 | `5e45917b7` | `d6800df1f` | The first build read no longer refuses pending rows. Recovery removes/read-backs triggers before bounded polling; an initially running build can drain. |
| A F1 | `b39eb5992` | `82f0b0220` | Route probes use `record.plan.baseUrl`, the gate's frozen URL, rather than an edited deploy-config URL. |

Each finding has its own reproduction commit, shown red before its product change, followed by a separate fix commit. The only tests B wrote are these three bug reproductions. Each test commit carries a `Test-Change` trailer naming the original finding's real source. Existing expectations and fixtures were left unchanged.

B F1's new worker-kind regression restores the lost verified-import coverage while retaining the paths-kind test. No existing test expectation needs correction for that finding. A's N2 unused-binding concern is also resolved because recovery now consumes `launchData`. No unrelated nit repair was made.

### Red/green evidence

All commands below ran the planned `bun test ./.claude/skills/dev-build-emdash/test/launch-recovery.test.ts`, including the unchanged 19 planned cases. Every cited log was read back with `akrogon log`.

- B F1: `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1792348312827-2694496.log` → `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792348323142-2698003.log`. The regression originally observed `recovered:true` after replacing the imported Worker, then passed with close-only recovery.
- B F2: `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1792348334140-2701331.log` → `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1792348341941-2703733.log`. The regression originally refused the initial running build before deletion, then observed trigger deletion, a 15-second wait, two post-delete polls and successful closure.
- A F1: `check repair-A-F1-red-final: 1 implementation/check-repair-A-F1-red-final-1792348359214-2709226.log` → `check repair-A-F1-green-final: 0 implementation/check-repair-A-F1-green-final-1792348376130-2714740.log`. The edited URL originally allowed recovery to close without a coded refusal. The fixed code probes the guarded live route and leaves Access open. Final file result: **22 pass, 0 fail**.

### Final verification

- `check repair-launch-sequence: 0 implementation/check-repair-launch-sequence-1792348384827-2717170.log`: **33 pass**, including the unchanged launch sequencing, credential-leak and liveness tests.
- `akrogon verify` on the committed repaired head: **green**. `verify cheap: 0 implementation/check-cheap-1792348414502-2717832.log`. Read back the log. No merge checks ran.
- The route CLI file remains at **19 pass, 1 known-red**. `check repair-route-cli: 1 implementation/check-repair-route-cli-1792348397961-2717171.log`; same-command retry `check repair-route-cli-retry: 1 implementation/check-repair-route-cli-retry-1792348437807-2732298.log`; fresh base run `check repair-route-cli-base: 1 implementation/check-repair-route-cli-base-1792348438346-2732297.log`. Read back all three. Each logs the same real test, `route-cli launch writes launch.json on stubbed success`, failing `LIVENESS_HTTP_ERROR` because `/` returns 404. The repaired diff touches only recovery, and the base lacks the same root-route fetch stub. This remains pre-existing. `akrogon verify --known-red` exited 0, reusing green receipt `f647dfb6-abab-4775-a825-7819974639a1`, tree `2dc4dd32753e47fc3001cf33c2c1aee6af97fcda`.
- The placeholder-only proof retains its earlier green result because neither the placeholder nor its test changed. C5/C6 live evidence remains absent under the report's recorded operator O1 decision. No live calls, new grants or operator actions were needed.
- Configured setup ran under the install lock. Final diff check passed, worktree is clean, and the temporary base checkout was removed. Three product changes total 4 insertions and 10 deletions in `launch-core.ts`, plus three reproduction tests.

### Handed to A

- **B F2 / C2 proof**: strengthen the existing six pending-state cases in `test/launch-recovery.test.ts` to assert trigger deletion/read-back before polling and actual exhaustion of the 600,000 ms wait budget before refusal. Existing `RecoveryStub.order`, `sleeps`, `buildsQueue` and the planned Bun command already support this. Product behavior is repaired, but correction of existing test expectations and missing criterion assertions belongs to A under check.repair. The new running-to-terminal reproduction is not a replacement for the per-state bound proof.

No other product Fix remains. No reusable Nit is retained by B. No operator action is open. Requested next phase: `check.fix` for the test-proof handoff above.

## Re-check after check.fix — 2026-10-18

Verdict: **ready**.

Prior reviewed base/head: `b996684fc554f5b5d0aa889a8be032801f3a8889` / `34d6b2228b3173c60e6472ceb4213b4489c7e40d`.
B repair handoff head: `82f0b02206fb34fc090a54bb665c0dbdba198772`.
Refreshed base/reviewed head: `e074c1a1a02c099c5af401bd26d2c31df2ad8341` / `88af3c81dff881318003e3a1bde160a753775457`.

### Scope and findings

Computed `git range-diff b996684fc..34d6b2228 e074c1a1a..88af3c81d`, then compared `b996684fc..82f0b0220` against the same refreshed range. The original four commits and all six B repair commits are patch-identical after rebase. Only A's assertion commit `88af3c81d` is new since B's handoff. No conflict-resolution changes or main commits were treated as repairs.

`check recheck-range-diff: 0 implementation/check-recheck-range-diff-1792348712178-2806407.log`, read back with `akrogon log`.

- **B F1 resolved**: verified imports retain close-only recovery and the new regression preserves the Worker/config.
- **B F2 resolved, including C2 proof**: all six pending-state cases now require trigger deletion, trigger re-read before the post-delete builds read, forty 15,000 ms sleeps, and forty-one terminal-boundary reads before refusal. Their existing gate-open and coded-error assertions remain. The running-to-terminal reproduction still passes.
- **A F1 resolved**: probes retain the gate record's URL, with the divergent-config regression passing. The rebase did not change this repair.

No new Fix or Nit. The handoff to A is complete. No AREA.md, lesson, runner or planned-command change was introduced. Reopened the recovery procedure: its documented trigger-delete/build-poll behavior is unchanged by A's test-only addition.

### Current verification

Read back the post-rebase logs, all run after the latest test/helper changes:

| Planned file | Result | Log under implementation/ |
| --- | --- | --- |
| `launch-recovery.test.ts` | 22 pass, 129 assertions | `check-test-launch-recovery-postrebase-1792348656517-2799396.log` |
| `launch-sequence.test.ts` | 33 pass | `check-test-launch-sequence-postrebase-1792348657254-2799481.log` |
| `placeholder-worker.test.ts` | 1 pass | `check-test-placeholder-worker-postrebase-1792348657362-2799604.log` |

Required cheap check is green: read back `implementation/check-cheap-1792348642422-2792923.log`. `akrogon verify --known-red` exited 0 and reused receipt `d18ac1fb-d946-40a3-a2b7-216a2e4d7d4b`, tree `ad4fe75d00b9240cb31ef6720a77c5a2c886383a`.

The CLI file's post-rebase run (`check-test-route-cli-postrebase-1792348671033-2799672.log`) remains 19 pass/1 fail. Retried the identical planned Bun command: `check recheck-route-cli-retry: 1 implementation/check-recheck-route-cli-retry-1792348752910-2815350.log`. Ran that file freshly at the refreshed base: `check recheck-route-cli-base: 1 implementation/check-recheck-route-cli-base-1792348754191-2815349.log`. All three logs were read back. They name the same real test, `route-cli launch writes launch.json on stubbed success`, failing at the same unchanged liveness boundary with `/` returning 404. No leaf or refreshed-main change touches that failing stub/behavior. The base and head runs complete the file with 19 pass/1 fail, supporting the pre-existing known-red judgment. This is not an inconsistent check or a new repair defect.

Live C5/C6 evidence remains absent under the report's operator O1 acceptance. No live mutation or merge check was run. Review changed no code or tests, and the temporary base checkout was removed.

### Repair Test-Change trailers

All four repair test commits change `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts`, matching the installed test-path rule:

| Current commit | Cited source and judgment |
| --- | --- |
| `7e4eb0215` | B F1's crash after recorded verified import. Adds the required preservation regression. Accepted. |
| `911deb24b` | B F2 / brief C2's in-flight build after interrupted bring-up. Adds the running-to-terminal regression. Accepted. |
| `59cf7d93a` | A F1's config URL edit after the gate opened. Adds the guarded-surface refusal regression. Accepted. |
| `88af3c81d` | B F2 / C2 proof handoff. Adds deletion/read-back ordering and the literal 600,000 ms bound assertions without removing prior expectations. Accepted. |

The earlier trailers were reviewed above and are patch-identical after rebase. No reusable Nit is retained and no operator action remains. Ready for merge verification.

## Merge attempt 66e115ad-754d-40ce-bc3d-001bf7066cd4 — 2026-10-18

Applied stack, not a solo turn. Built on `8b7e0943951e004fee6267595cab71469833ee27`; tested top `e47290a6c4fa549681beb7cd69221e53859d8cab`. Holder: launch-recovery. Members: neutral-identities, url-serving, frozen-assignment, hub-child-links. HEAD matched the assigned top and the worktree was clean. No fetch, rebase, edit, commit or push was performed by B.

Ran `akrogon verify --attempt 66e115ad-754d-40ce-bc3d-001bf7066cd4`. Result: **red**, exit 1.

`verify verify: 1 implementation/check-verify-1792360610122-3023065.log`.

Read that kept log with `akrogon log`, including failure details and completed runner summaries. The configured failing merge-check command, expressed as its literal argument vector, was:

```json
["akrogon", "run-check", "--name", "verify", "--", "sh", "-c", "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify'"]
```

### Failing units

- **M1 — deployment response expectation**: `test:cf-workers-deploy`, test `listDeployments parses the recorded real deployments response`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:8000`. The recorded response now returns a `versions` array containing version `048db193-db7f-4489-b50d-08e2c2ae40da` at 100%, while the assertion expects only `id` and `created_on`. This has a direct cause in the holder's diff: `cf-rest.ts:listDeployments` now preserves `versions`, required by recovery's serving-version proof (plan D5). This is an existing expectation correction and must go to A on a memberless repair turn. Keep the recorded version data and judge the expectation against that real response.
- **M2 — identity selection baseline**: `test:satellite-network` invokes `bun test ./.claude/workspaces/seo/satellite-network/test/`. Test `fixture-network-bookstore > same seed and config select identical cells and identities` fails at `fixture-network-bookstore.test.ts:151`. For site-1, expected identity `ed-13`, pragmatic/warm, becomes `ed-01`, luxury/sharp; other recorded draws also differ. The stack changes editorial identity inputs and fresh init's frozen account assignment. This is an integration failure to retain when the member combination is retried, not an accepted baseline update.
- **M3 — network-plan recorded output**: `test:satellite-network-plan` invokes `bun test ./.claude/skills/arch-plan-satellite-network/test/`. Test `criterion 1: plumbing fixture outputs stay byte-identical to the recorded baseline` fails at `site-draws-preview.test.ts:120` for `sites/site-1/persona.json`. Expected SHA-256 `6e63765dfe13f8ccba903e9a3fc81997fb39737dd2926e5ffc78017a2100caf9`; actual `79cdb6fa2fe87127b93d95ebeb43f99acc9af6532de31c633904484053869f8f`. The same stack changes identity data and config assignment inputs. The old expectation must not be overwritten without tracing the changed real input and the owning brief.

The `test:cf-workers-deploy` command is `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts`.

M1 is proven caused by the stack, so the unrelated-red retry/known-red exception does not apply. No repair may commit on this top because it has members. The run finished normally and is complete red evidence; it was not stopped or killed.

Gathered each stacked issue's brief and the available leaf briefs for all four possible epic completion owners before ending the turn. No completion event occurred, so no broadcast was sent. Requesting the stacked-red ending with `akrogon phase launch-recovery check.fix --slot B --attempt 66e115ad-754d-40ce-bc3d-001bf7066cd4`.

Observed command result: `stack red; holder turn restarts alone`. This attempt did not move launch-recovery to check.fix or push the stack. The command owns the next memberless merge attempt and its new attempt ID.

## Memberless merge attempt 3055cdfe-6476-4772-ab62-b5b385d68d53 — 2026-10-19

Built on `8b7e0943951e004fee6267595cab71469833ee27`; assigned and tested head `ced96163551295ca94fb4cee3da9d0f68d803edf`. The batch has `members: []`. The worktree was clean and already at the assigned top, so B did not fetch, rebase or edit it.

Ran `akrogon verify --attempt 3055cdfe-6476-4772-ab62-b5b385d68d53`. Result: **red**, exit 1. The run completed normally.

`verify verify: 1 implementation/check-verify-1792361465835-3638462.log`.

Read the kept log through `akrogon log`, including the failure and completed runner summaries. The failing configured command was exactly:

```json
["akrogon", "run-check", "--name", "verify", "--", "sh", "-c", "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify'"]
```

### M1 remains: recorded deployments expectation

The failing unit is `test:cf-workers-deploy`, test `listDeployments parses the recorded real deployments response`, at `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:8000`. It completes with 528 pass / 1 fail. Its exact Bun command and arguments are recorded in the preceding attempt's M1 entry and are unchanged on this head.

The expected object contains only deployment `id` and `created_on`. Actual output preserves those fields and additionally returns the real recorded `versions` row: `version_id: 048db193-db7f-4489-b50d-08e2c2ae40da`, `percentage: 100`. The client change is directly present in `8b7e094...HEAD`, and plan D5 requires the version data for the recovery serving proof. This is not an unrelated or inconsistent failure, so no unchanged-head retry or known-red exception applies.

**Handed to A:** correct the existing expectation using the real `test/fixtures/workers-deployments/response-2026-09-30.json` response and plan D5 as its source. Preserve assertions for the deployment count and recorded ID/date as well as the newly exposed version data. B made no expectation change because merge-issue explicitly assigns that correction to A.

The prior stack's M2/M3 are not failing units on this memberless run. Some browser/telemetry test diagnostics contain `[FAIL]` from their negative cases; they do not establish additional failed suites. The completed run reports the Workers deployment suite's assertion as the blocking failure.

No code, test, fixture, config or dependency declaration was changed. No commit, push, live mutation or broadcast occurred. Requesting `akrogon phase launch-recovery check.fix --slot B --attempt 3055cdfe-6476-4772-ab62-b5b385d68d53` so A can repair M1 and replay the rejected command with this recorded base/head and log.

Observed command result: `moved check.fix`.

## Re-check of M1 repair — 2026-10-19

Verdict: **fix**, for missing red-merge rerun evidence, not for the expectation change.

Rejected base/head: `8b7e0943951e004fee6267595cab71469833ee27` / `ced96163551295ca94fb4cee3da9d0f68d803edf`.
Current base/head: `8b7e0943951e004fee6267595cab71469833ee27` / `f9232ac923c3dbf7576c69573aea260a50b25e31`.
No branch refresh occurred. Reviewed only `ced96163551295ca94fb4cee3da9d0f68d803edf..f9232ac923c3dbf7576c69573aea260a50b25e31`.

### M1 expectation accepted

Commit `f9232ac92` changes one assertion in `test/deploy-core.test.ts`. The added version ID and 100% allocation match the unchanged real `test/fixtures/workers-deployments/response-2026-09-30.json` response. It preserves the eight-deployment count, exact ID/date checks and exact object comparison. Its `Test-Change` trailer cites plan D5, merge M1 and that recorded response, satisfying the existing-test change rule. No product behavior or documented behavior changed. Earlier product findings and C2 proof remain resolved.

Read back `implementation/check-fix-m1-cf-workers-deploy-1792361685631-4076439.log`: the repaired deployment test passes in a completed **382 pass / 0 fail** single-file run. Read back `implementation/check-cheap-1792361721392-4115267.log`: required cheap checks pass. These are current evidence for their respective scopes.

### M4 — missing required rerun evidence after the rejected merge

Source: the completed red merge attempt `3055cdfe-6476-4772-ab62-b5b385d68d53`, recorded above, ran the configured full merge command and its eleven-file Workers deployment suite. The new `implementation/report.md` check.fix round-2 entry records a single-file green result and cheap verification only. It does not carry the reproducing command and arguments shown red on the rejected head, the rejected base/head, or the rerun base/head and matching green result.

Consequence: the report does not establish the required red-before/green-after replay for the rejected merge. A single-file green run is not itself evidence that the same reproducing command was run red on the rejected head. This is the explicit red-merge re-check evidence requirement in check-issue, which treats absent evidence as a Fix. It does not imply a product defect or invalidate the corrected assertion.

Required action: A records the original rejected command, then runs and records the reproducing command with its exact arguments, red on `ced96163551295ca94fb4cee3da9d0f68d803edf` and green on the repaired head, with the base/head pair and kept log for each run. If a smaller reproducer is chosen instead of the original merge command, make that scope explicit and demonstrate that same smaller command on both heads. Preserve the original full-command red evidence separately. No new runner, fixture or live action is required.

Evidence inspected: `check recheck-m1-diff: 0 implementation/check-recheck-m1-diff-1792361745003-4290.log` records the complete one-line repair, trailer, report entry and real response row. No code, test, report or fixture was changed during this review. No checks were repeated because the current green evidence is available and the missing item belongs to A's red-merge proof/report work.

No additional Fix, reusable Nit or operator action. Requested next phase: check.repair, with M4 to be handed to A under the existing-case/recording exception.

## check.repair for M4 — 2026-10-19

Head remains `f9232ac923c3dbf7576c69573aea260a50b25e31`; worktree is clean. Read the latest re-check entry, current brief/design/plan and implementation report. M1's expectation repair remains accepted. M4 is the only open Fix, and it needs an existing-runner proof capture and report entry, not product code or new proof machinery. No B repair commit is needed and no test, fixture or expectation was changed.

### Handed to A

- **M4 — red-merge proof recording:** use the existing Bun runner and `akrogon run-check` to capture the chosen reproducing command, with identical arguments, red on rejected head `ced96163551295ca94fb4cee3da9d0f68d803edf` and green on repaired head `f9232ac923c3dbf7576c69573aea260a50b25e31`. Record both base/head pairs (base `8b7e0943951e004fee6267595cab71469833ee27`), exact command/arguments, statuses and kept logs in `implementation/report.md`, alongside the original full merge command and its existing rejected-run log. A smaller reproduction may target the recorded-deployments case, provided that same command is demonstrated on both heads and its reduced scope is stated. Existing fixture `response-2026-09-30.json` and test `listDeployments parses the recorded real deployments response` already provide the input and observation. This meets check.repair's exception for missing cases/captures/recordings using existing tools and belongs to A's check.fix.

No missing machinery, live action or operator permission is involved. Earlier green proofs are retained because their inputs did not change. No merge check was run by B. Routing to `check.fix` for this handoff only.

`akrogon verify` exited 0, reusing green receipt `196af23a-c5f6-42f1-aac2-a78069d60b67`, tree `58714a9a0c8a73150733c34eca89e2ea14144569`. Phase command result: `moved check.fix`.

## Re-check of M4 recording — 2026-10-19

Verdict: **ready**.

Base: `8b7e0943951e004fee6267595cab71469833ee27`.
Reviewed head remains `f9232ac923c3dbf7576c69573aea260a50b25e31`; no code/test/helper/fixture diff or branch refresh since the preceding re-check. The repair is the evidence entry in `implementation/report.md`.

**M4 resolved.** The report now identifies the original rejected merge command, attempt, base/head and kept log, then explicitly defines the reduced reproduction as:

```bash
bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

It records that command with identical arguments on both heads, the shared base, separate statuses and kept logs. Read both with `akrogon log`:

- Rejected head `ced96163551295ca94fb4cee3da9d0f68d803edf`: `check fix-m4-rejected-head-red: 1 implementation/check-fix-m4-rejected-head-red-1792361941425-64826.log`, 381 pass / 1 fail. The real recorded-deployments test fails at the same exact-object assertion because the result additionally carries the version row.
- Repaired head `f9232ac923c3dbf7576c69573aea260a50b25e31`: `check fix-m1-cf-workers-deploy: 0 implementation/check-fix-m1-cf-workers-deploy-1792361685631-4076439.log`, 382 pass / 0 fail, including `listDeployments parses the recorded real deployments response`.

Both are completed runs of the same test file with matching 2,248 assertion counts. Their failure/pass and the already-reviewed one-line expectation repair fit causally. The report preserves the original full merge red separately and makes no claim that the reduced proof replaces full merge verification. It records removal of the temporary checkout.

M1 remains accepted against the unchanged real response and plan D5. Earlier product fixes and C2 proof remain resolved. No new Test-Change trailer, documented behavior change, reusable Nit, operator action or blocking finding was introduced by this report-only repair.

`akrogon verify` exited 0, reusing current green receipt `196af23a-c5f6-42f1-aac2-a78069d60b67`, tree `58714a9a0c8a73150733c34eca89e2ea14144569`. Worktree is clean. No test rerun, live action or merge check was needed in this re-check because inputs are unchanged and the missing evidence is now present. Ready for merge verification.

## Merge attempt b2d856e2-8108-4efc-9a76-8daf2be90e45 — 2026-10-19

Applied stack built on `0233801c306a9632c09e4d4fd9dc2c0f18f3eb4f`, tested top `7f10a3a4e92e76f747e2876ca6f9f365913ec2b4`. Members: neutral-identities (`e119a6f1a5a325c8d0107eb706bc5a68650bd846`, tip `ab92764d473badffe2488173243781b6ddcd9a05`) and pool-parity (`5c1b9685c8ad3f3f36368cb9e6471c567120ba59`, tip equal to the tested top). HEAD matched the prompt and the worktree was clean. No fetch, rebase, edit or commit by B.

Ran `akrogon verify --attempt b2d856e2-8108-4efc-9a76-8daf2be90e45`. Result: **red**, exit 1, completed normally.

`verify verify: 1 implementation/check-verify-1792373090506-1507.log`.

Read the kept log with `akrogon log`, including failure contexts and completed suite summaries. The failing configured merge command was exactly:

```json
["akrogon", "run-check", "--name", "verify", "--", "sh", "-c", "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify'"]
```

### Failures and cause judgment

- **M5 — unawaited async pool builder:** `fixture-network-bookstore > seeds a valid research pass`, `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts:143`, expects exit `0` but receives `Promise { <pending> }`. This new fixture calls `buildPoolsMain` synchronously. The stack's pool-parity change makes `build-pools.ts:main` async and returns `Promise<number>`. This is a direct stack integration defect.
- **M2 — identity baseline still differs:** `fixture-network-bookstore > same seed and config select identical cells and identities`, same file at line 151, reports 13 changed expected/actual fields, including identity IDs and temperament. Retain this separately from M5 until a completed, correctly awaited fixture setup proves its outcome. Do not accept a rewritten baseline without tracing the real input and brief's seeded-selection invariant.
- **M6 — existing content fixture fails the new pool gate:** `readable-outbound-links e2e > AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green`, `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts:307`. Its awaited `buildPoolsMain` returns `1` instead of `0`, with `HALT: POOL_DRAWS_FAILED: site-2: PAGE_RECORD_GROUP_CAPACITY need 10 have 8`. The stack adds the parity gate to build mode and changes this fixture/runner. This is directly related to the stack and must be reconciled with the real fixture's required capacity, not bypassed.
- **M7 — browser evidence differs between captures:** `scroll-0 evidence is identical with and without card measurement`, `.claude/skills/test-verify/test/storefront-evidence.test.ts:261`. The lazy below-fold image is `loaded:false`, natural size 0, state `unobserved` in one capture and `loaded:true`, 400×400, state `loaded` in the other. The suite completes 67 pass / 1 fail. No stack change touches this test/capture surface. This run alone does not prove an underlying product cause or establish a known-red exception. Keep its evidence visible when a subsequent attempt reruns the suite.

The failing component commands, exactly as configured in package.json, are:

```bash
bun test ./.claude/workspaces/seo/satellite-network/test/
bun test --isolate ./.claude/skills/write-satellite-content/test/
bun test ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts
```

M1's recorded deployment-response test passes in this full run. The plumbing-plan byte-baseline test from M3 also passes. Neither is a current failure.

The overall run has proven stack causes M5/M6, so the unrelated-red rerun exception does not apply to this attempt. No change may be committed on a top with members. No check was stopped, filtered or disabled, and no failure was treated as a pass.

Gathered all current leaf briefs under the emdash-launch and satellite-plan-fit completion owners, including both members, before ending the pass. No push, live mutation, completion event or broadcast occurred. Requesting the stacked-red ending with `akrogon phase launch-recovery check.fix --slot B --attempt b2d856e2-8108-4efc-9a76-8daf2be90e45`.

Observed result: `stack red; holder turn restarts alone`. No move to check.fix occurred in this stacked ending. The command owns the next memberless attempt and its ID.

## Memberless merge attempt 1e87446d-2e34-47db-93ef-e6f9fdf7c7c4

Applied top and tested HEAD: `3b9cd9595c1e83abdbcd8a9b455692eaa3a90cdb`, built on `0233801c306a9632c09e4d4fd9dc2c0f18f3eb4f`. No members. Worktree clean before and after verification. B performed no fetch, rebase, code edit or commit.

Ran `akrogon verify --attempt 1e87446d-2e34-47db-93ef-e6f9fdf7c7c4`: exit 0, `verify merge 3b9cd9595c1e83abdbcd8a9b455692eaa3a90cdb: green`. Full configured merge checks completed normally.

`verify verify: 0 implementation/check-verify-1792373999918-336448.log`. Read back using `akrogon log`. The previous stacked failures are absent. M7 scroll-zero comparison passes in this run. No known-red exception used. Existing lint warnings are nonfatal.

Read all five emdash-launch leaf briefs for completion context. Live C5/C6 proof remains absent as previously recorded under operator O1, and this merge adds no live proof claim. Proceeding to merged preflight and command-owned push.
