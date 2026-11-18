# Final-shape check: single-source-contracts, slot B

You are slot B. Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/single-source-contracts/slots/final-shape.md. It holds A's picks for every fork under full autopilot, with corrections taken from the rebuttals marked **[from X]**. You may re-read your own map and rebuttal. Do not read other seats' files.

Task: one focused check of the proposed final shape. Report only concrete defects: a pick that contradicts the code at head `d96cde15e4`, a correction recorded wrongly, a proof that does not show what it claims, a cut that leaves no catcher, a scope gap that forces the implementer to guess, or a split that hides a real dependency. For each, name the pick (P1-P11), the defect, and evidence (path:line or command and output). A standing dissent you already argued is not a defect; do not repeat it. If you find none, say "no defects". Read-only on the repo, no paid calls.

Reading rule: read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges.

Return: write the check to /home/ivan/Work/infra/tamdoma/framework/issues/chart/single-source-contracts/slots/final-shape-check-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/single-source-contracts/slots/final-shape-check-B.md"
