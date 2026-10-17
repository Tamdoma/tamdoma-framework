# Review B: fleet-replay

Date: 2026-10-16. Phase: check.review. Verdict: **fix**.

Base: `eca46b05d1841b270a81d3ff41db8847a211aba6`.
Reviewed head: `f3b44f420e75557ca0d4c1f631d2f49ad13c6aa8`.

Read brief, design, plan, implementation report, shared replay implementation and declarations, production runner and fleet call sites, affected tests, reference index, skills area, fleet SKILL.md and restore-drill route documentation. No debate artifacts exist, as expected for debate: no. Reviewed the complete initial diff blind. No code changed and no commits made.

## Fixes

### F1: The real-child test shim still invents Wrangler answers and accepts unrecorded argv

Location: `.claude/skills/admin-emdash-fleet/test/run-backup.test.ts:260-266`, `staticClientRepo`.

Actual source: the existing `static rollback refusal (F5)` tests spawn the real `backup-site.ts` and heartbeat children against this generated project-local executable. Those production callers issue R2 get/put argv. The changed shim hardcodes the version, copies files directly for get/put, invents the absent-key stderr, and otherwise returns empty successful output. It never calls the shared replay helper.

Consequence today: these real-child tests pass without consuming the recorded streams or exit codes. Their shim also accepts extra flags and entirely unknown commands, bypassing the required recording-missing failure. This is a hole in the leaf's stated result, not a request for additional scenarios. It violates brief criteria 2 and 5 and stub recordings 2a/4a.

Evidence: extracted the exact shim template from this test, substituted a disposable store, and invoked it. `r2 object put ... --remote --unrecorded-flag` and `unrecorded-command` both exited 0 with empty streams. The existing source establishes the real caller; the probe demonstrates the same shim's unchecked argv handling. `check review-b-shim-trace: 0 implementation/check-review-b-shim-trace-1792152974738-482577.log` (read back with akrogon log).

Repair: retain the filesystem world but route its version/get/put answers through the shared EmDash replay helper, supplying world bytes for successful gets and choosing the absent recording for missing objects. Preserve strict argv selection rather than a shell default-success branch.

### F2: Fault injections throw before replaying the argv

Locations under `.claude/skills/admin-emdash-fleet/test/`: `health-checks.test.ts:397`, `watch-install.test.ts:55`, `setup.test.ts:70,257`, `restore-drill.test.ts:135,150`, and `backup-store.test.ts:159-160`.

Actual source: existing health refusal, watch deployment failure, setup delete/put failure, drill invalid-name/read-back failure and objectExists unexpected-error tests invoke production callers through these respond callbacks. For example, health's `a broken r2 read maps to unknown` calls checkUsage and gets an unconditional handwritten DeployHalt without selecting any recording. Watch's deployFail branch throws before its following replay(args).

Consequence today: fault paths still have invented answers with no recording lookup, so those calls evade argv and pin recording validation. The fault scenarios are explicitly allowed, but brief criterion 5 and the standing design require starting from the recording and then injecting the fault inside the test. Plan D5's permission to throw does not waive the brief's prerequisite. Criterion 2 is also incomplete on these calls.

Evidence: `check review-b-proof-sources: 0 implementation/check-review-b-proof-sources-1792152954138-481652.log` (read back), plus the complete diff and drill source inspection. Health's existing test in the recorded green suite reaches the unconditional callback. This finding does not rely on a speculative new input.

Repair: replay the actual argv first, then mutate the result's code/streams for CLI failures. For the intentional non-DeployHalt TypeError test, perform the lookup before throwing the injected error. Keep the current fault coverage and expectations.

## Verification and criteria

- C1: factory gates json, text, secretPut and exportToFile with one memoized pin-check promise. All production bare-runner construction moved to it, including deployRunner(worktree). Existing current proof: `check criterion-1-pin-check: 0 implementation/check-criterion-1-pin-check-1792152822002-466136.log`, read back, 8 passing tests. The source scan is the planned wiring proof.
- C2/C5: incomplete because of F1/F2 despite the green suite and helper-level recording-missing and mutation-isolation assertions.
- C3/C4: recorded FK-order failure maps to EMDASH_RESOURCE_CREATE_FAILED, cleanup records read-backs, locked delete uses its surviving get, and object absence requires recorded not-found get. Covered by the current fleet suite.
- Read back `check criterion-2-recorded-answers: 0 implementation/check-criterion-2-recorded-answers-1792152827745-466251.log`: 263 pass, 0 fail. This run includes the planned restore-drill, setup and backup-store proof files after their latest changes.
- Read back `implementation/check-cheap-1792152867629-467757.log`, the report's successful akrogon verify receipt for this head. No test runner, planned test or configuration was skipped, filtered or disabled in the diff. No code changed during review, so these current runs were reused.
- The preliminary shim probe using stdin produced no observations because run-check did not forward the script. A second attempt failed on command quoting before executing the shim. The successful encoded-source invocation above supersedes both. Neither was a product check failure.

