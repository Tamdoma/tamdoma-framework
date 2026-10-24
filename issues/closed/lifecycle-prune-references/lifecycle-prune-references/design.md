# Design: lifecycle-prune-references

## Binding decisions, verbatim

From `issues/chart/hook-evidence-integrity/forks/split.md`, A's pick under autopilot, 2026-10-22: 1a, three standalone issues with one leaf each.

- Reason: the fixes share no file or mechanism, and separate completion owners let each GitHub report close when its own fix lands.
- Rejected: one issue with three parallel leaves, and an epic.

From the opening map (`issues/chart/hook-evidence-integrity/slots/map-merged.md` K5): prune only lifecycle entries that no retained dispatch or parent references. Do not raise the TTL. (A,B) Age-based pruning must not delete facts that are still referenced (pitfall R7). (A,B)

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

- This is a bug fix. Criterion 1 is shown red on main and green after, by a hook test that builds hook state with a parent, its children and a clock past the TTL, then runs the stop rule. No machinery is built.
- Criterion 2 is a test of the prune itself. No test covers `pruneAgentLifecycle` today.

## Leaf architecture

Owned surfaces:

- `.claude/hooks/infrastructure/hook-state-tracking.ts`: `pruneAgentLifecycle` and its comment.
- Tests under `.claude/hooks/tests/` for the criteria.

Exclusions:

- The TTL value, `pruneSkillDispatches`, and the stop rule in `evaluateAgentStopBefore` are unchanged. A missing child still reads as not terminal, because a missing entry is no evidence.
- `.claude/hooks/infrastructure/effort-evidence.ts` is unchanged. Its incomplete-run rejection keeps its purpose, and `recheck-completion` rebuilds effort evidence from the current transcript after the stop verdict clears. A change there needs its own fail-first case after retention is fixed. (A,B)
- State already pruned before this fix stays unrecoverable by this leaf: a missing child is no evidence, and nothing is fabricated. The leaf delivers the rule #361 expects. Recorded in CHART.md Off route. (A,B)

States the change alters, with their consumers:

- Which `agent_lifecycle` entries survive a prune (consumers: `evaluateAgentStopBefore`, `evaluateAgentStop`, `noStartAfterStop`, `drainPendingStop` in `hook-state-tracking.ts`; `posttool/posttool-skill.ts`; `ledgerEntry`, `ledgerRefusal` and `replaySuspended` in `.claude/hooks/scripts/recheck-completion.ts`).
- Hook state size: referenced entries now live as long as a retained referrer. Open for the plan: confirm the referrer chain ends, because a parent entry still expires on its own TTL once nothing references it, which then releases its children on the next prune.
- Open for the plan: `pruneSkillDispatches` runs before `pruneAgentLifecycle`, so only retained dispatch records count as referrers. Confirm that order is the intended one.
- Open for the plan: confirm with the criterion 4 fixture that the replay passes through the effort rebuild in `replayDeferred` with the later handback as the closing entry.
