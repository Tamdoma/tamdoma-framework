# Final-shape check 2 brief: satellite-state-truth / unit-outputs (slots B and C)

You are a consultant to chart door A (t1xr). Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/slots/unit-outputs-final-shape-2.md`. Check only the `[corr2]` sections (Q3 leaf and the cut, and the Destination) against HEAD: does each hold, and does any break a consumer, test case or recording it does not name? Return only defects with evidence (path, function) and consequence, or "no defect". At most 300 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Do not edit any file except your return file. No paid launches, live outside calls or full verify.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/slots/unit-outputs-final-check2-<B or C>.md`, then run `hc send t1xr "done <B or C>: <return path>"`.
