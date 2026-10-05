# Brief 3: scan set 3 — subroutines/phases/, planning/, prep/

## 1. Goal

Scan your assigned markdown files for contradictions, stale facts and wrong facts, and write a candidate-rows file. Plan decisions D1, D2, D3. You propose candidates only; you do not decide or fix anything.

## 2. Numbered acceptance criteria

1. Every assigned `.md` file is read end to end and each either contributes rows or is listed clean.
2. Every candidate row quotes both sides verbatim with `file:line`, carries id `S3-NN` (numbering from S3-01), and a proposed class: `true` / `look-alike` / `unsure`.
3. Flags applied where they hold: `byte-stable` for a `description:` frontmatter value, `external-side` when the other side of the contradiction is a file outside `.claude/skills/test-audit-technical-seo/`.
4. Output file exists at `.temp/technical-seo-audit-contradictions/scan-set3.md` inside your worktree and is non-empty.
5. No file is edited and no commit is made. This unit produces only the scan file.

## 3. Read-first list

- Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/technical-seo-audit-contradictions-u3`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/` (4 files)
- `.claude/skills/test-audit-technical-seo/subroutines/planning/` (8 files)
- `.claude/skills/test-audit-technical-seo/subroutines/prep/` (2 files)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned output: `.temp/technical-seo-audit-contradictions/scan-set3.md` (`.temp/` is gitignored; nothing is committed).

Assigned files (14):
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/content-cluster-mapping.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md`
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`
- (14th file: confirm none other under `phases/`, `planning/`, `prep/` with `find .claude/skills/test-audit-technical-seo/subroutines/{phases,planning,prep} -name '*.md'`)

Row record, one per line or block:

```
S3-NN | class: true|look-alike|unsure | flags: [byte-stable|external-side|none]
A: <path>:<line> "<verbatim quote>"
B: <path>:<line> "<verbatim quote>"
kind: contradiction | stale-fact | wrong-fact
note: <one line: why it might be true>
```

What counts: two statements that cannot both hold (thresholds, limits, step orders, field names, severities, enumeration lists); a stale fact cites a retired or superseded external truth; a wrong fact fails arithmetic or a quoted source. Meta-tag generation files repeat per-route tables — compare them against each other and against `subroutines/validation/` and `libraries/` statements (quote the other side even when it is outside your set; flag `external-side` only when it leaves the skill). Not candidates: route-specific differences where the file itself scopes the value (mark `look-alike` and say why), restatements at different precision. `unsure` when you cannot tell.

Known live example (verify, do not assume): `national-meta-tag-generation.md:162` states description length 140-155 while `libraries/on-page-elements-guide.md:46,52` states 150-160 — record the row since your side holds one end; the libraries file is outside your set but inside the skill, so no `external-side` flag.

## 5. Do-not, reasons and exceptions

- Do not edit any file. Reason: scan only; fixes are a later wave. Exception: none.
- Do not decide which side is right. Reason: evidence and judging are separate agents. Exception: a `note:` may name evidence you noticed in passing.
- Do not scan `ecommerce-seo-validation.md` — it belongs to scan set 2. Exception: if one of your rows' other side lands there, quote it but flag the row `excluded-line` when the side is its line 190 (`rel="next"`/`rel="prev"`).
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief from A authorizing the change.

Restated: no edits, no verdicts, excluded lines recorded flagged not fixed, no scope change without a revised brief.

## 6. Ordered steps

1. `mkdir -p .temp/technical-seo-audit-contradictions` in your worktree.
2. Read each assigned file fully. For each, either append candidate rows or a `clean: <file>` line (AC1).
3. Write `scan-set3.md` with a header `## scan set 3 (phases/, planning/, prep/)` then all rows and clean lines (AC2-4).
4. Verify: every assigned file appears in the file as a row source or a clean line.

Advisory size: 14 files, under 65 turns.

## 7. Commands

No changed-test runner applies (markdown scan). Your artifact check:

```bash
test -s .temp/technical-seo-audit-contradictions/scan-set3.md && grep -c "^S3-" .temp/technical-seo-audit-contradictions/scan-set3.md
```

## 8. Done-when, evidence and report

Done when scan-set3.md exists, covers all assigned files, and the artifact check prints a count (0 is valid only if every file has a clean line). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
