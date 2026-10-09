# Subroutine: lanes/pitch

## Purpose

Map write-draft-pitch-copy output into the review: where the copy is, whose voice it is, which records back it and what structure stays.

## Input

- Target: `output_path` from the previous phase handoff, the `pitch-copy.json` file.
- Rule: `writer_brief_path` is `.claude/skills/write-draft-pitch-copy/SKILL.md`, section `## Process`.
- Voice: `<business_data_path>/brand/approved-copy.md`, then `<business_data_path>/brand/voice.md`, each whole. `business_data_path` is the agency folder. Exact-wording lines of `approved-copy.md` are approved text.
- Facts: the agency records under `business_data_path` and the entries of `source_manifest_path` from the previous phase handoff. Agency facts stay agency facts and prospect facts stay prospect facts. Never move a fact from one owner to the other.

## Process

1. Review each section per SKILL.md Step 4. Narration must still read well aloud.
2. Edit only `sections[].headline`, `sections[].body` and `sections[].narration`. Each stays a non-empty string.
3. Every other field stays as it is: section ids and order, `clip_kind`, `markdownFields`, `proper_noun_allowlist` and the top-level keys.

## Exit

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts check pitch <output_path> <log_path stem>.before.json
```
