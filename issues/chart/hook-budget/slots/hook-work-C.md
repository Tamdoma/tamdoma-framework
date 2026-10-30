# Fork notes, slot C: hook-work

Blind notes, 2026-10-29, HEAD 4561e7959c. Five parts per question.

## Q1. Learning of a host denial without reading the transcript from its start

### Pick

Keep the reconcile call in admission and its exact semantics. Bound its reader, in the same function family:

1. Narrow the wanted set to records with no receipt, completion or claim evidence. `denialConflict` keeps every other record anyway, so scanning for their ids is pure waste today.
2. Store a transcript cursor on the dispatch record: the calling transcript's byte size at admission (one `fstat`). A denial `tool_result` can only be appended after the record was created, so no resolution can sit before that offset. After each reconcile, advance each still-unresolved record's cursor to the last complete newline scanned. Every later admission then reads only bytes appended since the previous one, whatever the transcript's total size.
3. Parse only lines containing a wanted id as a substring. Ids are ASCII and appear verbatim in the deciding line.

Apply the same cursor to the slot-collision scan in `claimSlotDispatch` (added by `808046af4b`), or that admission path still reads to end of file. It already does its scan outside the state lock and re-verifies inside, which is the right shape to copy.

Reason: this deletes the growth term (cost per admission becomes cost per bytes written between admissions) with no host-behavior gamble and no change to what retires, what warns, or when. Cost: one new field on the dispatch record and on the slot claim. Records written before the fix have no cursor and pay one full scan, substring-filtered, then carry cursors. The denied-dispatch-conflict WARN disappears for receipt/completion records that leave the wanted set.

### Rejected options

- Record the outcome at event time from a host hook. No hook is evidenced to fire for all five denial kinds. `PermissionDenied` exists in the installed host, but the binary path that invokes it sits in the auto-mode deny branch and exists to signal retry, which covers the `automode-*` kinds at most. `permission-rule` and `user-rejected` have no evidenced hook. A `PostToolUseFailure` Skill hook already exists (`posttool-failure-skill.ts`) and already completes dispatches whose agent never launched, yet denied records still accumulate for the reconcile to retire. That is strong circumstantial evidence that a host denial does not fire it. Building this chart on unprobed host behavior repeats the denied-dispatch-scan chart's paid-probe dependency. If a later probe proves per-kind coverage, event-time retirement can delete the cursor scan entirely. It is a sequence, not a substitute.
- Move reconciliation out of admission. The question itself states why: a denial must retire before the unfinished-record refusal, slot occupancy and claim counts see the record, and all three are read at the next admission. Moving reconcile to phase close reintroduces refusing a legitimate retry for the length of a phase. The lazy variant (reconcile only when a record actually blocks this admission) works but needs the trigger wired into at least three admission paths, where the cursor keeps one call site and identical semantics.
- Substring filtering alone, or another one-streamed-pass improvement. Still reads every byte of the transcript on every admission. The prior chart chose exactly this shape and #476 and #479 followed at larger transcripts. Measured below at about a 3x saving, not a removal.
- Raise the timeout. Rejected on the shared map (A,B,C). #479's own workaround was raising it to 20, which is the loop this chart exists to break.

### Evidence

- Mechanism, tier source-verified on HEAD, 2026-10-29: `reconcileDeniedDispatchesInState` gathers every record with a `tool_use_id`, receipt and completion records included, and `denialKindsForTranscript` parses lines until all wanted ids resolve; a still-running dispatch has no `tool_result` yet, so the pass reads to end of file while any earlier dispatch is live. `claimSlotDispatch` runs a second whole-transcript pass for one held claim. Both in `.claude/hooks/infrastructure/hook-state-tracking.ts`.
- Seed profiles, tier unverified intake with CPU profiles, consumer release `7427df845`, about 2026-10-28: #476, reconcile 7.0 s of an 11.0 s hand run at 132 MB; #479, denial scan 2.7 s at 48 MB.
- Host surface, tier local binary and settings schema inspected 2026-10-29: `PermissionDenied` is a registered hook event in the Claude Code 2.1.278 settings schema and present in the installed 2.1.312 binary, invoked with a `retry` result in the auto-mode denial branch. Denial kinds the framework retires are `permission-rule`, `user-rejected`, `automode-blocked`, `automode-unavailable`, `automode-parsing-error` (`DENIED_DISPATCH_KINDS`, hook-state-tracking.ts).
- Existing failure hook, tier source on HEAD: `.claude/settings.json` registers `PostToolUseFailure` matcher Skill to `posttool-failure-skill.ts`, whose header states it completes the dispatch whose agent never launched.
- Scratch measurement, 2026-10-29, warm cache, one real 276 MB session transcript, same machine throughout so only ratios count: the current generator-plus-parse-all shape took 287 ms for an absent wanted id, adding the substring filter took 86 ms, and scanning only a trailing 2 MB window took 1 ms. Consumer absolutes are far worse (cold cache, loaded machine), but the ordering is the point: substring filtering divides the cost, a cursor deletes it.

