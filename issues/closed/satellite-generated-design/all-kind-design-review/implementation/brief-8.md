# U8 — unit-outcome harness loses p2; fixtures strip to P1-only (plan D10)

## 1. Goal

The rendered-review unit-outcome harness matches the landed P1-only record shape. Plan decision D10.

## 2. Numbered acceptance criteria

1. `.claude/workflow/scripts/lib/rendered-review-case.ts`: delete `ExpectedP2Fail`/`expected.p2_fail` and the `p2`/`compared_with` assertion paths; `assertCaseResult` asserts `result` only; `seedRenderedReviewCase` keeps its case layout.
2. `.claude/workflow/scripts/run-unit-outcome-proof.ts`, `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`, `.claude/hooks/tests/unit-outcome-spine.test.ts`: lose p2 text/asserts.
3. Committed case `site-review.json` fixtures under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/`: strip `p2`/`compared_with`/profile-finding entries to valid P1-only reviews per the landed `site-review.schema.json` (kind set `page_content|photo|chrome|design`; old `assignment`/`module_defect` entries get converted to a P1-legal `chrome`/`design` entry carrying the same `url_path`/`heading` where the case still needs an entry, or dropped where the case's `expected` no longer needs it — preserve each case's pass/fail outcome).
4. `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` `expected.json` files updated to drop `p2_fail` keys.
5. `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` green and `bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts` green.
6. Typecheck clean for the edited `.ts` files.

## 3. Read-first list

- `.claude/workflow/scripts/lib/rendered-review-case.ts`
- `.claude/workflow/scripts/run-unit-outcome-proof.ts`, `check-unit-outcome-proof.test.ts`
- `.claude/hooks/tests/unit-outcome-spine.test.ts`
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` (all case dirs)
- `.claude/skills/_shared/libraries/site-review.schema.json` (landed P1-only schema)
- `ponytail.md`

## 4. Change list and needed interfaces

- Owns: `lib/rendered-review-case.ts`, `run-unit-outcome-proof.ts`, `check-unit-outcome-proof.test.ts`, `unit-outcome-spine.test.ts`, the `rendered-review/` fixture tree.
- Consumes: landed `parseSiteReviewValue`/`SiteReview`.
- Lands first: W1–W2 landed (the type errors in `unit-outcomes.ts`/`rendered-review-case.ts` you inherit are U2's signature changes — resolve them here).

## 5. Do-not, reasons and exceptions

- Do not touch verify/prepare scripts, chain fixtures, spine test (U11), or `run-fixture-network.ts`.
- Fixture strip must preserve each case's intended result; if a case's outcome only made sense through a `p2` entry, convert the intent to the closest P1 finding and note it in your report.
- Test files: remove p2 asserts only; a red assert unrelated to p2 is a mismatch.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read `rendered-review-case.ts`; delete p2 machinery; fix type errors from U2's records.
2. Read + edit the two workflow scripts and spine test (asserts only).
3. Walk the fixture tree; strip each `site-review.json`/`expected.json`.
4. Run both test commands; typecheck.
5. Commit. `check-unit-outcome-proof.test.ts` and `unit-outcome-spine.test.ts` are test-files — `Test-Change:` trailers in the commit message naming each changed test file and that only p2 assertions were removed.

Advisory size: ~6 files + fixture edits, under 30 turns.

## 7. Commands

- `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`
- `bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts`

## 8. Done-when, evidence and report

Harness asserts P1-only shape; fixtures parse under the landed schema; both commands green; commit with `Test-Change:` trailers on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
