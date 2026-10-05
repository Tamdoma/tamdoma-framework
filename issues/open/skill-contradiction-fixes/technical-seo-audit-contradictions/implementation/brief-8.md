# Brief 8: fix commits — planning cluster

## 1. Goal

Fix the true contradiction rows assigned to you, one commit per row, inside your owned files. Plan decision D7. Your rows: **R12, R13, R41, R42, R44, R45, R46, R47, R49, R51** (10 rows).

## 2. Numbered acceptance criteria

1. Each assigned row gets its own commit whose subject names the row: `fix(test-audit-technical-seo): R<NN> <one-line fact>`.
2. The winning side is the `final: fix X` in `decisions.md` (X is the side letter from `rows.md`: A = `A:` quote side, B = `B:` side). After your commits, every occurrence of the losing proposition inside `.claude/skills/test-audit-technical-seo/` states the winning side — grep the whole skill for the losing literal, not just the cited line.
3. R12/R13 are the meta-description length rows: `decisions.md` records which range wins (library 150-160 vs planning 140-155 hard max); align every losing occurrence in your owned files to the winning range.
4. R44-R47 are the schema recommendation rows (per-page self-contained Organization entities vs cross-page `@id` refs; BreadcrumbList on FUNCTIONAL pages); follow decisions.md picks exactly.
5. R49: `compute-audit-batches.md` Step-1 template-type enumeration is missing `SERVICE-AREA`/`SERVICE-AREA-COMBO` (and check the note for national/ecommerce types) — extend the enumeration to the IA taxonomy per decisions.md.
6. R51: `whole-skill-planning.md` has a dangling "Skip to Output section" pointer — retarget per decisions.md (either the in-file P5 step or the `whole-skill-validation.md` deliverables block; follow the recorded pick).
7. Only prose/markdown changes. No test files, no code, no `.ts`, no `description:` frontmatter value, nothing outside the skill.
8. Commits contain only your owned files, one row each; no commit bundles two rows.

## 3. Read-first list

- Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/technical-seo-audit-contradictions-u8`
- `.temp/technical-seo-audit-contradictions/rows.md` — quoted sides and line numbers
- `.temp/technical-seo-audit-contradictions/verdicts.md` — deciding evidence
- `.temp/technical-seo-audit-contradictions/decisions.md` — final picks and commit prefixes
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned files (you may edit only these):
- `.claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md`
- `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md`

Note `on-page-elements-guide.md` is a libraries file assigned to you because R12/R13's losing side may live there — follow decisions.md; if the library side wins, do NOT edit it and record that.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — other workers own them this wave. Exception: a losing-side occurrence in a file you do not own → record `outside-occurrence: <file>:<line>` in your return.
- Do not change `description:` values. Reason: byte-stable. Exception: none.
- Do not merge rows into one commit. Reason: one commit per row is a done-criterion.
- R12/R13 share the same two files — each still gets its own commit touching only the lines its row owns. Reason: rows are per-decision, not per-hunk.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief.

Restated: owned files only, description byte-stable, one commit per row even when rows share a file, mismatches return not absorbed.

## 6. Ordered steps

1. Read `rows.md`, `verdicts.md`, `decisions.md` for your 10 rows; list each row's winning side and losing literal.
2. For each row: grep the skill for the losing proposition; edit every occurrence inside your owned files to the winning side; `git add` only those files; commit with the row subject (AC1-2, AC8).
3. Verify after each commit: `git show --stat` names only expected files; losing-side grep returns zero owned-file hits.
4. For R51, confirm the pointer target exists where you redirect it.

Advisory size: 10 commits across ≤8 files, under 60 turns.

## 7. Commands

Changed-tests command (must pass in your worktree before returning):

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

AKROGON_BASE = e612d10ee07104ad28aa51abe8a1a6520b4dad76

## 8. Done-when, evidence and report

Done when all 10 rows have their own commit on top of base `e612d10ee`, the changed-tests command exits 0, and losing literals are gone from owned files. Return commit IDs in order plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations, outside-occurrence list, or none>
Unverified criteria: <criterion and why, or none>
