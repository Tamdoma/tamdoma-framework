# Brief 5 — U4b fix: invariant-adherence.md row R2

## 1. Goal

Apply the adjudicated fix for row R2 in `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` (plan D2). One commit. Evidence: `implementation/adjudication.md` accepts side B (FAIL verdict) on evidence — the corpus fixture `kit/fixtures/invariant-adherence/unsupported-recipe/case.json` expects FAIL with `INV_UNSUPPORTED_RECIPE_KIND`, and the fixture runner already returns FAIL green.

## 2. Numbered acceptance criteria

1. Line 43 `Any other `verify_recipe.kind` must hard-fail with `HALT: INV_UNSUPPORTED_RECIPE_KIND: <value>`` is reworded so the outcome is a FAIL verdict carrying code `INV_UNSUPPORTED_RECIPE_KIND` (e.g. `must fail with `FAIL: INV_UNSUPPORTED_RECIPE_KIND: <value>`` or wording consistent with the file's FAIL-threshold section).
2. The string `INV_UNSUPPORTED_RECIPE_KIND` still appears verbatim in the file (it is pinned by `scripts/verify-spec-contracts.ts`).
3. `bun .claude/skills/test-verify/scripts/verify-spec-contracts.ts` and `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` both pass after the change.
4. One commit naming the row, e.g. `fix(test-verify): R2 unsupported recipe kind fails with INV_UNSUPPORTED_RECIPE_KIND`.
5. Nothing else changes in the file.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/scan.md` row R2 and `implementation/adjudication.md` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/test-verify-contradictions/implementation/`
- `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` (full file, ~62 lines)
- `.claude/skills/test-verify/kit/fixtures/invariant-adherence/unsupported-recipe/case.json`

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` only. One commit.
- This is a prose fix in a spec; the corpus and runner already behave per side B, so no test/fixture edit is needed and the two-direction proof does not apply (no test file is touched).

## 5. Do-not, reasons and exceptions

- Do not touch fixtures, scripts or other specs (reason: one row per commit; the winning side needs no code change).
- Do not reword beyond the losing-side replacement (reason: this leaf only replaces the losing side).
- Return a mismatch if line 43 differs from scan.md's quote. Exception: revised brief from A.

## 6. Ordered steps

1. Read `ponytail.md`, scan row R2, adjudication.md.
2. Edit line 43 per section 2; commit naming R2.
3. Run the two verifier commands and `git show` to confirm a clean diff.

Advisory size: 1 file, 1 commit, under ~10 turns.

## 7. Commands

Changed-tests command for this leaf: `bun run test_changed` with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` — run it after the commit and paste output. Plus the two verifiers above.

## 8. Done-when, evidence and report

Done when the commit exists on HEAD, the diff contains only the line-43 replacement, and verifier output is pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
