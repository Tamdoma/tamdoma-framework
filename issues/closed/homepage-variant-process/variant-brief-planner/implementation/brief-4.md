# Brief 4: kit docs + variant-assembler

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-brief-planner`. Run all commands from there.

## 1. Goal

Retarget kit contracts, quickref, and the variant assembler to brief-driven variants (plan D1, D2; brief C1 kit/assembler part, C17 assembler one_of, C19).

## 2. Numbered acceptance criteria

1. `kit/contracts.md` owned ranges rewritten: notes schema compares briefs (Variant | Brief | Section order | Type | Colour | Imagery | Motion | Rationale columns); distribution trio deleted; reference binding reskin-only; variant metadata uses `brief_path`, `section_ids`, `requirement_ids`; mockup notes list Research Findings (Finding | Source | How Applied). No grep term in the file.
2. `kit/quickref.md` rewritten: bindings without `design-dna.md`; inputs without `variant_styles` (add `client_direction`, `reskin`); fixed-trio distribution block replaced by 3-briefs-inside-industry-frame; load rules without DNA. No grep term in the file.
3. `finalize/variant-assembler.md`: frontmatter one_of is `at_most_one`; Steps 1/4/5/7 read the new `_variant-assignments.yaml` (briefs, section order, research + sources); Step 7 Decisions line cites briefs/frame, not DNA. No grep term in the file.
4. Assembler Steps 2, 3, 6 and `contracts.md` ranges 49-57, 69-89 byte-identical (prove with `git diff` showing no hunks there).

## 3. Read-first list

- `.claude/skills/design-create-mockup/kit/contracts.md`, `kit/quickref.md`, `subroutines/finalize/variant-assembler.md`
- The rewritten `subroutines/prep/variant-planner.md` in this worktree for the new assignments literal (read, do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- contracts.md ranges 5-19, 21-29, 59-67, 91-96, 151-158 only. Replacement notes schema columns: Variant | Brief | Section order | Type | Colour | Imagery | Motion | Rationale. Research section: Finding | Source | How Applied. Reference: binds only when `reskin: true`; else inspiration or absent. Never write: `design-dna`, `industry-trends`, `variant_dna`, `variant_style`, `Fit Category`, `unconventional`, `Trends Applied`.
- quickref.md: bindings drop design-dna line; inputs table drops `variant_styles`, adds `client_direction` Yes and `reskin` No; distribution trio block replaced; Key Rules + load section rewritten without DNA.
- assembler frontmatter one_of mode→`at_most_one`; Step 1 extracts `meta`, `client_direction`, `hard_requirements`, `industry_frame`, `research`, per-variant brief refs; Step 4 comparison table per new schema; Step 5 research findings from assignments; Step 7 Decisions cite briefs + frame.

## 5. Do-not, reasons and exceptions

- Do not touch assembler Steps 2, 3, 6 or contracts.md 49-57, 69-89: sibling-owned (isolated-variant-workers, rendered-variant-review). Exception: none.
- Do not emit any grep term in these 3 files: criterion 1 is file-level here. Exception: none.
- Do not change fixed literals from the planner: copy them exactly. Exception: a revised brief from B.
- Do not widen scope on mismatch: return a mismatch with evidence to B. Exception: a revised brief from B.
- Reasons restated: sibling scope, file-level criterion, sibling parity; exceptions restated: none, except B's revised brief.

## 6. Ordered steps

1. Rewrite contracts.md owned ranges. (File: contracts.md; criterion 1.)
2. Rewrite quickref.md. (File: quickref.md; criterion 2.)
3. Edit assembler frontmatter + Steps 1/4/5/7. (File: assembler; criterion 3.)
4. D1 grep over all 3 files returns nothing; `git diff` proves criterion 4; run section 7 command; paste all. (Criteria 1-4.)

Advisory size: about 3 files, under 10 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted grep/diff/section-7 evidence. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
