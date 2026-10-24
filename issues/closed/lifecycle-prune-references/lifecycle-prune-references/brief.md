# Brief: lifecycle-prune-references

## What

`pruneAgentLifecycle` in `.claude/hooks/infrastructure/hook-state-tracking.ts` deletes an `agent_lifecycle` entry only when its TTL has passed and nothing retained still references it. An entry is referenced when a retained lifecycle entry lists it in `launched_agents`, or a retained `skill_dispatches` record names it as its agent or caller. Retention follows references transitively, so a kept parent keeps its children.

## Why

Child entries expire on their own `updated_at` (1h TTL) while their parent is still alive. `evaluateAgentStopBefore` reads a missing child as `child-not-terminal`, so every later stop of the parent is recorded `suspended`, and `recheck-completion` cannot replay the deferred progression (#361: eight of nine children of a review worker were pruned overnight, and its next stop stayed suspended). The prune deletes facts that are still referenced. The TTL is not the problem and does not change.

The report also saw an earlier stop's effort evidence classified `incomplete-transcript` because the harness reprompt was the last entry at that moment. `recheck-completion` refuses on the suspended stop first and only then rebuilds effort evidence from the current transcript, where the later successful handback closes the run (`effort-evidence.ts` already recognizes it). So retention alone unblocks the replay. (A,B)

## Done-criteria

1. A parent whose children stopped terminal more than one TTL before its next stop gets that stop recorded `terminal`, not `suspended`, when no other condition holds. Shown by a hook test at the stop boundary that fails on main.
2. A prune never deletes an existing entry reachable from a retained root (a retained `skill_dispatches` record's agent or caller, or a retained lifecycle entry's `launched_agents`, transitively), and still deletes expired unreachable entries. A child entry that is already missing still reads as not terminal. (A,B)
3. `DECLARED_OUTPUT_WINDOW_TTL_MS` is unchanged, and the comment above `pruneAgentLifecycle` states the rule the code applies.
4. In the #361 sequence (children stop, more than one TTL passes with other hook writes, the parent stops, is reprompted and hands back again), `bun .claude/hooks/scripts/recheck-completion.ts` replays the deferred progression instead of returning `unresolved`. Shown by a test over hand-written hook state and transcript fixtures shaped like the report, failing on main. (A,B)
