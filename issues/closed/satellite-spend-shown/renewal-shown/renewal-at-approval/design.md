# Design: renewal-at-approval

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### renewal-shown (forks/renewal-shown.md), heading `## Taken`

A's pick under full autopilot, 2026-11-24: Q1 (a) as corrected, Q2 (a) as corrected. Decided by signposts 7a (the operator sees the figure before deciding) and 1a (no stored copy).

Q1 shape: when a pending `new` site exists, `resolve-gate.ts` runs `checkEarlyDomains` before the caps check and prints per domain the registration and yearly renewal quote, the network and per-account totals of each, and one line that every domain is registered with auto-renew on and the figure is today's registry quote. A run without caps then halts `PURCHASE_CAPS_MISSING` with the figures on screen; a run with caps prints the same and records approval as today. `purchase_approval` gains no field. At purchase, the run-start preflight (route-preflight Q1) also requires the yearly renewal total of the run's sites to fit `max_network_spend` and each account's to fit `max_account_spend` (B MO1); the caps bind every year. `RegistrableQuote` carries `renewal_cost` and `assertPlannedDomainRegistrable` rejects a `new` name with no finite positive renewal. Compare in cents and check currency.

Binding avoidance mechanisms: gate line says "today's registry quote"; the gate launch line loads the env files and `resolve-gate.ts` joins the launch-line test in `check-domains.test.ts`; an early-check problem halts the gate printing `earlyCheckProblemLines`; existing-mode-only approvals make no quote read; tests inject the early check (no Cloudflare in tests).

Q2 shape: `registration_response.auto_renew_requested` comes from the one constant the POST body sends and is written with the first `registering` log, before the POST, and kept through `settleOutcome` and `reconcileRegistering`; the log's `approval` block gains optional `renewal_cost` from the per-site quote (schema and both log types). `auto_renew_returned` and `expires_at` are not written: cut to Off route, #852 stays open for them and for decommission's warning.

Rejected: Q1 (b) stored copy with no refresh path (init quotes fresh ledgers only); Q1 (c) no figure (fails 7a); B MO2 offline cap-only (no figure); C `--max-annual-renewal` (a third typed number); Q2 (b) GET after spend (needs N2, post-spend failure); POST-reply `context.registration` reader (no recorded shape).

Standing dissent: C holds Q1 (b), showing figures on STATUS and keeping the gate offline and secret-free (../slots/renewal-shown-rebuttal-C.md 1 and 2). C would write `null` for returned and expiry (rebuttal 3); A follows B D3 (absent, not null).

#### Corrections after the final-shape check (2026-11-24, ../slots/renewal-shown-final-check-{B,C}.md), A's, superseding the shape paragraphs above where they differ

1. (B X1, C 2) `auto_renew_requested` is written wherever `registration_response` is built, through one small builder used by the four `registration_response` literals in `purchase-domains.ts`; the pre-POST `registering` log carries no `registration_response` (schema requires `terminal_status`). C's schema change is not taken.
2. (B X2) `approveSatelliteGate` gains a `deps` parameter with `earlyCheck`, as `init.ts` has; in scope: `hooks/tests/resolve-gate.test.ts`, `hooks/tests/manual-gate-entry.test.ts`, `workspaces/seo/satellite-network/test/run-fixture-network.ts`, `workflow/scripts/test-satellite-network-blueprint.ts`, `skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`.
3. (B X3, C 6) `admin-satellite-approve/SKILL.md` `## Process` step 1 becomes a full `bun` launch line with the three `--env-file` flags and the path `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`; the launch-line test entry is `admin-satellite-approve/scripts/resolve-gate.ts` (not `scripts/resolve-gate.ts`, which would match the reject skill).
4. (B X4) `## Process` says: when a pending site is `new`, run without caps, show the printed figures, ask the operator for caps, run again with them.
5. (B X5, C 4) One exported totals function in `dev-cf-domain-purchase/libraries/` builds a registration matrix and a yearly renewal matrix and passes each to the existing `enforceSpendCaps` (dollar values, as that helper compares today; "compare in cents" is dropped). A failure keeps `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`, with "yearly renewal" in the renewal message. The gate calls it on the full pending set before `resolveCheckpointGate` and refuses; the purchase preflight calls it on the run's set (route-preflight).
6. (B route X3, C 3) The renewal bound is checked on the full pending set at the gate and on the run's pending sites at purchase; already-registered sites are not re-summed at purchase (they were inside the gate's total). The registration bound keeps prior spend as today.
7. (C 1) `approveSatelliteGateFromIntent` halts `PURCHASE_CAPS_MISSING` before any quote read when the cycle has a pending `new` site, using the existing pending-site helper, so intent approval makes no outside call.
8. (B G1, C 7) `VerifiedName` carries the numeric registration and renewal values from `RegistrableQuote`.
9. (B G3, C 5) One exported live-log-set function in `libraries/early-check.ts`, used by `check-domains.ts`, the gate and the purchase preflight; init keeps its empty set (fresh ledger).
10. (B G4) The gate and purchase print problems with `earlyCheckProblemLines(..., 'manual')`.

