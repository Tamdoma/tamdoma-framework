# Intake: suite-reshape

## Scope

`bun run framework:verify` (the merge suite) runs every check it runs today, with the same assertions, in less wall time. Candidate parts from the akrogon merge-stacks chart: run the repeated identical-input storefront capture once instead of eight times, and stop `test:meta-content-coverage` from serializing the core chain inside `framework:verify:rest-b`. One destination, proposed as one issue; the split is decided after the forks.

## Provenance

- Operator: akrogon chart issues/chart/merge-stacks, fork stack-fate, 2026-10-19 answer "2a | 3a"

## Source: operator 2026-10-19 (akrogon issues/chart/merge-stacks/forks/stack-fate.md)

"Okay, say say I didn't rule anything out. What would be the best possible solution? Consult with the consultants and tell e this is very important to me. If I'm stuck with only one at a time merge, that's fine, but I need to find something faster that is just as precise and as good. So do some deep research on this without me imposing any rules or restrictions. Of course consult with both consultants."

"This was a part of the speed up because if they were running two full checks of test suites during their run and inside of the merge that just doubles the amount of time that takes to merge. Consider all the updates that we did in the past week. I am aiming for speed as well as accuracy.As well as the cost reductions."

"1a | 2 - Explain to me how this works, who will commence the merging? I'm leaning towards A but I need you to explain it more, dumb it down for me. What are the gains gonna be in absolute and relative terms from this? | 3 - I'm leaning towards A, but I need more explanation. What is this? Dumb it down for me. | 4a | 5a"

"2a | 3a"

Recorded meaning of 3a (akrogon stack-fate Taken): framework suite reshape, charted next as its own framework chart: capture once for the repeated identical-input storefront captures, and give meta-content-coverage its own parallel lane. Every check still runs. Estimate: full suite about 12-13 min to about 6-8.5 min.

## Agent findings

From akrogon issues/chart/merge-stacks/slots/best-merge-merged.md (B,C measurements, read 2026-10-19):

- Green solo merge about 12-13 min; merge verify median about 12.1 min.
- `framework:verify` = `framework:verify:fast` (cheap about 26 s + hooks:selftest 46-55 s, about 77 s) then `framework:verify:core` (about 666 s). Core runs its members in parallel, but its wall is `framework:verify:rest-b`, a sequential chain of 655-667 s. Inside it `test:meta-content-coverage` takes 420-426 s. rest-a about 190 s; other core members under 115 s.
- meta-content-coverage's storefront-evidence test launches the same real capture CLI eight times, seven with identical input (`.claude/skills/test-verify/test/storefront-evidence.test.ts`); sharing one immutable capture plus the separate no-card run saves an estimated 270 s with every assertion kept (static estimate, no benchmark).
- Pitfall named: rest-b may be sequential for a reason (ports, browsers); probe on a green tree.
- History: charts verify-speed (handed off 2026-10-08, five parallel lanes), merge-flow core-speed (handed off 2026-10-11, motion-probe lane, deploy-core assertions), test-cost (handed off 2026-10-13).
