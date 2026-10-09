# Subroutine: lanes/website

## Purpose

Map write-content pages into the review: where the copy is, whose voice it is, which records back it and what structure stays.

## Input

- Target: `outputs.deliverable_dir`, the pages dir named by the writer handoff.
- Rule: `writer_brief_path` is `.claude/skills/write-content/libraries/writer-brief.md`, read whole. Its approved-text section defines both approved-marker forms.
- Voice: `manifest.yaml` beside the pages. For each unit, read its `source_paths` in order, each file whole.
- Facts: the business-folder records under `business_data_path`, plus `voc_research_path` when the file exists.

## Process

1. Group pages into batches by their frontmatter `page_type`, up to 8 siblings per batch.
2. Review each batch per SKILL.md Step 4.
3. Keep byte-identical:
   - the frontmatter block
   - every `<!-- section: id -->` marker, in order
   - the single `<!-- METADATA -->` delimiter and everything the brief places after it
   - every approved span, in both block and inline form, including its markers
4. Never edit the page title in frontmatter or in the meta mapping.
5. A hero H1 is correct when it equals its source field under "Hero H1 canonical sources" in `.claude/skills/write-content/kit/contracts.md`. The unit spec's `seo.title` is never the H1 source.

## Exit

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts check website <outputs.deliverable_dir> <log_path stem>.before.json
```
