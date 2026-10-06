# Brief 7: fix commits — validation/libraries cluster

## 1. Goal

Fix the true contradiction rows assigned to you, one commit per row, inside your owned files. Plan decision D7. Your rows: **R14, R15, R16, R17, R18, R19, R20, R21, R22, R23, R26, R27, R29, R32, R37** (15 rows).

## 2. Numbered acceptance criteria

1. Each assigned row gets its own commit whose subject names the row: `fix(test-audit-technical-seo): R<NN> <one-line fact>`; for R29 use prefix `k4-policy: fix(test-audit-technical-seo): R29 <fact>`.
2. The winning side is the `final: fix X` in `decisions.md` (X is the side letter from `rows.md`, i.e. A = the row's `A:` quote side, B = `B:` side). After your commits, every occurrence of the losing proposition inside `.claude/skills/test-audit-technical-seo/` states the winning side — grep the whole skill for the losing literal, not just the cited line.
3. R26, R27 use the verified fix: library/verifier evidence says Google's required Product/Offer set matches `schema-structured-data-guide.md` — align the subroutine side to the library (check `decisions.md` for the exact final pick).
4. R29 is the judge-accepted row: fix makes `ecommerce-seo-validation.md` consistent with side A — line ~174 permits self-referencing canonicals on separate-page variants; reconcile the line ~182 flag and line ~273 severity row to that conditioned rule (penalize near-duplicate variants, not separate-page variants). Smallest wording change that preserves line 174's rule.
5. R37 is stale-fact: remove/replace the "~90% link equity survives a 301" claim per decisions.md (no Google source supports a percentage loss; redirects pass canonicalization signals).
6. Only prose/markdown changes. No test files, no code files, no `.ts`, no `description:` frontmatter value, nothing outside the skill.
7. `subroutines/validation/ecommerce-seo-validation.md:190` (the `rel="next"`/`rel="prev"` table row) is untouched — excluded, owned by another leaf.
8. Commits contain only your owned files, one row each; no commit bundles two rows.

## 3. Read-first list

- Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/technical-seo-audit-contradictions-u7`
- `.temp/technical-seo-audit-contradictions/rows.md` — your rows' quoted sides and line numbers
- `.temp/technical-seo-audit-contradictions/verdicts.md` — deciding evidence + winning side per row
- `.temp/technical-seo-audit-contradictions/decisions.md` — final picks and commit prefixes
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned files (you may edit only these):
- `.claude/skills/test-audit-technical-seo/subroutines/validation/crawling-analysis.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`
- `.claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/mobile-indexing-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/security-technical-guide.md`
- `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`

Your rows mostly mean: the losing side is a subroutine severity/limit line and the winning side is the classification or guide line — update the stale wording to the winning value and keep the sentence structure. `severity-classification.md` is the declared authority for severities; where it is the winning side, fix the subroutine row, not the table.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — other workers own them this wave. Exception: a losing-side occurrence found in a file you do not own → record it in your return as `outside-occurrence: <file>:<line>` so A can route it.
- Do not touch `ecommerce-seo-validation.md:190`. Reason: excluded line (stale-and-math-facts leaf). Exception: none.
- Do not change `description:` values. Reason: byte-stable. Exception: none.
- Do not merge rows into one commit. Reason: one commit per row is a done-criterion.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief.

Restated: owned files only, excluded line untouched, description byte-stable, one commit per row, mismatches return not absorbed.

## 6. Ordered steps

1. Read `rows.md`, `verdicts.md`, `decisions.md` for your 15 rows; list each row's winning side and losing literal.
2. For each row: grep the skill for the losing proposition to find every occurrence inside your owned files; edit each occurrence to state the winning side; `git add` only those files; commit with the row's subject (AC1-2, AC8).
3. R29: apply the conditioned-rule reconciliation (AC4) and use the `k4-policy:` prefix.
4. R26/R27: align subroutine Required lists to the library/Google set (AC3).
5. R37: remove the ~90% figure; state what the confirmed sources say (redirects consolidate signals; no percentage) (AC5).
6. Verify after each commit: `git show --stat` names only expected files; losing-side grep inside the skill returns zero remaining hits in your owned files.

Advisory size: 15 commits across ≤8 files, under 90 turns.

## 7. Commands

Changed-tests command (must pass in your worktree before returning):

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

AKROGON_BASE = e612d10ee07104ad28aa51abe8a1a6520b4dad76

Per-row check: `grep -rn "<losing literal>" .claude/skills/test-audit-technical-seo/` returns only out-of-cluster hits you report, never owned-file hits.

## 8. Done-when, evidence and report

Done when all 15 rows have their own commit on top of base `e612d10ee`, the changed-tests command exits 0, and losing literals are gone from owned files. Return commit IDs in order plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations, outside-occurrence list, or none>
Unverified criteria: <criterion and why, or none>
