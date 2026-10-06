# Brief 9 — fix unit F2: SKILL.md + non-unit subroutines + libraries

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Apply the accepted fixes for your assigned rows (plan D6; leaf `write-content-contradictions`). One commit per row covering every in-skill occurrence of the losing side.

## 2. Numbered acceptance criteria

1. Your rows (details in `<LEAF>/implementation/decisions.md`, cites in `scan.md`):
   - R5 (k4-policy:) — Process section is the step authority; stale `Invoke during Step N` annotations corrected to Process order; files: `SKILL.md`, `subroutines/conversion/cta-vectorization.md`, `subroutines/research/competitor-analysis.md`, `subroutines/research/entity-extraction.md`, `subroutines/seo/blueprint-application.md`, `subroutines/structure/paragraph-validation.md` (includes the literal "Step Na" at paragraph-validation.md:9)
   - R6 — output dir `commerce-functional/` (not `functional-pages/`); file: `SKILL.md` tree
   - R7 — output dir `buying-guides/` (not `guide-pages/`); file: `SKILL.md` tree
   - R12 (k4-policy:) — principle 8 name "Citation Nugget"; files: `SKILL.md`, `libraries/seo-conversion-blueprint.md`
   - R17 — citation nugget: exactly one per page, unconditional; file: `libraries/seo-conversion-blueprint.md`
   - R33 — page-section-intelligence runs at Step 0.7 (before input validation and extract); file: `SKILL.md` (route/step ordering wording)
   - R34 — no press-release units exist; "press-release units also load INDEX.md" claim is stale; file: `SKILL.md` Step 2 line (keep the library entry itself per D8)
   - R40 — humanizer rules referenced by contract `rule_id` names, not numbers; file: `libraries/humanizer-seo-reconciliation.md`
2. Commit shape (D6): one commit per row; message `<k4-policy: >R<n>: <short name>`. Commit with `git commit --only -- <paths>`.
3. After each row's edit, `grep -rn` the skill for the losing side's wording; every in-skill occurrence in YOUR files must be in the commit or recorded sanctioned. Rows shared with other units (F1/F3/F4 fix their own files) are recorded in notes. Post-fix, across all units, only the chosen side remains.
4. `<LEAF>/implementation/row-lines.md` gets one appended block per row: `R<n> | commit <sha> | files: <paths> | occurrences: <count> | notes`.
5. NEVER touch: `kit/**` (F1), `subroutines/prep/**` (F1), `subroutines/units/**` (F3), `description:` frontmatter value, anything outside `.claude/skills/write-content/`. SKILL.md frontmatter keys (`unit_execution`, `routes`, `parallel_max`, catalog) stay byte-identical except where a row names a change — `parallel-execution-mandate.test.ts` and `inject-context.test.ts` read them live.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/implementation/decisions.md`, `scan.md`, `pins.md`
- `<LEAF>/design.md` D6-D8, `<LEAF>/plan.md`
- Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions-u2` — run `bun install` there first.

## 4. Change list and needed interfaces

Edits: only files listed per row above, inside the u2 worktree. Report appends: `<LEAF>/implementation/row-lines.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Disjoint from F1/F3. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch other units' files or anything outside the skill. Exception: none; a row needing an outside edit is a mismatch returned to A.
- Do not change tests, fixtures, or byte-stable client text outside the row's named replacement. Exception: none (mismatch to A).
- Do not edit `description:` or SKILL.md frontmatter values beyond a row's explicit instruction. Exception: none.
- Do not reword beyond the losing→chosen replacement. Exception: minimal grammatical carry, recorded in notes.
- Restated: only your files, only the named replacement, one commit per row, mismatches come back to A.

## 6. Ordered steps

1. `bun install`. Read decisions/scan rows R5,R6,R7,R12,R17,R33,R34,R40.
2. Per row in order: re-read both sides; apply chosen side at every in-skill occurrence you own; `git commit --only`.
3. Append row-lines.md per commit.
4. End: `git log --oneline` shows 8 commits; `git status` clean.

## 7. Commands

`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`; changed-tests command: `bun run hooks:parity && bun run contracts:verify` after your last commit (you edit SKILL.md, which tests parse).

## 8. Done-when, evidence and report

All 8 rows committed, losing-side greps empty in your files, row-lines.md complete, checks green. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
