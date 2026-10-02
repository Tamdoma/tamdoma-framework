# Chart: akrogon

## Destination
The watch's busy-seat check reads evidence that a working seat actually returns, so its loop judgment is made on real history instead of a refused command. No clock.

## Forks taken
- [busy-evidence](forks/busy-evidence.md): the watch judges a busy seat from its session log tail (1a), and observe.ts prints the log path (2a)
- [log-reading](forks/log-reading.md): a log-tail.ts script shortens the log to one line per step (1a), and a seat with no log prints `-` and is judged from the visible screen (2a)

## Open forks

## Handoff
Issue `busy-seat-evidence` in akrogon, four leaves, sources Tamdoma/tamdoma-framework#118, debate no (small issue). watch-scripts-check first; seat-log-path and log-tail in parallel after it; busy-rule-log after all three.
Slot B (codex, pane `wA:pCC`) joined at leaf writing on operator request. Review slots/leaf-review-B.md (B1-B7) accepted and merged with (A,B) tags; final check slots/final-check-B.md.
Spine: `bun test scripts` in `skills/watch-issues`, run inside akrogon's blocking `test` by `tests/watch-issues-scripts.test.ts` (watch-scripts-check). Stages: observe path (seat-log-path), log summary (log-tail), join test (busy-rule-log). Rule owner: the loop bar lives only in SKILL.md (busy-rule-log).

## Fog
None.

## Off route
- Tamdoma/tamdoma-framework#116, firing the stall notice from the watch. Decided 2026-10-01 in akrogon `issues/chart/long-implement/forks/stall-notice.md` (1a, no change).
- Tamdoma/tamdoma-framework#117, a wall-time or attempt bound in implement-issue. Operator lock: no clock, elapsed trigger or repair-count cap. Its sleep-poll and proof-order cost was delivered by akrogon proof-order (8e5e31b).
- An elapsed-time ceiling for busy seats in the watch (#118 part). Same lock.
- Any action on the emdash-launch leaf. Operator step.
Handed off 2026-10-02
