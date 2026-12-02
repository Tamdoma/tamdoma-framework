# Brief: small-truths final-shape check (round: A's picks, 2026-12-02)

You are a consultant on chart small-truths in /home/ivan/Work/infra/tamdoma/framework. Read the proposed final shape: /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-truths/slots/small-truths-final.md

## Task

One focused check of the lines marked [CORRECTION] and of the split. For each, say "holds" or give the concrete defect: a fact in the live code that makes the line wrong or unbuildable, with path and function and date. A preference is not a defect. Keep it short.

Free probes are welcome in a scratch folder outside the repo, in the background, with no visible window. No paid launches.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-truths/slots/small-truths-final-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <absolute return path>"
