# Brief: held-file-list

## What

Hook state (`.spec/orchestrator/.hook-state.json`) gains one strict-owned top-level field holding the open hold list. It is written through `mutateHookStateStrict` and kept by `preserveStrictOwnedState`. It has one entry per normalized path. Unproven roots and failed-enumeration facts are kept apart from files. Each entry carries the reason, the blueprint step, the skill, the commit key and the first time it was held. A later hold replaces the reason. Updating one commit never clears other paths.

One pure state transform writes the list. Its callers are:

- `commitStepOutputs` (`.claude/hooks/infrastructure/step-commit.ts`), on every attempt and every hold reason and unproven root, including before each git-failure exit, the outer catch included (the holds it has computed are hoisted out of the `try`), inside its own strict mutation as `tryMarkStepCommitted` (`hook-state-tracking.ts`) does. A failed enumeration never replaces existing entries with an empty result. (C,D)
- The record sweep: `deleteBlueprintPhaseRecords` (`hook-state-checkpoint.ts`), the one function that deletes phase records, called by `advance-phase.ts` `decide`, checkpoint `resolveGateTransition` and the auto-advance in `posttool-core.ts` `checkedProgression`. In the state it is handed, with no second lock and no git call, it writes evidence from every record it deletes, in every swept phase: each record's frozen files and unproven roots as `commitSourcesFor` (`step-baseline.ts`) gives them, with the reason "commit pending at phase close" and the step taken from the record's `work_identity` or handoff. The commit candidate set does not change. `commitStepOutputs` replaces that reason when it holds. (C)
- Both writers skip when step commit is disabled: `commitStepOutputs` returns `disabled`, and the sweep checks the same `loadGitConfig().enabled` (`git-config.ts`, no git call). (D)

One reader helper reads the list, prunes it in state and returns the live entries:

- A file leaves when git shows it tracked in HEAD and clean in index and worktree.
- A root leaves when `git status --porcelain -uall -- <root>` prints nothing.
- A path or root gone from disk and not tracked is shown once marked missing, then removed.
- An ignored path is not tracked and stays listed.

The live list is printed, and nothing is printed when it is empty, at:

- `advance-phase.ts` stdout after an advance;
- the completion notice: the live list is read once when queued notices are drained (`takeCompletionNotices`, `hook-state-tracking.ts`, used by every emitter), never stored on the record, so it is current at delivery; (D)
- the checkpoint result, through the UserPromptSubmit hook output (`userprompt-controls.ts` `handleCheckpoint` and `handleCheckpointOverride`, which call `resolveCheckpointGate` in `hook-state-checkpoint.ts`); (D)
- one runnable reader command, which `admin-project-status/SKILL.md` Process names for a restart.

The orchestrator docs name the relay where those outputs are read today. The stderr-only `printHolds` in `step-commit.ts` goes, and the tests that read its stderr lines read the reader's output instead. (C,D)

What holds, what commits, progression and every block stay as they are.

## Why

Report #580: domain-purchase records of a consumer network stayed uncommitted, billable records at risk. A step commit holds files it cannot prove (overlap with another open dispatch among other reasons), and reports the hold only on stderr. Phase advance deletes the dispatch records and the next baseline absorbs a held file as old dirt, so a hold of any reason disappears silently. The checkpoint route commits only the latest record. Holding overlapping files is the operator's 2026-10-12 decision and stays. What is missing is a record of each held file that outlives the dispatch records and stays visible until the file is committed.

## Done-criteria

1. For each hold reason class, an unproven root and a git failure included, a fixture step commit leaves the path in the list with its reason, step, skill, commit key and first-held time. What it commits and the outcome it returns are unchanged. (C,D)
2. Reloading state between the record sweep and the commit, at advance, at checkpoint and at auto-advance, still lists every path the deleted records named, records of other swept phases included, with the reason "commit pending at phase close". A checkpoint phase with two completed records, the earlier one unfrozen, lists both records' holds after the sweep. (C)
3. A stale snapshot write racing a hold write keeps the hold entry.
4. An entry leaves the list after a manual commit of the file. It stays for a staged-only change, a held untracked file that is then ignored, and a held file whose bytes change while it is still held. (C) An untracked file deleted from disk is shown once marked missing, then gone. A root leaves when its porcelain status is empty and is shown once missing when the root is gone. A file committed through advance and edited afterwards does not come back.
5. With step commit disabled, neither writer adds an entry.
6. With holds open, advance-phase stdout, the completion notice, the checkpoint hook output and the reader command each print the live list. With the list empty, none prints anything for it.
