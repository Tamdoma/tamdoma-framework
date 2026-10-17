# Systems review

## Question
1. Do the recordings and the capture run continue now while the file-check parts wait, or does the whole chart pause until a new chart decides?
2. Which chart redesigns the file checks (reads declaration, reads coverage, step checks, reads scope): this chart in place, or a new chart together with handoffs and check retirement?

### Carries
- Operator 2026-10-16, verbatim in [CHART.md](../CHART.md) history and in [agent-latitude INTAKE](../../agent-latitude/INTAKE.md): the systems-review request ("I just don't want to make this so deterministic that it always fails ... We can make it a new chart after this one ...").
- Operator standing principles "Elegance first" and "Function over form" (global CLAUDE.md), verbatim in [map-brief](../../agent-latitude/slots/map-brief.md).
- Taken items affected: systemic structure 2a and 4a, reads declaration 1a-3a, reads coverage 1a-3a and its Count, step checks 1a-4a, held fork reads scope. Kept by all slots: stub recordings 1a-5a, capture plan 1a-3a.

## Findings
- Exchange 2026-10-16 at main 1f2201dea: brief [map-brief](../../agent-latitude/slots/map-brief.md), blind maps [A](../../agent-latitude/slots/map-A.md), [B](../../agent-latitude/slots/map-B.md), [C](../../agent-latitude/slots/map-C.md), [merged](../../agent-latitude/slots/map-merged.md), rebuttals [B](../../agent-latitude/slots/map-rebuttal-B.md) (F1-F6), [C](../../agent-latitude/slots/map-rebuttal-C.md) (two items). All rebuttal points folded into the merged notes.
- better-than-training · history count (A Explore over `issues/log.jsonl`, `issues/merge-attempts.jsonl`, `learnings/`): 67 of 103 failed moves carry a reason; 29 environment, 17 red on base, 7 operator or permission, 7 real defects, 4 a check or threshold; 0 of 25 red merges link to a product defect; 0 "Applied ... by <guard>" lines. Changed: format checks are not the largest measured blocker; the case rests on the guard ratchet with no retirement rule and on duplicated declarations (A; C agrees in rebuttal, B does not dispute).
- Agreed (A,B,C): keep recordings and capture whole; redo the declaration pairing as reader-side shape checks at the point of use, with "expected items, found none" failing (X1 in merged); nothing from this chart has been built (no leaf under `issues/open/`, checked 2026-10-16).
- practitioner · Anthropic "Building effective agents" (2024-12-19, read 2026-10-16) and Gall's law: grow from a working simple system. operator · the request asks for one simpler way "for the orchestrator to pass on what it needs to pass on and for the skills to accept what they need to accept". Changed: Q2 recommends one owner for file checks and handoffs.
- Differ: Q2 B 2b (machine file compatibility stays with the recordings), C 2a (dissolve reads scope into the new chart); B and C both asked to split the ownership and scheduling questions (rebuttals F6 and 2).

## Taken
2026-10-16, operator: "1a | 2a |"

1. 1a: the recordings and their one capture run go ahead now; the file-check parts stop here. Reason: no slot disputes the recordings, and they stop tests passing on invented answers. Binding: the recordings keep their strict `recording-missing` check, since commands run exactly as written; the capture run still needs its own operator approval with the needs sheet, the recorded grant and the restricted token (capture plan 2a, pending, owner operator). Foreclosed: 1b pause the whole chart.
2. 2a: the new chart [agent-latitude](../../agent-latitude/CHART.md) owns the file checks together with thin handoffs, check retirement and measurement. Moved and reopened there: systemic structure 2a and 4a, reads declaration 1a-3a, reads coverage 1a-3a (its Count stays as the migration list), step checks 1a-4a, and the reads scope fork. Reason: how skills accept files and what handoffs pass are one rule, decided in one place. Binding: "0 when items were expected" stays a failure in any replacement. Foreclosed: 2b redesign in place here.
