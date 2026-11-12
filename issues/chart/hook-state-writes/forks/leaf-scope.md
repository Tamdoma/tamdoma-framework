# Leaf scope

## Question

Q1. The one field state file measured by part was mostly dispatch and attempt records, which the 1a pick leaves in the shared file. What does this chart do about that part?

- 1a (recommended) Keep the pick and add one thing: when a hook gives up waiting for the lock, its error also names the state file's size and its three largest keys. The Destination promises only that agent events cannot be lost to the lock.
- 1b Keep the pick with nothing added. Same corrected Destination. What fills a field file stays unknown until someone measures one by hand.
- 1c Widen now: a second leaf also moves the heavy parts of dispatch and attempt records (baselines, frozen files, terminal snapshots) out of the shared file.

Q2. Are old agent records also deleted in a repo that records no skill dispatches?

- 2a (recommended) Yes. When a session records its first agent event, the agent files of every session that has been quiet for an hour and that no kept dispatch names are deleted, a whole session at once. Cleanup never runs under the state lock.
- 2b No. Deletion runs only where today's cleanup runs, on dispatch writes. A repo without dispatches keeps its agent files until `bun run clean:state`.

### Carries

- forks/shape.md Taken, operator 2026-11-10: 1a. Bindings: dispatch records stay in `.hook-state.json` under the lock, the recovery rules in recheck-completion.ts stay, a run in flight when the update arrives must still close, event order must hold and the existing order tests must still pass.
- Signposts (forks/signposts.md): 1a failure classes first, 3a a fragile part may be replaced by a simpler one when its existing proofs still pass, 4a a guard goes with the part it guarded, 6 a network still being built must be able to receive fixes. Limits: this repo only, a live network stays as it is.
- issues/chart/lost-completion-replay/CHART.md:25 and issues/chart/stale-dispatch-close/CHART.md:22: lock, file-size and lock-hold work stays off route "without a measured trace".
- issues/chart/lost-completion-replay/forks/lost-receipt.md:43: no bounded retry and no higher LOCK_TIMEOUT.
- issues/closed/phase-validity/phase-leave-retention/brief.md:5: when a blueprint phase leaves its slot, its dispatch and attempt records leave the state file. Merged 2026-10-29 (state.yaml:30), commit 09bcca353e, in HEAD.
- .claude/hooks/tests/lifecycle-prune.test.ts:188-199 (C2e, "locked exclusion"): a launched child with no ledger entry reads `child-not-terminal`.

## Findings

Single slot. (A) was read or run by the door on 2026-11-10 at repo HEAD d41fd0ce3f. (agent) came from a read-only fact agent and is not rechecked.

### Correction to round 1

