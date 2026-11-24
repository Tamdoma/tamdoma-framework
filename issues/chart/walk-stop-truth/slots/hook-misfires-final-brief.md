# Final-shape check brief: walk-stop-truth / hook-misfires (slots B and C)

You are a consultant to chart door A (t1xr). A has picked under full autopilot. Run one focused check of the proposed final shape.

## Permitted context

- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/slots/hook-misfires-final-shape.md` (the shape; corrections marked).
- Your own notes and rebuttal in the same folder, and `hook-misfires-merged.md`.
- The repo at HEAD to check a claim.

## Task

For each marked correction and each numbered part: does it hold at HEAD, is anything in it unbuildable or contradictory, and is a pitfall it creates left unremoved? Return only problems, each with evidence and the smallest fix. Say "no problem" for a question with none. At most 400 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Do not edit any file except your return file. No paid launches, live outside calls or full verify.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/slots/hook-misfires-final-check-<B or C>.md`, then run `hc send t1xr "done <B or C>: <return path>"`.
