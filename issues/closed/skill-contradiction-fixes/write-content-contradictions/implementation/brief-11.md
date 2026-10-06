# Brief 11 — fix unit F4: cross-boundary rows (sequential wave)

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Apply the four accepted rows whose file sets span the F1/F2/F3 partitions (plan D6; leaf `write-content-contradictions`). You run alone after their commits land; one commit per row covering every in-skill occurrence.

## 2. Numbered acceptance criteria

1. Your rows (details in `<LEAF>/implementation/decisions.md`, cites in `scan.md`):
   - R4 — batch workers never touch the manifest; orchestrator syncs; files: `kit/contracts.md`, `subroutines/prep/init-manifest.md`, `SKILL.md`
   - R8 — `core-pricing` writes `pricing-pages/` (not `core-pages/`); files: `SKILL.md`, `subroutines/units/core-pricing.md`
   - R11 (k4-policy:) — principle 2 name "Vector Space & Semantic Clustering"; files: `kit/contracts.md`, `kit/quickref.md`, `kit/templates.md`, `subroutines/seo/blueprint-application.md`, and the 11 unit files listed in decisions.md
   - R23 — `inputs.sections` provenance: wireframes are the single source; files: `kit/contracts.md`, `subroutines/prep/extract-unit-specs.md`, and the 11 unit files listed in decisions.md
2. Commit shape (D6): one commit per row; message `R<n>: <short name>` or `k4-policy: R<n>: <short name>` for R11. `git commit --only -- <paths>`.
3. After each row: `grep -rn` the whole skill for losing wording; every occurrence inside `.claude/skills/write-content/` belongs in that row's commit. Post-fix the skill states only the chosen side.
4. `<LEAF>/implementation/row-lines.md` gets one appended block per row: `R<n> | commit <sha> | files: <paths> | occurrences: <count> | notes`.
5. NEVER touch: `description:` frontmatter value, IA Page Type mapping table (`extract-unit-specs.md:602-620`), local-business trigger (`:198`), anything outside `.claude/skills/write-content/`. SKILL.md frontmatter keys stay byte-identical unless a row names them.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/implementation/decisions.md`, `scan.md`, `pins.md`
- `<LEAF>/design.md` D6-D8, `<LEAF>/plan.md`
- Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions-u4` (created fresh at post-fix HEAD by A) — run `bun install` there first.

## 4. Change list and needed interfaces

Edits: the row files above, u4 worktree. Report appends: `<LEAF>/implementation/row-lines.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Prerequisite: F1-F3 commits landed on the lane.

## 5. Do-not, reasons and exceptions

- Do not touch files a row does not name, or anything outside the skill. Exception: none; a row needing an outside edit is a mismatch returned to A.
- Do not change tests, fixtures, or byte-stable client text beyond the named replacement. Exception: none (mismatch to A).
- Do not reword beyond losing→chosen replacement. Exception: minimal grammatical carry, recorded in notes.
- Restated: only the row's named files, only the named replacement, one commit per row.

## 6. Ordered steps

1. `bun install`. Read decisions/scan rows R4, R8, R11, R23.
2. Per row in order: re-read both sides; apply chosen side at every in-skill occurrence; `git commit --only`.
3. Append row-lines.md per commit.
4. End: `git log --oneline` shows 4 commits; `git status` clean.

## 7. Commands

`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`; changed-tests command: `bun run hooks:parity && bun run contracts:verify` after your last commit (you edit SKILL.md).

## 8. Done-when, evidence and report

All 4 rows committed, losing-side greps empty skill-wide, row-lines.md complete, checks green. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
