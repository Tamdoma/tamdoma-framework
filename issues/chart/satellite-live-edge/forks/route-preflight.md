# Purchase route preflight (#853)

## Question

Q1. What does "the purchase route runs its own preflight" run, given that `validation/preflight.md` asks for operator confirmations (payment method, registrant contact, Registrar agreement) that no API read proves, that no script calls it, and that #853 itself says a confirmation would not prove a charge succeeds?

- (a) Code, no operator stop: before its first registration POST, `purchase-domains.ts` runs the existing `checkEarlyDomains` over the whole work set (token present for every assigned account, the planned names registrable on each account's live domain-check, expected currency) and halts run-scoped with zero spend on any problem. `validation/preflight.md`, its catalog row (`SKILL.md:87`), the checklist line (`SKILL.md:140`) and the three `operator_confirmation_required` entries in `data/empirical-verification-decisions.json` are deleted. A declined card still stops at the first POST with `CF_REGISTRATION_REJECTED` and 0 spent (the existing decline stop, #628).
- (b) Wire `validation/preflight.md` as written into `phases/per-network.md`: the agent collects and records one operator confirmation per account of payment method, registrant contact and Registrar agreement, and halts naming any missing one.
- (c) As (a), plus an API read of each account's billing profile for a payment method (needs a token scope the deploy tokens are not known to hold, and a live read proof under N2, pending).

Q2. Should the preflight's quotes serve the cap check, removing the per-site domain-check call that `purchase-domains.ts` makes right before each POST (`per-network.md` step 2), or does the per-site re-check stay?

- (a) The per-site re-check stays: the price at POST time is what the cap guards.
- (b) The preflight quote serves the cap check and the per-site call is removed: one domain-check per account batch instead of one per site.

### Carries

- Signpost 7a: the purchase route runs its own preflight; charting proofs read-only. Signpost 3a: one executable definition every side imports. Signpost 4a and the operator's instruction: remove over add.
- Standing design: a per-item operator stop never stands in for a check (model-choice line); a step physically requiring the operator is a human-only prerequisite.
- Related: forks/renewal-shown.md (Q1a also calls `checkEarlyDomains`, at the gate).

## Findings

Merged notes: ../slots/route-preflight-merged.md. Blind notes: ../slots/route-preflight-{A,B,C}.md. Rebuttals: ../slots/route-preflight-rebuttal-{B,C}.md.

- better-than-training, inspected 2026-11-24: `purchase-domains.ts` resolves the token in the loop; `SecretHalt` is rethrown and aborts the run with empty `site_outcomes` after earlier sites bought (B rebuttal D3).
- better-than-training: a failed per-site domain-check throws a halt not in `RUN_SCOPED_HALTS`, the site is recorded failed and no log is written because the `registering` log comes later (B rebuttal D1). Changed Q2 from (b) to (a).
- better-than-training: `HALT_CODES` holds `EARLY_CHECK_FAILED` (used by init) and `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` (used only by `preflight.md`) (C rebuttal 4).
- better-than-training: no `.ts` reads `data/empirical-verification-decisions.json`; its schema requires the three keys; `connectors/cf-zone-resolve.md` names it (B,C).
- better-than-training, developers.cloudflare.com registrations create (read 2026-11-24): "Use `POST /domain-check` immediately before calling this endpoint" (B).
- better-than-training: `early-check.ts` reads a token for every site's account; the domain-ready command needs the same tokens next (B rebuttal D4).
- `preflight_notes` is declared on both log types and the schema and written by no current code; removing it from the schema could refuse an old log (C rebuttal 3). Out of scope, recorded only.

## Taken

A's pick under full autopilot, 2026-11-24: Q1 (a), Q2 (a). Decided by signposts 3a (one shared check), 4a (remove the unrun rule) and not rewiring the money path charting cannot observe (7a).

Q1 shape: after the existing empty-work-set return, `runPurchase` calls `checkEarlyDomains` unchanged over its work set (sites without a live log, as init and `check-domains.ts` use it) and, from the verified quotes plus prior spend, checks the run's registration total and yearly renewal total against both caps through the existing caps helper. Any problem halts `EARLY_CHECK_FAILED` before any POST; every site reports `not_run`. Delete `subroutines/validation/preflight.md`, its `SKILL.md` catalog row and checklist line, `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` and its fixture references, `data/empirical-verification-decisions.json` with its schema, and the `cf-zone-resolve.md` sentence naming it; `SKILL.md` Step 1 and `kit/quickref.md` sentences promising other pre-purchase verification name the code step or go.

Q2 shape: the per-site domain-check, `assertPlannedDomainRegistrable` and per-POST `assertPurchaseWithinCaps` stay as they are; the per-site quote now also supplies `approval.renewal_cost` for the log.

Binding avoidance mechanisms: reruns pass (sites with live logs skipped, as today); an empty work set makes no call; one purchase test case: a preflight problem means no POST and no log; no clock or max-age branch.

Rejected: Q1 (b) per-account operator confirmations; Q1 (c) billing read (no bank-decline detection, needs N2); Q2 (b) (moves outages onto the POST, needs a second work-set definition); C's max-age fallback (clock branch in the money path); C's one-time onboarding check (stored copy of an outside fact); C's new-sites-only token filter (a second work-set definition).

Standing dissent: C holds Q2 (b) (../slots/route-preflight-rebuttal-C.md 1).

### Corrections after the final-shape check (2026-11-24, ../slots/route-preflight-final-check-{B,C}.md), A's, superseding the shape paragraphs above where they differ

1. (B G1, C 1) Placement: after `checkPurchaseApproval`, inside the purchase lock, before the site loop.
2. (B G2, C 3) The preflight runs only when the work set holds a pending `new` site; existing-only runs are unchanged. Mixed runs read every work-set account's token (the next command needs them).
3. (C 2) `RunPurchaseOptions` gains an `earlyCheck` seam defaulting to `checkEarlyDomains` with the real secret reader; existing purchase tests inject it.
4. (B X1, C 5) Before throwing, the preflight halt sets `site_outcomes` to `not_run` for every work-set site. `EARLY_CHECK_FAILED` is for early-check problems only and is thrown before the loop, so it does not join `RUN_SCOPED_HALTS`.
5. (B X2, C 4) Totals use the one exported totals function of renewal-shown correction 5 (two matrices through `enforceSpendCaps`, failure `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`). Registration matrix: `sumPriorSpend` plus verified quotes. Renewal matrix: the run's verified renewal quotes. Per-POST `assertPurchaseWithinCaps` stays registration-only; a renewal change within one run is not re-checked.
6. (B X4) The live-log set comes from the one exported function in `libraries/early-check.ts` (renewal-shown correction 9).
7. (B G3) Problems print with `earlyCheckProblemLines(..., 'manual')`.
8. (B G4, C 3; C 6) `preflight_notes` and `resolveZoneBranch` are out of scope (neither depends on the deleted files); recorded only.

#### Corrections after the leaf review (2026-11-24, A, autopilot)

- L7 (B P2, C): the preflight sits inside the `try` whose `finally` releases the purchase lock.
- L8 (C 3): missing approval caps halt `PURCHASE_CAPS_MISSING` before the totals call, with every site `not_run`.
- L9 (B P3, C 4): the seam default forwards `fetcher` and `approval.currency`, and `siteId: options.siteId` is passed; `resolveToken` is not reused.
- L10 (B P1, C 1): the `validation/preflight` row in `.claude/hooks/tests/validate-handoff-schema.test.ts` is deleted with the file.
- L11 (B P4): "one purchase test case" is replaced by one own test per criterion that needs one.

## Charting proofs

- P1 2026-11-24, recorded response, free. Operation: `POST /accounts/{account_id}/registrar/domain-check` (existing; now also called from the approval gate and the purchase preflight through `checkEarlyDomains`). Command: none run at charting (signpost 7a, N2 pending); read of `.claude/skills/dev-cf-domain-purchase/test/fixtures/recorded/domain-check-available.json` and its README row. Identity: a satellite hosting-pool account token (anonymized), the identity the leaf uses. Source: `MDConsultingNY/ankle-and-foot-surgery-llc@dde45289f9` site-1 dry-run availability `raw_result`, recorded 2026-11-07/2026-11-11. Result: reply carries `pricing.currency: "USD"`, `registration_cost: "11.17"`, `renewal_cost: "11.17"` as strings. Cleanup: none. Limits: does not show a reply with renewal above registration, a non-USD reply, a missing `renewal_cost`, or any change to the endpoint after 2026-11-11; the negative shapes stay hand-written in tests per the README.