No AREA.md changed. No documented behavior changed in the reviewed route descriptions. No lesson line was removed. No additional Nits or operator actions.

## Test-Change trailers

Inspected `src/test-files.ts` in the installed akrogon checkout. All changed existing test/helper paths match its test path rule. `check review-b-inspect: 0 implementation/check-review-b-inspect-1792152900706-476309.log` preserves the complete trailers and commit list and was read back.

Commit `e613a712a3f9b0a9c7e1549b8caba0db7648bc4c` trailers, paths relative to `.claude/skills/admin-emdash-fleet/test/`:

| Path | Cited source and judgment |
| --- | --- |
| helpers/fake-runner.ts | stub recordings 2a/4a, ReplayResult contract and real failure streams. Supported. |
| setup.test.ts | stub recordings 2a/4a, recorded lists and lock answers. Supported changes, incomplete fault replay under F2. |
| restore-drill.test.ts | stub recordings 4a, drill argv and FK-order case. Supported changes, incomplete fault replay under F2. |
| backup-store.test.ts | stub recordings 4a, absent get and corruption injection. Supported changes, incomplete unexpected-error replay under F2. |
| backup-site.test.ts | stub recordings 4a, bookmark/export and secret-output injection. Supported, changed bookmark matches recording. |
| run-backup.test.ts | stub recordings 4a, heartbeat object answers. Supported changes, child shim omission under F1. |
| register.test.ts | stub recordings 4a, run-record get with world content. Supported. |
| health-checks.test.ts | stub recordings 4a, recorded object_count/bucket_size and object answers. Supported changed usage expectation, refusal branch incomplete under F2. |
| watch-install.test.ts | stub recordings 4a, recorded deploy-config answer. Supported changes, fault branch incomplete under F2. |
| wrangler-pin.test.ts | new planned C1/C2/C5 proofs. New file requires no source citation. |

Commit `f3b44f420e75557ca0d4c1f631d2f49ad13c6aa8` also has `Test-Change: .claude/skills/admin-emdash-fleet/test/run-backup.test.ts`, citing stub recordings 2a for the fixture version response needed by the real child pin check. The pin-check requirement supports adding that response, but its handwritten implementation remains incomplete under F1.

## Phase result

Requested check.repair with verdict fix. The command's actual aggregation result follows below.

`akrogon phase fleet-replay check.repair --slot B --verdict fix` returned `moved check.repair`.

## 2026-10-16 check.repair

Starting head: `f3b44f420e75557ca0d4c1f631d2f49ad13c6aa8`.
Repaired head: `83aaa38024ef166d70943ca957c8dab48bb5a580`.
Read both initial reviews. A had no Fixes. No operator actions or handoffs remain. No locked decision or existing test expectation changed. Added the omitted child-shim replay step to plan Implementation notes, citing brief criteria 2/5.

### F1 repaired

- Reproduction commit `906d23f91`: one test invokes the actual generated project-local executable with production R2 put argv plus an unrecorded flag and requires recording-missing without storing the object. `check repair-f1-red: 1 implementation/check-repair-f1-red-1792153070601-487437.log` proves the old shim returned 0.
- Fix commit `1d67d15f6`: the shim execs `test/helpers/store-wrangler.ts`, which reads version/get/put answers through the existing replay helper. The persistent filesystem world supplies get content, absent gets use the real absent recording, and put changes the store only after successful replay selection. Unknown argv has no successful default branch.
- Same focused command green: `check repair-f1-regression-green: 0 implementation/check-repair-f1-regression-green-1792153167400-497846.log`. The existing run-backup proof also passed all 17 tests: `check repair-f1-green: 0 implementation/check-repair-f1-green-1792153092150-488891.log`.
- Red/green command: `bun test ./.claude/skills/admin-emdash-fleet/test/run-backup.test.ts --test-name-pattern 'the project-local Wrangler rejects'`.

