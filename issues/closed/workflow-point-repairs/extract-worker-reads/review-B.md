# Review B: extract-worker-reads

Date: 2026-10-07. Phase: check.review. Verdict: fix.
Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`.
Reviewed head: `47539eb2c7743f7f1aeefe2c778ef375efbe0425`.
Initial blind review. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code edits or commits were made.

## Fixes

### F1: Live driver writes operator trust instead of checking it

Source: the documented proof command `bun .claude/workflow/scripts/run-extract-worker-reads-proof.ts`, including its default invocation, reaches `acceptConsumerTrust(consumerPath)` at line 389 before `createAcceptanceConsumer`. The imported helper in `lib/satellite-replay-consumer.ts:98-117` sets `hasTrustDialogAccepted = true` and rewrites the real `~/.claude.json`. The recorded run's consumer_root confirms that the driver uses the new evidence-directory consumer rather than the already-trusted acceptance path.

Consequence today: running this acceptance command changes the operator's trust store and grants trust to a new path before the read-only gate can reject it. `skipPermissions: false` does not restore that trust boundary. This contradicts plan D6's read-only trust requirement, its explicit ConsumerTrustError stop, and brief criterion 3's trusted `.temp/proof-34b/consumer` proof contract. The archive/read/output evidence is useful, but it does not establish the required trusted-consumer launch.

Repair: remove the trust-writing call/import and use the specified existing trusted consumer, serializing rebuild/use if necessary. Preserve the read-only gate and rerun criterion 3 with that launch contract. If an alternate consumer is required, that is a plan/design decision for A, and operator acceptance must happen outside the driver. Do not silently restore or rewrite the operator's trust store during repair.

### F2: The diff includes the explicitly excluded content-batch Write lane

Source: the real prep session attempts to publish `_content-batch-assignments.yaml` in the project context directory, as the report records. Commit `8e95496ae` adds new workspace and root admission patterns in `.claude/hooks/validation/validate-spec-path.ts:204-207,320-323`, along with content-batch lane tests in `batch-assignment-staging.test.ts`.

Consequence today: this leaf changes Write/move/remove admission for content-batch assignment and manifest files across context categories. The locked design explicitly states, “The content-batch Write lane (#144) belongs to point-fixes.” These are permission changes owned by that separate leaf, rather than declared-read changes. The implementation note that the proof surfaced the dependency does not amend that exclusion.

Repair: remove the excluded lane implementation and its added tests from this leaf and resolve the dependency through its owning leaf, or hand A the required design/scope reconciliation. Keep the reads change scoped to this leaf. A passing proof that relies on the added lane must identify the separately resolved dependency before it is accepted.

## Verification

- Manifest producer docs include CUSTOM/family/SECONDARY, conditional meta lookup, offer data root, and always-present context_paths.
- Worker create/review/repair declarations include context_paths. Turn 1 explicitly reads each entry. The repair findings producer supplies the same field.
- Traced createBatchItems manifest spread, batch-lane preflight, repair passthrough, and check-batch-reads shared per-mode list loop. Existing missing-key cases cover create and repair declarations, while the review-only missing-element case exercises the shared list existence check. Extra create/repair element cases are not blocking findings.
- Recorded implementation/evidence.json and proof-run.log: 19 checks passed at `85256c78dde530d24f1adb02ce4e3716a0752e75`. Subsequent head only adds commit-message citations. Manifest and emitted items preserve composition/meta paths. Home data has hero/intro and the expected components/meta.
- Independently inspected the recorded worker child transcript `agent-a30f74503396ab8fd.jsonl` for session `1ce90710-ebd5-4261-9171-533db8e83727`: actual child model claude-sonnet-5-5, Read calls reach consumer composition and meta files after path correction, and the data writes occur. Launch argv has no permission-skip flag. The worker later HALTs on an unchanged log-format hook conflict. This does not invalidate the specific data-output result and is not introduced by this diff. The report's successful output checks do not mean the entire worker finished successfully.
- Reran `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 17 pass / 0 fail, contracts ok with existing advisory warnings. This also proves the configured parity, contracts, test, and test_changed command bodies, whose executable checks are identical here. AKROGON_BASE is supplied by akrogon config.
- `bun run hooks:selftest`: exit 0, 2214 pass / 0 fail across 146 files (119.09 seconds). Rerun justified because the report records only focused tests and omits this configured check.
- No AREA.md changed or was deleted. Opened reference-index.md, hooks/workflow area entries, parallel.md, and the unchanged content-extraction behavior page. The documented behavior change is the newly declared composition/meta reads, matched by the producer and repair docs.
- No live rerun was performed: the existing recording establishes the output behavior, while F1 must be repaired before the specified launch can be proven. No external grants were used or trust store modified by this review.

