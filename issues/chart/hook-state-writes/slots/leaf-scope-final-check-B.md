# Slot B final-shape check

Checked HEAD `d41fd0ce3f`. The storage move is feasible, but the stated guarantees do not yet define an implementable replacement for the lock's consistency guarantees.

## Disagreements

### F1. Items 5 and 9: sampling `now` before the lock does not replace atomic judgment and append

Claim: the timestamp argument proves only that timestamp order can differ from write order. It does not prove equivalent results after removing mutual exclusion.
Evidence: `.claude/hooks/infrastructure/hook-state-tracking.ts`, `recordAgentStop`:1896 judges the ledger and appends its verdict inside one `mutateHookStateStrict`; `evaluateAgentStopBefore`:1849 reads each child's latest event. `recheck-completion.ts`, `rejudgeLatestWorkerStop`:411 trusts a stored terminal verdict without re-evaluating children.
A local probe using the extracted pure evaluator produced `stop read, child start saved, stop saved: terminal ; current serialized child-before-parent: suspended`.
Consequence: a snapshot-then-publish implementation can save a terminal judgment based on a child state that changed before publication. A shorter interval does not prove correctness. This is an ordering/protocol gap, not proof that every lockless implementation fails.
Correction: define the stop's consistency point and how concurrent child starts, own launches, handbacks and duplicate stops are handled. Prove the permitted interleavings preserve the stop rule. Also specify how `bindAndClaimDispatchAttempt`:935 obtains a current ledger view while claiming under the separate state lock. The current lock excludes recorder writes throughout that read and mutation; a cached ledger assembled before lock acquisition does not.

### F2. Item 3: repeated migration does not make an old recorder understand the new ledger

Claim: “whenever” handles a recreated key, but does not preserve an old process's judgments after the key is removed.
Evidence: `hook-state-core.ts`, `mutateHookStateStrict`:1032 reads current disk state after acquiring the lock. Old `recordAgentStop`:1898 then judges only that state's ledger. `lifecycleEntry`:1718 recreates the missing map. The old process never reads event files.
Probe: a parent with a running launched child judged `suspended` before removal and `terminal` after removal. An already-loaded old stop handler can take exactly that path after migration and can then call `completeDispatch` (`subagentstop-skill.ts`:144).
Consequence: importing that old terminal event later cannot undo a completed dispatch or restore the omitted child obligation. An old writer can also recreate only a suffix with array indexes starting at zero, rather than the original event prefix.
Correction: settle a safe transition for old code before deleting its ledger. Repeated import alone is insufficient. Define migration identity, duplicate suppression after interruption, old/new event interleaving, first-handback precedence and recovery after partial conversion. Keeping an old readable representation or excluding old writers requires an explicit design decision.

### F3. Items 3 and 6: unconditional migration and unconditional lock-free lifecycle recording conflict

Claim: a 3 s recorder which finds legacy state cannot both migrate it under the state lock and never wait on that lock.
Evidence: `hook-state-core.ts`, `acquireLock`:751 waits up to 5,000 ms. `.claude/settings.json`:193,203,213,224 gives lifecycle receipt/start hooks 3 s. Their handlers call the ledger recorders directly.
Consequence: migration on the recorder path restores the timeout this move promises to remove, including whenever an old process recreates the key.
Correction: name which path migrates and how an unmigrated lifecycle event is safely recorded and judged meanwhile. Qualify item 6 if migration is an exception. This must also resolve F2, rather than simply moving the blocking read elsewhere in the same hook.

### F4. Items 1, 3 and 4: saved stop indexes address start/stop events, not every new file

Claim: a single sequence containing launch, shell and handback events cannot directly become the old `events` array without changing saved positions.
Evidence: `hook-state-core.ts`, `AgentLifecycleEvent`:576 permits only start/stop. Launches and shells occupy separate arrays; handback is separate (`AgentLifecycleEntry`:595). The durable `stop_event_index` field is on `PendingSkillStop`:566, written by `holdPendingStop`:1960. `posttool-skill.ts`:178 passes that position to `noStartAfterStop`:1915, which indexes the start/stop array directly.
Probe: importing `[start, stop]` with a launch file between them makes saved index `1` point at `launch` if all files share the exposed index.
Consequence: an in-flight held terminal stop can fail its receipt drain, or point at another stop if migration reorders/appends a repeated prefix.
Correction: explicitly preserve the legacy start/stop coordinate system, for example by projecting only start/stop records in immutable publication order. Name pending-stop references in the migration contract. Define whether physical file indexes and exposed stop indexes differ. Preserve legacy array order even for equal or decreasing timestamps.

### F5. Item 7: deletion safety requires a publication/deletion protocol

Claim: the static whole-session retention argument is sound, but the last sentence is an unproved concurrent-write requirement.
Evidence: `pruneAgentLifecycle`:561 keeps fresh entries; :565 roots surviving dispatch references; :577 follows launched children only within the same session. Today those decisions and deletions run under the same lock as recorders. A filesystem-only probe selected a stale session, successfully hard-linked a new event into it, then deleted the selected directory. Output: `acknowledged event survives stale cleanup selection: false`.
Consequence: checking quietness once and recursively deleting later loses an acknowledged event. A writer racing directory removal can also get `ENOENT`. Losing an entire parent entry removes its `launched_agents`, so the next stop can omit a live-child obligation. Deletion is not inherently conservative, contrary to leaf-scope S5's “can only ... not finished” claim.
Correction: define a deletion/publication protocol that protects both the new event and any older session evidence it still needs. Cover a concurrent new dispatch reference, concurrent cleaners, a resumed session and interruption during cleanup. A repeat stat before removal alone does not close the race.

