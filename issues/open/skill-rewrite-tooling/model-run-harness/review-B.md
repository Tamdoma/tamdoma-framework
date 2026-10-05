# Review B: model-run-harness

Verdict: **fix**.

Base: `e79e424daec082fc27a9aa2ea42dae0e704064d5`.
Reviewed head: `a9f37990c3010259b9520343b4afeb2cff56c1cf`.
Worktree was clean. Initial review was blind. No peer review was read or requested. Read the plan, locked design, implementation report, own position/rebuttal, check-issue/ponytail instructions, changed source/tests, and workflow documentation.

## Fixes

### F1 Shared lock still admits concurrent owners

Source: two model-run/context-acceptance callers reclaiming the shared consumer lock after its previous recorded process died. This scenario is explicitly required by criterion 5 and plan D6.

Trace: `lib/consumer-lock.ts:90-107` renames the pathname without exclusive reclamation ownership. A caller that previously observed a dead pid can move a newer live owner's lock, temporarily exposing an absent lock path. Another caller can acquire during that gap. `renameSync(stalePath, lockPath)` overwrites the new owner's file on Linux rather than throwing as the catch comment assumes. Two callers can therefore return ownership and rebuild/use the same consumer concurrently.

Evidence: reran the five new test files together, exactly as listed below. Existing `consumer-lock.test.ts:165`, test `e: 8 concurrent acquirers on a stale-pid lock produce exactly one owner`, failed: expected one OWNED result, received two. Other tests passed. This is a failure in new leaf-owned code/test, so no detached-base run is justified.

Consequence: one caller can delete another live caller's consumer, violating criterion 5, the shared-lock design, and the blocking selftest check. Replace the reclamation mechanism with one that cannot remove or overwrite a live ownership path. Preserve immediate live-owner refusal and dead-owner recovery. Keep the failing concurrency case and add a controlled race case for the move/restore gap if needed.

### F2 Resume recomputes old reservations from the new cap

Source: the operator resumes the same output ledger after a killed/interrupted run and lowers `--max-usd-run`, a normal capped-run retry.

Trace: `run-skill-model.ts:497-500` charges every unknown-cost record at the current request's `maxUsdRun`. The original cap is in the saved argv but is not used or persisted as an accounting field. `runAll:545` therefore understates historical reserved spend before admission.

Evidence: diagnostic used real `runAll` plus a scratch Claude stand-in and temporary consumer fixtures, no login. It produced two killed attempts originally capped at $1 each. Reading those persisted records with `recordedSpend(records, 0.1)` returned $0.2 instead of $2. The diagnostic's output was:

```json
{"launches":2,"requested":1,"states":["killed","killed"],"captured_partial":[false,false],"original_reserved":2,"recomputed_with_lower_cap":0.2,"judge_output_path_field":false,"code":1}
```

Consequence: lowering a cap can admit another run despite the existing ledger having consumed its total reservation. Violates criterion 4 and plan D4's crash-resume accounting. Persist/use each attempt's original reservation, including unfinished records, and test admission on resume with a changed cap. Known reported costs should remain charged as reported.

### F3 Timeout loses output and automatically retries the failed run

Source: a skill writes deliverables/hook evidence, then exceeds `--timeout-s`. The timeout and before-next-rebuild outcomes are explicitly named by criteria 2 and 5.

Trace: `run-skill-model.ts:623-628` records killed state and executes `continue` before filesystem capture. `completed` remains unchanged, so `while (completed < runs)` starts another launch if budget allows. Its builder deletes the previous consumer. The capture at lines 642-650 is reached only for non-timeout runs.

Evidence: the same scratch diagnostic requested one run with a two-run total budget. Its stand-in wrote `.spec/partial.md` before sleeping. Two killed launches were recorded and neither run directory retained that file. The second rebuild destroyed the first output. See the JSON above.

Consequence: criterion 5's each-run output preservation fails precisely on the capped path, and an operator receives extra billed attempts after a timeout contrary to plan D4's no automatic retry. Capture files/deletions and logs for killed runs before returning or rebuilding. End the request on that failure, retaining unknown cost and the original reservation. Test a pre-timeout deliverable, retained hook evidence, and exactly one invocation for a one-run timeout request with remaining budget.

### F4 Public overrides bypass the fixed shared lock and trust contract

