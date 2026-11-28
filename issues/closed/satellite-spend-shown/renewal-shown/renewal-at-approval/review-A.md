# Review A: renewal-at-approval

Base `19961bcb83732e78d46cda2a2cb77357af6db288`, reviewed head `206c3876a23de10acdcc922f4bb7ea31fdad658c` (5 commits).

## Verification evidence

- `akrogon verify` receipt `687f5e81-cb4b-4e1d-a462-cde36a58dc38`: `cheap` exit 0, `verify leaf 206c3876a23de10acdcc922f4bb7ea31fdad658c: green`.
- Criterion proofs C1–C6: `akrogon run-check` exits 0 on the reviewed head (implementation/check-{c1-gate-quotes,c2-total-caps,c3-intent-halt,c4-renewal-unpriced,c5-log-fields,c6-launch-line}-*.log). C7 verified by diff: `liveLogSiteIds` has one definition in `libraries/early-check.ts`; `check-domains.ts` and `resolve-gate.ts` are its only callers; init keeps its empty set.
- No `AREA.md` files exist under the changed skill folders; none in the diff.
- No `.env` reads, no paid launches; all proofs use injected seams per the standing-design interpretation.

## Judgments

- Gate order matches design D3/L4: invalid supplied caps halt before any quote read; `EARLY_CHECK_FAILED` prints manual problem lines and no totals; quote lines, prior spend, both totals and the auto-renew/"today's registry quote" line print before `PURCHASE_CAPS_MISSING`; totals refusal precedes `resolveCheckpointGate` (gate stays armed — asserted).
- `pendingNewSiteIds` is the single pending-new derivation the gate and intent share; `earlyCheck`'s own work set already excludes ready/live-logged sites, and the seam input carries `liveLogSiteIds` computed by the exported function (asserted by the live-log test).
- `assertPurchaseTotalsWithinCaps` enforces registration first via unchanged `enforceSpendCaps`, then rebuilds the renewal halt naming "yearly renewal" with `total_cost`/`account_id`+`account_cost` context — asserted at gate and unit level, including the cents-exact equal-caps case.
- `renewal_unpriced` sits between `unpriced` and the currency check; `VerifiedName`/`RegistrableQuote` carry numeric pairs; `check-domains.ts` is the only `price` reader and now prints both numbers.
- `registrationResponse` + `REGISTRATION_AUTO_RENEW` make `auto_renew_requested` equal the sent body on every write path including reconcile; `approval.renewal_cost` is optional on schema and both log types; `auto_renew_returned`/`expires_at` stay unwritten.
- The launch-line rule's new entry `admin-satellite-approve/scripts/resolve-gate.ts` cannot collide with the reject skill's `scripts/resolve-gate.ts` (different suffix); SKILL.md `## Process` carries the env-file line and the run-without-caps loop; `## Intent Approval` names the normal run. `secret-env-operator-setup.md` unchanged and still accurate.
- Intent halt sits after the intent's own checks and before `approveSatelliteGate`, via `haltIntent` with "normal run" in the detail; `earlyCheck` is never reached on that path (spy count asserted).
- Test-Change trailers: every commit touching a `src/test-files.ts`-matched path carries the trailer (`da4c9b60e0`, `b3b77b95c2`, `5f21f401d9`); product commits `3faafdbbae`, `206c3876a2` touch no test path. The `registration.total_cost` correction cites its own test's arithmetic (20.4+10.2=30.6) — a wrong constant, not a weakened criterion; the equal-caps and breach assertions are unchanged.
- Model-choice check: the launch-line test and all new assertions match literals, codes and numbers — function checks; nothing decides pass/fail on model-written text.

## Fixes

None.

## Nits

- N1 `resolve-gate.ts`: the `PURCHASE_ACCOUNT_UNASSIGNED` throw guards a state `checkEarlyDomains` already makes impossible (verified ids ⊆ the assignment set it resolves). Deferred: defensive-only, no reachable consequence today; would be promoted if a different seam producer ever returns verified ids outside the assignment set.
- N2 `resolve-gate.ts`: `pendingDomainSites`, `pendingNewSiteIds` and `liveLogSiteIds` re-derive `sitesNeedingPurchase`/`siteDomainReady` three times in one call. Deferred: per-site O(n) on small lists; no measured cost.
- N3 `domain-purchase-core.ts`: `assertPurchaseTotalsWithinCaps` returns its own `matrices` while `enforceSpendCaps`'s normalized result is discarded. Harmless unless `enforceSpendCaps` ever transforms the matrix it returns; promoted only if it starts doing so.

## Verdict

`nits`
