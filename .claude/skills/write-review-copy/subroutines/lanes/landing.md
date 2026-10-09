# Subroutine: lanes/landing

## Purpose

Map write-draft-landing-copy output into the review: where the copy is, whose voice it is, which records back it and what structure stays.

## Input

- Target: `outputs.deliverable_dir`, the project copy dir `deliverables/writing/landing-page-copy/<project>/`. The reviewed file is `landing-page.md`.
- Rule: `writer_brief_path` is `.claude/skills/write-draft-landing-copy/SKILL.md`, section `## Writer brief`.
- Voice: `/.spec/shared/business/brand/approved-copy.md`, read whole. Its exact-wording lines are approved text.
- Facts: the business records under `/.spec/shared/business/` and the writer handoff's inputs.

## Process

1. Review the page per SKILL.md Step 4. A line that quotes an exact-wording line of `approved-copy.md` is approved text.
2. Keep every `##` section heading, in order.
3. Never edit the page title: the `**Page Title:**` line, or the first line under `### Page Title`.

## Exit

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts check landing <outputs.deliverable_dir> <log_path stem>.before.json
```