- (A) Round 1's option 1a said the state file "stays small". Its evidence was P5, this repo's file only. A cited issues/chart/pipeline-plumbing/INTAKE.md:352 and missed :355, three lines below.
- (A) issues/chart/pipeline-plumbing/INTAKE.md:355 (#467, network metro-pain-clifton-2026-q4, framework release 7427df845, :361-362): the state file was 21.6 MB, `attempt_records` 12.9 MB and `skill_dispatches` 4.9 MB with 1,473 entries. That is 82% dispatch-side records.
- (A) issues/closed/phase-validity/phase-leave-retention/brief.md:9 (#476): 10.6 MB, and `attempt_records` was append-only at the time. That leaf merged 2026-10-29T10:20Z. Since then a phase's records are deleted when the phase leaves its slot (`deleteBlueprintPhaseRecords`, hook-state-checkpoint.ts:740). Records of the current phase are exempt from the one-hour rule (hook-state-tracking.ts:494-504), so they still accumulate inside a phase.
- (agent) Later reports give a size with no breakdown: #513 about 9.8 MB on 2026-10-30 (satellite-walk-unblock/INTAKE.md:408, :419, rendered-review round r11), #522 about 9.8 MB on 2026-11-02 (lost-completion-replay/INTAKE.md:55), #533 about 9.8 MB on 2026-11-03 (stale-dispatch-close/INTAKE.md:46). None names the consumer's framework revision.
- (A) Consumer state files on this machine say nothing about it: the largest is 201,752 bytes, last written 2026-10-22, and 86% of it is the retired `read_acknowledgments` key (deleted on load, hook-state-core.ts:743, :907).
- (A) What 1a delivers whatever fills the file: ledger writes (`recordAgentLaunch`, `recordShellLaunch`, `recordHandback`, `recordAgentStart`, `recordAgentStop`) take no lock, so they cannot time out on it, and they stop competing with dispatch writes.
- (A) What 1a does not deliver: a dispatch write (`completeDispatch`, the forked receipt in posttool-skill.ts, the claim in pretool-skill.ts) still rewrites the whole remaining file under the lock. Its wait still grows with that file's size and the number of dispatch writers.
- (A) Of the three lost-write issues (shape.md F3): #513 lost the ledger write in the SubagentStop handler (satellite-walk-unblock/INTAKE.md:443), which 1a removes. #522 lost a receipt write in posttool-skill, which 1a does not remove. #533 lost both.
- (A) forks/shape.md line "75 times in 12 test files" is wrong. The count is 56 references in 7 test files plus 19 in 5 non-test files.

### Probe P7: event files without a lock

- Command: a scratch bun driver started K writer processes at one instant plus 2 reader processes. Each writer saved events with write-to-temp, `fs.linkSync(temp, <8-digit index>.json)` and retry on `EEXIST` with the next index. Readers parsed every indexed file in a loop.
- Inputs: 3,000-byte message per event. Two layouts: every writer on its own agent folder, and every writer on one agent folder. Host: 32 cores, bun 1.4.4. Run on tmpfs and on btrfs (the repo's filesystem type). Times in ms on btrfs.
- Identity: local user. No repo file touched.

| Layout | Writers | Events each | Saved | Gaps | Half-read | Retries | Median | Worst |
|--------|---------|-------------|-------|------|-----------|---------|--------|-------|
| own agent | 120 | 1 | 120 | 0 | 0 | 0 | 20 | 36 |
| one agent | 120 | 1 | 120 | 0 | 0 | 581 | 26 | 43 |
| one agent | 60 | 5 | 300 | 0 | 0 | 2,344 | 69 | 92 |
| own agent | 120 | 5 | 600 | 0 | 0 | 0 | 41 | 55 |

- Result: every event saved once, positions gap-free per agent, each writer's own events in rising order, no reader saw a partial event. tmpfs gave the same counts, worst 33 to 141 ms. P6's locked file took up to 4,788 ms for 120 writers at 8.3 MB.
- Cleanup: scratch script and both probe folders deleted, checked.
- Limits: this host, tmpfs and btrfs only. Other consumer filesystems are not observed. The probe proves that a lockless exclusive publish exists in bun here. It does not prove the leaf's code.

### Probe P8: the existing ledger tests at the base

- Command: `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate` over the 7 test files that seed or read the ledger (lifecycle-prune, phase-advance-replays, pruned-child-replay, fork-terminal-stop, lost-receipt-replay, stop-excluded-worker, receipt-bind-retention), each as `./.claude/hooks/tests/<name>.test.ts`.
- Inputs: repo HEAD d41fd0ce3f, bun 1.4.4. Identity: local user. Date: 2026-11-10.
- Result: exit 0. 160 pass, 0 fail, 1,180 expect() calls, 7 files, 50 s. The checkout guard reported no new `.spec` path.
- Cleanup: the scratch log is deleted. `git status` shows only the untracked chart folders.
- Limits: this host. It shows the regression guards of the stop rule, the order rule, replay and the ended-session close are green before the leaf starts. It proves nothing about the leaf's code.

### Settled by evidence, not asked

S1. Old ledger at update time. Whenever a hook finds `agent_lifecycle` in the state file, it moves the entries today's rule keeps into event files and removes the key, under the state lock. Only this option meets the round 1 binding that a run in flight must still close.
- Dropping the old ledger is unsafe: a launch record lost that way makes a worker with a running child read as finished (`evaluateAgentStopBefore` judges only children listed in `launched_agents`, hook-state-tracking.ts:1849).
- Reading both shapes keeps two homes for one fact, and in a repo without dispatches the old key never drains (`pruneAgentLifecycle` runs only inside `pruneSkillDispatches`, :529).
- Converting in the updater alone is not enough: the updater never touches `.spec` (agent, admin-factory-update/scripts/run-factory-update.ts), and old-version hook processes can still write the key while the update runs. "Whenever", not "once", covers that.
- Here the move converts 9 fresh entries of 1,305 (P5).

S2. Order. `noStartAfterStop` (:1915) and `evaluateAgentStopBefore` (:1853) rely on an agent's events keeping their position, and a stop's position is stored on dispatch records as `stop_event_index`. The file store must give each agent's events a position that never changes and that puts a later-saved event after every earlier one. P7 shows one way. Cross-agent order is by the `at` timestamp today and stays so.

S3. Same or tighter semantics than today's lock. Today each recorder takes its `now` before it waits for the lock (default parameters, :1735-1896), so lock order and timestamp order can already differ by seconds. Without the lock the window between a stop's judgment and its save shrinks to the time of one small file write.

S4. The lock's wait rule (map M4) needs no change. `lifecycle-posttool.ts` (:55, :59, :66) and `subagentstart-lifecycle.ts` (:26) call only ledger recorders, so after 1a the 3 s lifecycle hooks never wait on the lock. Goes to Off route.

S5. Deletion safety. Keeping a whole session keeps every entry today's rule keeps: a fresh entry makes its session fresh, and a kept dispatch roots entries of its own session only (`lifecycleKey(record.session_id, agentId)`, :568). A deleted record can only make a worker read as not finished (C2e). A session quiet for an hour that records a new event at the instant it is deleted is the one new race, since no lock orders the two. The leaf carries a criterion for it.

### Correction after slot B's final-shape check (2026-11-10)

B's return is slots/leaf-scope-final-check-B.md (brief: slots/leaf-scope-final-check-brief.md). B joined after both forks were answered, so S1 to S5 above were A's alone. The operator's picks do not change. Lines below replace the S lines they name.

- C1 (B F4, A agrees) replaces part of S2. Only start and stop events have a position, in one sequence per agent, and `stop_event_index` is that position as today (`PendingSkillStop.stop_event_index`, written by `holdPendingStop`, read by `noStartAfterStop` in posttool-skill.ts). A launched child, a launched shell and the handback are facts without a position: one per child id, one per shell id, and one handback where the first wins. An agent is known to the ledger when its folder exists, and a launch makes the child known, which is today's empty child entry (`closeEndedSession` and `rejudgeLatestWorkerStop` refuse an unknown agent).
- C2 (B F1, A agrees for one agent, disagrees across agents) replaces S3. A stop is published at the position it was judged for. When another start or stop of the same agent takes that position first, the stop is judged again and published at the next position. So every saved stop's judgment counts all of its own agent's events before it, which is what the lock gives today. Across agents no position exists: a stop judged from child facts read at one instant leaves the same saved data as the lock order "stop first, child event after", so B's probe case (stop read, child start saved, stop saved terminal) equals a state the lock allows today. A state write that reads the ledger (`bindAndClaimDispatchAttempt`, the receipt drain) reads the files inside its own mutation, never a view taken before it held the lock.
- C3 (B F2 and F3, A agrees) replaces S1. The conversion copies and never takes the state lock. The first ledger access in a spec root with no conversion marker reads the state file without the lock, writes the facts of every kept session with start and stop events at their array positions, and writes the marker last. No recorder publishes into a spec root before its own conversion pass has ended. The old key stays in the state file untouched for a grace longer than the longest hook time limit in .claude/settings.json, so an old-version hook process still judges from it, which errs toward "not finished". New code never reads the old key after the marker exists and never writes it. A state write that runs after the grace deletes the key. A fact an old process writes into the old key after the copy is not imported: it reads as missing, and the recovery rules close that work. "Whenever" and repeated import are dropped.
- C4 (B F5, A agrees) replaces S5. S5's sentence "a deleted record can only make a worker read as not finished" is wrong for a launcher's launch facts. The trigger is a recorder creating a session's ledger folder. The cleaner judges every other session from one listing of its files: quiet means the newest listed fact is older than one hour, unnamed means no dispatch record in the state file (read without the lock) carries its session id. It unlinks only the files it listed and removes a folder only when it is empty. A fact published after the listing is never deleted, and a recorder whose folder vanished creates it again and publishes again. Positions are names: a reader never assumes the lowest is 0. A quiet unnamed session that loses its old facts and then resumes is a state today's rule already allows.
- C5 (B F6, A agrees) corrects the round 2 challenge line "the existing cleanup tests keep their expected results". Existing tests change in how they seed and read the ledger. In lifecycle-prune.test.ts the cleanup-trigger cases (C2c, C2d) and the source-text case (C3) change in substance. Assertions on what is kept, on the stop rule and on recovery stay.
- C6 (B Q1) Ledger reads go through one read API over the files and are never served from `readHookState`'s 1 s cache.
- C7 (B Q4) The hard-link publish of P7 is proven on this host only. A publish error other than "position taken" or "folder vanished" is thrown, with no fallback. A spec root on a filesystem without hard links is a stated limit unless the plan picks another publish that meets C1 and C2.
- C8 (B Q5) A key's size is its serialized bytes. The breakdown prints only when the process outlives the lock wait. A hook the host kills earlier prints nothing, as today.
- S4 stands and loses its exception: lifecycle hooks never take the state lock, conversion included.

### Second correction after slot B's second check (2026-11-10)

B's return is slots/leaf-scope-final-check-2-B.md. It settles F1, F3, F4, F6, Q1, Q2, Q4 and Q5, withdraws the cross-agent objection to C2, and keeps F2, F5 and part of Q3 open. A read the cited code: `replayForkAttempt` takes the known-ledger branch whenever an entry exists and `rejudgeLatestWorkerStop` then returns "no recorded stop" (recheck-completion.ts), so a stop lost at the update moment is not closed by replay. Lines below replace the C lines they name.

- C3b (B F2, A agrees) replaces C3. One ledger is authoritative at any time, and the switch happens after every old-version process has ended.
  - Until a spec root is converted, the new code records and reads the ledger as today: `agent_lifecycle` in the state file under the state lock, with today's recorders. Only the per-entry cleanup inside `pruneSkillDispatches` goes now.
  - The first ledger access by the new code in a spec root stamps the start of the transition. The first stamp wins.
  - A ledger write that holds the state lock and finds the stamp older than the grace converts inside that locked write: it copies every kept session's facts to files with start and stop events at their array positions, removes the key from the state file, and writes the converted marker. The grace is longer than the longest hook time limit in .claude/settings.json, and a hook is the only process that writes the ledger, so no process started before the update can write the old key after the switch.
  - A process that took the lock path decides its mode under the lock. Once the marker exists, recorders and readers use the files only and take no lock.
  - A conversion that is interrupted before the marker leaves the old key authoritative, and the next ledger write converts again with the same result. A state write that finds the key in a converted spec root deletes it.
  - Rejected: C3's frozen key (an old process can still judge a parent finished, lose a launch receipt, or leave a stop that replay refuses), convert and delete at once (an old process then judges from an empty ledger), a sentinel child written into the old key (stops fail closed but launch receipts written by an old process are still lost).
  - Cost, stated: for about the grace after the first hook runs the new code, agent events still take the lock as today. Today's recorder bodies stay in the code as the not-converted path until a later change removes them.
- C4b (B F5, A agrees) adds to C4. One cleaner runs at a time: a cleaner claims the ledger root by an exclusive create, and a second cleaner that finds a live claim skips its cleanup. A claim older than the longest hook time limit is stale, because a cleaner runs only inside a hook and the host has ended that hook by then. A recorder takes the next position above the highest one present. With one cleaner, a listed name is unlinked once and a folder is removed only when empty, so no listed name can address a file published later. B's probe gives the same result for a single cleaner (slots/leaf-scope-final-check-2-B.md).
- C9 (B Q3, A agrees on three parts, differs on timestamps). The listed set of a session is every entry under its folder: fact files, publication temp files and folders. A session is quiet when every listed entry's file time is older than one hour. A folder with no fact is a known agent with no events, as today's empty entry, and goes with its session. Temp files count for quietness and go with their session. Timestamps: file time is used and legacy `updated_at` is not preserved, because only kept sessions are converted and a converted session then stays at least one more hour, which only keeps more.
- S4 regains its exception: until a spec root is converted, lifecycle hooks take the state lock as today. After it they never do.
- Destination, qualified: the promise holds in a converted spec root.

### Third correction after slot B's third check (2026-11-10)

B's return is slots/leaf-scope-final-check-3-B.md. It settles Q3 and the hook cases of F2, and keeps two points open.

- C4c (B F5, A agrees) replaces the claim rule of C4b. A cleaner takes its turn by publishing the next cleanup claim with the same exclusive publish the events use, and only when the newest claim is older than the grace. No claim is ever deleted to take over. Two cleaners that see the same old claim compete for one new position, one wins and the other skips its cleanup. The winner may delete claims below its own. B's two-reclaimer case (both remove a stale claim and both create a new one) cannot occur, because nothing removes the newest claim.
- B's fourth check (slots/leaf-scope-final-check-4-B.md) settles C4c, on the premise that every cleaner runs inside a hook the host ends before the grace expires. B did not run a claim implementation, a host-timeout experiment or a clock-change case.
- L1 (B F2, held disagreement). C3b's grace bounds hooks only. A replay or stop command of the old version (`recheck-completion.ts`, `stop-excluded-worker.ts`) that started before the update and is still running after the switch finds no ledger in the state file. Old replay then takes its transcript path (`legacyTerminalEvidence`) and can claim and complete a dispatch whose worker resumed after the switch, when it reads the worker transcript before the resume shows there. A did not add a mechanism: no time bound covers a command without a time limit, keeping the old key readable is worse (old replay would then judge from a ledger that no longer changes), and a marker entry in the old key fails closed for replay but open for the stop command's shell proof. B's correction, to drain or exclude such commands at the switch, is not adopted and stands as B's dissent. It is a stated limit of the leaf and is shown to the operator at the handoff review: do not update a repo while a replay or stop command started before the update is still running there.

### Fourth correction, proposed after the operator's "1b" (2026-11-10)

The operator held the handoff and asked for a built-in block for L1 (Taken, second entry). This section replaces L1. It is a proposal until slot B's fifth check.

Code read at d41fd0ce3f for it: `readHookStateFromDisk` (a missing or unreadable state file reads as empty, so moving or breaking the file would make old readers see no dispatch at all), `replayForkAttempt`, `replayDeferred`, `replayForkCompletion`, `rejudgeLatestWorkerStop`, `ledgerEntry` in `.claude/hooks/scripts/recheck-completion.ts`, `bindAndClaimDispatchAttempt` and `pruneAgentLifecycle` in `.claude/hooks/infrastructure/hook-state-tracking.ts`, `closeEndedSession` and `sessionWorker` in `.claude/workflow/scripts/stop-excluded-worker.ts`.

- T1 (A): the conversion does not remove the `agent_lifecycle` key. In the same state write it replaces the key's content with tombstones. A tombstone is an entry in today's shape with no launched agent, one start event stamped at the conversion and no stop, one launched shell whose id is a fixed sentinel that names the move, and an `updated_at` that today's one-hour rule never expires. One tombstone is written for every agent the old key held in a session that a dispatch record names, and one for each dispatch record's `agent_id` and `unbound_agent_id` even when the old key held no entry for it.
- T1, why old code refuses on a tombstone, by its own checks:
  - Old replay that reads the state after the conversion finds an entry, so `replayForkAttempt`, `replayDeferred` and `replayForkCompletion` call `rejudgeLatestWorkerStop`, which returns "no recorded stop". No route completes.
  - Old `replayForkAttempt` that read the state before the conversion and claims after it: `bindAndClaimDispatchAttempt` reads the key inside its state write. With a judged stop index it finds no stop at that index and rejects ("ledger advanced past the judged stop"). With the transcript proof (index -1) it finds a start and rejects ("ledger events the legacy transcript proof never saw").
  - Old `closeEndedSession` finds the entry, reads the sentinel in `launched_shells`, finds no output file for it and throws `STOP_EXCLUDED_SHELL_OUTPUT_MISSING`. With no entry it throws as today.
  - Old `replayDeferred` and `replayForkCompletion` that read before the conversion judge once from that read and never read the ledger again. A start saved after their read is unseen on the base too, so the move adds nothing there.
- T2 (A): in a converted spec root the new code never reads the key. A state write that cleans up dispatch records also drops every tombstone whose session no dispatch record names. No time bound is used: an old claim or close needs a live dispatch record of that session, and without one `bindAndClaimDispatchAttempt` rejects ("no longer has a live record"). This replaces C3b's sentence "A state write that finds the key in a converted spec root deletes it."
- C3c (A) tightens C3b: the converted flag lives in the state file and is written by the same state write (one rename) that writes the tombstones. A marker file outside the state file may exist only as a lock-free hint created after that write. A process that finds no hint takes the lock, reads the flag and creates the hint. A crash between the two leaves a converted root without the hint, never a root with tombstones that reads as not converted.
- R1 (A), stated limit, replaces L1: one case stays unblocked. A forked dispatch record with neither `agent_id` nor `unbound_agent_id`, whose worker has no entry in the old key at the conversion (its launch, start and stop saves were all lost), gets no tombstone, because the conversion cannot know that agent's id. An old `replayForkAttempt` running across the switch recovers the receipt from the caller transcript, takes the transcript proof and claims as the base does. It is wrong only when that worker also starts again after the switch and before the claim.
- New done-criterion for the leaf: after the conversion the state file holds a tombstone, in the shape T1 names, for every agent the old key held in a session a dispatch record names and for every dispatch record's bound or stashed worker, and no other ledger content. When the last dispatch record of a session is cleaned up, that session's tombstones are gone.
- Probe P9 (free, 2026-11-10, local user, repo d41fd0ce3f, bun 1.4.4): the base code run against tombstones. Scratch copies of `.claude/hooks/tests/lost-receipt-replay.test.ts` and `stop-excluded-worker.test.ts` with eight added cases, run with `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=90000 --isolate -t "P9" <the two copies>`: exit 0, 8 pass, 0 fail. Each case replaced the `agent_lifecycle` content with tombstones in T1's shape (one per old entry and per record `agent_id` or `unbound_agent_id`). Observed:
  - replay CLI, state read after the tombstones, unbound record whose worker had an entry: exit 1, "unresolved: no recorded stop for agent", record unfinished.
  - replay CLI, bound worker with no old entry: exit 1, "unresolved: no recorded stop for agent", record unfinished.
  - `bindAndClaimDispatchAttempt` judged on the true ledger (stop index 1), then tombstones: rejected, "ledger advanced past the judged stop". Control without tombstones: `bound-claimed`.
  - `bindAndClaimDispatchAttempt` with index -1, then tombstones: rejected, "has ledger events the legacy transcript proof never saw".
  - stop command `--session-ended --force`, bound worker and stashed unbound worker: exit 1, `STOP_EXCLUDED_SHELL_OUTPUT_MISSING` naming the sentinel shell, state file bytes unchanged. Control, the unbound fixture without tombstones: exit 0.
  - Cleanup: both scratch copies deleted, `git status` shows only the untracked chart folders.
  - Limits: this host. The replay CLI was run through `replayForkAttempt` only. `replayDeferred` and `replayForkCompletion` were not run. They call the same `rejudgeLatestWorkerStop` (code read). The tombstones were written by the test, not by a conversion, which does not exist yet.

### Fifth correction, proposed after slot B's fifth check (2026-11-10)

B's return is slots/leaf-scope-final-check-5-B.md. It settles C3c and shows three holes in the tombstone design: an old step-only replay can wait in `executeVerificationGates`, resolve again and pick a dispatch admitted after the conversion, which has no tombstone (F2). The sentinel shell passes when a file with its name exists (F7). The unknown-worker case is wider than R1 said. A agrees with all three. A tombstone can only cover a worker the state file knows, and a later forked record whose receipt write was lost never names its worker there.

- T1, T2 and R1 are withdrawn. P9 stays as the record of what the base code does on such entries. The conversion removes the key as C3b said, and C3c stays: the converted flag is in the state file and is written by the same state write that removes the key.
- D1 (A) replaces them and follows B's second proposed correction, to exclude old commands before later records become visible. A conversion needs two things: the grace of C3b has passed, and no process that started before the transition stamp is still running a script of this checkout. The converting write checks this under the state lock by listing the host's processes. A process counts when its command line names a file under this checkout's `.claude/` folder, by an absolute path or a path relative to its working directory, and its start time is before the stamp. The converter itself does not count. While one counts, the spec root stays not converted and works as today. When the process list cannot be read, the spec root stays not converted.
- D1, why it closes the class: every process that can judge the ledger loaded the framework's code from this checkout. Every such process started before the update started before the stamp, so it holds the conversion back until it ends. A process started after the stamp loads the new code. After the conversion no old judge is alive, whatever dispatch it would pick and however long it runs, so no tombstone and no per-route reasoning is needed.
- D1, rule for the plan: the match may count too many processes, never too few. Counting a process of another checkout or a new-version process only delays the conversion.
- D1, stated limits:
  - An old-version process whose command line names no file under the checkout's `.claude/` folder is not seen, for example code passed to `bun -e`.
  - A process in another process namespace than the converting hook is not seen. `holderPids` in `.claude/workflow/scripts/stop-excluded-worker.ts` already rests on the same view of `/proc` for its unheld proof.
  - D1 assumes the update has replaced the framework's files before the new code first touches the ledger. A process that starts after the stamp while files are still being replaced can load a mix of versions.
  - A framework process that never ends keeps its spec root not converted. The root then works as today and the leaf's gain does not arrive there.
- Probe P10 (free, 2026-11-10, local user, bun 1.4.4, Linux 7.2.15, CLK_TCK 100): a scratch bun script listed `/proc`, read each `cmdline` and the start time from `stat` plus `btime` from `/proc/stat`. 1,057 processes were listed in 12.8 ms. Two child processes started before a stamp, one by absolute path and one by a path relative to its working directory under a scratch `.claude/hooks/scripts/`, were found with a start time 1,835 ms before the stamp. A third started after the stamp was found 1,165 ms after it. After the three were killed none was listed. The same scan also listed framework scripts of another checkout on this host, which is why D1 names this checkout. Cleanup: scratch folder deleted, checked. Limits: this host, one user, the Bash tool's view of the process list and not a hook's. Start times have 10 ms steps. It shows the list, the command line and the start time can be read here, not that the leaf's match rule is right.
- Done-criterion 4 changes: a spec root also stays not converted while a process started before the stamp runs a script of the checkout, and when the process list cannot be read. The proof starts a real process.

### Sixth correction after slot B's sixth check (2026-11-10)

B's return is slots/leaf-scope-final-check-6-B.md. It settles D1 against C3b, C3c and C4c and finds no race between the process listing and the state write. Both remaining points are B's own corrections, adopted as written, so no further check is sent.

- D1a (A,B; B F8): the transition stamp holds the host's boot identity and a cutoff in the same clock the process start times use, time since boot. A process counts when its start is at or before the cutoff, and an unsure comparison counts. The grace is measured in the same clock. A stamp from an earlier boot means every process from before it has ended, so no process counts and the grace has passed. A stamp written late only counts more processes.
- D1b (A,B; B F9): a process that is alive and whose command line, start time or working directory cannot be read counts, unless what could be read proves it is not a script of this checkout. A command line that names no path under a `.claude/` folder proves that. A process that is gone when read has ended. `holderPids`' rule of skipping a process it cannot read is not copied.
- Limit added: a process the hook can list and cannot read enough of holds the conversion for as long as it lives.

### Leaf review by slot B (2026-11-10)

B's return is slots/leaf-review-B.md, six disagreements with the drafts, all adopted in the one correction pass and tagged (A,B) in the leaf files:

- F10: criterion 6 said replay refuses an agent the ledger does not know. Replay keeps its transcript recovery for such a worker, as on the base. Only the ended-session close refuses.
- F11: criterion 5 promised deletion on every new session folder. A recorder that does not get the cleanup turn skips it (C4c), so the criterion now speaks of the recorder that gets the turn.
- F12 (changes C3c): a process that finds no hint reads the converted flag without the lock, and takes the lock only when the root is not converted.
- F13 (changes D1b): a missing `.claude/` text in a command line proves nothing when the working directory cannot be read. Which arguments can name a script is open for the plan, with the fact that 581 of 1,019 processes here had an unreadable working directory.
- F14: the converted flag and transition data in the state file are strict-owned fields kept by `preserveStrictOwnedState`.
- F15: the leaf owns one new ledger module under `.claude/hooks/infrastructure/`.

### Surfaces (facts for the leaf)

- (A) Ledger code: hook-state-tracking.ts `pruneAgentLifecycle`, `bindAndClaimDispatchAttempt` (:935), `lifecycleEntry`, the five recorders, `evaluateAgentStopBefore`, `evaluateAgentStop`, `noStartAfterStop`. hook-state-core.ts `HookStateData.agent_lifecycle` (:673), `preserveStrictOwnedState` (:952-955). recheck-completion.ts `ledgerEntry` (:281), `rejudgeLatestWorkerStop` (:403-435), `replayForkAttempt` (:671). `.claude/workflow/scripts/stop-excluded-worker.ts` `closeEndedSession` (:489, outside `.claude/hooks/`). posttool-skill.ts `main` (:175-178). subagentstop-skill.ts:93.
- (A) Tests that seed or read the key: phase-advance-replays 23, pruned-child-replay 9, fork-terminal-stop 7, lost-receipt-replay 5, stop-excluded-worker 5, lifecycle-prune 4, receipt-bind-retention 3. (agent) Seeds are inline object literals inside `mutateHookStateStrict`, with one local helper (lifecycle-prune.test.ts:81). lifecycle-prune C3 (:222-231) reads the source text of `pruneAgentLifecycle` in hook-state-tracking.ts.
- (A) Existing expectations change only with a `Test-Change:` trailer citing the brief (learnings/LESSONS.md:260, earlier designs such as issues/closed/analytics-apply-run/preflight-inputs/design.md:42).
- (A) Test wiring: `hooks:selftest` runs the `.claude/hooks/tests` folder, so a new `<module>.test.ts` runs without a list edit (agent, package.json:8). `spec-sandbox-preload.ts` points every test at a temp spec root. Real multi-process tests already exist (phase-advance-replays.test.ts:658-695). (agent) `run-with-checkout-guard.ts:80-88` fails the suite on a new `.spec` path in the checkout.
- (A) State files are per spec root: `.spec/orchestrator/` and `.spec/workspaces/<name>/orchestrator/`. `bun run clean:state` (package.json:188) deletes them. `.claude/hooks/AREA.md:19` and :31 describe the ledger and where hook state lives.
- (agent) `.gitignore:4` ignores `.spec/`, and step-commit excludes it (step-baseline.ts:21-28). No code lists the orchestrator folder. No committed receipt pins a hash of hook sources.

## Taken

Operator, 2026-11-10 (door pane t3k), verbatim: "1a | 2a | Also, make sure to respawn slot b agent (codex)."

- Q1: 1a. The 1a pick of forks/shape.md stands, and the lock-timeout error also names the state file's size and its three largest keys. Foreclosed: 1b (nothing added), 1c (a second leaf that moves dispatch and attempt record parts out now).
- Q2: 2a. When a session records its first agent event, the agent files of every session that has been quiet for an hour and that no kept dispatch names are deleted, a whole session at once, never under the state lock. Foreclosed: 2b (today's trigger only).
- Consultant: the operator asks for slot B on codex. Recorded in CHART.md's Mode record. No slot B existed in this door session before this reply.

Reason: none stated beyond the picks. The round was shown three times, the second and third time in simpler words at the operator's request, with the same options.

Binding from the chosen options:

- The Destination promises only that an agent event cannot be lost to the state lock. Dispatch writes still share the lock, and the recovery rules stay.
- The printed size breakdown is a done-criterion of the leaf. Dispatch and attempt record size is off route until a field breakdown exists.
- Whole-session deletion keeps every entry today's rule keeps (S5). An event recorded while its quiet session is being deleted is still saved, and the leaf carries a done-criterion for it.
- S1 to S4 stand as settled: the old ledger is moved whenever a hook finds it, per-agent position never changes, semantics are the same or tighter than the lock gives today, and the lock's wait rule is unchanged.

Operator, 2026-11-10 (door pane t3k), at the handoff review, verbatim: "1b"

- The review asked one question: write the work order now with the L1 gap as a written rule (1a), hold the handoff and design a built-in block for old-version commands with slot B first (1b), or do not hand off (1c). The review was shown twice, the second time in simpler words at the operator's request ("elid"), with the same options.
- 1b. The handoff is held. A designs a mechanism for L1 with slot B before any write under issues/open/. Foreclosed: 1a (the gap as an operator rule), 1c.
- Reason: none stated beyond the pick.

Operator, 2026-11-10 (door pane t3k), at the second handoff review, verbatim: "1a"

- The review asked one question: write the work order now (1a) or not (1b). It showed D1 as the built-in block the operator asked for, its cost (a spec root where the process list cannot be read, or where a framework process never ends, stays not converted), the tree, the scope, the seats, the lifecycle route and the usage line. It was shown twice, the second time in simpler words at the operator's request ("elid"), with the same options.
- 1a. The tree issues/open/hook-state-writes/ with the leaf agent-ledger-files is approved, on the lifecycle route, with the repo's default seats. Foreclosed: 1b.
- Reason: none stated beyond the pick.

