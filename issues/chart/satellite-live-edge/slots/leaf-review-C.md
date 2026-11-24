# Leaf review (Slot C): `satellite-live-edge`

Focused implementer review of the two draft leaves (`renewal-at-approval` and `preflight-before-spend`), including the two peer-proposed additions (gate totals refusal and intent-path halt).

---

## Leaf 1: `renewal-at-approval`

1. **Done-criteria 2, 5, 6, and 7 name test files / assertions (violates the criterion rule).**
   - *Defect:* In `renewal-at-approval/brief.md` (`## Done-criteria`):
     - Criterion 2: `"Proof: own test; existing resolve-gate tests green with the seam injected."`
     - Criterion 5: `"Proof: own assertions in the existing purchase-command test."`
     - Criterion 6: `"Proof: existing check-domains test green with the entry added; the diff."`
     - Criterion 7: `"Proof: the diff and existing check-domains tests green."`
   - *Smallest fix:* Rewrite those Proof clauses in behavior/boundary terms (e.g., "Proof: gate runs with caps below either total vs. covering both totals, with `earlyCheck` injected", "Proof: schema validation and field inspection across succeeded, failed, action-required, timeout, and reconciled purchase logs", "Proof: launch-line check passes on the updated `SKILL.md` entry; the diff", "Proof: single live-log-set helper imported by both `check-domains.ts` and `resolve-gate.ts`; the diff").

2. **Peer-proposed intent-path halt: short-circuiting ahead of `approveSatelliteGate` breaks existing validation order.**
   - *Defect:* `brief.md` (`## What`) and `design.md` (Correction 7) say "`approveSatelliteGateFromIntent` halts `PURCHASE_CAPS_MISSING` before any quote read when the cycle has a pending `new` site." In `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (`approveSatelliteGateFromIntent`) and `.claude/skills/admin-satellite-approve/SKILL.md` (`## Intent Approval` step 1), intent approval delegates to `approveSatelliteGate` so readiness (`overall_status: pass`), audit TTL, and `assertReviewedBuilds` run *before* purchase-cap checks (tested by `.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`: `"a failing re-review envelope refuses with the envelope error and leaves gate plus intent"`). Putting the `PURCHASE_CAPS_MISSING` throw inside `approveSatelliteGateFromIntent` *before* calling `approveSatelliteGate` would invert that order on a cycle with both a pending `new` site and a failing review/readiness check.
   - *Smallest fix:* Have `approveSatelliteGateFromIntent` pass a flag (e.g., `deps.fromIntent = true` or `deps.skipEarlyCheck = true`) into `approveSatelliteGate` so readiness, TTL, `assertReviewedBuilds`, and the pending-gate check still run first, and then `approveSatelliteGate` halts `PURCHASE_CAPS_MISSING` before calling `earlyCheck` whenever `caps === undefined` on the intent path.

3. **Peer-proposed gate totals refusal + quote-before-caps ordering breaks malformed-caps paths when `caps !== undefined && !capsValid(caps)`.**
   - *Defect:* `brief.md` (`## What`) puts `checkEarlyDomains` before the caps check in `resolve-gate.ts`. In `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (`approveSatelliteGate`), `caps` can be `undefined` (normal quote-preview run) *or* supplied-but-invalid (`!capsValid(caps)` — e.g., `0`, `Infinity`, `{}` tested in `.claude/hooks/tests/resolve-gate.test.ts` without injected `earlyCheck`). Running `checkEarlyDomains` before rejecting malformed `caps` triggers an outside Cloudflare lookup on invalid arguments and fails those tests unless every malformed-caps test also stubs `earlyCheck`.
   - *Smallest fix:* Check `if (caps !== undefined && !capsValid(caps))` and throw `PURCHASE_CAPS_MISSING` *before* calling `earlyCheck`; only `caps === undefined` runs `earlyCheck`, prints the quotes, and then halts `PURCHASE_CAPS_MISSING`. Also state explicitly what the gate totals refusal does when every pending `new` site already has a live log (`verified.length === 0`): skip the totals refusal (nothing left to quote) rather than passing an empty matrix.

4. **Missing owned surfaces for Criteria 4 and 5.**
   - *Defect:* `renewal-at-approval/design.md` (`## Leaf architecture -> Owned surfaces`) omits `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` (needed to verify Criterion 5's `auto_renew_requested` and `approval.renewal_cost`) and the test file covering Criterion 4 (`assertPlannedDomainRegistrable`, e.g., `.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` or `purchase-domains.test.ts` / `run-fixtures.ts`). An implementer building strictly inside `Owned surfaces` cannot add Criterion 5's verification.
   - *Smallest fix:* Add `dev-cf-domain-purchase/test/purchase-domains.test.ts` (and the unit test file for Criterion 4 if different) to `Owned surfaces`.