### Pitfalls

- P1: advancing the cursor into a partially flushed final line loses that line forever, and the line most likely to be partial is the denial being written now. Removed by advancing only to the last complete newline scanned.
- P2: a transcript that shrinks or is replaced (truncation, rotation, a rewritten file) makes a stored cursor point past live content. Removed by a reset rule: current size below the cursor means restart at 0, with a test fixture that truncates between admissions.
- P3: the transcript path resolved for a record can differ between admissions (nested subagent caller lanes are already covered by `close-attempt-records.test.ts` fixtures). A cursor earned on one file must not be spent on another. Removed by keying the cursor to the resolved path and resetting when the path changes.
- P4: substring hits on lines that merely quote an id (agent prose, a later prompt) cost extra parses but cannot mis-resolve, because session id and `tool_result` structure are still checked after parsing. No step needed beyond keeping those checks.
- P5: the first post-upgrade admission in a long consumer session pays the one full scan. Kept inside the budget by P3's filter applying to that scan too, and by the scan running outside the state lock (Q2 pick).

### Question the fork does not ask

Why does a dispatch record exist before the host confirms the call launched at all? PreToolUse must open the declared-output window before the tool runs, because the window authorizes writes during the run. But if no consumer needs the `skill_dispatches` record itself during the run, only the window, then record creation could move to receipt or PostToolUse binding and the whole denied-record reconcile class would delete instead of being bounded. Which reader during a run needs the record, as opposed to the window?

## Q2. Other growing per-admission costs in scope

### Pick

All named costs are in scope, plus `latestVersionStamp`, because #479's profile shows no single fix gets admission under budget with margin: denial scan 2.7 s, `captureStepBaseline` 2.5 s, `sessionTranscriptEnded` 1.9 s, `buildSkillRegistry` 1.8 s, state parse 1.4 s, against a 10.2 s hand run. Remove each at its own cause:

