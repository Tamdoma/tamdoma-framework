# Subroutine: lanes/website

## Purpose

Map write-content pages into the review: where the copy is, whose voice it is, which records back it and what structure stays.

## Input

- Target: `outputs.deliverable_dir`, the pages dir named by the writer handoff.
- Rule: `writer_brief_path` is `.claude/skills/write-content/libraries/writer-brief.md`, read whole. Its approved-text section defines both approved-marker forms.
- Voice: `manifest.yaml` beside the pages. For each unit, read its `source_paths` in order, each file whole.
- Facts: the business-folder records under `business_data_path`, plus `voc_research_path` when the file exists, plus each unit's `inputs.area_facts[]` and `inputs.purchase_facts`, read from the unit spec at its manifest row's `spec_path`.

## Process

1. Group pages into batches by their frontmatter `page_type`, up to 8 siblings per batch. When the handoff carries a unit selection, resolve each unit id to its page through `manifest.yaml` beside the pages dir (`units[].path`) and batch only those pages; pass `--units <selection ids>` to both the `record` and `check` invocations below.
2. Review each batch per SKILL.md Step 4.
3. Keep byte-identical:
   - the frontmatter block
   - every `<!-- section: id -->` marker, in order
   - the single `<!-- METADATA -->` delimiter and everything the brief places after it
   - every approved span, in both block and inline form, including its markers
4. Never edit the page title in frontmatter or in the meta mapping.
5. Check each local outside number, date or name on a page against that page's own `area_facts` entries. Correct a wrong one to the entry or remove it. A spec with no `area_facts` key has no area entries, so that page's local claims are backed only by business records.
6. Check every address, credential, price and service availability against business records, never an area entry. The `## Edits` source cites the business record path.
7. On a product page, compare every `inputs.purchase_facts` entry with `state: known` against the visible copy before `<!-- METADATA -->`, by meaning. A fact the copy omits is a `record`-lens edit inserting the entry's `value` wording; a passage that contradicts the entry is a `record`-lens edit corrected to the entry's `value`; a passage that states it in equivalent words passes untouched. An entry with `state: not_applicable` requires nothing. The `## Edits` source cites the unit spec's `inputs.product_record_path`.
8. A hero H1 is correct when it equals its source field under "Hero H1 canonical sources" in `.claude/skills/write-content/kit/contracts.md`. The unit spec's `seo.title` is never the H1 source.

## Exit

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts record website <outputs.deliverable_dir> <log_path stem>.before.json [--units <selection ids>]
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts check website <outputs.deliverable_dir> <log_path stem>.before.json [--units <selection ids>]
```
