# Slot B review

- Phase `check.review`
- Base `2d63973411b6e262aeb0349c0f84e24d593ef4ee`
- Head `e2349f3c252bd155402d1f9a3a054b66ebdeaa68`
- Verdict `fix`

## Fix

**F1. The hook test accepts a changed technical SEO anchor.** Criterion 1 requires `technical-seo-fix` to keep `after_phase: apply-approved-fixes`. The check at `.claude/hooks/tests/extension-verify-gates.test.ts:599–605` accepts any redirect placement later than `apply-approved-fixes`. In a temporary copy of the shipped workspace, I moved the actual `technical-seo-fix.md` attach point to its existing `verify-applied-fixes` phase. `parseAllSelectablePhases` then placed `verify-applied-fixes` before `redirect-inventory-crawl`, and the entire criterion suite still passed (25 pass). The check misses a valid blueprint edit that changes the insertion boundary locked by the brief. Assert the redirect attach point's actual `after_phase` and keep the composed no-finalize check.

Evidence from `akrogon run-check`, read back with `akrogon log`: `check b-seo-anchor-proof: 0 implementation/check-b-seo-anchor-proof-1795238265932-1379592.log`. The probe used the shipped resolver, manifest and test file with a copied workspace. The reviewed tree stayed clean.

## Verification

- The three blueprint hunks match Buffalo Exterminators commit `61909e327`. The shipped SEO blueprint still declares the required anchor and has no page-assembly-finalize route. The resolver inserts after the declared anchor. Finalize writes the status pages that the redirect proposal, review and emission read through `pages_root`.
- The recorded planned command `bun test --isolate ./.claude/hooks/tests/extension-verify-gates.test.ts` ran after the final test edit on both the pre-fix tree and the reviewed head. `implementation/check-extension-verify-gates-red2-1795237732112-1037228.log` shows the order check failing for all three old anchors and the planted-violation case passing. `implementation/check-extension-verify-gates-green-1795237771710-1044880.log` shows 25 pass. No proof-command correction or test filtering was found.
- The configured `akrogon verify` receipt was green on the reviewed head. The successful cheap check log is `implementation/check-cheap-1795237796153-1045193.log`. No paid or live operations were planned or recorded.
- The three blueprint anchors are the only documented behavior changed. The extension authoring page, composition runbook and redirect extension guide remain accurate.

## Test-Change trailers

- `85aa450c24b1e20e57e5973922f004dc32fe5d3b` has `Test-Change: .claude/hooks/tests/extension-verify-gates.test.ts (plan.synthesis: new redirect-continuity composed-order criterion cases, #760 contracts pick 3)`. The path matches the akrogon test-file rule. The brief and design pick 3 authorize the added order check and negative fixture. Existing expectations were preserved. F1 concerns the new check's coverage.

## 2026-11-21 check.repair

Reviewed both initial reviews for `e2349f3c252bd155402d1f9a3a054b66ebdeaa68`. F1 is the only Fix. No code or proof inputs changed in this pass.

### Handed to A

- **F1** — Correct the existing test expectation for criterion 1. In `bun test --isolate ./.claude/hooks/tests/extension-verify-gates.test.ts`, assert the actual redirect-continuity `after_phase` on `technical-seo-fix` is `apply-approved-fixes`, and keep the no-finalize assertion. The existing runner can exercise the missing case by moving the attach point to `verify-applied-fixes` in a temporary copy. The review probe above shows this currently passes. The repaired check must reject it and pass on the shipped blueprint.

## 2026-11-21 check.review after check.fix round 1

- Prior base `2d63973411b6e262aeb0349c0f84e24d593ef4ee`, prior reviewed head `e2349f3c252bd155402d1f9a3a054b66ebdeaa68`.
- Rebased base `485fb20875ad76bb35002d299238322c1b251d73`, reviewed head `da0af3e44c0e63bfd4a2a77e2b6bdba64e993e4a`.
- Verdict `ready`. F1 resolved.

The range-diff matched both original commits and showed only the added `da0af3e44` test repair. The test now requires the technical SEO blueprint to declare one redirect-continuity attach point with `after_phase: apply-approved-fixes` and still checks that its composed phases contain no finalize route. No documented behavior changed in the repair.

The planned Bun suite failed at that assertion when the attach point was moved to `verify-applied-fixes` (24 pass, 1 fail, `implementation/check-seo-anchor-red-1795238414928-1419837.log`). On the repaired head the suite passed all 25 tests, including the original early-anchor fixture (`implementation/check-extension-verify-gates-green2-1795238417065-1420144.log`). The configured leaf verification receipt was green (`implementation/check-cheap-1795238445828-1420759.log`).

The added `Test-Change: .claude/hooks/tests/extension-verify-gates.test.ts (check.review B F1 correction: assert the declared after_phase 'apply-approved-fixes' on technical-seo-fix, replacing the index comparison that accepted a later anchor)` matches the test-file rule and cites the F1 evidence for replacing the expectation. The original trailer and its source are unchanged by the rebase.
