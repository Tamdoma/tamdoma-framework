# U11 — satellite-review-spine.test.ts rewrite (plan D11)

## 1. Goal

`.claude/hooks/tests/satellite-review-spine.test.ts` (540 lines) keeps its 4-stage harness shape (real prep emit, stub capture, replayed reviews, real verify) retargeted at the landed contract. Plan decision D11.

## 2. Numbered acceptance criteria

1. Keep the harness structure (staged prepare → stub capture → replayed site/variety reviews → real `verifyRenderedReview`) and the test's own helper style.
2. Asserts on the landed contract: emitted units include `network-variety`; variety findings use the landed pair shape (`sites`, `state`, `page_kind`); envelope carries `p2_coverage` synthesized from judged pairs; operator `design` entries land in the request merge; staleness goes stale on `site_package_hash` drift.
3. Deletes: `REVIEW_PROFILE_BOUND`/`RENDERED_PROFILE_DEFECT`/`applyReviewRepair` proofs, pinned-modules asserts, `p2`/`compared_with` case inputs, profile/model halts.
4. `bun test ./.claude/hooks/tests/satellite-review-spine.test.ts` green; `bun run hooks:typecheck` clean on this file.
5. Test file — commit needs a `Test-Change:` trailer naming this file and that the harness was retargeted to the landed contract (commits fa2fcb8b0..1a005272f).

## 3. Read-first list

- `.claude/hooks/tests/satellite-review-spine.test.ts` (whole file)
- `.claude/skills/test-audit-satellite-network/scripts/{prepare-rendered-review,verify-rendered-review}.ts` (landed exports/signatures — `grep -n '^export'`)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` + `site-review.schema.json` + `variety-findings.schema.json`
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (committed contract; don't duplicate its coverage — the spine test proves the stage pipeline, not merge semantics)
- `ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/satellite-review-spine.test.ts` only.
- Lands first: W1–W3 committed (HEAD 1a005272f).

## 5. Do-not, reasons and exceptions

- Do not touch product code or other tests; a missing/wrong landed export returns a mismatch.
- Do not weaken the harness — stages must still use real prepare emit, stub capture, replayed reviews, real verify.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read the file; map each p2/pinned/profile/applyReviewRepair assert to delete and each landed shape to assert.
2. Rewrite case inputs to P1-only reviews + kind/state findings.
3. Run the test; iterate until green.
4. `bun run hooks:typecheck`; commit with `Test-Change:` trailer.

Advisory size: 1 file, under 30 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/satellite-review-spine.test.ts`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Spine test green on the landed contract; commit with `Test-Change:` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
