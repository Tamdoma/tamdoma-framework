---
version: "1.0.0"
skill: write-review-copy
---

# write-review-copy Quick Reference

The writer brief at `writer_brief_path` is the rule. Read it, never restate it.

## Four questions per passage

1. Does it make sense?
2. Is every claim backed by a record?
3. Does it sound like the voice owner?
4. Did the writer miss what the brief asked for?

Seven Sweeps is the reader's lens, not a checklist.

## Edit rules

- Edit concrete defects in place. Taste remarks go to Handoff Notes.
- A claim no record supports is removed or narrowed to what the record supports, never left with a note.
- Approved text is never edited, only listed under `## Approved-text conflicts`.
- Titles are never edited.
- Keep the structure the lane names. `check-review-edit.ts check` compares exactly: website — frontmatter, section markers, one `<!-- METADATA -->` delimiter line, approved spans; landing — `##` headings and the page title; pitch — structure outside `headline`/`body`/`narration`, and no empty prose field; satellite — the `[[BODY_LINK_HOST]]` sentinel count, the set of body link targets, the page title's value, bodies outside the review scope compared byte-wise (`body_changed_outside_scope`); every lane — no page goes missing. Every other rule on these pages the reviewer keeps by reading. On a finding, fix your own edit. Never restore from the before record.

## Log format

- `## Edits`: page | lens | before | after | source (path:line or brief heading) | reason
- `## Approved-text conflicts`: page | approved passage | conflicting record | reason
- `## Handoff Notes`: `- Completed` / `- Decisions` / `- Open`
- Reply ends with one `APPROVED_TEXT_CONFLICT <page>` line per conflict.
