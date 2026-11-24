# Design: preflight-before-spend

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### route-preflight (forks/route-preflight.md), heading `## Taken`

A's pick under full autopilot, 2026-11-24: Q1 (a), Q2 (a). Decided by signposts 3a (one shared check), 4a (remove the unrun rule) and not rewiring the money path charting cannot observe (7a).

Q1 shape: after the existing empty-work-set return, `runPurchase` calls `checkEarlyDomains` unchanged over its work set (sites without a live log, as init and `check-domains.ts` use it) and, from the verified quotes plus prior spend, checks the run's registration total and yearly renewal total against both caps through the existing caps helper. Any problem halts `EARLY_CHECK_FAILED` before any POST; every site reports `not_run`. Delete `subroutines/validation/preflight.md`, its `SKILL.md` catalog row and checklist line, `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` and its fixture references, `data/empirical-verification-decisions.json` with its schema, and the `cf-zone-resolve.md` sentence naming it; `SKILL.md` Step 1 and `kit/quickref.md` sentences promising other pre-purchase verification name the code step or go.

Q2 shape: the per-site domain-check, `assertPlannedDomainRegistrable` and per-POST `assertPurchaseWithinCaps` stay as they are; the per-site quote now also supplies `approval.renewal_cost` for the log.

Binding avoidance mechanisms: reruns pass (sites with live logs skipped, as today); an empty work set makes no call; one purchase test case: a preflight problem means no POST and no log; no clock or max-age branch.

Rejected: Q1 (b) per-account operator confirmations; Q1 (c) billing read (no bank-decline detection, needs N2); Q2 (b) (moves outages onto the POST, needs a second work-set definition); C's max-age fallback (clock branch in the money path); C's one-time onboarding check (stored copy of an outside fact); C's new-sites-only token filter (a second work-set definition).

Standing dissent: C holds Q2 (b) (../slots/route-preflight-rebuttal-C.md 1).

#### Corrections after the final-shape check (2026-11-24, ../slots/route-preflight-final-check-{B,C}.md), A's, superseding the shape paragraphs above where they differ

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

### renewal-shown (forks/renewal-shown.md), heading `## Taken`, the parts this leaf relies on

Exclusion: the gate print, gate refusal, intent halt, log fields and launch line belong to renewal-at-approval. This leaf calls the totals function (correction 5) on the run's set (correction 6), and uses the live-log-set function (correction 9) and `VerifiedName` numeric values (correction 8), all delivered by renewal-at-approval.

The renewal-shown leaf-review corrections L1 and L2 (cents sum, prior spend in the gate total) bind the totals function this leaf calls.

### edge-redirects (forks/edge-redirects.md)

Exclusion: the whole #855 piece is Off route in the chart; no edge work here.

### Standing design

/home/ivan/.akrogon/releases/1f563e7d7ee7834202bea770f4d4aa66be954670/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: proofs run the real `runPurchase` in process with the existing fixture network helpers, the early check injected through the new seam or driven by injected registrar replies from the recorded `domain-check-available.json` envelope; no test reaches Cloudflare or reads `.env`. Criteria 1 and 2 are fail-first. Deleted files and halt codes are proven by the diff and by the existing suite staying green, not by a test that lists names. No paid launch.

## Held disagreements

- not a decision, the decision stands. Against route-preflight Q2 (a): remove the per-site domain-check and let the preflight quote serve the caps and the log (C, slots/route-preflight-rebuttal-C.md 1). Answered by B (slots/route-preflight-rebuttal-B.md D1): a failed per-site read stops only its site with no log, while a failed POST leaves a site to reconcile. State: unanswered by the operator.

## Leaf architecture

- Sources: Tamdoma/tamdoma-framework#853.
- Blocked-by: renewal-at-approval, for the totals function, the live-log-set function and `VerifiedName` numeric values.
- Owned surfaces: `dev-cf-domain-purchase/scripts/purchase-domains.ts` (`runPurchase`, `RunPurchaseOptions.earlyCheck`); `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`HALT_CODES` removal of `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE`); `dev-cf-domain-purchase/test/run-fixtures.ts`; `dev-cf-domain-purchase/test/purchase-domains.test.ts`; `dev-cf-domain-purchase/SKILL.md`; `dev-cf-domain-purchase/subroutines/validation/preflight.md` (deleted); `dev-cf-domain-purchase/subroutines/connectors/cf-zone-resolve.md`; `dev-cf-domain-purchase/subroutines/phases/per-network.md` (prose naming the preflight step); `dev-cf-domain-purchase/kit/quickref.md`; `dev-cf-domain-purchase/data/empirical-verification-decisions.json` and `.schema.json` (deleted); `.claude/hooks/tests/validate-handoff-schema.test.ts` (`LEAF_DECLARED_INPUTS` row) (B,C).
- Token reading: `checkEarlyDomains` reads a token for every work-set site's account, `existing` ones included; the domain-ready command reads the same tokens next, so this is unchanged.
- `EARLY_CHECK_FAILED` is thrown before the loop and does not join `RUN_SCOPED_HALTS`; `site_outcomes` is filled before the throw so the CLI's failed log lists every site.
- The renewal total covers the run's sites only; already-registered sites were inside the gate's total (renewal-shown correction 6). Per-POST caps stay registration-only.
- Seam: the default `earlyCheck` forwards `fetcher` and `approval.currency`; `resolveToken` is not reused (its shape differs from `EarlyCheckDeps.readToken`); the token read itself is already proven at `checkEarlyDomains` (B,C).
- Placement: inside the `try` whose `finally` releases the lock, so a preflight halt never leaves `PURCHASE_LOCK_HELD` (B).
- Live-log set is by file existence; a `planned` or `approved` log would be skipped by the preflight and still POST, but nothing writes those statuses today (signpost 8a). Recorded so the plan does not meet it as a surprise (B,C).
- Tests: one own test per criterion that needs one; this supersedes route-preflight Taken's "one purchase test case" (B). Cap arithmetic is proven at the totals function in renewal-at-approval; criterion 2 shows the matrices' inputs.
- Exclusions: gate behavior (renewal-at-approval); `preflight_notes`, `resolveZoneBranch` (recorded only); edge work (Off route).
- Open for the plan: how the existing purchase tests supply the new seam (one shared stub in the existing fixture helper) so every current case keeps its expected result, and where the missing-caps halt moves from the loop (C).
- Open for the plan: the exact `SKILL.md`, `per-network.md` and `kit/quickref.md` sentences changed, each naming the code step or removed.
