# Implementation report: hook-replays

Base: `3f0cf70f7` at implement; refreshed to `f03964322` during check.fix. Head: `54346de07`.
Branch `hook-replays`. Original implement: 14 commits; check.repair B added `f4e497f39` (restored 21 recapture-input fixture files) plus worker-return/break-evidence artifacts; check.fix added `54346de07` (restored effort-i/effort-j/taskstop-space, extended 2c's drain evidence assertions).

## What changed

Hook replay and proof tests moved in-process; only boundary cases still spawn. Owned files sum to 37,229 ms in the criterion-5 run vs the 104 s baseline (committed timings: ~207 s).

### Wave 1
- `advance-phase.ts`: exported `decide`/`CliArgs`/`AdvanceDecision` (3 export keywords; `main` unchanged). Outcome coverage moved to new `phase-advance-decisions.test.ts` (56 in-process tests); `phase-advance-replays.test.ts` keeps 7 spawned boundary tests (usage exit-2, both races, checkpoint gate wiring, forked receipt wiring, acceptance close, pinned-dispatch effort). 7.9 s vs 45.7 s.
- `subagentstop-skill.ts`: `handleSubagentStop(raw, forkWaitMs?)` exported, `main` under `import.meta.main`. Coverage moved to new `subagent-stop-handler.test.ts` (in-process seeds via state writers); completion file keeps spawned wire cases. 0.3 s + 1.4 s vs 43.0 s.
- `capture-failure-mode.test.ts`: 8 real runs → 2 concurrent runs on `capture-verify.ts` (caller + default modes). Six other drivers' evidence layouts proven in-process via exported `writeRecording` in new `capture-failure-layouts.test.ts`. 13.8 s + 0.1 s vs 71.2 s.

### Wave 2
- `session-lease-replay.test.ts`: state coverage in-process, kept spawned refusal + release races. 0.8 s vs 9.2 s.
- `media-intake-spine`/`composition-spine`/`client-voice-spine`: one staging/build per file, recordings parsed once, shared prepared runs. 4.1/1.2/5.9 s vs 10.1/3.4/16.5 s.
- `check-satellite-live-replay`, `gate-receipts-live-replay`, `gate-route-binding-replay`, `writer-proof`, `apply-change-proof`, `docs-identity-proof`, `extract-worker-reads-proof`: satellite evidence built once per case, gate-receipts repo reused, replay parses hoisted. Sum ≈ 1.9 s vs ≈ 6 s.

### Wave 3 (serial tail, this seat)
- Deleted payload fixtures unread by the surviving suite: 9 `subagent-stop-completion` payload JSONs (run-a2/run-b/run-d sets + activate-pretool; run-a kept for session-lease-replay) and six `client-voice-spine` input dirs whose only readers were deleted spawned runs or manual recapture (`local/{inputs,sab-inputs}`, `research/empty-business`, `stage-4-pitch/{inputs,business,prospect}`; census `/tmp/hr-cvs-census.md`: 33 used / 6 dead-input / 0 dead dirs).
- `selftest-timings.json` re-recorded from the criterion-5 junit run.
- Lint fix: `??=` in an expression violated `noAssignInExpressions`; rewritten as an explicit undefined check.

### Cost-overrun repair (implementation note, plan.md)
First criterion-5 runs measured 48.1 s (load ~10) and 47.7 s (load ~7); standing rule retry judged. Root cause was waits: `waitForForkComplete` hard-polls 5 s in two in-process tests plus one spawned stop test, and the two capture consumer builds ran sequentially. `waitForForkComplete` gained optional `maxWaitMs` (default 5000 unchanged), threaded through `handleSubagentStop(raw, forkWaitMs?)`; only wait-bound in-process tests pass 100 ms. The two capture tests merged into one test running both variants concurrently; all assertions kept.

## Criterion map

1. **Error codes/transitions retained** — coverage tables below and saved worker-return-1.md through worker-return-6.md; the TaskStop rows opened under review-B F2 are resolved in `f507ccb93` (restored at the spawned TaskStop boundary). Other errors are asserted via `decide`/`handleSubagentStop` returns and state reads (manifest-missing, already-left, gate-refused, deferred-progressions, held/completed/noop, evidence verdicts, trust-key pruning).
2. **One spawned run per settings.json entrypoint** — `phase-advance-replays` (advance CLI + prompt hook + reconcile + receipt), `subagent-stop-completion` (stop hook, pretool, posttool receipt), `capture-failure-mode` (capture-verify), `session-lease-replay` (lease take).
3. **Real driver run per failure mode, red on break** — saved worker-return and worker-failures artifacts below document the performed breaks; current capture reruns are recorded separately. Remaining plan D9 spawned-case proofs are handed to A.
4. **Dead fixtures deleted** — 15 deleted paths above; each removed only after the surviving-reader check.
5. **≤40 s owned sum** — 37,229 ms, run `c5351011`, head `520c84b14`, load 1.9-3.5 (1-min). Prior runs on `2119c2881` + lint fix context: 48,129 ms (load ~10), 47,687 ms (load ~7) — both over, judged per the rerun rule; final run complete, green, under cap. Re-proven after check.fix on `54346de07` (rebased to base `f03964322`): **34,790 ms**, run `8dd0c84c`, load 5.6-6.9, green 3665 tests.

## Commands run

- `akrogon run-check --name selftest -- bun run hooks:selftest` — 3715 pass / 0 fail, 263 files, 26.96 s on `affd74731`; after check.fix: `fix-selftest` run on `54346de07` — 3665 pass / 0 fail, 261 files, 24.09 s (file count dropped on new base main).
- `akrogon verify` (cheap) — green on `54346de07`; log `implementation/check-cheap-1792014569123-3957075.log`.
- `akrogon run-check --name timing-3 -- sh -c 'bun run -- bun test --timeout=30000 --isolate --parallel=8 --reporter=junit --reporter-outfile=...'` — 3715 pass / 0 fail, 30.28 s; junit `/var/tmp/akr-1000/6855/dcc65a03/run.eLxWCG/junit.xml` (owned sum above).
- `akrogon verify` (cheap lane) — green on `affd74731`; log `implementation/check-cheap-1792013373767-3224785.log`.
- Earlier verify on `2119c2881` red only on our `noAssignInExpressions` lint error; fixed in `520c84b14`, re-verified green.
- An isolated combined (non-`--isolate`) run earlier showed a false red in `r5-c2i` from env bleed; with the selftest's `--isolate` flag all pass.

## Limitations / notes

- Actual worker returns and failure outputs are now persisted in this folder. Assignment briefs are not completion evidence.
- The `forkWaitMs` parameter is an extension of the planned subagent-stop seam (recorded in plan.md implementation notes); production callers keep the 5 s default.
- `capture-failure-mode` remains the largest owned file (~13.8 s) — two real consumer builds run concurrently but `bun install` serialization limits the win. Further cuts would need sharing one consumer build across modes.
- Timing runs were measured at load 2-10; the file's cost is now dominated by real work, not spawn overhead.

## F1 fixture repair

Restored the 21 client-voice-spine seed files read by retained capture-local, capture-research and capture-stage-4-pitch scripts in commit `33d6a1932`. Their original bytes are unchanged from the reviewed base. The nine subagent-stop payload deletions remain. The former claim that manual recapture inputs were unread was incorrect.

## Retained outcomes and current covering tests (review repair)

Each row names the asserted outcome and the current test location. Worker conversion tables are saved in `worker-return-1.md` through `worker-return-6.md`, not just session transcripts. The unresolved outcomes below remain open under review-B F2. No missing outcome is claimed covered.

### phase-advance-decisions

| Asserted outcome / test name | Current test |
|---|---|
| decide refuses a close when no current phase is recorded | `.claude/hooks/tests/phase-advance-decisions.test.ts:555` |
| decide refuses --from a phase that is not current and names the live phase | `.claude/hooks/tests/phase-advance-decisions.test.ts:570` |
| decide refuses --from with no current phase index at all | `.claude/hooks/tests/phase-advance-decisions.test.ts:579` |
| decide refuses blueprint state without phase_entered_at and names the repair path | `.claude/hooks/tests/phase-advance-decisions.test.ts:587` |
| decide refuses a checkpoint phase close as operator-approval only | `.claude/hooks/tests/phase-advance-decisions.test.ts:596` |
| decide refuses a plain phase with no completed record as advancing on completion | `.claude/hooks/tests/phase-advance-decisions.test.ts:604` |
| decide refuses a repairs_with phase without --gate-handoff | `.claude/hooks/tests/phase-advance-decisions.test.ts:612` |
| decide refuses a parallelizable phase without --manifest | `.claude/hooks/tests/phase-advance-decisions.test.ts:620` |
| decide refuses a dual-flag phase missing either flag | `.claude/hooks/tests/phase-advance-decisions.test.ts:628` |
| decide refuses a close while pending_halt is live | `.claude/hooks/tests/phase-advance-decisions.test.ts:639` |
| decide refuses a close while a pending_verification_gate finding names the phase | `.claude/hooks/tests/phase-advance-decisions.test.ts:652` |
| decide refuses a close while an effort failure names the phase | `.claude/hooks/tests/phase-advance-decisions.test.ts:675` |
| decide refuses a close while a deferred progression names the phase | `.claude/hooks/tests/phase-advance-decisions.test.ts:690` |
| decide refuses manifest coverage naming the missing unit | `.claude/hooks/tests/phase-advance-decisions.test.ts:710` |
| decide refuses a manifest no admitted record names | `.claude/hooks/tests/phase-advance-decisions.test.ts:729` |
| decide refuses a record naming a different manifest | `.claude/hooks/tests/phase-advance-decisions.test.ts:739` |
| decide refuses a gate close without a bound repairs.json | `.claude/hooks/tests/phase-advance-decisions.test.ts:751` |
| decide refuses a gate close when the bound repairs list is non-empty | `.claude/hooks/tests/phase-advance-decisions.test.ts:760` |
| decide refuses --gate-handoff that is not the latest-opened record | `.claude/hooks/tests/phase-advance-decisions.test.ts:772` |
| decide refuses a gate close when no admitted record exists for the phase | `.claude/hooks/tests/phase-advance-decisions.test.ts:782` |
| decide refuses a log-only gate when only the bare logs dir holds repairs.json | `.claude/hooks/tests/phase-advance-decisions.test.ts:790` |
| decide refuses unfinished dispatch records for the closing phase | `.claude/hooks/tests/phase-advance-decisions.test.ts:805` |
| decide refuses an expired unfinished record | `.claude/hooks/tests/phase-advance-decisions.test.ts:817` |
| decide refuses an unexcused failed record naming the uncovered units | `.claude/hooks/tests/phase-advance-decisions.test.ts:836` |
| decide refuses live triage problems for the phase (leftover, checker, hard-break) | `.claude/hooks/tests/phase-advance-decisions.test.ts:851` |
| decide refuses a non-member close against a seeded cohort tracker | `.claude/hooks/tests/phase-advance-decisions.test.ts:881` |
| decide refuses on an invalid extension selection | `.claude/hooks/tests/phase-advance-decisions.test.ts:893` |
| decide refuses with no active sequence outside blueprint mode | `.claude/hooks/tests/phase-advance-decisions.test.ts:902` |
| decide advances a plain phase with a completed record | `.claude/hooks/tests/phase-advance-decisions.test.ts:914` |
| decide advances a parallelizable phase on manifest coverage and deletes the phase records | `.claude/hooks/tests/phase-advance-decisions.test.ts:927` |
| decide advances a gate phase on a clean bound repairs.json | `.claude/hooks/tests/phase-advance-decisions.test.ts:946` |
| decide advances a log-only gate on the bound <log_dir>/<id> receipt | `.claude/hooks/tests/phase-advance-decisions.test.ts:957` |
| decide advances a dual-flag phase when coverage and the accepted envelope both hold | `.claude/hooks/tests/phase-advance-decisions.test.ts:968` |
| decide closes the final phase to completed | `.claude/hooks/tests/phase-advance-decisions.test.ts:980` |
| decide reports already-left when the slot moved past --from | `.claude/hooks/tests/phase-advance-decisions.test.ts:992` |
| decide cohort: first member waits, last member advances and clears the tracker | `.claude/hooks/tests/phase-advance-decisions.test.ts:1001` |
| decide cohort: non-parallelizable members close through the tracker too | `.claude/hooks/tests/phase-advance-decisions.test.ts:1025` |
| decide closes a TTL-old completed generation superseded by a repair record | `.claude/hooks/tests/phase-advance-decisions.test.ts:1046` |
| decide accepts a superseded failed record once a later dispatch proves its units | `.claude/hooks/tests/phase-advance-decisions.test.ts:1079` |
| enter: writes the managed tuple and binds the declared entry phase | `.claude/hooks/tests/phase-advance-decisions.test.ts:1111` |
| enter: --at selects a declared entry phase index; undeclared and absent entry phases refuse | `.claude/hooks/tests/phase-advance-decisions.test.ts:1128` |
| enter: binding refusals name the mismatch; a provided binding flows into the drafted handoff and re-entry overwrites it | `.claude/hooks/tests/phase-advance-decisions.test.ts:1148` |
| enter: refuses while unfinished blueprint-mode records stay open | `.claude/hooks/tests/phase-advance-decisions.test.ts:1183` |
| offer-bind: invalid project binding values refuse with state unchanged | `.claude/hooks/tests/phase-advance-decisions.test.ts:1283` |
| offer-walk: a walk to completed leaves a receipt with every dispatch path | `.claude/hooks/tests/phase-advance-decisions.test.ts:1304` |
| offer-walk: an unwritable walks dir refuses entry with state and hook-state unchanged | `.claude/hooks/tests/phase-advance-decisions.test.ts:1360` |
| offer-walk: walking the same slug twice writes a second receipt and keeps the first | `.claude/hooks/tests/phase-advance-decisions.test.ts:1387` |
| offer-walk: re-entry clears the mockup selection while the route fields survive | `.claude/hooks/tests/phase-advance-decisions.test.ts:1423` |
| offer-walk: re-entry clears extension selection while offers re-resolve unchanged | `.claude/hooks/tests/phase-advance-decisions.test.ts:1452` |
| admission: a second blueprint dispatch on an unfinished window key is refused | `.claude/hooks/tests/phase-advance-decisions.test.ts:1497` |
| accept: failed manifest record closes after acceptance without a superseding dispatch | `.claude/hooks/tests/phase-advance-decisions.test.ts:1510` |
| accept: failed plain-phase record closes after acceptance | `.claude/hooks/tests/phase-advance-decisions.test.ts:1556` |
| accept: failed gate record closes after acceptance with a bound repairs.json | `.claude/hooks/tests/phase-advance-decisions.test.ts:1580` |
| hook completion of a non-parallelizable cohort member records the tracker; the second member completes the slot | `.claude/hooks/tests/phase-advance-decisions.test.ts:1635` |
| mixed cohort slot: ordinary completion first, then the parallelizable member closes once via decide | `.claude/hooks/tests/phase-advance-decisions.test.ts:1652` |
| mixed cohort slot: the parallelizable member hook completion writes no tracker | `.claude/hooks/tests/phase-advance-decisions.test.ts:1694` |

### phase-advance-replays

| Asserted outcome / test name | Current test |
|---|---|
| entry phases: --at with no value is a usage error | `.claude/hooks/tests/phase-advance-replays.test.ts:547` |
| race: two concurrent closes; one advances, the other is already-left, step-commit line prints | `.claude/hooks/tests/phase-advance-replays.test.ts:559` |
| race: two concurrent checkpoint approvals advance once | `.claude/hooks/tests/phase-advance-replays.test.ts:593` |
| gate: checkpoint completion sets the gate; CLI close is refused; APPROVE advances; a late reclose is already-left | `.claude/hooks/tests/phase-advance-replays.test.ts:614` |
| wiring: forked receipt binds the record and the stop advances the phase once | `.claude/hooks/tests/phase-advance-replays.test.ts:648` |
| accept: failed gate record closes after CLI acceptance with bound repairs | `.claude/hooks/tests/phase-advance-replays.test.ts:689` |
| effort: forked pinned dispatch defers progression until evidence verifies, then closes | `.claude/hooks/tests/phase-advance-replays.test.ts:725` |

### subagent-stop-handler

| Asserted outcome / test name | Current test |
|---|---|
| a stop for a session with no dispatches does not throw and leaves no dispatch state | `.claude/hooks/tests/subagent-stop-handler.test.ts:417` |
| a stop payload missing session or agent id is a noop and writes nothing | `.claude/hooks/tests/subagent-stop-handler.test.ts:431` |
| 2b: SubagentStop closes its own window, sibling stays open | `.claude/hooks/tests/subagent-stop-handler.test.ts:441` |
| 2d: duplicated SubagentStop is a no-op | `.claude/hooks/tests/subagent-stop-handler.test.ts:476` |
| 2e: unknown agent stop held and prunes after TTL | `.claude/hooks/tests/subagent-stop-handler.test.ts:498` |
| 2f: stop with no log is non-success and clears pending entries | `.claude/hooks/tests/subagent-stop-handler.test.ts:520` |
| 2g: residue log plus HALT evidence vetoes progression | `.claude/hooks/tests/subagent-stop-handler.test.ts:541` |
| delivery-a: persisted first prompt records failure and skips progression | `.claude/hooks/tests/subagent-stop-handler.test.ts:561` |
| delivery-b: missing transcript path records transcript-unreadable | `.claude/hooks/tests/subagent-stop-handler.test.ts:588` |
| delivery-pinned-error: corrupt transcript records failure and releases the pinned slot | `.claude/hooks/tests/subagent-stop-handler.test.ts:604` |
| delivery-d: delivery failure outranks the killed-run text when no log exists | `.claude/hooks/tests/subagent-stop-handler.test.ts:632` |
| delivery-checkpoint: forked completion with the recorded host reminder arms the checkpoint gate | `.claude/hooks/tests/subagent-stop-handler.test.ts:648` |
| effort-a: verified fork records verified evidence and releases the slot | `.claude/hooks/tests/subagent-stop-handler.test.ts:719` |
| effort-b: multi-block verified fork records one verified record | `.claude/hooks/tests/subagent-stop-handler.test.ts:750` |
| effort-c: effort mismatch records mismatch, writes failure and releases the slot | `.claude/hooks/tests/subagent-stop-handler.test.ts:776` |
| effort-d: missing fork transcript records unverified without deferred progression | `.claude/hooks/tests/subagent-stop-handler.test.ts:805` |
| effort-e: lagging fork transcript records unverified after the wait | `.claude/hooks/tests/subagent-stop-handler.test.ts:834` |
| effort-f: killed worker with no log still records evidence and releases the slot | `.claude/hooks/tests/subagent-stop-handler.test.ts:862` |
| effort-o: killed unverified fork with no log leaves only the evidence record | `.claude/hooks/tests/subagent-stop-handler.test.ts:890` |
| effort-k: forked positional dispatch records guarded verified evidence | `.claude/hooks/tests/subagent-stop-handler.test.ts:930` |
| effort-l: forked positional dispatch with wrong effort records mismatch and a failure | `.claude/hooks/tests/subagent-stop-handler.test.ts:961` |
| effort-m: sequential forked positional dispatches with identical args each record evidence | `.claude/hooks/tests/subagent-stop-handler.test.ts:990` |
| effort-n: positional fork mismatch records the skill name and a re-run is allowed | `.claude/hooks/tests/subagent-stop-handler.test.ts:1025` |
| ack-same: identical bytes suppress pending registration | `.claude/hooks/tests/subagent-stop-handler.test.ts:1077` |
| ack-changed: changed bytes register a pending entry | `.claude/hooks/tests/subagent-stop-handler.test.ts:1088` |
| ack-none: no acknowledgment registers a pending entry | `.claude/hooks/tests/subagent-stop-handler.test.ts:1099` |
| ack-single-mutation: helper does one state write | `.claude/hooks/tests/subagent-stop-handler.test.ts:1109` |

### subagent-stop-completion

| Asserted outcome / test name | Current test |
|---|---|
| 2a: forked receipt keeps window open and binds dispatch | `.claude/hooks/tests/subagent-stop-completion.test.ts:303` |
| 2c: reversed order holds stop then drains on receipt | `.claude/hooks/tests/subagent-stop-completion.test.ts:328` |
| 2h: pre-agent launch failure closes window without progression | `.claude/hooks/tests/subagent-stop-completion.test.ts:357` |
| 3a: userprompt drain emits queued notice once per session | `.claude/hooks/tests/subagent-stop-completion.test.ts:385` |
| 3b: task notification dedups against queued notice | `.claude/hooks/tests/subagent-stop-completion.test.ts:420` |
| taskstop-synth: TaskStop response id completes its dispatch without progression | `.claude/hooks/tests/subagent-stop-completion.test.ts:466` |
| taskstop-unknown: TaskStop for unknown task is a no-op | `.claude/hooks/tests/subagent-stop-completion.test.ts:497` |
| effort-g: mismatch with passing ordinary gates still blocks progression | `.claude/hooks/tests/subagent-stop-completion.test.ts:613` |

### session-lease-replay

| Asserted outcome / test name | Current test |
|---|---|
| r5-c1: spawned refusal under a held lease leaves state untouched | `.claude/hooks/tests/session-lease-replay.test.ts:587` |
| r5-c2i: owner fork binds; refresh and non-scoped predicates never touch the lease | `.claude/hooks/tests/session-lease-replay.test.ts:618` |
| r5-c3i: after release and B take, A late bind/stop/admission do not bind or advance | `.claude/hooks/tests/session-lease-replay.test.ts:666` |
| r5-c4i: foreign lease refuses admission; take, re-take and per-checkout leases | `.claude/hooks/tests/session-lease-replay.test.ts:713` |
| r5-c5i: delayed refresh is inert; throttled last_seen holds 30m and frees past 31m | `.claude/hooks/tests/session-lease-replay.test.ts:753` |
| r5-c6a: release races admission, binding and hook completion without deadlock | `.claude/hooks/tests/session-lease-replay.test.ts:786` |
| r5-c6b: release races advance-phase and checkpoint approval | `.claude/hooks/tests/session-lease-replay.test.ts:836` |
| r5-c6di: dispatch completion under the admission lease lock drains pending and advances | `.claude/hooks/tests/session-lease-replay.test.ts:887` |
| r5-c7i: pre-take late ops are unowned; expired file runs zero callbacks | `.claude/hooks/tests/session-lease-replay.test.ts:981` |

### capture-failure-layouts

| Asserted outcome / test name | Current test |
|---|---|
| landing failure recording nests the case under failure-<case>-<stamp> | `.claude/hooks/tests/capture-failure-layouts.test.ts:123` |
| research failure recording nests the case under failure-<case>-<stamp> | `.claude/hooks/tests/capture-failure-layouts.test.ts:143` |
| website failure recording nests the case under failure-<case>-<stamp> | `.claude/hooks/tests/capture-failure-layouts.test.ts:170` |
| local failure recording is the flat recording dir under failure-<case>-<stamp> | `.claude/hooks/tests/capture-failure-layouts.test.ts:199` |
| review failure keeps the partial lane tree under failures/<pin>-<lane> | `.claude/hooks/tests/capture-failure-layouts.test.ts:231` |
| pitch failure reduction keeps failure.json plus consumer .spec/.temp only | `.claude/hooks/tests/capture-failure-layouts.test.ts:250` |
| pitch cleanup against a caller holder keeps unrelated evidence (in-process baseline) | `.claude/hooks/tests/capture-failure-layouts.test.ts:279` |

### Unresolved conversion coverage

| Prior outcome | Current coverage / action |
|---|---|
| TaskStop derived transcript: verified, source taskstop, transcript path, slot/window release and progression (`effort-i`) | `.claude/hooks/tests/subagent-stop-completion.test.ts:655` (restored verbatim from base by check.fix commit `f507ccb93`) |
| TaskStop missing derived transcript: unverified / missing-transcript, source taskstop, no failure/deferred progression, release, no commit (`effort-j`) | `.claude/hooks/tests/subagent-stop-completion.test.ts:684` (restored verbatim from base by check.fix commit `f507ccb93`) |
| Early-stop drain records one verified record with source early-stop and correct dispatch id (`effort-h`) | `.claude/hooks/tests/subagent-stop-completion.test.ts:332` (2c: extended in `f507ccb93` — asserts no evidence while held, then one verified record, `source: 'early-stop'`, `dispatch_id` bound) |
| TaskStop spaced stop text with fuzzy input (`taskstop-space`) | `.claude/hooks/tests/subagent-stop-completion.test.ts` (restored verbatim from base by `f507ccb93`, spawned `runTaskstop` boundary) |

### Other owned files

| Outcomes | Current covering tests / retained coverage |
|---|---|
| Caller/default capture failure exit, claude failure marker, holder evidence, sentinel, trust pruning, consumer cleanup, dirty refusal and no checkout additions | `capture-failure-mode.test.ts`, caller/default assertions in its single concurrent test. Both modes are kept real runs. |
| Captured client voice, research reuse/refresh/local and SAB allocation, copy review invariants, verify and pitch allowlist | `client-voice-spine.test.ts`: assertion set unchanged, shared parses and prepared consumer only. Worker return 6 lists stage coverage and current passes. |
| Media slot wiring and missing public asset; real encode/probe/map and shared photo/video bundle; publish/check and Astro dist | `media-intake-spine.test.ts`: F4 brand logo folded into connected replay; IMAGE_PROP_ASSET_MISSING remains a real composition verifier run; complete/unassigned ISA coverage remains the real two-member assignment/check case. Worker return 5 records the exact reductions. |
| Composition checks and built typed-payload pass / missing scalar failure | `composition-spine.test.ts`: existing stage assertions retained, real Astro build shared, droppedScalarBuild changes only the negative dist input. Worker return 5. |
| Passing satellite receipt and each failure code in the existing fixture set | `check-satellite-live-replay.test.ts`: passing test and fixture-generated failure tests remain, evidence clone replaces repeated setup. Worker return 6. |
| Receipt replay, absent original Git object and epilogue-changed failure | `gate-receipts-live-replay.test.ts`: both existing tests and assertions retained. Worker return 6. |
| Recorded gate script set/order, model tier, composition-before-architecture, commands agreement | `gate-route-binding-replay.test.ts`: five existing tests retained. Worker return 6. |
| Writer/extract dispatch, tier, source and output structures | `writer-proof.test.ts`: existing assertions retained, recording parses hoisted. Worker return 6. |
| Apply-change, docs identity and extract worker reads | `apply-change-proof.test.ts`, `docs-identity-proof.test.ts`, `extract-worker-reads-proof.test.ts` are unchanged on this leaf. Worker return 6. |

### Conversion substitutions reported by workers

| Removed outcome family | Existing covering tests |
|---|---|
| Receipt missing/claimed/mismatch, admission over unfinished window | `dispatch-outcome.test.ts` as identified in worker return 1. |
| Stale completion, gate arming, opened-at checks | `posttool-progression.test.ts`, `phase-close-obligations.test.ts` as identified in worker return 1. |
| Deferred/mismatch evidence reconciliation | `effort-evidence-reconcile.test.ts` and retained spawned effort replay. Worker return 1. |
| Sync-return terminal path (`2i`) | `posttool-skill.test.ts`: normal completion pending entry and inline pinned completion deferral. Worker return 2. |
| Delivery check-error (`delivery-c`) | `subagent-stop-handler.test.ts` delivery-pinned-error asserts context-delivery check-error and slot release. Worker return 2. |
| Covering Read clears pending (`ack-none`, second half) | `pending-log-read.test.ts`, per worker return 2. |

## Deliberate-break evidence saved during review repair

Historical commands and failing output are saved in `worker-failures-1.md` through `worker-failures-6.md`; completion summaries and reverted results are in the corresponding worker-return files. Historical worker commands that pipe through tail do not retain the test exit status. Fresh capture break receipts below run the current test directly without a reporting pipeline.

| Suite / boundary | Planted defect and observed red | Revert / green |
|---|---|---|
| Advance decisions and spawned advance CLI | Unconditional decide refusal: 46 decisions and 4 replays red. | Reverted by worker 1, 63 tests pass; final selftest is current green evidence. |
| Checkpoint race + approval pair | resolveCheckpointGate approve no-op makes both red. | Reverted by worker 1. |
| Fork receipt/stop progression | advanceFromChecked no-op makes wiring red. | Reverted by worker 1. |
| Entry CLI usage | Missing --at refusal removed: usage test expects 2, gets 1. | Reverted by worker 1. |
| Acceptance CLI | Acceptance application replaced with refusal: accept CLI test red. | Reverted by worker 1. |
| Reconcile CLI progression | Skip applyDeferredProgression: effort replay red. | Reverted by worker 1. |
| In-process stop handler | Skip holdPendingStop: 2e foreign-stop-held assertion red. | Reverted by worker 2. |
| Spawned stop handler | Main omits handler call: effort-g verification-gate-pass assertion red. | Reverted by worker 2. |
| Session lease | Idle check changed from <= LEASE_IDLE_MS to <= 0: r5-c1, r5-c3i and r5-c5i red. | Reverted by worker 4, 9 pass. |
| Media intake | Remove video text_alternative: map assertion red. | Reverted by worker 5, 18 pass. |
| Composition | Neutralize dropped-scalar dist mutation: stage-12 negative red. | Reverted by worker 5, 71 pass. |
| Client voice shared preparation | Delete first prepared brief: reproduction assertion red. | Reverted by worker 6, 135 pass. |

Current repair probes now prove each retained subagent-stop spawned case catches an exit-contract break in its target hook, not an earlier setup hook. See `repair-break-evidence.md` for exact commands, exit statuses and logs. Caller/default capture runs also have separate current-head breaks, and the current handler/layout suites have fresh red proofs. A must prove any restored F2 expectations after changing them.

## Fresh repair break receipts

`repair-break-evidence.md` records exact commands, transient defects, each exit 1 and every saved log. Caller missing evidence and default-only skipped cleanup both fail on their own mode assertions. Shared-hook pretool failures are labelled diagnostic, not accepted as evidence of a later hook call. Target-specific exit breaks make every retained completion test red at the intended process boundary. The final original bytes are restored before green proofs.

## check.repair verification, 2026-10-14

Head `33d6a1932`. Restored seed inputs pass the original planned full `hooks:selftest` proof: `akrogon run-check --name repair-selftest -- bun run hooks:selftest`, run `a286ae84-a055-47a2-a85b-bc3062dd7999`, exit 0, 3715 pass / 0 fail / 263 files, 30.71s. The separate planned junit proof also passes: run `97ce9e94-a074-4f25-9b30-9b37f02ae87b`, 3715 pass / 0 fail, 28.10s wall, owned sum **29.926600391s**. See `repair-timings.md` for exact command, file totals and load. All planted break files match HEAD again and the normal capture index flag is restored. No verify or merge_checks command ran in check.repair.

Remaining: all F2 rows resolved in `f507ccb93`; effort-i/effort-j/taskstop-space restored verbatim at the real spawned TaskStop boundary, effort-h's evidence assertions folded into spawned 2c. No open rows remain. No operator action is open.