5. **Implementer guess: halt code when `earlyCheck` returns `ok: false` inside `resolve-gate.ts`.**
   - *Defect:* `design.md` (Correction 10 and `## Taken`) says "an early-check problem halts the gate printing `earlyCheckProblemLines(..., 'manual')`", but neither `brief.md` nor `design.md` names the halt code (`EARLY_CHECK_FAILED`, as used by `.claude/skills/arch-plan-satellite-network/scripts/init.ts` `runInit` and by `preflight-before-spend`).
   - *Smallest fix:* Name `EARLY_CHECK_FAILED` explicitly in `brief.md` (`## What`) and `design.md` (`Literal interfaces`) as the error code `resolve-gate.ts` throws when `earlyCheck` returns `ok: false`.

---

## Leaf 2: `preflight-before-spend`

1. **Missing owned surface: deleting `subroutines/validation/preflight.md` breaks `.claude/hooks/tests/validate-handoff-schema.test.ts`.**
   - *Defect:* `preflight-before-spend` deletes `.claude/skills/dev-cf-domain-purchase/subroutines/validation/preflight.md`, while `design.md` (`## Leaf architecture -> Owned surfaces`) lists only files inside `dev-cf-domain-purchase/`. However, `.claude/hooks/tests/validate-handoff-schema.test.ts` explicitly lists `{ skill: 'dev-cf-domain-purchase', entry: 'validation/preflight', required: ['network_config_path', 'ledger_path'] }` in its handoff schema contract table. Deleting `preflight.md` without removing that entry breaks the hooks test suite, and the file is outside `Owned surfaces`.
   - *Smallest fix:* Add `.claude/hooks/tests/validate-handoff-schema.test.ts` to `preflight-before-spend/design.md` `Owned surfaces` and delete the `dev-cf-domain-purchase` `validation/preflight` table row.

2. **Done-criterion 4 names an existing test (violates the criterion rule).**
   - *Defect:* `preflight-before-spend/brief.md` (`## Done-criteria` item 4) states `"Proof: existing existing-mode purchase test green."`
   - *Smallest fix:* Rewrite the Proof clause as observable behavior (e.g., `"Proof: purchase run on an existing-mode-only pending network completes with zero domain-check calls"`).

3. **JavaScript `undefined` cap trap when calling the totals function before the per-site `PURCHASE_CAPS_MISSING` guard.**
   - *Defect:* In `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` (`runPurchase`), the `PURCHASE_CAPS_MISSING` check (`approval.max_network_spend === undefined || approval.max_account_spend === undefined`) currently sits *inside* the per-site loop. Under `preflight-before-spend`, `runPurchase` calls the totals function *before* the site loop whenever a pending `new` site exists. If `approval` lacks caps (e.g., an existing-only approval reused after a site switched to `new`, or a test case), passing `undefined` into `enforceSpendCaps` (`.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`, `enforceSpendCaps`) evaluates `matrix.total_cost > undefined` as `false` in JavaScript and silently passes the preflight check instead of halting `PURCHASE_CAPS_MISSING`.
   - *Smallest fix:* Require `approval.max_network_spend !== undefined && approval.max_account_spend !== undefined` (halting `PURCHASE_CAPS_MISSING` with `site_outcomes` set to `not_run`) *before* calling the totals function in preflight.

4. **Implementer guess: forwarding `siteId` and `fetcher` / `expectedCurrency` into `checkEarlyDomains`.**
   - *Defect:* `preflight-before-spend/brief.md` (`## What`) and `design.md` (Correction 3) do not specify:
     - whether `runPurchase` passes `siteId: options.siteId` into `earlyCheck` — omitting it would make a single-site repair (`phases/per-site`, `options.siteId` set) preflight and fail on unrelated sites outside `workSet`;
     - whether the default `earlyCheck` passes `fetcher: options.fetcher` and `expectedCurrency: approval.currency` to `checkEarlyDomains` — omitting `fetcher` means any test invoking `runPurchase` with a stubbed `fetcher` (to exercise the real `checkEarlyDomains` without overriding `earlyCheck`) would attempt a real network call.
   - *Smallest fix:* State in `brief.md` / `design.md` that `runPurchase` passes `siteId: options.siteId` in `EarlyCheckInput` and that the default `earlyCheck` forwards `{ fetcher, expectedCurrency: approval.currency }` to `checkEarlyDomains`.
