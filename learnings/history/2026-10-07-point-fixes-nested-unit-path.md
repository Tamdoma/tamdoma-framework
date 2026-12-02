# Nested unit path binding

Date: 2026-10-07
Case: point-fixes initial slot B review, head 097fff3c01f3801eb3d372a35050f859f6aab9d3.
Evidence: compute-batch-assignments.md attaches fidelity_source.path to page unit rows. The real sync CLI marked a present src/pages/index.astro pending when the nested path followed the direct path. The existing 13 batch-lane fixture tests passed. Full source trace and reproduction are in issues/open/workflow-point-repairs/point-fixes/review-B.md F1.
Learning: line-based YAML item binding must distinguish direct fields from nested mappings. Check producer contracts for existing nested fields before treating them as hypothetical.

Applied 2026-12-01 by commit a6cd606b56, .claude/skills/_shared/scripts/batch-lane.ts:983-1033: sync binds unit_id and status by parsed YAML node path