### F6. Item 9: existing tests need changes beyond seeding and reading

Claim: the cleanup trigger changes, and an existing source-shape assertion explicitly requires the removed function.
Evidence: `lifecycle-prune.test.ts`, `pruneAt`:69 triggers cleanup through `claimDispatch`; C2c/d:167 requires expired entries to disappear after that call. Item 7 instead triggers on a session's first agent event. C3:222 searches for `function pruneAgentLifecycle` and its preceding comment.
Consequence: the blanket test restriction either prevents the new cleanup design or leaves misleading tests. Passing current sequential tests also cannot establish F1, F2 or F5.
Correction: allow cleanup-trigger and obsolete source-shape test changes while preserving behavioral retention, stop and recovery assertions. Require focused proofs for migration, mixed-version operation, saved indexes and publication/deletion races.

## Checked and sound, subject to the corrections above

- Item 1: recorder split matches `recordAgentLaunch`, `recordShellLaunch`, `recordHandback`, `recordAgentStart`, `recordAgentStop`; dispatch writes can remain in `mutateHookStateStrict`.
- Item 2: keep `ledgerEntry`, `rejudgeLatestWorkerStop`, `replayForkAttempt`, `proveAbsentChildTerminal` recovery decisions. Their storage reads must change. `pruned-child-replay.test.ts`:1007 requires no recovery-created ledger facts.
- Item 3: keeping every retained legacy entry is necessary under `pruneAgentLifecycle`; repeated detection is necessary if old processes can recreate the key, but is insufficient by itself (F2).
- Item 4: immutable per-agent start/stop positions are required by `noStartAfterStop` and `rejudgeLatestWorkerStop`; child replay uses `event.at < beforeAt` in `evaluateAgentStopBefore`.
- Item 5: all five recorders do receive their default `now` before entering `mutateHookStateStrict`. The claimed equivalence does not follow (F1).
- Item 6: leave `LOCK_TIMEOUT` (5,000), `LOCK_RETRY_INTERVAL` (50) and `LOCK_STALE_THRESHOLD_MS` (10,000) unchanged. `handleLifecyclePosttool` and `handleSubagentStart` use only ledger recorders for hook-state writes.
- Item 7: with a stable view of events and kept dispatches, whole-session retention keeps every entry `pruneAgentLifecycle` keeps. An old running child rooted by a kept parent/dispatch is protected. Concurrent deletion remains open (F5).
- Item 8: `acquireLock` is the common timeout site for `writeHookState` and `mutateHookStateStrict`; size/top-key diagnostics can be added without changing its wait rule.
- Item 9: `closeEndedSession` is a required reader at `.claude/workflow/scripts/stop-excluded-worker.ts`:480, outside `.claude/hooks/`. It must still refuse missing ledger evidence and verify every launched shell output. `closeSessionEndedAttempt`:1652 retains its guarded dispatch mutation.
- Item 10: atomic hard-link publication addresses exclusive filenames and partial readers. It does not establish judgment consistency, migration safety or deletion safety.

## Questions the shape should ask

- Q1. What is the ledger read boundary? Will `readHookState` expose a reconstructed in-memory map or will all consumers use a separate API? Its existing 1,000 ms cache must not hide fresh events from strict claim checks or receipt drains. Cache invalidation on a state write is insufficient for independent event writers.
- Q2. How does one launch publication atomically imply both the parent's child reference and the child's empty entry, as `recordAgentLaunch`:1737 does today? Projecting both from one launch event avoids needing two independently published files.
- Q3. Does “first event” mean the first ever event, or the first event after a session's directory was removed? Define quietness from preserved `updated_at`/event timestamps rather than migration time or directory modification time, and define cleanup of abandoned temporary files.
- Q4. What filesystem/runtime support is required? The supplied hard-link probe covers this host only. Hard-link errors other than `EEXIST`, unsupported filesystems and migration/cleanup interruption need explicit behavior. No fallback is authorized by the shape.
- Q5. What does a “largest key” size mean (serialized bytes is measurable), and must the timeout diagnostic fit the hook's remaining time? Avoid claiming that a diagnostic emitted after a 5 s wait will be visible in a hook killed at 3 s.

## What I did not check

No real hooks or test suites ran against the checkout. No `.spec` writes, git writes, network, outside calls, paid calls or other agents. No consumer filesystem/runtime portability or process-kill/power-loss proof. I did not repeat A's 120-process hard-link probe or inspect its implementation.
The free probe extracted only the three pure ledger evaluation/key functions into a new temporary directory, exercised deterministic ordering/migration cases and one hard-link/deletion interleaving, exited 0, and deleted the directory. It demonstrates missing cases, not a finished storage algorithm.
Only this return file was written in the repository. I inspected A's `Correction to round 1` and `Settled by evidence, not asked` sections after forming the corresponding code-based findings, to check S1/S3/S5 specifically.