1. `sessionTranscriptEnded`: read a bounded tail window and take its last complete line, growing the window until a newline is found. The function needs one line and currently reads the whole file and splits it into an array of every line.
2. `latestVersionStamp` (called on every admission at `pretool-skill.ts` host-version check; named as residual in the denied-dispatch-scan chart's Off route): scan the tail backwards for the last `version` field. Today it calls `readTranscriptEntries`, which parses the entire transcript into an entries array per admission. This is a third whole-transcript parse, likely a large share of the 2.3 s JSON-parse self time in #479's profile. Share one tail reader with item 1.
3. `buildSkillRegistry`: persist the built registry as a JSON cache beside the hook state file, keyed by a fingerprint of the skills directory: every `SKILL.md` path with its size and mtime. A fresh hook process stats the files (milliseconds), and on fingerprint match parses one JSON instead of reading and YAML-parsing every skill file. On mismatch it rebuilds and rewrites the cache by atomic rename. The existing in-process TTL cache is dead weight across hook processes and can stay or go with it.
4. `captureStepBaseline`: add size and mtime to `StepBaselineEntry`, and reuse the stored sha256 from the newest prior baseline entry for the same path when git status, size and mtime all match. Hash only dirty files that are new or stat-changed. The reported cost is hundreds of batch dispatches rehashing the same dirty network-root files whose hashes the state already holds from the previous dispatch.
5. State file IO, the part that needs no retention decision: do the reconcile's transcript reading outside `mutateHookStateStrict`, then apply retirements and cursor advances inside the mutation, re-validated per record. `claimSlotDispatch` in the same file already works exactly this way. Today the scan runs inside the lock, so one slow admission also queues every concurrent hook behind it.

Explicitly out: pruning historical `attempt_records` from hot state. That waits on phase-validity's retention rule (B-R5: residue-triage, advance-phase and step-commit consume the records).

Costs: the registry cache is one more file whose invalidation must be exactly right, and baseline entries gain two fields that older readers see mid-upgrade in consumer installs.

### Rejected options

- Replacing baseline content hashes with size-plus-mtime identity outright. The freeze diff is an ownership proof for step commits: identical bytes means unmoved, different bytes means hold. Stat identity cannot tell a same-size rewrite from an unmoved file, so this trades a performance defect for a silent ownership error. Stat is sound as a cache key for the hash (item 4), not as the proof.
- Caching the registry inside `.hook-state.json`. The state file's parse cost is itself one of the reported costs. Growing it makes every mutation slower to save one build.
- Pruning `attempt_records` in this chart. It would decide retention for three named consumers owned by the phase-validity chart. Doing it here splits one decision across two charts merging in unknown order.
- Splitting hook state into per-record files. Removes the parse-and-rewrite cost properly, but every state consumer in the hooks tree changes. That is a platform rewrite riding on a timeout fix.
- Scoping Q2 down to transcript reads only. Arithmetic forbids it: removing both transcript shares from #479 (about 4.6 s per the seed's own workaround note) leaves roughly 5.6 s, with baseline hashing still growing with network size. The next report is scheduled by the chart itself.

### Evidence

- Per-function profile, tier unverified intake with `bun --cpu-prof` output quoted, #479, about 2026-10-28: `captureStepBaseline` 2.5 s of which `readBaselineBytes` 2.0 s over the network root; `sessionTranscriptEnded` 1.9 s at 48 MB; `buildSkillRegistry` 1.8 s; `readHookStateFromDisk`/`parseStateFile` 1.4 s; self time dominated by `readFileSync` 2.6 s and JSON parse 2.3 s. #476 independently shows `runEnforcement` 2.1 s and `buildSkillRegistry` 1.8 s as the next costs after the scan.
- Source on HEAD, 2026-10-29: `sessionTranscriptEnded` (`hook-state-tracking.ts`) does `readFileSync` then `split('\n').filter(...).pop()`; `readTranscriptEntries` (`.claude/hooks/infrastructure/effort-evidence.ts`) reads and parses every line into an array; `latestVersionStamp` then walks it backwards for the first `version`; `getSkillRegistry` (`skill-registry.ts`) caches per process behind a TTL, and each hook call is a fresh bun process; `captureStepBaseline` (`step-baseline.ts`) hashes file bytes for every non-clean path under the declared roots, with no reuse across dispatches.
- Prior chart record, denied-dispatch-scan Off route, handed off before 2026-10-29: `latestVersionStamp`, `findInlineInterval` and `sessionTranscriptEnded` measured at about 1 ms per MB each, 400 ms for `latestVersionStamp` on 289 MB, and explicitly left as "becomes new intake" under fail-closed. #479 is that intake arriving.
- Scratch measurement, 2026-10-29, same 276 MB transcript as Q1: the read-whole-file-and-split body took 218 ms warm; the 64 KB tail version took under 1 ms and returned the same last-line type.

### Pitfalls

- P1: a final transcript line longer than the tail window (one huge tool_result) yields no complete line. Removed by growing the window until a newline boundary is found, capped at file size, with a fixture whose last line exceeds the first window.
- P2: a registry cache that survives a skill edit made within the same mtime tick at the same size. Narrowed to near-zero by fingerprinting every file's path, size and mtime rather than a directory mtime, and by keying on the resolved skills directory so test fixtures with their own skills trees cannot collide with the live cache. The same-tick-same-size residual should be stated in the leaf, not discovered in a consumer.
- P3: baseline sha reuse after a file is modified and then restored with preserved timestamps (`cp -p`). This is the same stat trust git's own index uses. Named as accepted residual in the leaf; a same-size edit that also restores mtime is the only miss, and it needs a deliberate timestamp-preserving copy during a dispatch window.
- P4: scanning outside the lock lets a record complete between the snapshot read and the mutation. Removed by re-validating inside the mutation that the record still carries the same `tool_use_id` and is still unfinished, the exact re-check `claimSlotDispatch` already performs.
- P5: building the baseline sha-reuse index by walking all `attempt_records` could itself cost what it saves on a 10 MB state. Removed by indexing only the newest baseline per handoff key, not the full history.

### Question the fork does not ask

Where is admission time measured after this chart lands? Nothing in the hook logs per-stage timing, so the next growing cost stays invisible until it crosses 8 s and blocks a consumer mid-run, which is how both #476 and #479 were discovered. Should `pretool-skill` emit one structured timing line per admission over a threshold, through the existing hook logger, so growth becomes intake while it is still cheap?

## Q3. Where declared verification gates run

### Pick

The worker runs the gates inside its own dispatch lifetime, through the existing shared gate runner, as its last step before handback. The hook consumes the records instead of executing.

Concretely: expose `runVerificationGates` as a script taking the attempt selector `recheck-completion.ts` already uses (session, window key, opened_at). It writes the same `gate_runs` records through the same `recordGateRun` path, which already binds artifacts and build. In `completeDispatch`, both hook entry points (PostToolUse for inline, SubagentStop for forked) check for a complete record set for this attempt: every declared blocking gate present, bound to this dispatch, recorded after `opened_at`, build binding still current where the record carries one. Complete set means use it. Missing set means record the gates as unrun through the existing skipped-unknown path and name the exact `recheck-completion.ts` command in the completion notice. `recheck-completion.ts`, being an unbounded CLI, keeps executing gates itself. Seven skills carry `verification-gates.json`, so the instruction change is seven skills.

Reason: today the work is done twice. The seed records that the dev-build-astro worker already ran all three browser gates itself inside the dispatch and they passed; the hook then tried to run them again in a budget where they cannot finish. One run, in the only process with time for it, writing the records the hook already knows how to judge, removes both the duplicate execution and the budget conflict. No new scheduler, no detached process, no timeout change.

Cost: trust moves. The worker produces the evidence its own completion is judged on. That is already true of the DONE log and every artifact completion reads, and the threat in every report here is a mistaken worker, not a forging one. A worker that skips the runner gets unrun triage and a named replay command, not a silent pass.

### Rejected options

- Gates run in the close and replay path as the primary route. `recheck-completion.ts` carries a 5-minute claim-live window, so the primary route would start with a five-minute wait and a manual second step on every gated dispatch. Worse, gate results would first exist at phase close, while the repair loop acts on triage problems right after a dispatch completes. Keep replay as the fallback for a missing record set, which is the job it already does.
- The hook spawns the gate suite detached and returns. Something must then own that process: orphan cleanup on session end, invisible failure, contention on the state lock, and a new answer to "how does the orchestrator know gates finished". That is a scheduler in miniature, against the shared map's common ground.
- Raise the SubagentStop and PostToolUse timeouts to fit the gates. Declared timeouts sum to 740-900 s for one skill. A stop hook that runs for fifteen minutes blocks worker shutdown and the calling turn, and the next skill with a longer gate reopens the same report.
- Fast gates in the hook, slow gates in the worker. Two execution homes and an arbitrary threshold between them. A gate that is fast on a quiet machine is slow under load (see the lighthouse spread in the website reports), so the split cannot be made stable.

### Evidence

- Failure shape, tier unverified intake quoting consumer hook state, #488, 2026-10-28: `gate_runs` holds the first 15 gates across about 2.2 s and no record for `script-execution` (60 s), `first-paint` (110 s) or `lighthouse-floor` (300 s); residue then refuses acceptance of an unrun check. The same seed records the worker running all three gates itself inside the dispatch in rounds r6 and r8, passing.
- Mechanism, tier source on HEAD, 2026-10-29: `.claude/settings.json` registers both the PostToolUse Skill hook and `subagentstop-skill.ts` at timeout 8; `subagentstop-skill.ts` and `posttool-skill.ts` both end in `completeDispatch`, which calls `runVerificationGates` synchronously (`skill-completion.ts`, gate execution via `recordGateRun` binding artifacts and build). `posttool-failure-skill.ts` reaches the same function for never-launched dispatches, where the existing gate-skip branch already handles it.
- Replay cost, tier source on HEAD: `RECHECK_CLAIM_LIVE_MS = 5 * 60 * 1000` in `.claude/hooks/scripts/recheck-completion.ts`, and its selector is (session, window, opened_at).
- Scope count, tier file search on HEAD, 2026-10-29: 7 skills carry `verification-gates.json` (arch-create-analytics-config, design-create-design-system, design-satellite-homepage, dev-build-astro, dev-build-emdash, dev-create-pitch, write-satellite-content).

### Pitfalls

- P1: records from a previous attempt of the same skill and phase could satisfy a later attempt's completeness check. Removed by binding consumption to this attempt (dispatch key and `opened_at`), which the leaf must verify `gate_runs` records actually carry, adding the field if they do not.
- P2: the worker changes gated artifacts after running the runner, so records describe an earlier build. Narrowed by the ordering rule (runner last, then handback log, which no gate reads) and by the hook checking the record's build binding against the current build where one is recorded. A post-run rebuild then reads as unrun, not as passed.
- P3: the runner script must construct the same signal-origin context `completeDispatch` wraps gate execution in today, or findings lose their provenance and triage keys change. Removed by deriving that context from the handoff and attempt record inside the shared function, with one test asserting a worker-run finding and a recheck-run finding produce the same triage identity.
- P4: inline dispatches, where the worker is the main-session agent, have no SubagentStop. The pick covers them only because consumption lives in `completeDispatch`, shared by PostToolUse. The leaf must prove one inline and one forked completion, not only the reported forked case.
- P5: a skill whose gates themselves dispatch or write outside the declared-output window would behave differently inside the worker's window than inside the hook's authority. Removed by checking the seven gate sets for writes before rollout, starting with dev-build-astro as the proven case from the seed.

### Question the fork does not ask

When the harness kills a completion hook at 8 s today, which of `completeDispatch`'s state writes have already landed? The seed shows 15 gate records persisted and then nothing, so completion is not atomic: a claim, a window state and progression may sit half-applied with no record that the kill happened. Whatever home gates get, should completion write a started/finished marker so the next process can tell a killed completion from a completed one, instead of inferring it from missing gate records?
