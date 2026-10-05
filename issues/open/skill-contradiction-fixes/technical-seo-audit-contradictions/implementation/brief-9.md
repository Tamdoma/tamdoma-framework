# Brief 9: fix commits — SKILL/kit cluster + meta pair

## 1. Goal

Fix the true contradiction rows assigned to you, one commit per row, inside your owned files. Plan decision D7. Your rows: **R02, R03, R04, R06, R08, R09, R10, R40** (8 rows, two file clusters).

## 2. Numbered acceptance criteria

1. Each assigned row gets its own commit whose subject names the row: `fix(test-audit-technical-seo): R<NN> <one-line fact>`.
2. The winning side is the `final: fix X` in `decisions.md` (X = `rows.md` side letter). After your commits, every occurrence of the losing proposition inside `.claude/skills/test-audit-technical-seo/` states the winning side — grep the whole skill, not just the cited line.
3. R02: quickref "the two modes" is stale — SKILL.md's scope enum wins; update quickref wording to the advertised mode set.
4. R03: "default-loaded technical SEO libraries" is stale (context_loading.always.libraries is `[]`) — update `kit/orchestration.md:22` and `SKILL.md:407` wording to target-bound loading.
5. R04: `kit/audit-report-template.md:7` scope enum adds `validation`.
6. R06: SKILL.md `produces:` omits the `findings.json`/`remediation-plan.md` promoted pack that `spider-findings-ingest.md`/`spider-findings-triage.md` write — add the produces entries per decisions.md.
7. R08/R09/R10: kit template/enum rows — `planning-meta-mapping-template.md` business_type enum, `schema-recommendations-template.md:7`, quickref on-demand library list, SERVICE-AREA/SERVICE-AREA-COMBO additions per decisions.md picks.
8. R40: `meta-tag-generation.md` vs `ecommerce-meta-tag-generation.md` step-label row — apply the decisions.md pick.
9. Only prose/markdown changes. The `description:` frontmatter value in SKILL.md is byte-stable — never edit it, even where a row touches its line (R02's B side is SKILL.md:29 inside description; fix means editing only the losing side's prose).
10. Commits contain only your owned files, one row each.

## 3. Read-first list

- Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/technical-seo-audit-contradictions-u9`
- `.temp/technical-seo-audit-contradictions/rows.md`
- `.temp/technical-seo-audit-contradictions/verdicts.md`
- `.temp/technical-seo-audit-contradictions/decisions.md`
- `.claude/skills/test-audit-technical-seo/SKILL.md` frontmatter block (lines 1-40) before editing produces:
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned files (you may edit only these):
- `.claude/skills/test-audit-technical-seo/SKILL.md`
- `.claude/skills/test-audit-technical-seo/kit/quickref.md`
- `.claude/skills/test-audit-technical-seo/kit/orchestration.md`
- `.claude/skills/test-audit-technical-seo/kit/audit-report-template.md`
- `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md`
- `.claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md`
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md`

For R06 the produces entries must match the shape of existing `produces:` entries in SKILL.md (same `key:`/`path:`/`consumers:` fields) — copy the existing entry format.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list. Exception: a losing-side occurrence in a file you do not own → record `outside-occurrence: <file>:<line>` in your return.
- Do not edit the `description:` value (SKILL.md frontmatter). Reason: byte-stable per leaf design. Exception: none.
- Do not merge rows into one commit. Reason: one commit per row is a done-criterion.
- Do not add new test or code files. Reason: prose-only fixes get no new test (leaf design).
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief.

Restated: owned files only, description byte-stable, one commit per row, no new files, mismatches return not absorbed.

## 6. Ordered steps

1. Read `rows.md`, `verdicts.md`, `decisions.md` for your 8 rows; list each winning side and losing literal.
2. For each row: grep the skill for the losing proposition; edit every owned-file occurrence to the winning side; `git add` only those files; commit with the row subject (AC1-2, AC10).
3. R06: match existing `produces:` YAML shape exactly; yaml must parse (run the changed-tests command after).
4. Verify after each commit: `git show --stat` names only expected files.

Advisory size: 8 commits across ≤9 files, under 50 turns.

## 7. Commands

Changed-tests command (must pass in your worktree before returning):

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

AKROGON_BASE = e612d10ee07104ad28aa51abe8a1a6520b4dad76

## 8. Done-when, evidence and report

Done when all 8 rows have their own commit on top of base `e612d10ee`, the changed-tests command exits 0 (produces: edits must still pass contracts), and losing literals are gone from owned files. Return commit IDs in order plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations, outside-occurrence list, or none>
Unverified criteria: <criterion and why, or none>
