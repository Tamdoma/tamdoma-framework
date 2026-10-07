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
