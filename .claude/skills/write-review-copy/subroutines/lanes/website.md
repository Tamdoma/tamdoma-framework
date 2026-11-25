# Subroutine: lanes/website

## Purpose

Map write-content pages into the review: where the copy is, whose voice it is, which records back it and what structure stays.

## Input

- Target: `outputs.deliverable_dir`, the pages dir named by the writer handoff.
- Rule: `writer_brief_path` is `.claude/skills/write-content/libraries/writer-brief.md`, read whole. Its approved-text section defines both approved-marker forms.
- Voice: `manifest.yaml` beside the pages. For each unit, read its `source_paths` in order, each file whole.
- Facts: the business-folder records under `business_data_path`, plus `voc_research_path` when the file exists, plus each unit's `inputs.area_facts[]`, `inputs.purchase_facts`, `inputs.primary_location`, `inputs.sibling_place` and `inputs.reviews`, read from the unit spec at its manifest row's `spec_path`. A record is what writer-brief § 5's record definition names, not every business-folder file.
- Brief: from the same unit spec, each `sections.<id>.brief.required_topics` and the page's `inputs.page_brief.prohibited_topics` and `inputs.page_brief.prohibited_sections`.

## Process

1. Group pages into batches by their frontmatter `page_type`, up to 8 siblings per batch. When the `unit_ids` input is set, resolve each id to its page through `manifest.yaml` beside the pages dir (`units[].path`) and batch only those pages; pass `--units <unit_ids>` to SKILL.md Step 3's `record` command and the Exit `check` command below. Record once before editing, at Step 3.
2. The review reads no other page to look for repeats. Without `unit_ids`, a repeat across pages is not this review's defect: content-writing-verify decides it. When `unit_ids` is set, run `bun .claude/skills/test-verify/scripts/find-repeated-passages.ts <manifest.yaml beside the pages dir> --units <unit_ids>`. It prints `{"candidates":[...]}`, each with a `passage`, the `keep` page and the selected `change` pages that repeat it. Decide each candidate yourself. For a defect, cut the passage from the selected page or fold its fact into a sentence only that page carries, never reword it, and leave the `keep` page as it is.
3. Review each page whole per SKILL.md Step 4. Send that page's fixes as Edit tool calls in one message, one Edit call per fix. Never change a page through Bash, a script or Write. Leave a page with no defect untouched.
4. On this lane this rule takes precedence over SKILL.md Step 4's repeat rule. Repeats within one page stay defects under SKILL.md Step 4; repeats across pages are decided only as step 2 states. These are not repeat defects: a sentence stating that page's own `state: known` purchase fact and the hero CTA line (its wording may still change). Approved spans and a legal page's legal source text are never removed as repeats.
5. An `## Edits` row that removes a cross-page repeat names, in its reason, the page where the passage stays.
6. Keep byte-identical:
   - the frontmatter block
   - every `<!-- section: id -->` marker, in order
   - the single `<!-- METADATA -->` delimiter
   - every approved span, in both block and inline form, including its markers
   - every quote and reviewer from the unit spec's `inputs.reviews`
7. Never edit the page title in frontmatter or in the meta mapping.
8. Check each local claim against writer-brief § 5 and its record definition. The state, the kind of place and the region's seasons and weather need no `area_facts` entry, and general trade knowledge is not a claim. Check each local outside number, date or name on a page against that page's own `area_facts` entries. Correct a wrong one to the entry or remove it. A spec with no `area_facts` key has no area entries, so that page's local claims are backed only by business records. A passage stating an area row with no link to the page subject is tied to the subject honestly from the row and the records, or removed. The tie adds no claim beyond the row and the records. Its `## Edits` reason names the row: its `id`, or for a folder row, which has no `id`, its `place` and `source_path`.
9. Check every address, credential, price and service availability against business records, never an area entry. The `## Edits` source cites the business record path. `inputs.primary_location` is the record that the business does this page's work in that place, and it backs only "we do this work in <place>".
10. On a product page, compare every `inputs.purchase_facts` entry with `state: known` against the visible copy before `<!-- METADATA -->`, by meaning. A fact the copy omits is a `record`-lens edit inserting the entry's `value` wording; a passage that contradicts the entry is a `record`-lens edit corrected to the entry's `value`; a passage that states it in equivalent words passes untouched. An entry with `state: not_applicable` requires nothing. The `## Edits` source cites the unit spec's `inputs.product_record_path`.
11. A hero H1 is correct when it equals the unit spec's `inputs.seo.h1` (see "Hero H1 canonical source" in `.claude/skills/write-content/kit/contracts.md`). The unit spec's `seo.title` is never the H1 source.
12. For SKILL.md Step 4's fourth question, judge each section against its brief yourself: a required topic the section leaves uncovered is a brief miss, and a passage on a prohibited topic or a section named in `prohibited_sections` is a defect to remove. Coverage is your reading of meaning, not a text match. An area topic left uncovered because its rows could not be tied, with those rows named under Open in the page's Handoff Notes, is not a brief miss, and the review does not put those rows back. On a page whose spec has `inputs.sibling_place`, a topic covered by a short shared passage inside a sentence carrying the `parent_route` link counts as covered, and a customer quote that neither names the place nor is in `inputs.reviews` is never restored.

## Exit

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts check website <outputs.deliverable_dir> <log_path stem>.before.json [--units <unit_ids>]
```
