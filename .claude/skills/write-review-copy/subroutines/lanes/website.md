# Subroutine: lanes/website

## Purpose

Map write-content pages into the review: where the copy is, whose voice it is, which records back it and what structure stays.

## Input

- Target: `outputs.deliverable_dir`, the pages dir named by the writer handoff.
- Rule: `writer_brief_path` is `.claude/skills/write-content/libraries/writer-brief.md`, read whole. Its approved-text section defines both approved-marker forms.
- Voice: `manifest.yaml` beside the pages. For each unit, read its `source_paths` in order, each file whole.
- Facts: the business-folder records under `business_data_path`, plus `voc_research_path` when the file exists, plus each unit's `inputs.area_facts[]`, `inputs.primary_location`, `inputs.sibling_place` and `inputs.reviews`, read from the unit spec at its manifest row's `spec_path`. A record is what writer-brief § 5's record definition names, not every business-folder file. The unit's `source_paths` entries — including the business records prep listed in `inputs.record_paths` — are readable records on this lane.
- Brief: from the same unit spec, each `sections.<id>.brief.required_topics` and the page's `inputs.page_brief.prohibited_topics` and `inputs.page_brief.prohibited_sections`.

## Process

1. Group pages into batches by their frontmatter `page_type`, up to 8 siblings per batch. When the `unit_ids` input is set, resolve each id to its page through `manifest.yaml` beside the pages dir (`units[].path`) and batch only those pages; pass `--units <unit_ids>` to SKILL.md Step 3's `record` command and the Exit `check` command below. Record once before editing, at Step 3.
2. The review reads no other page to look for repeats. Without `unit_ids`, a repeat across pages is not this review's defect: content-writing-verify decides it. When `unit_ids` is set, run `bun .claude/skills/test-verify/scripts/find-repeated-passages.ts <manifest.yaml beside the pages dir> --units <unit_ids>`. It prints `{"candidates":[...]}`, each with a `passage`, the `keep` page and the selected `change` pages that repeat it. Decide each candidate yourself. For a defect, cut the passage from the selected page or fold its fact into a sentence only that page carries, never reword it, and leave the `keep` page as it is.
3. Review each page whole per SKILL.md Step 4. Send that page's fixes as Edit tool calls in one message, one Edit call per fix. Never change a page through Bash, a script or Write. Leave a page with no defect untouched.
4. On this lane this rule takes precedence over SKILL.md Step 4's repeat rule. Repeats within one page stay defects under SKILL.md Step 4; repeats across pages are decided only as step 2 states. These are not repeat defects: a sentence stating that page's own `state: known` purchase fact from the product record at `inputs.product_record_path` and the hero CTA line (its wording may still change). Approved spans and a legal page's legal source text are never removed as repeats.
5. An `## Edits` row that removes a cross-page repeat names, in its reason, the page where the passage stays.
6. Keep byte-identical:
   - the frontmatter block
   - every `<!-- section: id -->` marker, in order
   - the single `<!-- METADATA -->` delimiter
   - every approved span, in both block and inline form, including its markers
   - every quote and reviewer from the unit spec's `inputs.reviews`
7. Never edit the page title in frontmatter or in the meta mapping.
8. Check each local claim against writer-brief § 5. Narrow a claim to what its records support or remove it. A passage stating an area row with no link to the page subject is tied to the subject honestly from the row and the records, or removed. The tie adds no claim beyond the row and the records. Its `## Edits` reason names the row: its `id`, or for a folder row, which has no `id`, its `place` and `source_path`.
9. Check every address, credential, price and service availability against the business records or the script-carried spec fields (`inputs.area_facts`, `inputs.reviews`) that writer-brief § 5 allows. Cite the business record path or the unit spec path and field in `## Edits`.
10. On a product page, read the product record at the unit spec's `inputs.product_record_path` and compare every purchase-facts entry with `state: known` against the visible copy before `<!-- METADATA -->`, by meaning. A fact the copy omits is a `record`-lens edit inserting the entry's `value` wording; a passage that contradicts the entry is a `record`-lens edit corrected to the entry's `value`; a passage that states it in equivalent words passes untouched. An entry with `state: not_applicable` requires nothing. The `## Edits` source cites `inputs.product_record_path`.
11. For SKILL.md Step 4's fourth question, judge each section's coverage by meaning under writer-brief §§ 4–5. A topic that needs a missing fact is covered when the section gives its general part and names the gap under Open in the page's Handoff Notes. Leave out area rows named under Open because they could not be tied to the page topic. Remove passages on prohibited topics and sections named in `prohibited_sections`. On a page whose spec has `inputs.sibling_place`, a topic covered by a short shared passage inside a sentence carrying the `parent_route` link counts as covered. Restore a customer quote on that page only if it names the place or is in `inputs.reviews`.

## Exit

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts check website <outputs.deliverable_dir> <log_path stem>.before.json [--units <unit_ids>]
```
