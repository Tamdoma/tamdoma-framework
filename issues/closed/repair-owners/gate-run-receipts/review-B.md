# Review B: gate-run-receipts

Date: 2026-10-07. Phase: check.review. Verdict: **fix**.

Base: `3e9545c2c2aece124e3846e211c80678564a7557`.
Reviewed head: `d1353b2b4467ac24a39234619d72a23b404f314a`.

Read brief, design, plan and implementation/report.md before the diff. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code was edited or committed.

## Fixes

### F1: The producer cannot write findings at normal gate log paths

Locations: `.claude/skills/test-verify/SKILL.md:220-247`, `.claude/workflow/scripts/run-gate-receipts-live.ts:21-24`.

Realistic source: normal test-verify dispatches in the local-business-website blueprint, including content-writing-verify, use the workspace log output contract. The blueprint's Outputs table at line 1198 places test-verify logs under `/.spec/workspaces/[workspace]/logs/`. The unchanged handoff-schema.md Outputs contract describes this log lane and grants log_path exact-file authority, not authority over sibling receipts. test-verify's manifest grants Read, Glob, Grep and Bash, with no Write or Edit tool.

Trace: for a gate with log_path `/.spec/workspaces/website/logs/testing/test-verify/2026-10-07-content-writing-verify.md`, gateRunDir returns the sibling directory ending in `2026-10-07T00-00-00Z__content-writing-verify`. Passing a literal findings heredoc at that derived directory to the actual classifySpecBashMutation function, with workspace website and checkout cwd, returns:

```json
{"allowed":false,"code":"spec-bash-write","message":"use the Write tool or dispatch a Skill"}
```

The PreToolUse Bash adapter calls this classifier at pretool-bash-astro-init.ts:160. Its guarded-path rule covers workspace logs, and its redirection rule rejects writes there at classify-spec-bash-mutation.ts:978-980. This is the path and write operation the changed epilogue requires, not an arbitrary invalid input. Probe output: `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/tmp.CO2JFXX80Z/writer-probe.log`.

Consequence today: normal fail/pass gate runs cannot produce findings.json using their available tools, so emit cannot produce repairs.json and repair/advance cannot consume the run. Criteria 1 and 3 require these outcomes. The implementation report acknowledges the existing guard restriction but leaves it unresolved. Moving the recorder log to `.spec/testing/gate-runs/` bypasses the live constraint, so the passing criterion-5 recording does not prove the producer works on the normal contract.

Required repair: provide a sanctioned producer write through the existing trusted-script boundary, keep the shared directory derivation, and exercise the epilogue with a normal guarded log path. Do not weaken the general Bash guard. Re-record the changed epilogue and replay it in selftest.

## Verification

- `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts`: exit 0, 72 pass, 0 fail. Log: `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/tmp.CO2JFXX80Z/isolated.log`.
- `bun run hooks:parity`: exit 0, 17 pass. Log: same directory, `parity.log`.
- `bun run contracts:verify`: exit 0, contracts: ok, existing unrelated backlink warnings. Log: same directory, `contracts.log`.
- Reused report evidence for the full configured hooks:selftest: 2231 pass, 0 fail. The targeted isolated rerun covers the specific review concerns. No merge checks ran.
- Inspected the committed live receipt and transcript: fail verdict, one FAQ repair, phase content-writing-verify, scope fixture, artifact_revision r1. Both readers replay successfully. The recorder verifies prior bytes at capture time. This proves the unguarded fixture scenario, with the F1 limitation above.
- No changed AREA.md files. Opened the unchanged reference index, workflow/hooks area entry points, handoff Outputs contract, local-business-website blueprint, and changed parallel.md and test-verify epilogue. Documented receipt location and binding behavior changed. No dead pointer finding.

### Non-isolated test comparison

Initial review command omitted the repository harness's `--isolate`:

```bash
bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts
```

Leaf: exit 1, 70 pass / 2 fail. Captured repeat with unchanged command: `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/tmp.CO2JFXX80Z/leaf.log`.

Failing names and tails:

- `bind trio: missing binding refuses; provided binding flows into the drafted handoff; re-entry overwrites`: phase-advance-replays.test.ts:1761, expected RESOLVED, received MISSING.
- `offer-walk: re-entry clears extension selection while offers re-resolve unchanged`: phase-advance-replays.test.ts:2176, readBlueprint returned null.

Ran the exact same command once in a detached base checkout, after bun install. Base: exit 0, 63 pass / 0 fail across the two files existing at base. Base log: `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/tmp.CO2JFXX80Z/base.log`; installation exit 0, `base-install.log` in the same directory. Removed the detached base checkout before disposition. Base does not establish a pre-existing failure. The new gate-repairs import in the adapter test loads repository-path state earlier across files. With the configured isolated harness, all 72 tests pass. No blocker is claimed for an invocation outside that harness.

## Test-Change trailers

Read `<base>..HEAD` trailers and the installed akrogon `src/test-files.ts` path rule. Judgments:

- `4c015bf72`: `.claude/hooks/tests/gate-repairs-adapter.test.ts` adds run-dir, passthrough and coexistence cases. New assertions need no cited source.
- `3224c38dc`: same file moves existing receipt fixtures into bound directories, citing brief criterion 2. The original stale/log/halt/boundary refusal assertions remain.
- `327673185`: `.claude/hooks/tests/phase-advance-replays.test.ts` adds bound-dir acceptance/refusal cases. No existing expectation changes.
- `475b49f1e`: `.claude/hooks/tests/gate-receipts-live-replay.test.ts` is new. No old expectation changes.
- `a091433ce`: combined trailer names `.claude/hooks/tests/batch-scripts.test.ts`, `.claude/hooks/tests/batch-lane-fixtures.test.ts`, `.claude/hooks/tests/batch-size-fit.test.ts`, citing criterion 2. Moving fixtures and updating location-derived expectations is necessary for the new bound-directory contract. Absolute output_dir changes preserve each original target after relocation. Existing refusal outcomes stay intact.
- `d1353b2b4`: individual trailers supply exact paths for batch-lane-fixtures.test.ts and batch-size-fit.test.ts with the same criterion-2 citation. This completes the per-path citations for the preceding batch change.

New live receipt and transcript fixtures have no prior expectation to justify. No regression test was deleted.

## Operator actions

None. F1 needs implementation and live proof within the leaf's authorized scope, not an operator credential or permission grant.

## 2026-10-07 check.repair

Read both reviews for head d1353b2b4467ac24a39234619d72a23b404f314a. F1 is the only Fix. A's N1-N3 do not add repair work.

F1 producer code repaired in two commits:

- `e54eb597a`: new gate-findings-write.test.ts reproduces the normal guarded workspace-log source. Before the fix, the trusted adapter command exited 2 with `usage: gate-repairs.ts <emit|run-dir> ...`; test expected exit 0. Log: `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/tmp.oVTzqfcVFs/fail-before.log`.
- `bd0cef0a9`: gate-repairs.ts gains `write-findings <gate-handoff.json>`, reading filled findings JSON on stdin, deriving the destination with gateRunDir, and writing through the existing trusted-script boundary. Halt leaves the previous findings untouched. The epilogue now calls this command with a literal stdin heredoc, then uses the existing emit command. General Bash guard unchanged. Regression test: 1 pass, 0 fail, covering fail/pass writes and halt preservation. Log: same directory, `pass-after.log`.