The added gate refusal and intent halt are peer-proposed fixes; the leaf-review exchange is their focused check.

#### Corrections after the leaf review (2026-11-24, A, autopilot)

- L1 (B R2): the totals function sums integer cents and divides by 100 once before building each matrix, so a cap equal to the printed total passes; `enforceSpendCaps` stays unchanged. This replaces correction 5's "compare in cents is dropped".
- L2 (B R1): the gate's registration total includes `sumPriorSpend` over all ledger site ids, printed as its own line; both callers pass the same input shape.
- L3 (C 2, B R4): the intent halt sits after the intent function's own envelope checks and before it calls `approveSatelliteGate`; its detail names the normal run, and `## Intent Approval` says so (B R5). The intent function takes the same `deps` (B R6).
- L4 (C 3): supplied but invalid caps halt `PURCHASE_CAPS_MISSING` before any quote read; an early-check problem halts `EARLY_CHECK_FAILED` with no totals printed (B G1, C 5).
- L5 (B R11): `## Process` says run without caps, and on `PURCHASE_CAPS_MISSING` show the figures, ask for caps and run again.
- L6 (B G4, G3, R7): missing renewal rejects as `renewal_unpriced`; `VerifiedName`'s numbers replace its `price` string; per-account keys are `account_id` from `assignedHostingAccounts`.

### route-preflight (forks/route-preflight.md), heading `## Taken`, the parts this leaf delivers

Exclusion: the purchase preflight itself, its halt, the deletions and the per-site check belong to preflight-before-spend. This leaf delivers only what that leaf consumes: the totals function (renewal-shown correction 5, route-preflight correction 5), `VerifiedName` numeric values (renewal-shown correction 8) and the live-log-set function (renewal-shown correction 9, route-preflight correction 6).

### edge-redirects (forks/edge-redirects.md)

Exclusion: the whole #855 piece is Off route in the chart; no edge work here.

### Standing design

/home/ivan/.akrogon/releases/1f563e7d7ee7834202bea770f4d4aa66be954670/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: every proof runs the real `resolve-gate.ts`, `assertPlannedDomainRegistrable` and purchase writers in process with the early check and the registrar reply injected from the recorded `domain-check-available.json` envelope; negative replies (missing, zero or non-numeric `renewal_cost`) stay hand-written as the fixture README says. No test reaches Cloudflare and no test reads `.env`. Criterion 4 is a fail-first fix. The launch-line rule reads `SKILL.md` lines, never a hand-kept list. No paid launch.

## Held disagreements

- not a decision, the decision stands. Against renewal-shown Q1 (a): store quotes at init and show them on STATUS so the gate stays offline and secret-free (C, slots/renewal-shown-rebuttal-C.md 1 and 2). Answered by B (slots/renewal-shown-rebuttal-B.md D1, D2): init quotes fresh ledgers only, so a stored figure has no refresh path, and init already needs the same tokens. State: unanswered by the operator.
- not a decision, the decision stands. Against Q2's absent returned and expiry keys: write them as `null` (C, slots/renewal-shown-rebuttal-C.md 3). A followed B D3: an always-null field reads as delivered. State: unanswered by the operator.

