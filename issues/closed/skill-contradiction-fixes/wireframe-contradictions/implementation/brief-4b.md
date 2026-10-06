# Brief 4b (unit U4b): fix rows R4, R5 in kit/process-wireframing.md

## 1. Goal

Apply the adjudicated winning sides for rows R4 and R5 — one commit per row, ordered R4 then R5 as separate commits, both inside the Step 8 block of `kit/process-wireframing.md`. Source of truth: `second-agent-result.md`.

## 2. Numbered acceptance criteria

1. The `### Format` block for `_wireframe-notes.md` contains an `## Omission Waivers` section so all five Required Content items appear in the format.
2. Required Content items 2 and 4 read **Pattern Decisions** and **Custom Patterns**, matching the writer contract in `subroutines/finalize/wireframe-merge.md:66-70`.
3. The Format block headers are `## Research Evidence`, `## Pattern Decisions`, `## Deviations from Research`, `## Custom Patterns`, `## Omission Waivers`.
4. Two commits exist: `fix(wireframe-row-R4):` then `k4-policy(wireframe-row-R5):` (judge-decided row), each touching only Step 8 lines its row names.
5. No other file changes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/wireframe-contradictions/second-agent-result.md` (winning edits)
- `.claude/skills/arch-create-wireframe/kit/process-wireframing.md` (Step 8 block, ~lines 198-240)
- `.claude/skills/arch-create-wireframe/subroutines/finalize/wireframe-merge.md` (lines 60-88) — read-only; the operative writer contract
- `.claude/skills/arch-create-wireframe/kit/contracts.md` (Omission Waiver Contract section) — read-only

## 4. Change list and needed interfaces

Owned path: `.claude/skills/arch-create-wireframe/kit/process-wireframing.md`. Prerequisite: U3 (landed).

- R4: add `## Omission Waivers` to the `### Format` fenced block (after `## Cross-Template Consistency`), with waiver lines of the form `- [template_type] > [section_id]: [reason]`, matching the contract's waiver shape (`template`, `section_id`, `reason`).
- R5 (k4-policy): rewrite Required Content items 2 and 4: `**Section Selection Decisions** — Why certain sections were included/excluded` → `**Pattern Decisions** — Which patterns from the library were used and why`; `**Cross-Template Consistency** — How section naming was kept consistent` → `**Custom Patterns** — Sections created without a library match`. Rename Format headers `## Section Selection Decisions` → `## Pattern Decisions` and `## Cross-Template Consistency` → `## Custom Patterns`, updating the example lines under each to fit the new headers (pattern lines for Pattern Decisions; custom-pattern lines for Custom Patterns).

## 5. Do-not, reasons and exceptions

- Do not touch files other than `kit/process-wireframing.md`. Sibling workers own SKILL.md, section-referencing.md, quickref.md, compute-template-batches.md, ia-deliverable.md. Exception: none.
- Do not drop Required Content items or shrink the Format block. Exception: none.
- Do not renumber Step 8 or edit steps outside this block. Exception: none.
- Do not read `.env`/`.env.*`. Exception: none.
- Disk text differing from the quotes → mismatch return, not adaptation. Exception: revised brief.

## 6. Ordered steps

1. Add the `## Omission Waivers` section to the Format block; commit `fix(wireframe-row-R4): format block carries required Omission Waivers section`.
2. Apply the R5 renames/rewrites; commit `k4-policy(wireframe-row-R5): align Step 8 notes contract with wireframe-merge writer`.
3. Verify the Format block lists exactly the five renamed sections; run section-7 command.

Advisory size: 1 file, 2 commits, under 15 turns.

## 7. Commands

```text
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Run once after your commits; `bun install` first if modules are missing.

## 8. Done-when, evidence and report

Two commits, verification greps pasted, command exit 0, commit IDs returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
