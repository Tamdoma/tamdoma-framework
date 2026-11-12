# Slot B second final-shape check

C1–C8 settle eight of the eleven earlier items. F2, F5 and part of Q3 remain open.
References below name current code, not an implemented replacement. Corrections are in `forks/leaf-scope.md`:86–94.

## Remaining disagreements

### F2. C3 still permits a wrong finished result, wrong indexed drain and an unrecoverable missing stop

The retained old key is not conservative when new events add obligations or resume children. Example: conversion copies a child's terminal stop. A new recorder saves the child's start only in files. An already-running old parent-stop hook reads the old terminal child event, judges its parent terminal and completes the dispatch while the child is running.
Evidence: `.claude/hooks/infrastructure/hook-state-tracking.ts`, `evaluateAgentStopBefore`:1849 reads children exclusively from the supplied state; old `recordAgentStop`:1897 reads that state under the lock; `.claude/hooks/posttool/subagentstop-skill.ts`:144 completes on that stored verdict. The grace keeps the stale evidence readable but cannot make an old process see the new start. New launch/shell facts can be omitted in the same way.

The two writable sequences also reuse indexes for different stops. Both begin with copied start at index 0. New code records a launch of a running child and saves suspended stop at file position 1. Old code, missing that launch, saves terminal stop at old-array position 1 and holds it. Its receipt then sees a stop at file position 1 and no later start, so it can drain the old terminal verdict against the new suspended event.
Evidence: `PendingSkillStop.stop_event_index` in `hook-state-core.ts`:566 carries no store/version identity. `holdPendingStop`:1960 copies the number. `noStartAfterStop`:1917 checks only that the indexed event is a stop and that no later start exists. `posttool-skill.ts`:180 trusts `held.rule_outcome === 'terminal'`; it does not require the file event to be that held event.

Even without concurrent new recording, C3's recovery promise fails. Copy start 0, then let an old hook save terminal stop 1 after the copy. New files contain a known worker with a start and no stop. The old held stop cannot drain because file position 1 is absent. Recheck takes the known-ledger branch and refuses “no recorded stop”, rather than using legacy transcript recovery.
Evidence: `recheck-completion.ts`, `replayForkAttempt`:671 selects that branch whenever an entry exists; `rejudgeLatestWorkerStop`:405 refuses when no stop exists. `posttool-skill.ts`:212 stores a suspension when the held stop fails its index check. C3 explicitly forbids importing the missing old stop later.

Consequence: an in-flight run can falsely finish or remain open permanently. Waiting longer before deleting the old key does not repair either case.
Correction: choose a transition with one authoritative writable ledger until old recorders have finished, then reconcile their final writes before switching. Define the transition boundary and preserve held-stop identity across it. If the no-lock migration constraint prevents that design, return that conflict for a decision. Do not rely on missing evidence always being conservative or on unchanged recovery closing a known worker without a recorded stop.

### F5. C4 fixes one cleaner with distinct new paths, but concurrent cleaners can delete new publications

A listed pathname does not identify the file that was listed. Two cleaners can list the same stale session. Cleaner A unlinks its files and removes the empty folder. A recorder recreates the folder and successfully publishes a new event at a reused position name. Cleaner B unlinks that same pathname from its old listing and deletes the acknowledged new event.
The collision also applies to the fixed child/shell/handback fact names implied by C1, without removing the session folder: A removes the old fact, a recorder republishes that fact, then B removes the new file using its stale list.
Evidence: a free filesystem-only probe of C4's listed-path unlink rule returned:
- `C4 single cleaner, distinct later position survives: True`
- `C4 two cleaners, recreated session event survives: False`
- `C4 two cleaners, republished child fact survives: False`
The probe used successful hard-link publication, no hook code, and a temporary directory which was deleted.
Consequence: “a fact published after the listing is never deleted” (C4:89) is false. A cleaner paused between listing and unlinking has the same stale-path problem when it resumes.
Correction: define a protocol preventing old cleanup lists from addressing replacement files, including session reincarnations and republished facts. Immutable unique publication names can remove pathname reuse, but must also preserve stable event positions and first-handback semantics. Checking inode or timestamp and then unlinking the pathname still leaves a replacement race. Prove the concurrent-cleaner and paused-cleaner cases explicitly.

### Q3. C4 settles the trigger but leaves empty folders, temporary files and timestamp ownership unspecified

C4 triggers on creating a session folder and defines quietness from the newest listed fact. It does not say what to do with a folder left empty by an interrupted mkdir/publication, whether abandoned publication temporaries count as facts, or which timestamp an imported fact retains.
Evidence: C1:86 makes folder existence authoritative; C3:88 creates legacy folders/facts before publishing its marker; C4:89 requires a newest listed fact but defines no empty-list case.
Correction: name the listed final-file set, preserve legacy timestamps rather than migration time, and define the empty/interrupted folder case. State the disposition of abandoned publication temporaries. These are implementation choices needed by the proposed mechanisms, not additional features.

## Settled items

- F1: C2 settles the same-agent race with re-judgment after a taken position and requires ledger reads inside state mutations. I withdraw the earlier cross-agent objection: I have no concrete final saved state from that example which today's “parent stop first, child start after” lock order cannot produce. This accepts C2's consistent child-view requirement, not an arbitrary stale cached view.
- F3: C3 removes the lock from conversion and C6 removes cached ledger reads. The 3 s/5 s migration-lock conflict is settled, independently of C3's correctness failures in F2.
- F4: C1 separates positioned start/stop events from launch/shell/handback facts and explicitly preserves pending-stop positions. C4 also requires readers to preserve position names through gaps. The remaining mixed-version index collision is F2.
- F6: C5 permits substantive cleanup-trigger/source-test changes while keeping behavioral assertions.
- Q1: C6 supplies a separate uncached ledger API; C2 specifies reads within the state mutation for claiming and receipt handling.
- Q2: C1 explicitly requires a launch to make the child known, preserving the empty-child-entry behavior. Publication must satisfy that requirement before readers can observe a completed launch.
- Q4: C7 states host-only proof, explicit hard-link support limits and propagation of other publication errors.
- Q5: C8 defines serialized byte sizes and limits diagnostic visibility to processes surviving the lock wait.

## What I did not check

No implementation exists to validate C1/C2 publication, migration markers, sparse-position readers or the new read API. I did not run real hooks or repository tests, touch `.spec`, write git state, use network/paid calls or contact other agents. I did not test consumer filesystems, power loss or real process-kill recovery. Only this return file was written in the repo; the local filesystem probe directory was deleted.