## Test-Change trailers

All trailers in `main..HEAD` (main is the base `09f8b8047`) were inspected against the path rule in akrogon's src/test-files.ts:

- `c83ff122d`: `.claude/hooks/tests/batch-lane-fixtures.test.ts extract-worker-reads U4 brief-4: dx fixtures carry context_paths and negatives assert check-batch-reads refuses missing keys/elements`. Supported by brief criterion 2 and plan U4. Existing positive fixtures gain required inputs without deleting expectations.
- `8a7487e7c`: `.claude/hooks/tests/skill-effort-pins.test.ts extract-worker-reads: SONNET_HIGH gains dev-extract-batch and effort counts shift high 19->20, medium 61->60 after the repin`. Supported by criterion 3's Sonnet child and the pin-mismatch guard.
- `8a7487e7c`: `.claude/hooks/tests/batch-size-fit.test.ts extract-worker-reads: dev-extract-batch fixture keys gain context_paths (LIST_KEYS) since reads.create/review/repair declare it`. Supported by the new required list and fit's real worker fixtures.
- `47539eb2c`: `.claude/hooks/tests/batch-lane-fixtures.test.ts extract-worker-reads plan U4: dev-extract fixtures gain context_paths and three negative cases prove check-batch-reads rejects the missing key`. Same supported source as c83ff122d.
- `47539eb2c`: `.claude/hooks/tests/batch-size-fit.test.ts extract-worker-reads implement note: dev-extract fixture keys and LIST_KEYS cover context_paths so fit computes with the new list field`. Same supported source as 8a7487e7c.
- `47539eb2c`: `.claude/hooks/tests/skill-effort-pins.test.ts extract-worker-reads implement note: dev-extract-batch moved to SONNET_HIGH for the slot-worker-pin-mismatch guard`. Same supported source as 8a7487e7c.
- `47539eb2c`: `.claude/hooks/tests/batch-assignment-staging.test.ts extract-worker-reads live proof: point-fixes #144 Write lane for content-batch assignments and manifest at the context project dir`. These are new assertions, not changed old expectations. The source explains them, but their implementation belongs to the excluded leaf, tracked in F2.

No reusable Nits are retained. No operator actions were attempted or blocked during review.

## Phase result

`akrogon phase extract-worker-reads check.repair --slot B --verdict fix` returned `recorded`. B verdict is recorded. The command is waiting for the other initial verdict and has not confirmed a move to repair.

## 2026-10-07 check.repair (slot B)

Prior reviewed head: `47539eb2c7743f7f1aeefe2c778ef375efbe0425`.
Repair head: `7e6c97996`.
Read both initial reviews. A has no additional Fixes. No plan.md or design.md edits.

### F1 code repair and fail-before/pass-after

