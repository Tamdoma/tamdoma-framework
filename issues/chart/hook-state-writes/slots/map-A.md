# Map A: hook-state-writes

Single slot. Written 2026-11-10 by fresh A after the handover. Evidence and probe records live in forks/shape.md. (A) was read or run by the door. (agent) came from a read-only fact agent.

## What the probes changed

The session map said one lock and one growing file decide every dispatch, and proposed moving all hook state to event files and deleting recovery rules. The probes support part of that.

- Supported: the wait on the lock grows with file size and with the number of hooks writing at once (forks/shape.md P3, P6). The agent ledger is 95% of the file (P5). Real timeouts happened in at least two satellite network runs (field reports).
- Not supported: lost writes as the common cause. 0 real lock timeouts in 5,866 transcripts over 48 days on this machine (P1). 3 of the chain's 9 issues are lost writes (F3).
- Not supported: deleting recovery rules. They also cover a hook that crashed or was killed, which no storage change prevents (F4).

## Territory

M1. Shape of the change. Open fork forks/shape.md. Ledger only, trim only, full plan, or nothing.

M2. Layout and lifetime of agent event files, under 1a. Where they live, how names carry order, when they are deleted. The current rule keeps an entry for 1 hour or while a kept dispatch reaches it (hook-state-tracking.ts:556-594). Order matters: ledger order judges which stop supersedes (learnings/LESSONS.md:23).

M3. A run in flight at update time. Its agents sit in the old `agent_lifecycle` key. Signpost 6 says a network still being built must be able to receive fixes. The new reader must still close those runs.

M4. The lock's wait rule. The host kills lifecycle hooks at 3 s while the lock waits 5 s, and waiters retry every 50 ms with no queue. A lifecycle hook stuck on the lock dies without a message. After 1a the state file is small and its writers are few, so this may need no change. An earlier chart rejected a longer timeout or a bounded retry (issues/chart/lost-completion-replay/forks/lost-receipt.md:43).

M5. Readers. 19 code references and 12 test files touch `agent_lifecycle`. The stop judge and recheck-completion read an agent's entry and its children. With one file per event they read a few small files instead of one snapshot.

M6. What a leaf can prove. A burst test: many processes record agent events at once on a large ledger and every event is saved, with no process waiting on another. P6 is the baseline on this host.

## Pitfalls over the work's lifetime

- A second store drifts from the first. Avoided when the ledger has one home: the key leaves the state file in the same leaf.
- Event files pile up. Avoided by a deletion rule with a test, M2.
- A partial write is read as an event. Avoided by write-then-rename or exclusive create, the primitive the lock already uses (hook-state-core.ts:758).
- A consumer updates mid-run. M3.
- The burst test is slow or flaky in the merge gate. It must assert saved events, never a time limit.

## Not in this chart

- The 6 chain issues with other causes (F3). Each already has its own closed leaf.
- Seeds: none of the 6 mirrored seeds matches. #580 (step-commit holds) is adjacent only.
- The October `js-yaml` hook failures (F6).
- Hook time per tool call. Process start is 17 to 48 ms (P4). End to end is unmeasured.
