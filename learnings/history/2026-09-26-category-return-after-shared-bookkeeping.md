# Cohort tracker counted a close-requiring member's hook completion

Date: 2026-09-26. Case: phase-advance `checkedProgression` review, finding A-F1.

## Mechanism

A progression callback applied a multi-member bookkeeping rule (record the
cohort member, advance the slot when all are recorded) before a per-category
early return (`parallelizable`/`repairs_with` members close only via
`advance-phase --from` with artifact evidence). For a mixed cohort:

- Ordinary member last: the parallel member's raw completion had already been
  recorded, so the slot advanced with no manifest coverage and its CLI close
  no-oped as already-left — enforcement bypassed.
- Parallel member last: the tracker was deleted while the slot stayed current;
  the CLI close recreated it missing the ordinary member and refused forever —
  deadlock.

Neither order was reachable in shipped blueprints, so tests stayed green; the
shape is legal per `ParsedPhase`/`computePhaseSlots`.

## Learning

When a slot-level barrier counts member events and some members close through
a different channel, record membership only on the channel that carries the
member's own evidence — the hook records hook-advancing members, the CLI close
records artifact-closing members. An early return placed after shared
bookkeeping silently conflates "hook observed a completion" with "member
closed".

See `.claude/hooks/posttool/posttool-core.ts` `checkedProgression` (repair
3706e8cd2) and replay tests `cohort: mixed slot, *` in
`phase-advance-replays.test.ts`.

Applied 2026-12-01 by .claude/hooks/posttool/posttool-core.ts:463-468: parallelizable and repairs_with members return before the cohort tracker write; phase-advance-decisions.test.ts:2137 runs in hooks:selftest