- Test commit `b4f0d01b4`: adds `.claude/hooks/tests/extract-worker-reads-proof.test.ts`. Runs the actual proof CLI with its real helper modules in clean and dirty disposable git source trees. A temporary HOME contains an untrusted operator-store fixture. The only external CLI shim is `claude --version`, so no live sessions or real trust changes occur. Installed node_modules are reused. Temporary fixtures are removed by afterAll.
- Before fix: `bun test ./.claude/hooks/tests/extract-worker-reads-proof.test.ts` exits 1, 0 pass / 2 fail. Both CLI invocations rewrite the temporary trust store to insert their evidence-directory consumer with `hasTrustDialogAccepted: true`. The clean source additionally begins consumer materialization; the dirty source fails only after changing trust.
- Fix commit `7e6c97996`: removes `acceptConsumerTrust` and its import, and uses `createAcceptanceConsumer({ root: ROOT })`, restoring the helper's fixed `CONSUMER_ROOT` and read-only trust gate. No automatic operator-store restoration was attempted.
- After fix: same test command exits 0, 2 pass / 0 fail, 9 assertions. The clean untrusted CLI reports `consumer-trust` with the specified fixed consumer path without changing trust or creating an evidence-directory consumer. The dirty CLI reports `dirty-worktree` without changing trust.
- No existing test file was changed, so these repair commits need no Test-Change trailer.

### Done-criteria and checks

- Criterion 2: existing create/review/repair declarations and negative CLI fixtures remain unchanged. Configured selftest rerun includes those tests and the new F1 CLI regression tests.
- Criteria 1 and 3: old live evidence still records the per-class manifest paths, handoff passthrough, real Sonnet child reads and matching page data. It does not certify the repaired driver/default consumer. The required live proof rerun is handed to A below, so this pass does not claim all criteria are complete.
- Configured `parity`, `contracts`, `test`, and `test_changed` commands each executed and exited 0. test_changed used AKROGON_BASE `09f8b8047c826a5cc98d1d02b925427b3afcc062`. Parity 17/0, contracts ok with existing advisory warnings.
- Check logs: `/tmp/akrogon-1000/extract-worker-reads-28033d82e14d/extract-reads-repair-parity-p_i_yr82.log`, `extract-reads-repair-contracts-k1k2l8ul.log`, `extract-reads-repair-test-a0453auz.log`, and `extract-reads-repair-test_changed-l3bpeylz.log` in that same temporary directory.
- Configured selftest: exit 0, 2216 pass / 0 fail, 17945 assertions across 147 files (116.14 seconds). Log: `/tmp/akrogon-1000/extract-worker-reads-28033d82e14d/extract-reads-repair-selftest-vy9rlh9n.log`. merge_checks were not run.

### Handed to A

- F1 remaining live verification: required live runs belong to A under check.repair. Rerun criteria 1 and 3 using the repaired driver and the existing trusted consumer, coordinating exclusive use of the shared consumer during rebuild, prep and worker execution. Record model/date/argv/child output and matching data in leaf evidence. Resolve F2 before certifying that proof's dependency.
- F2: reconcile the locked design's explicit exclusion with the implementation note that brought point-fixes #144 into this diff, or remove the excluded implementation/tests and resolve the live-proof dependency through its owner. This is a design/scope decision, which B must hand to A rather than edit plan.md/design.md. The excluded lane was left unchanged in this repair pass.

No operator actions were attempted or blocked. No reusable Nits are held by B. The pass must move to check.fix because the two items above remain.

Repair phase result: `akrogon phase extract-worker-reads check.fix --slot B` returned `moved check.fix`.

## 2026-10-07 check.review after check.fix

Verdict: fix. Prior reviewed head: `47539eb2c7743f7f1aeefe2c778ef375efbe0425`. B repair head: `7e6c979968de5400712e7c1aceef3b8e143c6994`. Rechecked head: `5e1661da3425c0858d8a7d86cafb54ea0fbc2f87`. Inspected only the repair diff and updated repair evidence/design. No code edits or commits.

### Earlier findings