### F2 repaired

- Reproduction commit `467c9a451`: added a recording-lookup observation to the existing checkUsage refusal scenario without changing its previous assertions. It spies on the real shared helper and does not replace its behavior. `check repair-f2-red: 1 implementation/check-repair-f2-red-1792153117694-492502.log` records zero lookups before the fix.
- Fix commit `83aaa3802`: setup delete/put, health refusal, and drill invalid-name/read-back faults now mutate recorded results. Watch's intentional thrown Error and objectExists's intentional TypeError load the actual argv recording before throwing. Searched every fleet respond callback for the same bypass and repaired all seven instances identified in F2. The remaining fault throws follow replay, and fake-runner's own DeployHalt constructions consume ReplayResult.
- Same command green: `check repair-f2-green: 0 implementation/check-repair-f2-green-1792153140097-494214.log`.
- Red/green command: `bun test ./.claude/skills/admin-emdash-fleet/test/health-checks.test.ts --test-name-pattern 'a broken r2 read maps to unknown'`.

Each existing test file changed by a repair commit has its Test-Change trailer citing F1/F2, the actual test caller and brief criterion. Test and fix commits are separate for each finding. No production file or recording changed.

### Required proof refresh

All cited repair logs were read back with akrogon log. Setup ran first under the configured install lock.

- `bun test ./.claude/skills/admin-emdash-fleet/test/`: `check repair-criterion-2: 0 implementation/check-repair-criterion-2-1792153151162-494706.log`, 264 pass. This is the pre-existing planned proof, including the unchanged owning scenarios, run after the final repair edits. The subsequent commit saved those same bytes.
- `bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts`: `check repair-criterion-3: 0 implementation/check-repair-criterion-3-1792153166985-497487.log`, 28 pass on committed repaired head.
- `bun test ./.claude/skills/admin-emdash-fleet/test/setup.test.ts ./.claude/skills/admin-emdash-fleet/test/backup-store.test.ts`: `check repair-criterion-4: 0 implementation/check-repair-criterion-4-1792153167242-497743.log`, 31 pass on committed repaired head.
- C1/C5's wrangler-pin.test.ts, fake-runner.ts, recording-replay.ts, production scripts, config, lockfiles and recording inputs did not change. Retained their previously recorded green proof, also rerun within the refreshed full fleet suite above.

Local fixtures are removed by the existing test teardown. No live calls or grants were needed. No reusable Nit is held by B. Full verify and phase result follow.

`akrogon verify` on `83aaa38024ef166d70943ca957c8dab48bb5a580` returned green: `verify cheap: 0 implementation/check-cheap-1792153199649-498465.log`, read back with akrogon log. No merge_checks ran. Worktree status is clean and git diff --check passed.

The first merge transition required a Test-Change citation for the newly added helper as well. Added citation-only commit `401117e4f` for F1, with no tree changes. `akrogon verify` on this final head reused receipt `1c229c6a-727b-4ea5-ba30-30571540636b`, tree `c2e3d32e130e2667f460947aae73a2c611c0ff87`.

`akrogon phase fleet-replay merge --slot B` returned `moved merge`.

## 2026-10-16 merge

Attempt: `b2645d14-8dbd-4f74-8d82-33f10dcdad94`. Applied memberless top: `401117e4f28567d4546f526c3a549751033df990`, built on `eca46b05d1841b270a81d3ff41db8847a211aba6`. Worktree clean, HEAD matches the supplied top. No fetch, rebase or new commit required. Read the completion owner's ISSUE.md and all three shared-contracts leaf briefs before landing.

Running `akrogon verify --attempt b2645d14-8dbd-4f74-8d82-33f10dcdad94` with configured merge_checks; result follows.

Merge verification returned green on `401117e4f28567d4546f526c3a549751033df990`. Configured merge command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`. Evidence: `implementation/check-verify-1792153592644-513331.log`, exit 0, read back with akrogon log. No advisory checks configured. `akrogon phase fleet-replay merged --slot B --check --attempt b2645d14-8dbd-4f74-8d82-33f10dcdad94` returned `ok`.

`akrogon phase fleet-replay merged --slot B --attempt b2645d14-8dbd-4f74-8d82-33f10dcdad94` returned `moved merged` and `deployed eca46b05d184..401117e4f285`. No issue complete or epic complete line was printed, so no completion broadcast was due.