The new test is a new file, so no existing assertion or fixture was changed and no Test-Change trailer is required. The code fix changes no old test file. No plan or design edit, dependency, broad guard exemption, or unrelated cleanup was added. Worktree clean after both commits, and git diff --check passes.

The full filled epilogue heredoc, including a canonical workspace log-lane handoff path and a workspace deliverable output_dir, is accepted by classifySpecBashMutation with workspace website. Result `{"allowed":true}` is in `heredoc-policy.log` in the same log directory. The regression also confirms a direct findings heredoc in that log lane remains blocked.

### Verification after repair

- Criteria 1-4: `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/gate-findings-write.test.ts` exits 0, 72 pass / 0 fail. These cover two-run receipt preservation, fields, both reader refusals, empty-repairs acceptance, halt-noop, existing gate routes and declared-directory closes. Log: `criteria-1-4.log` in the same directory.
- Criterion 5: full `bun run hooks:selftest` exits 1, 2231 pass / 1 fail across 2232 tests. Only failure is `gate-run-receipts live replay: committed receipt replays clean`, with checker failure `epilogue-changed`. Log: `selftest.log` in the same directory. This is caused by the repaired epilogue's changed hash and requires a new live recording, not a base comparison or an expectation relaxation.
- All other configured checks pass: parity (17/0), contracts (contracts: ok, existing backlink warnings), test (`bun run hooks:parity && bun run contracts:verify`), and test_changed (`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`). Additional hooks:typecheck exits 0. The test/test_changed contract logs are `test-check.log` and `test-changed-check.log` in the same directory. No merge checks ran.

### Handed to A

- **F1 remaining live proof / criterion 5:** required live runs belong to A under check-issue's check.repair rule. Change the recorder seed from unguarded `.spec/testing/gate-runs/` to a normal guarded log lane such as `.spec/testing/logs/test-verify/`, update its corresponding run/prior paths, and capture a real epilogue run using write-findings. Keep prior-receipt byte checks and the shared directory rule. The gate log used by the readers must be real evidence, not a synthesized fallback. Commit the replacement recording with its source and invocation metadata, rerun the replay and all configured checks, and record the evidence. Until this succeeds, F1 is only partially repaired and merge remains held. No operator action is open.

Requested next phase: check.fix, slot A. Repair head: bd0cef0a95c0cea9e1f2f1745a409c8557d9428c.

## 2026-10-07 check.review after check.fix

Verdict: **ready**. F1, including its handed live-proof portion, is resolved. No blocking defect introduced by the repair, no retained B Nit, and no open operator action.

Prior reviewed head: d1353b2b4467ac24a39234619d72a23b404f314a. B's previously verified repair head: bd0cef0a95c0cea9e1f2f1745a409c8557d9428c. Reviewed final head: 49a255d914ba6a67b4e79aa97c90999d00da6bcf. Re-check examined A's three-file repair diff from bd0cef0a9, with B's two earlier repair commits already verified above. No initial-diff review was repeated.

A's 9d6b73686 moves the recorder's gate log, run directory and prior directory into `.spec/testing/logs/test-verify/`, requires the write-findings call, and removes the synthetic gate-log fallback. A's 49a255d91 replaces the recording from source revision 9d6b73686. The changed fixtures are justified by F1's normal guarded-log source and criterion 5, not a relaxed expectation. No Test-Change trailers occur in these two commits. The B repair introduced a new test and changed no old test file. No AREA.md or production documentation changes occur in A's repair.

Verification:

- Read the recorded tool calls and their actual results. A combined command first hit the unchanged Bash guard. Separate trusted write-findings and emit calls then succeeded, returning WRITTEN for `logs/test-verify/gate-live-1/findings.json` and `repairs.json`, with one repair. The agent's final Write of the gate log succeeded after its Route and Coverage omissions were corrected. These are successful executed calls, not merely command strings in a prompt.
- Read back the live consumer at `.temp/gate-run-receipts-live/9d6b73686b737178fc5d3788ce942164aa9c82e2/consumer`. The gate log bytes equal the recorded log. Both prior-run-1 files equal their recorded pre-run bytes. The recorded findings and repairs carry gate-live-1, content-writing-verify, fixture and r1, with the seeded FAQ failure.
- Ran `bun test --isolate ./.claude/hooks/tests/gate-findings-write.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts`: exit 0, 2 pass / 0 fail, 11 assertions. This checks guarded producer fail/pass/halt behavior and replays the new recording through both actual readers, including refusal and acceptance paths.
- Inspected A's completed full selftest log `/tmp/gate-run-receipts/selftest-fix2.log`: 2232 pass / 0 fail, 150 files, 116.31 seconds. Prior parity/contracts/test/test_changed and typecheck evidence remains applicable: A's only changes are the recorder and the corresponding recorded evidence. No additional full-suite rerun is warranted after the successful targeted replay.
- `git diff --check bd0cef0a9..HEAD` passes and worktree is clean. Removed the temporary transcript extraction after inspection. No merge checks ran.

Requested next phase: merge, slot B.

## 2026-10-08 merge solo

Attempt: 38d3c37f-9d99-410e-9a11-963a1b7ed29a. Fetched origin and rebased onto a1805af10e1013460b5c0891f6a5ec7373049cc8. Prior reviewed head: 49a255d914ba6a67b4e79aa97c90999d00da6bcf. Resolved head: 8d1c4af23633afd17f09e8bb8d6802357e49eabd. Refreshed AKROGON_BASE: a1805af10e1013460b5c0891f6a5ec7373049cc8.

Resolved batch-scripts.test.ts conflict keeping main's subject_identity assertions and this leaf's bound receipt paths. The new main repair fixture also moves into gate-test-1, with output_dir adjusted to preserve its original target. This is required by brief criterion 2 and changes no subject_identity expectation. The rebased fixture commit retains its criterion-2 Test-Change citation.

Range comparison before checks:

