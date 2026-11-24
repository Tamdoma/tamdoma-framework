# Signposts brief (missed angles), slots B and C

You are a consultant to a chart door (slot A, hc terminal t1xr) that turns framework issue reports into implementation contracts for the Tamdoma framework repo at /home/ivan/Work/infra/tamdoma/framework.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Goal of the session (operator's words, verbatim)

"Your task and the consultant's task is to find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible."

## Intake

34 GitHub seed reports filed from the Buffalo Exterminators client walk, each holding a locked `## Operator decision` section. Files: /home/ivan/Work/infra/tamdoma/framework/issues/seeds/ numbers 795, 796, 797 and 804 through 834 (`ls /home/ivan/Work/infra/tamdoma/framework/issues/seeds/{795,796,797,8[0-3][0-9]}-*.md`; 798-803 are not part of this intake). Read the titles and the `## Operator decision` sections; open bodies only as far as you need.

Locks: every `## Operator decision` section is settled and is not up for debate. Several say "The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check."

## Task

The door will set the session's signposts: four to seven questions whose answers steer many later picks across the session's charts and that evidence cannot settle. Below is A's draft. Do not answer them. Return only:

1. Missed angles: signposts questions A did not ask that would change several picks across the charts, each with two or three options and what it steers.
2. Any draft question that is not a real signpost (evidence or a lock already settles it), with the reason.
3. Systemic problems you see across the 34 seeds that the draft misses, one line each with seed numbers.

Keep it under 60 lines. Plain words.

## A's draft signposts

1. When cutting cost and catching defects early pull apart, which wins? (a) remove or simplify a layer first, accepting a narrower check set; (b) add early checks first. Steers every chart's choice between a new gate and removing a layer.
2. A gate that passes on nothing or fails on valid work: (a) delete it when the layer it guards goes away or its check has no one right answer, repair only gates guarding a live layer; (b) repair every reported gate. Steers the gate-integrity seeds.
3. Chart order: (a) largest cost lever first: page data by script (#826 family), then browser review cost, then one home per decision or fact, then templates and thin states, then gate integrity, then mini-blueprint, then hook overhead, then the analytics port; (b) small independent fixes first.
4. Mini-blueprint gaps (#810, #816, #820, #829): (a) one execution path: mini-blueprint phases run through the same blueprint machinery so special cases disappear; (b) patch each gap in the mini-blueprint path.
5. Leaves that change a model-facing input need a paid re-record before handoff: (a) prefer designs that delete a model stage over ones that change it, and cut any needed re-record into its own leaf so the rest hands off without waiting; (b) bundle each re-record with its change.
6. Hard limits: (a) no new agent stage, no new blocking gate unless a seed decision requires it and then it replaces an existing one, no change to the Buffalo site itself; (b) the same without the gate limit.
7. Fixes the Buffalo walk already made locally (#805, #806, #809, #810, #811, "canonical after the operator verifies the walk's results"): (a) port the walk's diff as the reference implementation, with the operator's verification as a pending need that holds only that leaf's handoff; (b) re-derive each fix independently.

The Buffalo repo with the walk's uncommitted diff is at "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators".

## Return

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/signposts-<your slot letter>.md (B writes signposts-B.md, C writes signposts-C.md). Then run:

hc send t1xr "done <your slot letter>: <return path>"
