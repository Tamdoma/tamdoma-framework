# Brief 2: scan set 2 — libraries/, subroutines/validation/, subroutines/finalize/

## 1. Goal

Scan your assigned markdown files for contradictions, stale facts and wrong facts, and write a candidate-rows file. Plan decisions D1, D2, D3. You propose candidates only; you do not decide or fix anything.

## 2. Numbered acceptance criteria

1. Every assigned `.md` file is read end to end and each either contributes rows or is listed clean.
2. Every candidate row quotes both sides verbatim with `file:line`, carries id `S2-NN` (numbering from S2-01), and a proposed class: `true` / `look-alike` / `unsure`.
3. Flags applied where they hold: `excluded-line` for any row involving `subroutines/validation/ecommerce-seo-validation.md:190` (the `rel="next"`/`rel="prev"` table row — owned by the stale-and-math-facts leaf: record it with this flag, it will not be fixed here), `byte-stable` for a `description:` frontmatter value, `external-side` when the other side of the contradiction is a file outside `.claude/skills/test-audit-technical-seo/`.
4. Output file exists at `.temp/technical-seo-audit-contradictions/scan-set2.md` inside your worktree and is non-empty.
5. No file is edited and no commit is made. This unit produces only the scan file.

## 3. Read-first list

- Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/technical-seo-audit-contradictions-u2`
- `.claude/skills/test-audit-technical-seo/libraries/` (8 files)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/` (6 files)
- `.claude/skills/test-audit-technical-seo/subroutines/finalize/audit-merge.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned output: `.temp/technical-seo-audit-contradictions/scan-set2.md` (`.temp/` is gitignored; nothing is committed).

Assigned files (15):
- `.claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/international-seo-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/mobile-indexing-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/security-technical-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`
- `.claude/skills/test-audit-technical-seo/libraries/site-architecture-guide.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/content-cluster-validation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/crawling-analysis.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`
- `.claude/skills/test-audit-technical-seo/subroutines/finalize/audit-merge.md`

Row record, one per line or block:

```
S2-NN | class: true|look-alike|unsure | flags: [excluded-line|byte-stable|external-side|none]
A: <path>:<line> "<verbatim quote>"
B: <path>:<line> "<verbatim quote>"
kind: contradiction | stale-fact | wrong-fact
note: <one line: why it might be true>
```

What counts: two statements that cannot both hold (thresholds, limits, step orders, field names, severities, enumeration lists); a stale fact cites a retired or superseded external truth; a wrong fact fails arithmetic or a quoted source. Cross-file contradictions between your set and files outside it (e.g. `kit/`, `subroutines/planning/`) are still recorded — quote the other side too, flag `external-side` only when it leaves the skill entirely. Not candidates: style differences, different-context ranges (mark `look-alike` when you can state why they coexist), restatements at different precision. `unsure` when you cannot tell.

Known live example (verify, do not assume): `libraries/on-page-elements-guide.md:46,52` states meta description 150-160 while `subroutines/planning/national-meta-tag-generation.md:162` states 140-155 — the planning file is NOT in your set but the row belongs to your scan because one side is yours; quote it anyway.

## 5. Do-not, reasons and exceptions

- Do not edit any file. Reason: scan only; fixes are a later wave. Exception: none.
- Do not decide which side is right. Reason: evidence and judging are separate agents. Exception: a `note:` may name evidence you noticed in passing.
- Do not omit the `ecommerce-seo-validation.md:190` row even though it is excluded — record it flagged `excluded-line`. Reason: the report must show the scan found it and routed it out.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief from A authorizing the change.

Restated: no edits, no verdicts, the excluded line is recorded not skipped, no scope change without a revised brief.

## 6. Ordered steps

1. `mkdir -p .temp/technical-seo-audit-contradictions` in your worktree.
2. Read each assigned file fully. For each, either append candidate rows or a `clean: <file>` line (AC1).
3. Write `scan-set2.md` with a header `## scan set 2 (libraries/, validation/, finalize/)` then all rows and clean lines (AC2-4).
4. Verify: every assigned file appears in the file as a row source or a clean line.

Advisory size: 15 files, under 70 turns.

## 7. Commands

No changed-test runner applies (markdown scan). Your artifact check:

```bash
test -s .temp/technical-seo-audit-contradictions/scan-set2.md && grep -c "^S2-" .temp/technical-seo-audit-contradictions/scan-set2.md
```

## 8. Done-when, evidence and report

Done when scan-set2.md exists, covers all 15 files, and the artifact check prints a count (0 is valid only if every file has a clean line). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
