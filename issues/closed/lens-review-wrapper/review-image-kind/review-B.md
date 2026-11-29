# Slot B review

- Date `2026-11-29`
- Base `3674ca9aca8abbfb7e13020839a0675c1b05f3a3`
- Reviewed head `bf8b485b5bbea521bb037ac38e97a86369cec8f0`
- Verdict `ready`. No Fixes or Nits.

## Verification

1. The new contract row uses the API origin and resolves `img-src` before `default-src`. The installed wrapper applies it to enforced headers and meta policies. The contract tests cover `'self'`, `'none'`, default fallback, precedence and the unrestricted case. Read back `check lens-contract: 0 implementation/check-lens-contract-1795910655564-2458348.log` (88 pass) and `check lens-contract-plan-red: 1 implementation/check-lens-contract-plan-red-1795910371266-2368089.log` (four expected failures).
2. The Ajv test accepts image verdicts governed by `img-src`, `default-src` and `null`, and rejects `connect-src`. The schema closes the directive array at one item. The new probe test serves eligible HTML with `img-src 'none'` and confirms `REVIEW_CSP_REFUSED` with `image-element` as the only failing kind. Read back `check deploy-core-review: 0 implementation/check-deploy-core-review-1795910686927-2459964.log` (468 pass, including installed-wrapper parity and enforced header/meta handling) and `check deploy-core-plan-red: 1 implementation/check-deploy-core-plan-red-1795910401941-2368432.log` (five expected failures). The plan records the schema-enum deliberate break as V3.
3. Both planned file-level commands ran on the reviewed head after the case-table correction. Runner and configuration are identical across the leaf diff. Leaf receipt `9778ec53-d873-4d1f-ac27-a230b40ce737` in `issues/verify-runs.jsonl` records setup and `cheap` exit 0 on this head. Read back `implementation/check-cheap-1795910715680-2473233.log`. `git diff --check` passed. Proofs were local. Paid sessions observed and reported total zero.

The Lens widget assigns the session exchange logo URL to an image, and charting proof 2 records the API returning `image/svg+xml` from that route. The wrapper changes only the served review response. Production's existing `reviewGrantFindings` scans every directive for the API origin, including `img-src`.

The Lens README documents the fifth kind, its origin and fallback. The deploy skill, quick reference and review-deploy phase describe the generic probe contract. The reference index has no request-kind list. No `AREA.md` changed.

## Test-Change trailers

The planned test commit `9a3e689bcd` was replayed as `4dc0024d6d`. `git range-diff` shows equivalent patches.

- `4dc0024d6d` · `integrations/tests/lens.test.ts`. Criterion 1 accounts for the new verdict, matrix and precedence cases. The metadata and count changes follow decision 2a and the standing rule for copied lists. The existing evaluation and wrapper cases still exercise the earlier kinds with independent expectations.
- `4dc0024d6d` · `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts`. Criterion 1 accounts for the added image cases and the output changes where `default-src` governs. The design explicitly moves the unrelated-directive checks to `font-src`, preserving the fixpoint and comma-bearing meta cases.
- `4dc0024d6d` · `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Criteria 2 and 3 account for the added assertions. The derived sets preserve the existing checks that all kinds are persisted or refused for their respective fixtures while including the fifth kind.
- `bf8b485b5b` · `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts`. The two inline-style variants have neither `img-src` nor `default-src`, so criterion 1 requires `[null]`. Read back the single parity failure with the key missing in `implementation/check-deploy-core-review-green-1795910618480-2422094.log` and the green rerun after both entries were corrected.
