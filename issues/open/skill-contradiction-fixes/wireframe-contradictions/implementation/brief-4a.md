# Brief 4a (unit U4a): fix rows R1, R2, R12 in SKILL.md + section-referencing.md

## 1. Goal

Apply the adjudicated winning side for rows R1, R2, R12 — one commit per row, every occurrence updated. Plan decisions D2, D3. Source of truth: `second-agent-result.md` (leaf folder).

## 2. Numbered acceptance criteria

1. `kit/process-wireframing.md:9`'s claim "This file covers Steps 2-9 of the skill execution; Step 0 (Load Handoff), Step 1 (Input Validation), and Step 10 (Write Execution Log) remain in SKILL.md" is true of SKILL.md.
2. `patterns/section-referencing`'s "Invoke during Step 5" agrees with kit/process-wireframing.md Step 5 = "Reference Section Pattern Libraries".
3. "Supported partitions" lists exactly the partitions that exist on disk (`subroutines/` dirs) — `targeted` in, `batch` out.
4. `grep -n "Invoke during Step 6" .claude/skills/arch-create-wireframe/` returns nothing.
5. Three commits exist: `fix(wireframe-row-R1):`, `fix(wireframe-row-R2):`, `fix(wireframe-row-R12):`, each touching only the lines its row names.
6. No frontmatter `description:` value changes; no file outside the two named files changes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/wireframe-contradictions/second-agent-result.md` (winning edits)
- `.claude/skills/arch-create-wireframe/SKILL.md` (~lines 178, 197, 258-285)
- `.claude/skills/arch-create-wireframe/subroutines/patterns/section-referencing.md` (line 9)
- `.claude/skills/arch-create-wireframe/kit/process-wireframing.md` (lines 9, 118, 131) — read-only context

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/arch-create-wireframe/SKILL.md`, `.claude/skills/arch-create-wireframe/subroutines/patterns/section-referencing.md`. Prerequisite: U3's adjudication (landed — `second-agent-result.md`).

- R1 (SKILL.md): rename `#### Step 2: Detect Scope and Load Libraries` → `#### Detect Scope and Load Libraries`; rename `#### Step 3: Execute Wireframing Process` → `#### Execute Wireframing Process`; rename `#### Final Step: Write Execution Log` → `#### Step 10: Write Execution Log`. Rationale: the kit file owns Steps 2-9; SKILL.md's colliding numbers must go, and the log step must be named Step 10.
- R2 (both files): "Invoke during Step 6 of arch-create-wireframe." → "Invoke during Step 5 of arch-create-wireframe." at SKILL.md's subroutine table row for `patterns/section-referencing` and at `subroutines/patterns/section-referencing.md:9`.
- R12 (SKILL.md): `Supported partitions: \`extraction\`, \`research\`, \`definition\`, \`patterns\`, \`prep\`, \`batch\`, \`finalize\`` → same list with `targeted` replacing `batch` (order: `extraction`, `research`, `definition`, `patterns`, `prep`, `targeted`, `finalize`).

## 5. Do-not, reasons and exceptions

- Do not touch any other file. Reason: sibling workers own kit/process-wireframing.md, kit/quickref.md, compute-template-batches.md, ia-deliverable.md. Exception: none.
- Do not change SKILL.md frontmatter `description:`. Reason: byte-stable per locked scope. Exception: none.
- Do not fix rows outside your list (e.g., do not touch `parallel_notes` or step references on other lines). Reason: one commit per row. Exception: none.
- Do not read `.env`/`.env.*`. Exception: none.
- If the text on disk differs from the quoted text, return a mismatch with the actual lines. Exception: a revised brief.

## 6. Ordered steps

1. Apply R1 edits to SKILL.md; commit `fix(wireframe-row-R1): renumber SKILL.md steps to kit numbering plane`.
2. Apply R2 edits (SKILL.md + section-referencing.md); commit `fix(wireframe-row-R2): section-referencing invoked during Step 5`.
3. Apply R12 edit to SKILL.md; commit `fix(wireframe-row-R12): supported partitions list names targeted not batch`.
4. Verify acceptance greps; run section-7 command.

Advisory size: 2 files, 3 commits, under 20 turns.

## 7. Commands

```text
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Run once after your commits. If `bun` reports missing modules, run `bun install` first.

## 8. Done-when, evidence and report

Three commits in your worktree, greps clean, command exit 0 pasted, commit IDs returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
