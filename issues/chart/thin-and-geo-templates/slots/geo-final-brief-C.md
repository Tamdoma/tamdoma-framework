# Final-shape check, geo-reads-leave-ia-plan, slot C

One focused check of Correction 5 (A's batch after the leaf review: the stamp route replaces the re-record) and the rewritten draft. Framework main bc8ea67550.

## Read

- Correction 5: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/forks/geo-stem.md
- Rewritten draft: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b90d1075-1be8-4bca-a74c-e380c6b4b437/scratchpad/geo-reads-leave-ia-plan/geo-reads-leave-ia-plan/{brief.md,design.md,readiness.yaml}
- Both leaf reviews: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/slots/geo-review-B.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/slots/geo-review-C.md

Reading rule: read process text by named section; locate the section before reading it; batch independent reads in one call with output bounded to those sections; read content you already hold at most once this session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Never read by line range.

## Task

For each Correction 5 bullet and each review item (B G1 to G5, C F1 to F3): resolved, or not resolved with evidence (path, function, observed output) and the smallest fix. Name any new defect the rewrite introduced, especially any replay or byte-equal check that the restamp or re-cut breaks without an owned fix. Disagreements only. If everything is resolved, write one line saying so.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/slots/geo-final-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/slots/geo-final-C.md"