- F1 resolved: the CLI no longer writes trust or selects the evidence-directory consumer. The new CLI regression tests pass (2/0). Updated live evidence is from the reviewed head at the required `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, with permission checking enabled. Independently read child transcript `agent-a77a1316c095e2161.jsonl`, session `7da89da7-c8a7-4b95-a333-dabe34c418db`: model claude-sonnet-5-5 and actual Read calls to consumer custom/home.json and meta-lookup.json. All 19 recorded output checks pass, including composition section/component and meta agreement.
- F2 resolved by A's explicit design reconciliation. design.md now assigns the delivered #144 lane to this leaf and identifies point-fixes as the sibling to reconcile. No additional lane code was added during repair. The duplicate offer-route exclusion line has no functional consequence and is not a blocker.

### F3 Fix: Stale-lock recovery lets concurrent consumer rebuilds overlap

Introduced by repair commit `5e1661da3` in `lib/context-acceptance-consumer.ts:78-89`.

Realistic source: the actual `run-context-acceptance.ts:1597` and `run-extract-worker-reads-proof.ts:384` commands both call createAcceptanceConsumer against its same fixed shared consumer. A process interrupted by SIGTERM/SIGKILL leaves its PID-directory lock behind because cleanup is registered only for normal process exit. Concurrent subsequent driver invocations reach the dead-PID recovery branch.

Trace: multiple waiters can all observe the dead PID after their grace sleep at line 83. Each then unconditionally recursively removes the same lock path at line 84. After the first waiter removes the stale directory and acquires a new one, another waiter can remove that live replacement and acquire its own. The first process's exit handler also removes the path without checking current ownership. The shared folder deletion at line 205 then occurs without mutual exclusion.

Consequence today: the recovery path reintroduces the same concurrent consumer wipe that the repair claims to prevent. Two real acceptance/proof sessions can use a consumer while another builder deletes/recreates it, invalidating their files and proof. This violates the check.fix coordination claim and F1's requirement to safely use the shared trusted consumer. Concurrency defects remain Fixes regardless of frequency.

Verification: exercised the real exported createAcceptanceConsumer with eight Bun processes against one temporary consumer and a scratch committed source repo, real archive/materialization/helper code, and a temporary trust-store fixture. Only external bun-install was replaced by a short shim so this probe installs nothing and launches no models. Started from a stale dead-PID lock, representing an interrupted prior driver. Three processes completed their builds and reported acquisition in the same millisecond, with overlapping 700ms consumer-use intervals:

```text
ACQUIRED 2770502 1791377365099
END 2770502 1791377365801 marker true
ACQUIRED 2770504 1791377365099
END 2770504 1791377365801 marker true
ACQUIRED 2770505 1791377365099
END 2770505 1791377365801 marker true
```

All eight probe processes completed with exit 0. No claim is made that this particular probe lost a marker. The overlapping acquisition is the failed invariant, and the production caller trace above establishes its real consequence. All temporary consumer/source/trust/runner/shim files were removed on completion. No real operator store or live consumer was modified.

Repair: use an OS-managed exclusive lock held across the build and all consumer sessions, rather than reclaiming PID directories with check-then-delete. Preserve the fixed trusted path and read-only trust check. Add a regression at the process boundary that catches concurrent stale-lock recovery, demonstrate fail-before/pass-after, and verify interrupted-holder release. The current CLI tests stop before acquiring this mutex and cannot catch F3.

### Re-check verification

- `bun test ./.claude/hooks/tests/extract-worker-reads-proof.test.ts`: exit 0, 2 pass / 0 fail, 9 assertions.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 17 pass / 0 fail, contracts ok with existing advisory warnings.
- The contention probe above is the specific concern raised by the new lock code. No live rerun was needed because the recorded live output is valid, while a single live session cannot establish mutual exclusion.
- Repair commits add a new test file and change only driver/helper source. No existing tests were changed and no new Test-Change trailers appear in the repair range. No AREA.md changed.
- No additional blocking findings outside the repair diff. No operator actions and no reusable Nits held.

Re-check phase result: `akrogon phase extract-worker-reads check.repair --slot B --verdict fix` returned `moved check.repair`.

## 2026-10-07 check.repair: F3 (slot B)

Prior reviewed head: `5e1661da3425c0858d8a7d86cafb54ea0fbc2f87`. Repair head: `be8a5ac94`. Only F3 remained in the latest re-check. No plan.md/design.md edits.

### Repair commits and evidence

- Test commit `57dc7722c`: new `context-acceptance-consumer-lock.test.ts` runs the real builder in separate Bun processes using a committed temporary source repo and a temporary trusted consumer/store. External install is shimmed, but the builder, archive/materialization, mutex, and process lifecycle are real. Eight contenders begin with a stale PID-directory lock. The test requires successful builds and non-overlapping entry/exit events for their full consumer-use intervals. A second test kills a live holder with SIGKILL, after checking its successor cannot enter while it lives, and requires the successor to finish. afterAll reaps all children and removes all fixtures.
- Before fix, `bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`: exit 1, 1 pass / 1 fail (34.44 seconds). The stale-lock test receives statuses `[1,0,0,0,0,0,1,0]` instead of eight successful builders. The interrupted-holder case passes alone, which does not prove stale recovery exclusion. Earlier review evidence independently recorded three overlapping successful owners. The test commit also includes child-stderr context for future failures.
- Fix commit `be8a5ac94`: deletes PID liveness checks, stale check-then-delete recovery, ownership state, and lock-directory removal. Uses Linux libc flock through built-in Bun FFI on a persistent `<consumerRoot>.flock` file descriptor. The exclusive lock stays held for the driver process lifetime, covering rebuilding and subsequent model sessions. The kernel releases it when the descriptor closes or its process dies. The lock file is never unlinked, so contenders share the same inode. The distinct filename leaves any old PID-lock directory irrelevant. flock errors close the descriptor and propagate the path and errno name, without retry/fallback.
- After fix, `bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts ./.claude/hooks/tests/extract-worker-reads-proof.test.ts`: exit 0, 4 pass / 0 fail, 31 assertions (1.92 seconds). Eight stale-recovery contenders serialize (1.40 seconds). The interrupted-holder test completes in 0.47 seconds. Both trust-regression CLI cases remain green.
- `bun run hooks:typecheck`: exit 0.
- No existing test file was changed in these commits, so no Test-Change trailer is required. No real consumer or operator trust store was modified, no models launched, no dependencies installed, and no operator actions were blocked.

### Done-criteria proof

- Criteria 1 and 3: retained the accepted A recording at `5e1661da3` (19/19 output checks, fixed trusted consumer, real Sonnet child, permission checking enabled). Independently rechecked evidence.json: all checks true; fixed consumer path; Sonnet/high worker pin; every emitted work.items.context_paths exactly equals its manifest unit. The preceding re-check also independently verified the child's actual composition and meta Read calls. This repair changes only coordination around the same builder, so the plan's live-run triggers (Turn 1, composition, meta contract) did not change. No new live run is required to establish these unchanged extraction outcomes.
- Criterion 2: the configured selftest includes the existing manifest passthrough and create/review/repair missing-read fixtures. The declarations, producers and validator remain unchanged.
- New F3 concurrency behavior: fail-before/pass-after proof above establishes exclusivity and interrupted-holder release at the process boundary.
- Configured checks: terminal results recorded below. merge_checks are reserved for merge.

No Handed to A items remain. No reusable Nits are held. F1/F2 remain resolved. F3 is repaired, pending the configured checks' terminal results.

### F3 terminal checks

All configured checks exited 0 at repair head `be8a5ac94`:

- parity: 17 pass / 0 fail; log `/tmp/akrogon-1000/extract-worker-reads-28033d82e14d/extract-reads-F3-parity-2wolim9t.log`.
- contracts: contracts ok with existing advisory warnings; log `extract-reads-F3-contracts-hhuoy5_g.log` in the same directory.
- test: parity and contracts passed; log `extract-reads-F3-test-5hzkz_35.log`.
- test_changed: same checks passed with AKROGON_BASE `09f8b8047c826a5cc98d1d02b925427b3afcc062`; log `extract-reads-F3-test_changed-1monzy41.log`.
- selftest: 2218 pass / 0 fail, 17967 assertions across 148 files (116.88 seconds); log `extract-reads-F3-selftest-ja6i8a6p.log`. Includes all extraction-read negatives, trust regressions, and both lock process tests.

The worktree is clean, the repair and test commits are saved, and all three findings are resolved. No Handed to A items or operator actions remain. merge_checks were not run in this pass.

F3 repair phase result: `akrogon phase extract-worker-reads merge --slot B` returned `moved merge`.

## 2026-10-07 merge attempt f985876c-1e78-4ab5-9539-c035e6c7eda7

Applied-stack prompt top and worktree HEAD both equal `e715b9961b4aeefc8082370757541afa453219b7`. The batch has no carried members. Refreshed AKROGON_BASE from akrogon config: `65e40ba961a11a9cb0e47ccdc342fdc955e59db4`. Remote/default branch: origin/main. Worktree initially clean. No commits, fetches or rebases are performed on this applied top.

Running every configured checks command, followed by merge_checks `bun run framework:verify`, with the refreshed base in the environment. Terminal results will be recorded below. No live fixture resources or grants are used by this merge pass.

### Merge terminal results

All checks passed on applied top `e715b9961b4aeefc8082370757541afa453219b7` with refreshed base `65e40ba961a11a9cb0e47ccdc342fdc955e59db4`:

- parity, contracts, test, and test_changed: each command exited 0. Parity 17/0, contracts ok with existing advisory warnings.
- selftest: exit 0, 2221 pass / 0 fail across 148 files, 17974 assertions (118.38 seconds).
- merge_checks verify (`bun run framework:verify`): exit 0. Core finished in 1773.44 seconds; its concluding invariant fixtures passed 8/0. The site navigation E2E passed (370.15 seconds). Variant-parity FAIL messages were deliberate negative fixtures whose surrounding assertions passed, not red commands.

Temporary logs:
- parity: `/tmp/akrogon-1000/extract-worker-reads-28033d82e14d/extract-reads-merge-parity-d526b9yu.log`
- contracts: `/tmp/akrogon-1000/extract-worker-reads-28033d82e14d/extract-reads-merge-contracts-h9m1w7un.log`
- test: `/tmp/akrogon-1000/extract-worker-reads-28033d82e14d/extract-reads-merge-test-z_yz88an.log`
- test_changed: `/tmp/akrogon-1000/extract-worker-reads-28033d82e14d/extract-reads-merge-test_changed-cd_0v1vh.log`
- selftest: `/tmp/akrogon-1000/extract-worker-reads-28033d82e14d/extract-reads-merge-selftest-te78tz6n.log`
- merge_verify: `/tmp/akrogon-1000/extract-worker-reads-28033d82e14d/extract-reads-merge-merge_verify-cd3q137u.log`

HEAD still equals the recorded top. Verification created an untracked Python cache directory; the merge gate initially refused on that generated cache. Removed only `.claude/skills/test-audit-backlink-portfolio/scripts/__pycache__/` (all contents were .pyc files). No tracked bytes changed, so the successful checks remain valid. There are no carried members. workflow-point-repairs has three other open leaves, so this batch does not finish the epic. No completion owner needs a broadcast on that basis.

### Merge phase result

`akrogon phase extract-worker-reads merged --slot B --check --attempt f985876c-1e78-4ab5-9539-c035e6c7eda7` returned `ok` after generated-cache cleanup, recording the tested top and accepting the stack's test-change citations.

`akrogon phase extract-worker-reads merged --slot B --attempt f985876c-1e78-4ab5-9539-c035e6c7eda7` returned `moved merged`. No reuse/rerun/restack line was printed. No `issue complete` or `epic complete` line was printed, so no broadcast was required. The command owns the push and lifecycle transition.
