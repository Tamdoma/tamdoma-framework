# Final check 2 C: office-coordinates (#716) (2026-11-19)

1. **`[c2]` Item 1 omits a committed local seo-planning recording whose prompt and input both change (verified 2026-11-19):**
   - `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/` (`meta.json`, `transcript-child.jsonl`, `output/schema-recommendations.md`) is a committed `test-audit-technical-seo` recording run over Buffalo's `business/facts/gbp-profiles.yaml` (`$3.03` in `meta.json`).
   - This leaf changes BOTH its prompt (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`) AND its input (`.claude/hooks/tests/fixtures/ia-spine/buffalo/business/facts/gbp-profiles.yaml`).
   - `[c2]` Item 1 lists `ia/buffalo`, `ia/titles`, wireframe/section-traceability checks, and `schema-spine producer-local`, omitting `ia-spine/seo-planning/buffalo`. Leaving it out of the re-record list and leaf grant will either leave a stale recording under `standing-design.md:16` or stop the implementer on an ungranted paid launch. Add `ia-spine/seo-planning/buffalo` to the leaf's re-record list and grant bound.
