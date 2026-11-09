# Final-shape check brief: producer-shape round 1 (slot B)

You are slot B, consultant to the chart door (slot A, hc terminal t3k).

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when reading process text. Source code under study may be read in full.

## Task

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/producer-shape-final.md. Run one focused check of the marked corrections [C1]..[C7] and the charting proofs: does each hold against the repository code it touches and against the evidence you cited, and does anything in the shape contradict another part, a lock or the signposts? Report only defects, each with evidence (tier, source) and the smallest fix. If none, write "No defect."

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/producer-shape-final-check-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/producer-shape-final-check-B.md"
