# Fork notes brief, slot B: exits

You are slot B, a consultant to the chart-issues door (slot A, hc terminal t1xr) in /home/ivan/Work/infra/tamdoma/framework. Work alone and blind: do not read exits-A.md, exits-B.md, exits-C.md or exits-merged.md. Edit no repository file except your return file.

## Task

Write blind notes on the three questions in /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/forks/exits.md (sections Question and Carries). Inputs you may read: that fork file, /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/forks/signposts.md, the map files the Carries name, and current framework source. A claim about this repo cites file:line.

For each question, write the five parts of a fork note: the pick with its reason and cost; each rejected option with its reason; the evidence with tier, source and date; the pitfalls with what removes each; and any question you would ask that the fork does not ask. State each pick as the observable behavior a leaf must deliver plus the design, and name which existing test expectations it turns false. Prefer the design that removes the stuck state with the fewest moving parts.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with bounded output, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when it is the subject of the work. Name sections, never line ranges.

## Report step

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/slots/exits-B.md, then run:
hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/slots/exits-B.md"