Source: invoking the shipped CLI's advertised `--lock-path <other-file>` while context-acceptance holds the fixed consumer lock. No custom consumer is necessary: the CLI still targets the default consumer.

Trace: `parseArgs:205` accepts an arbitrary lock path, and `runAll:533` acquires only that path before rebuilding `args.consumerRoot`. It never checks/acquires the design's absolute shared lock. Public `--consumer-root` and `--claude-json` also allow replacing the locked consumer and its authoritative trust check with caller-selected paths. The usage header documents these extra switches as supported behavior.

Consequence: a second invocation can rebuild the trusted consumer despite a live owner, violating criterion 5 and the design's one absolute lock/shared consumer architecture. Remove production CLI overrides of these fixed safety boundaries or reject values outside the locked contract. Tests can inject scratch roots/dependencies through the existing internal interface. Add a CLI refusal check demonstrating that an alternative lock path cannot bypass a live owner. Update the usage header with the corrected public interface.

### F5 Run records do not carry the judge output path

Source: skill-model-rewrite consumes the harness's persisted run records. Criterion 3 explicitly requires each record to hold judge command, judge exit, and judge output path.

Trace: `RunRecord` and the persisted live record contain `judge_output` as the command's complete output text, but no judge output path. `runJudge` writes `<out>/runs/<id>/judge.log`; the path is not saved. The actual passing live record at `implementation/live-run3/runs/run-20261005-150301777Z-001.record.json` confirms this omission. The diagnostic also returned `judge_output_path_field:false`.

Consequence: a downstream record reader must invent a directory convention to locate an artifact the criterion requires the record to identify. Add the retained judge log path to the record and validate that it exists for completed judges. For killed/unjudged attempts, retain an explicit absent state rather than a fabricated path. Existing criterion-3 tests check output text and therefore miss this required field.

## Verification

Command run:

```sh
bun test --isolate ./.claude/hooks/tests/run-skill-model-argv.test.ts ./.claude/hooks/tests/run-skill-model-records.test.ts ./.claude/hooks/tests/run-skill-model-flow.test.ts ./.claude/hooks/tests/consumer-lock.test.ts ./.claude/hooks/tests/context-acceptance-consumer-rev.test.ts
```

Result: exit 1, **43 pass / 1 fail / 214 expects**, 9.99 seconds. Failing test: `consumer-lock.test.ts`, concurrent stale-pid acquisition, two owners. This refutes the report's stable single-owner claim without requiring a base comparison, since both implementation and test are newly added by this diff.

Reviewed the implementation's completed parity/contracts/selftest evidence. No blanket rerun was added: targeted verification already demonstrates a blocking leaf-owned failure. No merge checks were run. Diagnostic scratch files/repos were allocated under system TMPDIR and removed. No real Claude session, subscription usage, external resource mutation, `.env` access, or user trust-store edit occurred in this review.

The recorded live proof is real and matches reviewed head `a9f37990c3010259b9520343b4afeb2cff56c1cf`: write-batch, success, $0.1642618, judge exit 0, retained deliverable and report. It supports criterion 7 for this head. Any source repair must reassess final-revision validity under the locked live-run rule, not relabel the old revision.

## Documentation and trailers

Opened `.claude/workflow/AREA.md` and the changed builder/launcher/driver headers. No AREA file changed and no existing AREA claim requires correction. The new runner's public usage header is affected by F4. Other existing documented behavior remains unchanged.

`git log e79e424daec082fc27a9aa2ea42dae0e704064d5..HEAD --format='%H%n%B'` contains **no Test-Change trailers**. Inspected `/home/ivan/Work/infra/akrogon/src/test-files.ts`: tests/fixture paths match its rule. This range adds tests/fixtures, then changes the new shim's executable mode. The report cites the executable-fixture requirement and the chmod repair, with no existing assertion or recorded expectation changed/deleted. No trailer-based blocking finding applies to these initial implementation commits. B's later repairs to existing matched files must carry the skill-required trailers.

## Operator actions

None. These are code/record fixes within the authorized leaf scope. No permission or credential blocker was encountered.

## Remaining limits

The report retains the plan's process-group limitation for detached `setsid` descendants, root-manifest/user-settings cache omissions, unknown orphan work after an uncatchable runner crash, and absence of a judge timeout. This review does not broaden those into new feature work. F1-F5 are present contract failures, not requests for stronger general isolation or a generic supervisor.
