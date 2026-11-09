# Final-shape check brief: relevance-point (slot B), round 2 (correction after your round 1 check)

Proposed final shape: the `## Taken` section plus the "Correction 2026-11-08" paragraph at the end of /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/forks/relevance-point.md

Changes, marked:
- [changed] verdict binds image hash, full markdown hash, sitemap row hash and rule version (your F2).
- [changed] verify requires the judged image bytes byte-identical in current `07-build/dist/assets/` (your F1; build copies the source unchanged, `.claude/skills/dev-render-satellite/scripts/site-dist.ts` copyHashedAsset).
- [stated limit] page-text drift between source and dist without rebuild stays with build freshness.

Task: one focused check of the correction only. Concrete defect or "No defect."

Reading rule: read process text by named section for the step you are answering, batch independent reads with bounded output, read content you already hold at most once per session; unread, changed or compaction-lost content stays readable; reads name sections, never line ranges. Repository source under study may be read in full.

Write to: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/slots/relevance-point-final-check-2-B.md

When the file is written, run: hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/slots/relevance-point-final-check-2-B.md"
