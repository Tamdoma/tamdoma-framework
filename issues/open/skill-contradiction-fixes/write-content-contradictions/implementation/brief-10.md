# Brief 10 — fix unit F3: units/** subroutines

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Apply the accepted fixes for your assigned rows in `subroutines/units/**` (plan D6; leaf `write-content-contradictions`). One commit per row covering every in-skill occurrence of the losing side.

## 2. Numbered acceptance criteria

1. Your rows (details in `<LEAF>/implementation/decisions.md`, cites + losing-side occurrence lists in `scan.md`):
   - R41 (k4-policy:) — resource-page relaxes required list to emitted interface `resource_topic`; file: `subroutines/units/resource-page.md`
   - R42 (k4-policy:) — core-contact relaxes required list; file: `subroutines/units/core-contact.md`
   - R43 (k4-policy:) — core-about relaxes required list; file: `subroutines/units/core-about.md`
   - R44 (k4-policy:) — core-homepage relaxes required list; file: `subroutines/units/core-homepage.md`
   - R45 — brand re-anchoring every 3 sentences (unconditional); files: `industry-page.md`, `solution-page.md`, `case-study-page.md`
   - R47 (k4-policy:) — prose "all required unless noted" stands; extend Step-1 checks with the omitted fields listed in scan.md R47; files: `service-page.md`, `case-study-page.md`, `core-pricing.md`, `industry-page.md`, `solution-page.md`
   - R49 — evidence table carries all 12 principles in every page; files: `legal-page.md`, `commerce-functional.md`
   - R52 (k4-policy:) — generic "Missing [field]" reason (not hardcoded `inputs.seo.title`); file: `subroutines/units/service-page.md`
2. Commit shape (D6): one commit per row; message `<k4-policy: >R<n>: <short name>`. `git commit --only -- <paths>`.
3. After each row, `grep -rn` your owned files for the losing wording; every in-skill occurrence must be committed or recorded sanctioned. Other units own kit/, SKILL.md, prep/, libraries/.
4. `<LEAF>/implementation/row-lines.md` gets one appended block per row: `R<n> | commit <sha> | files: <paths> | occurrences: <count> | notes`.
5. NEVER touch: files outside `subroutines/units/`, `description:` frontmatter, anything outside `.claude/skills/write-content/`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/implementation/decisions.md`, `scan.md` (R47 lists the omitted fields per file), `pins.md` (byte-stable text — evidence-table skeletons in unit files count as deliverable text; diffs must be only the named replacement)
- `<LEAF>/design.md` D6-D8, `<LEAF>/plan.md`
- Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions-u3` — run `bun install` there first.

## 4. Change list and needed interfaces

Edits: only `subroutines/units/**` files, u3 worktree. Report appends: `<LEAF>/implementation/row-lines.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Disjoint from F1/F2. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch files outside `subroutines/units/` or outside the skill. Exception: none; a row needing that is a mismatch returned to A.
- Do not change tests, fixtures, or byte-stable client text beyond the named replacement. Exception: none (mismatch to A).
- Do not reword beyond losing→chosen replacement. Exception: minimal grammatical carry, recorded in notes.
- Do not remove unused-looking text (D8: keep, record for K11). Exception: none.
- Restated: only units/** files, only the named replacement, one commit per row, mismatches come back to A.

## 6. Ordered steps

1. `bun install`. Read decisions/scan rows R41,R42,R43,R44,R45,R47,R49,R52.
2. Per row in order: re-read both sides; apply chosen side at every owned occurrence; `git commit --only`.
3. Append row-lines.md per commit.
4. End: `git log --oneline` shows 8 commits; `git status` clean.

## 7. Commands

`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`; changed-tests command: `bun run hooks:parity && bun run contracts:verify` after your last commit.

## 8. Done-when, evidence and report

All 8 rows committed, losing-side greps empty in your files, row-lines.md complete, checks green. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