## Leaf architecture

- Sources: none. #852 is a partial match: this leaf delivers the shown renewal, the yearly bound and the logged request; `auto_renew_returned`, `expires_at` and the decommission warning are Off route and #852 stays open.
- Owned surfaces: `admin-satellite-approve/scripts/resolve-gate.ts` (`approveSatelliteGate` order and `deps`, `approveSatelliteGateFromIntent` with the same `deps`, one local pending-`new` function) (B), `admin-satellite-approve/SKILL.md` `## Process` and `## Intent Approval` (B); `dev-cf-domain-purchase/test/purchase-domains.test.ts` and the existing test home of `assertPlannedDomainRegistrable` (B,C); `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`assertPlannedDomainRegistrable`, `RegistrableQuote`, the new totals function beside `enforceSpendCaps`, both log types' `approval.renewal_cost`); `dev-cf-domain-purchase/libraries/early-check.ts` (`VerifiedName`, the live-log-set function); `dev-cf-domain-purchase/scripts/check-domains.ts` (uses it); `dev-cf-domain-purchase/scripts/purchase-domains.ts` (the `registration_response` builder, `approval.renewal_cost`); `dev-cf-domain-purchase/data/purchase-log.schema.json`; `dev-cf-domain-purchase/test/check-domains.test.ts` (launch-line entry); `arch-plan-satellite-network/scripts/init.ts` only if `VerifiedName` consumers need it.
- Callers of `approveSatelliteGate` that gain the injected seam: `.claude/hooks/tests/resolve-gate.test.ts`, `.claude/hooks/tests/manual-gate-entry.test.ts`, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `dev-cf-domain-purchase/test/purchase-approval.test.ts`.
- Literal interfaces: the gate print lines name `site_id`, name, account, registration and renewal (dollars, currency), the prior spend, the two totals and the per-account totals; the auto-renew line says the figure is today's registry quote. An early-check problem halts `EARLY_CHECK_FAILED`, printed with `earlyCheckProblemLines(..., 'manual')`, and no totals print (B,C). The renewal cap failure keeps `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` with a message naming "yearly renewal", built by the totals function since `enforceSpendCaps` hard-codes its messages (B). Missing renewal rejects with reason `renewal_unpriced` (B).
- Totals: the totals function sums integer cents (`Math.round(cost * 100)`, prior spend rounded the same way) and divides by 100 once before building each matrix, so a cap equal to the printed total passes; `enforceSpendCaps` is unchanged (B; supersedes renewal-shown correction 5's "compare in cents is dropped"). Per-account keys are `account_id` from `assignedHostingAccounts(config, ledger, siteIds)`, looked up by `VerifiedName.site_ids`, matching `sumPriorSpend`'s `per_account_cost` keys (B). The gate passes `sumPriorSpend(networkArtifactRoot(networkId), <all ledger site ids>, 'USD')`; an empty verified set still runs with prior spend only, no branch (B,C).
- Order in `approveSatelliteGate`: readiness, audit TTL and review checks; invalid supplied caps (`PURCHASE_CAPS_MISSING`, no quote read); quote read and print; missing caps halt; totals refusal; `resolveCheckpointGate` (C). The intent function halts after its own intent checks and before calling `approveSatelliteGate`, so the intent envelope refusals keep their order (C).
- The gate's work set is the pending set `sitesNeedingPurchase(...).filter(!siteDomainReady)` it uses today; its quote read covers its `new` sites minus the live-log set.
- Consumer of the totals function and the live-log set: preflight-before-spend (blocked-by this leaf).
- Exclusions: the purchase preflight (preflight-before-spend); `auto_renew_returned`, `expires_at`, any registration GET and the decommission connector (Off route); `preflight_notes`, `resolveZoneBranch` (recorded only); STATUS rendering (no change).
- Open for the plan: the existing `resolve-gate` tests that expect `PURCHASE_CAPS_MISSING` with no outside call on a network with a pending `new` site: name which inject a stub early check and which move to the intent path.
- Open for the plan: the intent proof's fixture (a recorded intent on a cycle with a pending `new` site), built beside the existing gate tests.
