# Fork: lanes

## Question

After capture-cost (8 storefront captures become 2) and spawn-cost (blepsis session), how is `framework:verify` laid out so the slowest lane is as short as possible with the same checks and verdicts?

1. Where does `test:meta-content-coverage` run: its own core member, stays in rest-b, or split by test file?
2. What happens to the rest-b remnant (about 235 s, 44 members): one sequential list, two lists balanced by measured duration, or its heaviest members (e2e:emdash-kit, variant-parity, offer-tracking) moved out as core members?
3. Does `framework:verify:fast` (cheap 25.6 s + hooks:selftest 51.9 s) keep running before core?
4. Which load probes run before any lane change, and what result keeps or drops a lane move?
5. What, if anything, records or guards lane time against regrowth after the reshape?
6. How the taken work splits into leaves (blepsis session leaf is first; capture sharing, framework transport and lane moves remain).

Carries: capture-cost Taken, spawn-cost Taken. Same-load arithmetic from the merged map (not measured): sharing only about 463 s; meta own lane only about 497 s; both about 312 s; remnant split too about 266 s.

## Findings

Full notes: slots/lanes-A.md, -B.md, -C.md, merged slots/lanes-merged.md, rebuttals slots/lanes-rebut-B.md, -C.md.

- Agreed (A,B,C): meta moves whole to one direct core member; fast stays before core; regrowth is recorded from existing merge logs, no ceiling, no new collector; a red seen only under new parallelism is never retried or relaxed.
- Remnant (B,C; A conceded): two sequential lists balanced by measured duration, emdash-kit unit→e2e kept together in order. verify-aliases discovers lanes by the `framework:verify:rest` prefix so rest-c needs no pin edit; playback-lane.test.ts enumerates fast, rest-a, rest-b by name, so adding rest-c to its scan is a coverage choice (C rebuttal R4).
- Framing (B,C): lane weights come from post-fix measurement; today's 45 s captures and 420 s meta stop existing. Meta after both fixes estimated about 90-110 s (C, estimate).
- Probe (differs): B runs a targeted control vs candidate once the cost changes are implemented, inside one framework leaf. C reads the transport leaf's merge log as the before table and the lanes leaf's merge verify as the after, with a targeted run only for a close call; C rebuttal R2 notes B's control omits 6 of 10 core members.
- Failure repair (B rebuttal B2): a demonstrated isolation defect can be fixed at its source and the repaired move rechecked; unchanged code is never rerun until green.
- Fast-fail value (C rebuttal R3): 78 of 134 red merge runs finished under 150 s; one sampled log shows core not run. The 78 is a duration count, not 78 proven core skips.
- Leaves (differs): B one framework leaf after blepsis; C three framework leaves (sharing now, transport after blepsis, lanes last) with the blepsis leaf first in its repo; C rebuttal R1: every framework merge before the combined leaf lands keeps paying about 270 s.
- End state (B rebuttal B4): rest-a as the next pole is a pre-fix measurement, not established; it does not by itself widen this chart.

## Taken

Operator 2026-10-19: "1a | 2a | 3 - explain why in another chart? What's the catch?" (answered the plain-language round 3 after three "elid").

- 1a: meta-content-coverage becomes its own core member. The rest-b remnant becomes two lists balanced by measured post-fix duration, with the emdash-kit unit→e2e pair kept together in one list. Estimate: about 7.7 → 4.4 min after capture sharing.
- 2a: separate framework leaves in order: capture sharing first (no dependency), then session transport if kept here (blocked-by the blepsis leaf), then lanes last, balanced from the earlier leaves' merge logs.
- 3a (operator "3a", 2026-10-19, after asking why and what the catch is): the blepsis session transport leaves this chart. Fork spawn-cost and its slot notes moved to chart [capture-session](../../capture-session/CHART.md), queued last. Reason: after 1a it saves about 0 s of merge wall time (at most about 1 s through rest-a, B transport check), and its setup would hold this chart's handoff. Catch accepted: the waste stays until that chart runs, and the real-site gain is unmeasured. This chart keeps two framework leaves: capture sharing first, lanes last. B and C checked the count before recording (slots/transport-check-B.md, -C.md).

Binding avoidance mechanisms (1a): a lane move stays only if the merge verify is green and shorter; a red seen only under the new parallelism drops that move or is fixed at its source, never retried or relaxed; fast keeps running before core; lane times are recorded, with no ceiling.
