# Brief: final-shape check, chart hook-state-writes, round 2 (fork leaf-scope)

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into a work order (a "leaf") that other agents implement later. This chart's forks are answered. Before A writes the leaf, you run one focused check of the settled shape below, as the person who would have to implement it.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Check each numbered item of the final shape against the code. Return disagreements with evidence, and anything an implementer would have to guess. This is your own position, not a review of A's wording.

## Limits

- Read-only in the repo. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- This repo only. Never run the real hooks against the checkout, and never write under `.spec/`.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/INTAKE.md`.
- Session signposts (operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Operator answers, verbatim:
  - Fork shape, 2026-11-10: "1a,"
  - Fork leaf-scope, 2026-11-10: "1a | 2a | Also, make sure to respawn slot b agent (codex)."
- Earlier locks that stand:
  - `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lost-completion-replay/forks/lost-receipt.md` rejected a longer `LOCK_TIMEOUT` and a bounded retry.
  - `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`: ledger order judges which stop supersedes.
  - `/home/ivan/Work/infra/tamdoma/framework/issues/chart/pruned-child-recovery/forks/pruned-child-evidence.md`: retained ledger entries stay authoritative, and recheck never writes `agent_lifecycle`.
- A's own findings are in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/forks/shape.md` and `forks/leaf-scope.md`. Form your view of an item from the code first. Open A's findings only afterwards, to test one specific claim.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/infrastructure/hook-state-core.ts`: the lock (`acquireLock`, `mutateHookStateStrict`, `LOCK_TIMEOUT`), `HookStateData.agent_lifecycle`, `preserveStrictOwnedState`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/infrastructure/hook-state-tracking.ts`: `pruneSkillDispatches`, `pruneAgentLifecycle`, `lifecycleKey`, `recordAgentLaunch`, `recordShellLaunch`, `recordHandback`, `recordAgentStart`, `recordAgentStop`, `evaluateAgentStopBefore`, `noStartAfterStop`, `bindAndClaimDispatchAttempt`.
- Readers and callers: `recheck-completion.ts` (`ledgerEntry`, `rejudgeLatestWorkerStop`, `replayForkAttempt`), `stop-excluded-worker.ts` (`closeEndedSession`), `posttool-skill.ts`, `subagentstop-skill.ts`, `subagentstart-lifecycle.ts`, `lifecycle-posttool.ts`, all under `.claude/hooks/`.
- Tests under `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/`: `lifecycle-prune.test.ts`, `phase-advance-replays.test.ts`, `pruned-child-replay.test.ts`, `fork-terminal-stop.test.ts`, `lost-receipt-replay.test.ts`, `stop-excluded-worker.test.ts`, `receipt-bind-retention.test.ts`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/settings.json`: hook timeouts.

## Proposed final shape

1. The agent ledger (`agent_lifecycle`) leaves `.hook-state.json`. Each agent event (launch, shell launch, handback, start, stop) is its own small file beside the state file, written without the state lock. Dispatch records stay in the state file under the lock.
2. The recovery rules in `recheck-completion.ts` stay.
3. Old ledger: whenever a hook finds `agent_lifecycle` in the state file, it moves the entries today's keep rule keeps into event files and removes the key, under the state lock. "Whenever", not "once", because an old-version hook process can still write the key during an update. A run in flight at update time must still close.
4. Order: each agent's events have a position that never changes, and an event saved later sorts after every earlier one. `stop_event_index` on dispatch records stays valid. Order across agents is by the `at` timestamp, as today.
5. Without the lock the results are the same or tighter than today, because each recorder already takes its `now` before it waits for the lock.
6. The lock's wait rule (`LOCK_TIMEOUT`, retry step, stale-lock age) does not change. After the move the 3 s lifecycle hooks call only ledger recorders, so they never wait on the lock.
7. Cleanup: when a session records its first agent event, the agent files of every session that has been quiet for one hour (today's 3,600,000 ms) and that no kept dispatch names are deleted, a whole session at once, never under the state lock. This keeps every entry today's rule keeps. An event recorded while its quiet session is being deleted is still saved.
8. When a hook gives up waiting for the lock, its error also names the state file's size and its three largest keys.
9. The stop rule, the order rule, replay and the stop-excluded-worker close give the same results as today. Existing tests change only in how they seed and read the ledger.
10. One lockless way to publish an event was probed on this host (btrfs and tmpfs, bun 1.4.4): write a temp file, `fs.linkSync(temp, <8-digit index>.json)`, retry with the next index on `EEXIST`. 120 processes saved every event once, with no gap and no partial read. The leaf may pick another way that meets item 4.

## What to look for

- A reader or writer of the ledger that the shape breaks or forgets.
- A guarantee the lock gives today that separate files lose. Candidates: `recordAgentLaunch` writes the parent's `launched_agents` and the child's empty entry in one step, `recordAgentStop` judges and appends in one step while children's events may arrive, `bindAndClaimDispatchAttempt` reads ledger events inside a state write.
- A flaw in item 7: a session that is quiet for an hour but still needed (a long-running child, a resumed session, a late recheck), or the race in its last sentence.
- A flaw in item 3: an in-flight run whose `stop_event_index` is an array position, or an old-version hook that writes the key after the move.
- A consumer filesystem or runtime case where item 10's hard link fails.
- Any point where an implementer would have to guess.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-B.md`, at most 150 lines:

1. Disagreements, one block each: the item number, your claim, the evidence (file and function with line, or the command and its output), the consequence, and the correction you propose.
2. Items you checked and found sound, one line each with the function you read.
3. Questions the shape does not ask and should.
4. What you did not check.

Then run this as your last step:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-B.md"
```
