# Brief 1: scan set 1 — SKILL.md, kit/, docs/

## 1. Goal

Scan your assigned markdown files for contradictions, stale facts and wrong facts, and write a candidate-rows file. Plan decisions D1, D2, D3. You propose candidates only; you do not decide or fix anything.

## 2. Numbered acceptance criteria

1. Every assigned `.md` file is read end to end and each either contributes rows or is listed clean.
2. Every candidate row quotes both sides verbatim with `file:line`, carries id `S1-NN` (numbering from S1-01), and a proposed class: `true` / `look-alike` / `unsure`.
3. Flags applied where they hold: `excluded-line` for `subroutines/validation/ecommerce-seo-validation.md:190` (owned by another leaf — not in your set, listed for completeness only if you cross-reference), `byte-stable` for the `description:` frontmatter value in SKILL.md, `external-side` when the other side of the contradiction is a file outside `.claude/skills/test-audit-technical-seo/`.
4. Output file exists at `.temp/technical-seo-audit-contradictions/scan-set1.md` inside your worktree and is non-empty.
5. No file is edited and no commit is made. This unit produces only the scan file.

## 3. Read-first list

- Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/technical-seo-audit-contradictions-u1`
- `.claude/skills/test-audit-technical-seo/SKILL.md` (447 lines)
- `.claude/skills/test-audit-technical-seo/kit/` (7 files)
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned output: `.temp/technical-seo-audit-contradictions/scan-set1.md` (`.temp/` is gitignored; nothing is committed).

Assigned files (8):
- `.claude/skills/test-audit-technical-seo/SKILL.md`
- `.claude/skills/test-audit-technical-seo/kit/audit-report-template.md`
- `.claude/skills/test-audit-technical-seo/kit/meta-mapping-template.md`
- `.claude/skills/test-audit-technical-seo/kit/orchestration.md`
- `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md`
- `.claude/skills/test-audit-technical-seo/kit/quickref.md`
- `.claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md`
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md`

Row record, one per line or block:

```
S1-NN | class: true|look-alike|unsure | flags: [excluded-line|byte-stable|external-side|none]
A: <path>:<line> "<verbatim quote>"
B: <path>:<line> "<verbatim quote>"
kind: contradiction | stale-fact | wrong-fact
note: <one line: why it might be true>
```

What counts: two statements that cannot both hold (thresholds, limits, step orders, field names, severities, enumeration lists); a stale fact cites a retired or superseded external truth; a wrong fact fails arithmetic or a quoted source. Not candidates: style differences, different-context ranges that a reader can apply separately (mark `look-alike` when you can state why they coexist), restatements at different precision. `unsure` when you cannot tell. When a side lives outside the skill, still record the row and flag `external-side`.

## 5. Do-not, reasons and exceptions

- Do not edit any file. Reason: scan only; fixes are a later wave. Exception: none.
- Do not decide which side is right. Reason: evidence and judging are separate agents. Exception: a `note:` may name evidence you noticed in passing.
- Do not create, fix or remove rows outside your assigned files. Reason: disjoint owned paths. Exception: `external-side` rows still record the outside file:line quote.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief from A authorizing the change.

Restated: no edits, no verdicts, no scope change without a revised brief.

## 6. Ordered steps

1. `mkdir -p .temp/technical-seo-audit-contradictions` in your worktree.
2. Read each assigned file fully. For each, either append candidate rows or a `clean: <file>` line (AC1).
3. Write `scan-set1.md` with a header `## scan set 1 (SKILL.md, kit/, docs/)` then all rows and clean lines (AC2-4).
4. Verify: every assigned file appears in the file as a row source or a clean line.

Advisory size: 8 files, under 40 turns.

## 7. Commands

No changed-test runner applies (markdown scan). Your artifact check:

```bash
test -s .temp/technical-seo-audit-contradictions/scan-set1.md && grep -c "^S1-" .temp/technical-seo-audit-contradictions/scan-set1.md
```

## 8. Done-when, evidence and report

Done when scan-set1.md exists, covers all 8 files, and the artifact check prints a count (0 is valid only if every file has a clean line). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
