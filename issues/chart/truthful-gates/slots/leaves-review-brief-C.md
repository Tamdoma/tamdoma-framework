# Leaf review brief, truthful-gates, slot C

Read the eight leaf drafts under /home/ivan/Work/infra/tamdoma/framework/issues/chart/truthful-gates/slots/leaves/ (brief.md, design.md, readiness.yaml, state.draft.yaml each). Review them as an implementer who must not guess: for each leaf, report only concrete defects with evidence (path and symbol, or a measurement) and the consequence if built as written. Check especially: a done-criterion a test cannot show, a caller or consumer missed, a contradiction between leaves or with a binding decision, an actual dependency not recorded in blocked-by, and work in one leaf that another leaf's change breaks. Do not reopen taken forks without a finding at that bar. Under 80 lines.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/truthful-gates/slots/leaves-review-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/truthful-gates/slots/leaves-review-C.md"