```text
 1:  4c015bf72 =  1:  40482c3fb feat: per-gate-run receipt dirs via gate-repairs run-dir
 2:  3224c38dc =  2:  dc6cbba1e feat: bind batch-lane repair to its gate run dir
 3:  327673185 =  3:  9f67df0ba feat: bind gate close to per-run receipt dir via shared gateReceiptDirs
 4:  475b49f1e =  4:  50aa6aa33 feat: live epilogue recorder and blocking replay check for gate-run receipts
 5:  0bacb8874 =  5:  69d8dd3c6 fix: seed gate phase scope and full delta shape in live receipt recorder
 6:  185855127 =  6:  1d1158d06 fix: declare verified_inputs on seeded live gate handoff
 7:  aa45f0b2c =  7:  b78481519 test: record live gate epilogue receipt for replay checks
 8:  ab6e7eaec =  8:  e8faf4804 fix: accept ancestor source revision in gate receipt replay check
 9:  a091433ce !  9:  02855faec test: move repair fixtures into gate-handoff-bound receipt dirs
    @@ .claude/hooks/tests/batch-scripts.test.ts: batches:
      units_per_batch: 2
      gate_handoff_id: gate-test-1
      repairs:
    +@@ .claude/hooks/tests/batch-scripts.test.ts: repairs:
    +   - rule: section-order
    + `);
    + 
    +-writeFixture('repairs-subject.yaml', `blueprint: test-blueprint
    +-output_dir: out
    ++writeFixture('gate-test-1/repairs-subject.yaml', `blueprint: test-blueprint
    ++output_dir: /.temp/batch-scripts-test/out
    + units_per_batch: 2
    + gate_handoff_id: gate-test-1
    + subject_identity:
     @@ .claude/hooks/tests/batch-scripts.test.ts: test('create fails when the worker pin matches no pool group', () => {
      test('repair fails on an unknown batch worker naming the skill', () => {
        const dir = path.join(fixtureRoot, 'handoffs-repair-unknown');
    @@ .claude/hooks/tests/batch-scripts.test.ts: test('repair emits repair units with
     -  expect(h.inputs.manifest_path === '/.temp/batch-scripts-test/repairs.yaml', `manifest_path: ${h.inputs.manifest_path}`).toBe(true);
     +  expect(h.inputs.batch_assignments_path === '/.temp/batch-scripts-test/gate-test-1/repairs.yaml.batches.yaml', `batch_assignments_path: ${h.inputs.batch_assignments_path}`).toBe(true);
     +  expect(h.inputs.manifest_path === '/.temp/batch-scripts-test/gate-test-1/repairs.yaml', `manifest_path: ${h.inputs.manifest_path}`).toBe(true);
    +   expect('subject_identity' in h, 'subject_identity key must be absent when the envelope lacks it').toBe(false);
      });
      
    - test('uppercase/underscore id-prefix produces a lane-valid dated basename (batch)', () => {
    +@@ .claude/hooks/tests/batch-scripts.test.ts: test('subject_identity rides manifest (create) and repairs envelope (repair) int
    + 
    +   const repairDir = path.join(fixtureRoot, 'handoffs-subject-repair');
    +   const rr = run(['bun', batchLane, 'repair',
    +-    rel(path.join(fixtureRoot, 'repairs-subject.yaml')),
    ++    rel(path.join(fixtureRoot, 'gate-test-1/repairs-subject.yaml')),
    +     rel(repairDir),
    +     'subrep', '3',
    +     rel(path.join(fixtureRoot, 'objective.txt')),
     @@ .claude/hooks/tests/batch-scripts.test.ts: test('uppercase/underscore id-prefix produces a lane-valid dated basename (batch
      test('uppercase/underscore id-prefix produces a lane-valid dated basename (repair)', () => {
        const dir = path.join(fixtureRoot, 'handoffs-norm-repair');
10:  d1353b2b4 = 10:  647f3b9de test: trailer citations for bound-dir fixture moves
11:  e54eb597a = 11:  0f78b6efd test: reproduce guarded gate findings producer failure
12:  bd0cef0a9 = 12:  50020888c fix: write gate findings through trusted adapter
13:  9d6b73686 = 13:  1819e38fa fix: record live gate epilogue on guarded log lane via write-findings
14:  49a255d91 = 14:  8d1c4af23 test: re-record live gate epilogue on guarded log lane
```

### Merge check outcome

Tested head: 8d1c4af23633afd17f09e8bb8d6802357e49eabd. Rebase target: a1805af10e1013460b5c0891f6a5ec7373049cc8. No push or merged transition attempted.

All configured checks ran. Parity, contracts, test, and test_changed exit 0. Full hooks:selftest exits 1: 2278 pass, 2 fail, 1 error, 2280 tests across 156 files, 98.63 seconds. Logs: `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/tmp.gQcgXshCuV/` (parity.log, contracts.log, test.log, test-changed.log, selftest.log). Merge checks were not started because the required selftest is red and the skill's shared ending routes red checks to check.fix.

Required integration repairs:

- **F2:** gate-receipts-live-replay.test.ts:28 fails with `checker stdout: {"pass":false,"failure":"revision-mismatch"}`, expected exit 0, received 1. The recording honestly names its original source revision 9d6b73686b737178fc5d3788ce942164aa9c82e2, but check-gate-run-receipts.ts requires it to be an ancestor of current HEAD. Rebasing rewrites that lineage. Fix the recording provenance validation for the real rebase/merge workflow without falsely changing the recorded source metadata or disabling epilogue drift detection. Direct checker invocation confirms the same failure.
- **F3:** gate-findings-write.test.ts cannot load `../validation/classify-spec-bash-mutation`. Current main no longer contains that validator or the classifySpecBashMutation export (live path listing and source search find neither). Adapt the regression to the current enforcement boundary, keeping the actual trusted producer CLI fail/pass/halt coverage. This is a real full-suite import failure, not an optional test-style concern.

Failing output:

```text
error: checker stdout: {"pass":false,"failure":"revision-mismatch"}
Expected: 0
Received: 1
at .claude/hooks/tests/gate-receipts-live-replay.test.ts:28:82

# Unhandled error between tests
error: Cannot find module '../validation/classify-spec-bash-mutation' from
'.claude/hooks/tests/gate-findings-write.test.ts'

2278 pass
2 fail
1 error
error: script "hooks:selftest" exited with code 1
```

Worktree is clean after the rebase. Route through check.fix under attempt 38d3c37f-9d99-410e-9a11-963a1b7ed29a, per merge-issue's red-check ending. No operator permission or credential is needed.

## 2026-10-08 check.review after integration repairs

Verdict: **fix**. F3 resolved. F2 remains unresolved for clean checkouts.

Review range: 8d1c4af23633afd17f09e8bb8d6802357e49eabd..89040edcc8c98fde507df9e786097c7e6e7e3589. Read the repair report and both repair commits; reviewed only this two-file repair diff. No code edited or committed.

F3: 89040edcc retargets the deleted Bash validator assertions to the current decideSkillOutputPath boundary. Canonical root/workspace test-verify lanes are allowed and an unregistered owner is refused. Actual adapter fail/pass/halt checks remain unchanged. Its Test-Change trailer names the exact old test file and cites upstream validator removal (merge F3). That is a valid real source for replacing the obsolete expectations.

### F2: Recording replay still depends on unshipped original commit objects

Introduced repair location: check-gate-run-receipts.ts:validateReceipt, e254e9256. The new `git cat-file -e <source_revision>^{commit}` condition replaces ancestry with local object existence. The immutable receipt still names original source 9d6b73686b737178fc5d3788ce942164aa9c82e2, which is absent from the rebased branch's reachable history. It exists only in this shared repository's retained pre-rebase objects.

Real source: a fresh checkout of the actual repaired gate-run-receipts branch. Reproduced with Git's normal transport semantics, without copying local dangling objects:

```bash
git clone --no-local --no-tags --single-branch --branch gate-run-receipts /home/ivan/Work/infra/tamdoma/framework <fresh-directory>
cd <fresh-directory>
bun install --frozen-lockfile
bun .claude/workflow/scripts/check-gate-run-receipts.ts
```

Clone exit 0. Install exit 0. Checker exit 1:

```json
{"pass":false,"failure":"revision-unknown"}
```

Consequence today: the committed blocking replay fails when this actual branch is freshly cloned, and after merge the old source object is likewise not carried into main's reachable history. The normal clone source, not a handcrafted receipt, produces the failure. This violates criterion 5's committed blocking replay and leaves F2's merge integration problem incomplete. Preserve the truthful original source metadata and epilogue drift check while making provenance verification independent of an unshipped Git object. Do not rewrite source_revision to a commit where the live run never happened.

Logs: `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/tmpo22f266b/{clone,install,checker}.log`. Fresh checkout was removed after capturing results and absence confirmed (`checkout_removed=True`). The initial shell cleanup command was rejected before execution; the successful probe used Python's scoped temporary-directory cleanup instead.

Other verification: local `bun test --isolate ./.claude/hooks/tests/gate-findings-write.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` exits 0, 2 pass / 0 fail, 12 assertions. This establishes F3 and explains the misleading local success for F2. No additional full-suite run is needed to establish the clean-checkout failure. Worktree clean, no AREA.md or production doc changes in the repair. No operator action or retained Nit.

Requested next phase: check.repair, slot B, for remaining F2.

## 2026-10-08 check.repair: F2 clean-checkout replay

F2 fully repaired. No Handed to A items, open operator actions, or retained B Nits. Repair head: 95c66695783f46baffd44ec8da7487836d51d8a3.

- Test commit `289bd811a` adds a regression that replays the actual committed recording against a newly initialized Git object database lacking the original source commit. Before the fix, existing replay passed but the new regression failed with `revision-unknown` (exit 1 versus expected 0). Test-Change trailer names the existing test path, the added cases, and that no old expectation changed.
- Fix commit `95c666957` removes the Git-object existence requirement and adds source_revision to the existing required non-empty provenance fields. Original recorded revision and all recording bytes remain unchanged. Epilogue hash verification and actual reader replay remain the functional validation. The new regression also deliberately changes the epilogue hash and verifies rejection with epilogue-changed.
- Fail-before log: `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/tmp.VPAkpGz4Pq/fail-before.log`, 1 pass / 1 fail. Pass-after log: same directory, `pass-after.log`, 2 pass / 0 fail, including absence of the old commit object and rejection of hash drift.
- Repeated the recorded real source: a fresh `git clone --no-local --no-tags --single-branch --branch gate-run-receipts`, followed by `bun install --frozen-lockfile` and the real checker. All exit 0, checker prints `{"pass":true}`. Logs in the same directory: clone.log, clone-install.log, clone-checker.log. Removed the checkout and confirmed absence with checkout_removed=True. No live session or recording replacement was needed.

### Required verification

- Criteria 1-5: `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/gate-findings-write.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts`: exit 0, 74 pass / 0 fail, 525 assertions. This verifies coexistence and fields, both reader bindings/refusals, acceptance and halt behavior, other gate routes, the committed live recording, fresh-object replay and epilogue drift. Log: criteria.log in the same directory.
- All configured checks exit 0: parity, contracts, test (parity && contracts), test_changed (required AKROGON_BASE guard && parity && contracts), and selftest. Refreshed base a1805af10e1013460b5c0891f6a5ec7373049cc8 was supplied. Logs: parity.log, contracts.log, test.log, test_changed.log and selftest.log in the same directory.
- Full selftest: 2281 pass / 0 fail across 156 files, 99.10 seconds. Existing backlink contract warnings remain non-blocking.
- Worktree clean and git diff --check passes. Only checker and regression test changed. No plan/design, recording, dependency or documentation edit, no merge checks, and no retained temporary checkout or helper.

Requested next phase: merge, slot B.

## 2026-10-08 merge solo, attempt 417e31c9-60b7-45f9-b1c6-f260b75dda1d

Fetched origin and rebased onto 23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0. Prior reviewed/repaired head: 95c66695783f46baffd44ec8da7487836d51d8a3. Post-rebase head ff39fd67545c7a73c4c573cf4b27c5a20c97c21d. Test integration commit 6bb790d5c binds main's new FAILED-log receipt fixtures to their handoffs (brief criterion 2), preserving both GATE_LOG_HALTED assertions. Before relocation, two selected cases failed with GATE_RECEIPT_UNBOUND; after, both pass (6 assertions). Conflict resolution retained both main's new FAILED-log tests and all leaf additions. Refreshed AKROGON_BASE: 23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0.

Range comparison before checks:

```text
 1:  40482c3fb !  1:  02c47df88 feat: per-gate-run receipt dirs via gate-repairs run-dir
    @@ Commit message
         Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts appended run-dir/emit passthrough/two-run cases; no existing expectation changed, no source cited
     
      ## .claude/hooks/tests/gate-repairs-adapter.test.ts ##
    -@@ .claude/hooks/tests/gate-repairs-adapter.test.ts: test('the envelope boundary rejects non-array repairs, missing gate_handoff_id a
    -   expect(/REPAIRS_ENVELOPE_INVALID:repairs[^\w\[]/.test(r.stderr), 'stderr must reject the repairs field: ' + r.stderr).toBe(true);
    -   expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
    - });
    -+
    +@@ .claude/hooks/tests/gate-repairs-adapter.test.ts: for (const [format, content] of [
    +     expect(emittedIn(dir)).toEqual([]);
    +   });
    + }
     +test('run-dir resolves each declared-output branch and falls back to <log_dir>/<id>', () => {
     +  // run_dir wins over every other declared dir.
     +  const runDirHandoff = writeJson('run-dir', {
 2:  dc6cbba1e !  2:  fe31c032c feat: bind batch-lane repair to its gate run dir
    @@ .claude/hooks/tests/gate-repairs-adapter.test.ts: test('the envelope boundary re
     
      ## .claude/skills/_shared/scripts/batch-lane.ts ##
     @@ .claude/skills/_shared/scripts/batch-lane.ts: import { activeWorkspace } from '../../../hooks/infrastructure/paths';
    - import { logHasResidueCoverage } from '../../../hooks/infrastructure/log-coverage';
    + import { parseLogFacts } from '../../../hooks/infrastructure/log-facts';
      import { validateBatchReads } from './check-batch-reads';
      import { parseRepairsEnvelope, resolveUnitsPerBatch } from './repairs-envelope';
     +import { gateReceiptDirs, type GateHandoffLike } from './gate-repairs';
 3:  9f67df0ba =  3:  9ffd3ef1c feat: bind gate close to per-run receipt dir via shared gateReceiptDirs
 4:  50aa6aa33 =  4:  4d00e3f46 feat: live epilogue recorder and blocking replay check for gate-run receipts
 5:  69d8dd3c6 =  5:  12618ae4b fix: seed gate phase scope and full delta shape in live receipt recorder
 6:  1d1158d06 =  6:  f27d0334b fix: declare verified_inputs on seeded live gate handoff
 7:  b78481519 =  7:  c80114a37 test: record live gate epilogue receipt for replay checks
 8:  e8faf4804 =  8:  355f2ca2b fix: accept ancestor source revision in gate receipt replay check
 9:  02855faec =  9:  0a5b22e96 test: move repair fixtures into gate-handoff-bound receipt dirs
10:  647f3b9de = 10:  65fc6e4a2 test: trailer citations for bound-dir fixture moves
11:  0f78b6efd = 11:  26245f8e5 test: reproduce guarded gate findings producer failure
12:  50020888c = 12:  60b16effa fix: write gate findings through trusted adapter
13:  1819e38fa = 13:  13831fb9a fix: record live gate epilogue on guarded log lane via write-findings
14:  8d1c4af23 = 14:  4e8c6cd0b test: re-record live gate epilogue on guarded log lane
15:  e254e9256 = 15:  bd068d41a fix: accept recorded commit objects across rebases in replay check
16:  89040edcc = 16:  cd41bbd36 test: retarget findings-write regression to the live Write gate
17:  289bd811a = 17:  3d2fea431 test: reproduce replay failure without pre-rebase Git objects
18:  95c666957 = 18:  ff39fd675 fix: validate recorded provenance independently of Git object retention
 -:  --------- > 19:  6bb790d5c test: bind upstream failed-log repair fixtures to their gates
```

### Merge attempt 417e31c9 outcome

Tested head: 6bb790d5c7109f935a73c77e7a85d96884837de3. Target: 23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0. Parity, contracts, test, test_changed all exit 0. Full selftest exits 1: 2334 pass / 2 fail, 2336 tests across 160 files, 101.77 seconds. No framework merge check or push started after the required selftest failed.

Logs: `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/tmpnhxc3yw_/` (parity.log, contracts.log, test.log, test_changed.log, selftest.log).

### F4: Recorded gate log no longer satisfies the current reader's log-facts contract

Both `gate-run-receipts live replay: committed receipt replays clean` and `recorded provenance replays without its original Git object and still rejects epilogue drift` fail with checker result `{"pass":false,"failure":"repair-emit-failed"}`, expected exit 0, received 1.

Source and trace: the real committed live gate log in receipt.files.log is replayed verbatim into the actual batch-lane repair CLI. New main's batch-lane.ts now calls parseLogFacts(gateLog, null) before allowing repair. Directly parsing the actual recorded log with that same function throws:

```text
UnresolvedLogFacts: log-facts-unresolved: log is in neither the facts format
nor the old Coverage-line format; add frontmatter facts
(coverage, units, inventory, local_plans) per the log-facts contract.
```

The real captured log contains verdict and prose `Coverage: complete`, but lacks the current frontmatter facts. Thus the required blocking criterion-5 replay is red on the actual rebased integration, independent of the fixed source-revision metadata check. This is a new main contract integration issue, not a reason to weaken reader validation or fabricate replacement captured bytes.

Required repair: make the recorder's real test-verify run satisfy the current log-facts contract, capture a replacement authentic recording, and replay it through both current readers. Preserve the prior receipt checks, source/invocation metadata and epilogue drift guard. Required live proof belongs to A. If a script migration is chosen instead, its inputs must remain honest recorded evidence and the current reader contract must still be exercised.

The upstream FAILED-log test fixtures were integrated in scoped commit 6bb790d5c with a criterion-2 Test-Change citation. Both retained refusal tests pass after relocation. No other code was changed, worktree clean. Route the red merge checks through check.fix under attempt 417e31c9-60b7-45f9-b1c6-f260b75dda1d. No operator action is needed.

## 2026-10-08 check.review after F4 repair

Verdict: **ready**. F4 resolved. No remaining Fix, retained B Nit or operator action.

Prior tested head: 6bb790d5c7109f935a73c77e7a85d96884837de3. Reviewed repair head: 4b0848ca50044510b27ccafc1a755ecf99717de6. Examined only the repair diff: test-verify Step 4 and the new receipt/transcript capture. No code edited or committed.

efe5dad5e links Step 4 to the actual existing log-facts contract and distinguishes successful completion of a verification run (`result: DONE`) from a negative verification judgment (`FAIL`). This matches the contract's unit semantics: performed and reported reviews can have negative judgments. The required frontmatter keys and document pointer exist. Halt behavior remains in the unchanged epilogue.

4b0848ca5 replaces the recording with a real run at source efe5dad5e4f46eafe1f5cd146c7367ecca1b034a. Its commit message cites the current log-facts contract as the source for updating recorded evidence; no old assertion was weakened and no Test-Change trailer occurs in these two commits. No AREA.md changed.

Verification:

- Parsed the actual receipt.files.log through the current parseLogFacts(log, null): skill=test-verify, outcome=DONE, coverage=complete, units/inventory=[], and both executed local_plans resolve to the declared verification subroutines. The prose verdict remains FAIL with the seeded missing FAQ finding.
- Inspected the executed transcript and successful results: run-dir resolves logs/test-verify/gate-live-1; write-findings and emit return WRITTEN and exit 0, with one repair. Provenance fields still name gate-live-1, content-writing-verify, fixture and r1.
- Read back the captured consumer under `.temp/gate-run-receipts-live/efe5dad5e4f46eafe1f5cd146c7367ecca1b034a/consumer`: the real log equals the recorded bytes, and both prior-run-1 findings/repairs equal their unchanged pre-run bytes.
- `bun test --isolate ./.claude/hooks/tests/gate-receipts-live-replay.test.ts ./.claude/hooks/tests/gate-findings-write.test.ts`: exit 0, 3 pass / 0 fail, 17 assertions. Tests exercise actual readers, original-object absence, epilogue drift, current write-lane checks and producer fail/pass/halt behavior.
- Inspected A's completed `/tmp/gate-run-receipts/selftest-merge2.log`: 2336 pass / 0 fail, 160 files, 105.09 seconds. Report also records parity 23/0 and contracts ok. No full-suite rerun is needed after the successful specific replay rerun.
- Worktree clean and git diff --check 6bb790d5c..HEAD passes. No merge checks ran in this re-check.

Requested next phase: merge, slot B.


## Merge B: applied batch d1bef288-36c6-43d3-b724-a12a77042ffb

Base: `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Tested HEAD: `065fcfecf9be31d6ed4378bdcb028fc9fa885222` (exact supplied top). No fetch, rebase, or commit.

Parity, contracts, test, test_changed, and selftest all exited 0. Selftest: 2402 pass, 2 todo, 0 fail, 16801 assertions across 165 files. Configured merge check `bun run framework:verify` exited 1. Full logs saved in `merge-evidence/d1bef288-36c6-43d3-b724-a12a77042ffb/`. Contract warnings remain non-blocking.

- F5: lint refuses nested root Biome configurations in leftover `.temp/gate-run-receipts-live/*/consumer/biome.json` clones, including the latest `efe5dad5e4f46eafe1f5cd146c7367ecca1b034a` recording. Preserve committed proof, but clean up disposable live-run clones or place them under TMPDIR.
- F6: `test:audit-satellite-network` fails its existing seeded P2 repair-to-acceptance flow at `test/run-fixtures.ts:3317`. The fixture invokes batch-lane repair against its existing `08-review/repairs.json`; inspect producer and handoff binding together. The harness suppresses the underlying error, so this run proves failure but does not establish its precise cause.
- F7: `test:satellite-content` fails existing R2.2 spanning-ideas repair at `test/verify-network.test.ts:948`. batch-lane returns `GATE_RECEIPT_UNBOUND` for the existing verify-directory receipt, expecting `verify/gate-1`. This breaks an existing reader/producer integration. Preserve the brief's existing-directory gates requirement and repair the binding, without weakening foreign-run rejection.

Failure output:

```text
framework:verify:fast | skills:typecheck                   | Done in 2.28s
framework:verify:fast | fingerprint:typecheck              | Done in 573ms
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/0bacb8874e97b63ac241af77c0b7e4ff943f2337/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/185855127a2abb3e5555da5b84f81915d000ab63/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/475b49f1e089866742fbc3812bc19425e0719e99/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/9d6b73686b737178fc5d3788ce942164aa9c82e2/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/efe5dad5e4f46eafe1f5cd146c7367ecca1b034a/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | configuration ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Biome exited because the configuration resulted in errors. Please fix them.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | Exited with code 1
framework:verify:fast | validators:verify-secret-env       | secret-env verifier ok
framework:verify:fast | validators:verify-secret-env       | Done in 8ms
framework:verify:fast | validators:verify-secret-env-index | secret-env index verifier self-test ok
framework:verify:fast | validators:verify-secret-env-index | secret-env index verifier ok
framework:verify:fast | validators:verify-secret-env-index | Done in 261ms
framework:verify:fast | Exited with code 1
framework:verify:core | test:audit-satellite-network                   | PASS gate halts SITE_REVIEW_STALE on capture drift for an affected site
framework:verify:core | test:audit-satellite-network                   | PASS gate halts SITE_REVIEW_MISSING when the review file is absent
framework:verify:core | test:audit-satellite-network                   | PASS gate halts P2_COVERAGE_MISSING naming both sites kind and region
framework:verify:core | test:audit-satellite-network                   | PASS gate halts REVIEW_FINDINGS_MISSING on a bare failed review
framework:verify:core | test:audit-satellite-network                   | PASS gate halts REVIEW_MENU_EVIDENCE_MISSING when an affected review lacks a menu-open P1 entry
framework:verify:core | test:audit-satellite-network                   | PASS gate exempts a peer review with no menu-open P1 entry
framework:verify:core | test:audit-satellite-network                   | 3717 | const failed = results.filter((result) => result.status === 'fail');
framework:verify:core | test:audit-satellite-network                   | 3718 | for (const result of results) {
framework:verify:core | test:audit-satellite-network                   | 3719 |   console.log(`${result.status.toUpperCase()} ${result.name}`);
framework:verify:core | test:audit-satellite-network                   | 3720 | }
framework:verify:core | test:audit-satellite-network                   | 3721 | if (failed.length > 0) {
framework:verify:core | test:audit-satellite-network                   | 3722 |   throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
framework:verify:core | test:audit-satellite-network                   |                    ^
framework:verify:core | test:audit-satellite-network                   | error: fixture failures: seeded P2 fail flows gate1 envelope through batch-lane repair to gate2 accepted-empty
framework:verify:core | test:audit-satellite-network                   |       at /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:3722:13
framework:verify:core | test:audit-satellite-network                   | 
framework:verify:core | test:audit-satellite-network                   | Bun v1.4.2 (Linux x64)
framework:verify:core | test:audit-satellite-network                   | FAIL seeded P2 fail flows gate1 envelope through batch-lane repair to gate2 accepted-empty
framework:verify:core | test:audit-satellite-network                   | PASS parseReviewEnvelope rejects malformed domain keys
framework:verify:core | test:audit-satellite-network                   | PASS advance-phase keeps domain keys byte-identical on a failed envelope and refuses close
framework:verify:core | test:audit-satellite-network                   | PASS advance-phase accepts the empty envelope keeping domain keys byte-identical
framework:verify:core | test:audit-satellite-network                   | PASS advance-phase refuses a malformed C3 envelope naming the field
framework:verify:core | test:audit-satellite-network                   | PASS near similarity scores identical DOMs 1 and disjoint tags 0 per region
framework:verify:core | test:audit-satellite-network                   | PASS advisory pairs score duplicated skeletons 1 and differentiated below 1
framework:verify:core | test:audit-satellite-network                   | PASS downgraded 3.0.0 payloads compare with no advisory rows
framework:verify:core | test:audit-satellite-network                   | PASS calibration reports per-candidate false rates on a labelled set
framework:verify:core | test:audit-satellite-network                   | PASS open cycle scopes prep to the affected site and covers every pair
framework:verify:core | test:audit-satellite-network                   | PASS peer capture drift under an open cycle halts PEER_REVIEW_STALE
framework:verify:core | test:audit-satellite-network                   | PASS compared_with omitting a peer halts P2_COVERAGE_MISSING under a cycle
framework:verify:core | test:audit-satellite-network                   | PASS no-cycle network prep reviews every site
framework:verify:core | test:audit-satellite-network                   | Exited with code 1
framework:verify:core | test:satellite-content                         | 944 |     const repairRun = runScript(repo, BATCH_LANE, [
framework:verify:core | test:satellite-content                         | 945 |       'repair', repairsPath(repo), handoffDir, 'content-' + NETWORK_ID, '1',
framework:verify:core | test:satellite-content                         | 946 |       objective, '.spec/writing/logs/write-satellite-batch', 'content-writing', 'write-satellite-batch', handoff
framework:verify:core | test:satellite-content                         | 947 |     ]);
framework:verify:core | test:satellite-content                         | 948 |     expect(repairRun.code, 'batch-lane repair: ' + repairRun.stderr + repairRun.stdout).toBe(0);
framework:verify:core | test:satellite-content                         |                                                                                               ^
framework:verify:core | test:satellite-content                         | error: batch-lane repair: batch-lane: GATE_RECEIPT_UNBOUND:/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/verify-network-Nqbpu6/.spec/workspaces/seo/satellite-network/verify-test-2026-01/verify:/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/verify-network-Nqbpu6/.spec/workspaces/seo/satellite-network/verify-test-2026-01/verify/gate-1
framework:verify:core | test:satellite-content                         | 
framework:verify:core | test:satellite-content                         | 
framework:verify:core | test:satellite-content                         | Expected: 0
framework:verify:core | test:satellite-content                         | Received: 1
framework:verify:core | test:satellite-content                         | 
framework:verify:core | test:satellite-content                         |       at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.claude/skills/write-satellite-content/test/verify-network.test.ts:948:89)
framework:verify:core | test:satellite-content                         | (fail) verify-network > R2.2 swap repairs for spanning ideas chunk at eight units per batch [176.49ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > AC3.2 an unplanned absolute link on a committed page maps to a links repair [150.34ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > D10.1 authored client-link checks follow site_placement: home, rank and footer sites pass clean [158.16ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > AC3.2 a committed binding with no dossier entry maps to claim_binding_unknown_fact [140.36ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > D10.2 a rank page without a client-domain link fails even with a recorded no_natural_host refusal [164.84ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > AC3.2 a stale generation hash fails before link and binding checks [143.10ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > QK-O1 the item-1 client link verifies only on the planned top-N page [163.31ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > sentence helpers split on terminal punctuation and normalize to compare [0.46ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > sentence helpers drop link targets and keep anchor text [0.09ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > supplied author_name passes verification and repair fallback carries identity plus facts [149.71ms]
framework:verify:core | test:satellite-content                         | (pass) verify-network > supplied_facts {} normalizes to absent in the repair-brief fallback [160.15ms]
```

Disposition: red merge check. Route through check.fix under the same attempt. No push, no completion, no broadcast.

Phase command exited 0 and printed `batch dissolved, merge solo`. Carried members are restored for solo merge. The holder keeps the merge turn for a fresh solo prompt. This applied-stack pass ends here.


## Merge B: solo attempt 8b3fe80b-03a4-4aec-801e-b0894d6b7924

Prior reviewed head: `4b0848ca50044510b27ccafc1a755ecf99717de6`. Fetched origin and rebased without conflicts onto `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Tested head: `676fa4579f97a3b55a5f84685af4747a1382a8f9`. Refreshed AKROGON_BASE to that remote base. No source changes or new commits in this pass.

All configured checks exited 0: parity (23 pass), contracts, test, test_changed, selftest (2358 pass, 0 fail, 16561 assertions, 162 files). Started configured merge check `bun run framework:verify`: its lint child and framework:verify:fast exited 1 on F5's nested root Biome configurations in `.temp/gate-run-receipts-live/*/consumer/biome.json`. Stopped remaining framework work on that confirmed red result with SIGTERM. The complete framework suite did not finish and is not claimed green.

A separate fresh `bun run test:satellite-content` exited 1: 258 pass, 1 fail. F7's unchanged R2.2 spanning-ideas repair at verify-network.test.ts:948 still fails with GATE_RECEIPT_UNBOUND for its verify-directory receipt, expecting verify/gate-1. This failure is present on the solo leaf, independent of the carried CSP member. F6 was not rerun here and remains recorded from the prior full framework run.

All current logs are saved in `merge-evidence/8b3fe80b-03a4-4aec-801e-b0894d6b7924/`. Nonblocking contract warnings remain. The untracked csp-spine fixture directory left by batch restoration was preserved because it belongs to the carried member. No push, completion, or broadcast.

Failure output:

```text
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/0bacb8874e97b63ac241af77c0b7e4ff943f2337/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/185855127a2abb3e5555da5b84f81915d000ab63/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/475b49f1e089866742fbc3812bc19425e0719e99/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/9d6b73686b737178fc5d3788ce942164aa9c82e2/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.temp/gate-run-receipts-live/efe5dad5e4f46eafe1f5cd146c7367ecca1b034a/consumer/biome.json configuration ━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Found a nested root configuration, but there's already a root configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i The other configuration was found in /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   i Use the migration command from the root of the project to update the configuration.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               |   $ biome migrate --write
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | configuration ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Biome exited because the configuration resulted in errors. Please fix them.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | Exited with code 1
error: batch-lane repair: batch-lane: GATE_RECEIPT_UNBOUND:/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/verify-network-HMqhzD/.spec/workspaces/seo/satellite-network/verify-test-2026-01/verify:/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/verify-network-HMqhzD/.spec/workspaces/seo/satellite-network/verify-test-2026-01/verify/gate-1


Expected: 0
Received: 1

      at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-run-receipts/.claude/skills/write-satellite-content/test/verify-network.test.ts:948:89)
(fail) verify-network > R2.2 swap repairs for spanning ideas chunk at eight units per batch [166.45ms]
(pass) verify-network > AC3.2 an unplanned absolute link on a committed page maps to a links repair [166.53ms]
(pass) verify-network > D10.1 authored client-link checks follow site_placement: home, rank and footer sites pass clean [156.65ms]
(pass) verify-network > AC3.2 a committed binding with no dossier entry maps to claim_binding_unknown_fact [158.44ms]
(pass) verify-network > D10.2 a rank page without a client-domain link fails even with a recorded no_natural_host refusal [163.18ms]
```

First check.fix call refused due to untracked carried-member csp-spine fixtures. Preserved the entire directory at `/tmp/akrogon-1000/gate-run-receipts-5cf3bd0f6ec1/gate-run-receipts-carried-fixtures-rl15rz2l/csp-spine`, removing the worktree obstruction without modifying tracked code. Retrying the same attempt.

Retry exited 0: `moved check.fix`. Worktree was clean. Next owner: A repairs the recorded findings through implement-issue check.fix.


## B re-check after merge repairs — 2026-10-08

Base: `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Prior reviewed/rebased head: `676fa4579f97a3b55a5f84685af4747a1382a8f9`. Reviewed head: `5d4a6c599ace45f15bc9484625e59e80ef60bcf9`. Inspected only the five repair commits against that prior head, with brief, plan, design, report and live producer/reader contracts. No AREA.md changed. Debate artifacts absent as expected for debate:no.

- F5 resolved by fe0431cdc: recorder consumers are under TMPDIR; stale `.temp/gate-run-receipts-live` clones are absent. Fresh `bun run lint` exited 0 (existing warnings/infos remain).
- F6 resolved by 09aba6f80: verify-rendered-review writes via gateRunDir. The fixture and site-nav e2e gate declare report_dir matching the existing rendered-review subroutine contract. Fresh `bun run test:audit-satellite-network` exited 0, including `seeded P2 fail flows gate1 envelope through batch-lane repair to gate2 accepted-empty`. The command's final unit suite is 14 pass/0 fail.
- F7 resolved by 39ba17cbf: verify-network uses gateRunDir for the producer path. Existing receipt helpers and outbound-link e2e read their handoff-id-bound directory. Fresh `bun run test:satellite-content` exited 0, 259 pass/0 fail, including the previously failing R2.2 spanning-ideas repair.

Fresh receipt replay/findings boundary check: 3 pass/0 fail, 17 assertions; committed live receipt still replays through actual readers and the absent-original-Git-object/epilogue-drift cases remain green. Reused A's completed selftest-final.log on this exact head: ST_EXIT=0, 2358 pass/0 fail, 16561 assertions across 162 files. Current proof logs and reused selftest evidence are saved in `review-evidence/5d4a6c599/`.

The unchanged parallel.md and rendered-review subroutine describe declared-directory receipts. The repair now implements that directory binding for both producers. The fixture report_dir matches the documented 08-review output. No documentation defect introduced by the repair. All four new Test-Change trailers cite the applicable bound-directory outcome or existing subroutine contract; they change fixture path/binding rather than weakening verdict/refusal assertions. The current fresh tests confirm those integrations. Earlier trailers were reviewed in prior passes and are listed below for the complete target range.

A's verify3.log contains VERIFY_EXIT=1 with transient selftest/secret-index failures while copying/scanning mutable fixture directories, followed by a green core suite. That full framework run is not claimed green here. A's later complete standalone selftest and current direct proof are green; merge must execute its configured framework check on its final integration head. No new blocker introduced by these repairs and no outstanding reusable Nit.

Test-Change trailers in target..HEAD:

```text
5d4a6c599 test: read the e2e receipt from its id-bound dir
.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts reads repairs.json under verify/gate-rol-e2e per bound-directory enforcement (leaf criterion 2); no existing expectation changed

5f103a715 test: declare report_dir on the site-nav e2e gate handoff
.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts declares report_dir matching the subroutine contract under bound-directory enforcement (leaf criterion 2); no existing expectation changed

09aba6f80 fix: write rendered-review envelope through the shared run dir
.claude/skills/test-audit-satellite-network/test/run-fixtures.ts adds report_dir to reviewGateHandoff matching the declared subroutine contract under bound-directory enforcement (leaf criterion 2); no existing expectation changed

39ba17cbf fix: bind verify-network receipts to the shared run-dir derivation
.claude/skills/write-satellite-content/test/verify-network.test.ts points repairs/findings helpers at the id-bound receipt dir per bound-directory enforcement (leaf criterion 2); refusal expectations unchanged

fe0431cdc fix: keep live consumer clones out of the worktree

676fa4579 test: re-record live gate epilogue with log-facts frontmatter

5f7f77b23 fix: require log-facts frontmatter in the test-verify log contract

67a94e59a test: bind upstream failed-log repair fixtures to their gates
.claude/hooks/tests/gate-repairs-adapter.test.ts relocated upstream FAILED-log receipts using boundRepairs to meet brief criterion 2; GATE_LOG_HALTED assertions unchanged

24453702f fix: validate recorded provenance independently of Git object retention

26065bb75 test: reproduce replay failure without pre-rebase Git objects
.claude/hooks/tests/gate-receipts-live-replay.test.ts added missing-object replay and epilogue-drift cases; no existing expectation changed, no source cited

f70db7b8e test: retarget findings-write regression to the live Write gate
.claude/hooks/tests/gate-findings-write.test.ts re-based boundary assertions on decideSkillOutputPath after upstream removed classify-spec-bash-mutation (merge F3); CLI fail/pass/halt expectations unchanged

1146f9815 fix: accept recorded commit objects across rebases in replay check

b89e1793b test: re-record live gate epilogue on guarded log lane

5d99f481c fix: record live gate epilogue on guarded log lane via write-findings

1dee3081a fix: write gate findings through trusted adapter

a31c2c136 test: reproduce guarded gate findings producer failure

08d0f08ee test: trailer citations for bound-dir fixture moves
.claude/hooks/tests/batch-lane-fixtures.test.ts moved repair receipts into gate-fixture-1 bound dir per bound-directory enforcement (leaf criterion 2); refusal targets unchanged
.claude/hooks/tests/batch-size-fit.test.ts moved repair receipts into gate-fit-1 bound dir per bound-directory enforcement (leaf criterion 2); refusal targets unchanged

507757da9 test: move repair fixtures into gate-handoff-bound receipt dirs
.claude/hooks/tests/batch-scripts.test.ts .claude/hooks/tests/batch-lane-fixtures.test.ts .claude/hooks/tests/batch-size-fit.test.ts moved repair receipts into gate-handoff-bound dirs per bound-directory enforcement (leaf criterion 2); refusal targets unchanged

213accdb0 fix: accept ancestor source revision in gate receipt replay check

21a8ae8dc test: record live gate epilogue receipt for replay checks

d4a3d6a1d fix: declare verified_inputs on seeded live gate handoff

672be310e fix: seed gate phase scope and full delta shape in live receipt recorder

9c1933516 feat: live epilogue recorder and blocking replay check for gate-run receipts
.claude/hooks/tests/gate-receipts-live-replay.test.ts new live-receipt replay gate; new file, no existing expectation changed

bb8a50302 feat: bind gate close to per-run receipt dir via shared gateReceiptDirs
.claude/hooks/tests/phase-advance-replays.test.ts added bound-run-dir close tests; no existing expectation changed, no source cited

3c0254b93 feat: bind batch-lane repair to its gate run dir
.claude/hooks/tests/gate-repairs-adapter.test.ts moved repair receipts into bound dirs per bound-directory enforcement (brief criterion 2); added GATE_RECEIPT_UNBOUND case

609f70b33 feat: per-gate-run receipt dirs via gate-repairs run-dir
.claude/hooks/tests/gate-repairs-adapter.test.ts appended run-dir/emit passthrough/two-run cases; no existing expectation changed, no source cited


```

Verdict: ready. F5/F6/F7 resolved. No source edits or commits during review.


## Merge B: solo attempt 6b898a89-cee4-4fc2-a2ce-3325c3a308d6

Prior reviewed head: `5d4a6c599ace45f15bc9484625e59e80ef60bcf9`. Fetched origin and rebased without conflicts onto `4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57`. Refreshed AKROGON_BASE after rebase. Tested head: `9d839dc0bb0b022437788e26c9576845851eb1f7`. No source edits or new commits during this pass.

Every configured command, including its locked `bun install --frozen-lockfile` setup, completed with exit 0: parity (23 pass), contracts, test, test_changed, selftest (2496 pass, 2 todo, 0 fail, 17231 assertions, 175 files), and merge check framework:verify. Framework fast suite completed in 168.36s and core in 2023.57s, both successful. Site-nav capture passed; rendering suite 145 pass/0 fail. CSP spine stages 7/8 remain planned todo. Negative fixture FAIL output in variant-parity is intentional; the command finished successfully. Existing lint/contract warnings are nonblocking. Full logs saved in `merge-evidence/6b898a89-cee4-4fc2-a2ce-3325c3a308d6/`.

Removed the test-created untracked backlink Python cache and verified absence. Completion-owner briefs read: repair-owners gate-run-receipts and foundation-check-split. Foundation-check-split remains open, so this solo leaf cannot close the whole repair-owners owner.

Disposition: green checks; request tested-head/trailer validation, then command-owned push.

Tested-head/trailer validation returned `ok` (exit 0). Final merged call returned `moved merged` (exit 0). HEAD and origin/main both equal `9d839dc0bb0b022437788e26c9576845851eb1f7`, confirming command-owned push. No issue complete or epic complete line was printed, so no broadcast was required.
