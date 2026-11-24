# Final-shape check brief: satellite-state-truth / build-input-truth (slots B and C)

You are a consultant to chart door A (t1xr). Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/slots/build-input-truth-final-shape.md` (A's pick after merge and rebuttals; corrections marked [corr]). Run one focused check of the marked corrections against the code at HEAD: does each correction hold as written, and does any break a consumer, test case or recording the shape does not name? Return only defects with evidence (path, function) and the consequence, or "no defect". At most 500 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Do not edit any file except your return file. No paid launches, live outside calls or full verify.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/slots/build-input-truth-final-check-<B or C>.md`, then run `hc send t1xr "done <B or C>: <return path>"`.
