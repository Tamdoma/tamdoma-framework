# Final leaf review brief, slot C (page-data-by-script, 2026-11-24)

The post-N3 corrections are recorded in /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/forks/derivation-inputs.md under `### Post-N3 recheck correction` and applied to the six drafts in /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves/ (brief.md, design.md `## Leaf architecture`, readiness.yaml, state.draft.yaml). One correction changed after your focused check: K7 now runs the derivation as the last step of `data-extraction-prep` (after `prep/compute-content-batch-assignments`), not after `team-data-integration` or after `site-media-publish`. The correction's K7 bullet gives the reason.

Review as the implementer, on main 915c373d08 and Buffalo 6159d9942 (read only):
- K7: does the derivation at the end of `data-extraction-prep` have every input it reads there (site-media-map, assignment manifest, meta lookup, writer pages, compositions), and do `data-extraction-finalize` steps work on its output as they do on extraction output today;
- the six briefs: each correction sits in exactly one leaf, each done-criterion is provable in its ownership, and each leaf passes verify on main plus the leaves before it.

Return disagreements only, each with evidence (path and what it shows), the consequence if built as written and the smallest fix. Write "none" if you have none. Do not edit drafts or forks.

Reading rule: read process text by named section for the step you answer. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Sections not yet read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves-final-review-C.md

Report step: after writing the return file, run
hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves-final-review-C.md"
