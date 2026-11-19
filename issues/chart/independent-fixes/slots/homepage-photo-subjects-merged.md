# Merged notes: homepage-photo-subjects (#715)

Blind notes = the opening maps. Merged by A 2026-11-19.

## Facts

- Rule 1.0.0, one source `PHOTO_RELEVANCE_RULE_TEXT` (`satellite-review-records.ts`) with verbatim copies in `photo-gate.md` and `rendered-satellite-review.md` and a drift check `check-photo-relevance-rule.ts` (B, C, D). Home clause: "A home page shows a credible spa or business setting".
- Subjects are chosen per site in `00-network/photo-generation-plan.json` jobs with no cross-site instruction (B); placement guidance varies placement types only (all).
- The `network-variety` unit (`test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`) sees every site's home captures and records pairs only; `imagery` = photo treatment; `same_design` routes to design repair, which cannot swap photos (all).
- Recordings (A, 2026-11-19): the committed rendered-review recordings (`.claude/hooks/tests/fixtures/unit-outcome/rendered-review/`) are site units carrying `rendered-satellite-review.md`; no recording carries `rendered-satellite-variety.md` or `photo-gate.md`. The homepage-chain variety fixtures are hand-written. So changing the variety unit and photo-gate needs no re-record; changing the rule text changes `rendered-satellite-review.md` and the prep fingerprint (`input_key` hashes rule text), which re-judges every photo on in-flight networks and touches recorded site-unit inputs.

## Q1 Who judges subject sameness across the network

- O1 The `network-variety` unit adds one network-level block to `variety-findings.json` (A, B, C, D): per site what the home photo shows, plus the model's recorded call on whether subjects converge and which sites, with a reason. Verify routes it to the photo-gate repair route (`PHOTO_REPAIR_REQUIRED`), never to design repair, halting before any design-request write (C). Missing block fails loud (C, signpost 7a). Shapes: B groups of sites with reason (empty list = no convergence); C `converged` bool + summary + per-site scene; D per-site subject + verdict + reason. The record names sites and subjects so the re-place run knows what to change (D R7).
- O2 Fold into pairwise `same_design`/`imagery` (all reject): wrong lane, burns the design repair allowance, pairwise is the wrong shape for 7 of 10.
- O3 New separate batch unit (C rejects): loads the same captures twice.
- O4 Placement agent judges itself (B rejects): the converging agent is the judge.

## Q2 Prevention where the subject is chosen

- One guidance line in `photo-gate.md` beside the existing tie-break: homepage subjects vary across sites, in the generation plan and in placement (A, B, C, D). Guidance only, the model's choice.

## Q3 The relevance rule

- O1 Bump to 1.1.0 widening the home clause to visible business elements (setting, consultation, front desk, equipment or product in use, treatment in progress), stock-as-staff ban kept, pure lifestyle still fails; B, C also drop "spa" wording (B, C, D).
- O2 Keep 1.0.0 (A): the reporter's own workaround subjects (consultation, front desk, staff at work, equipment close-up) are business settings and passed; only lifestyle failed, which is the rule working. B: "the repair has nowhere to go except another interior" under O2; A: front desk and consultation are not interiors-with-a-chair and already pass.
- Cost of O1: version bump re-judges every placed photo on in-flight networks once (B, C, D) and changes a recorded site-unit input (A).

## Proof

Script: schema/parser, verify routing (converged block halts the photo route naming sites, writes no design request; empty recorded block passes; missing block fails loud), hand fixtures updated. Model stage: the convergence call itself. B, C, D want one real variety run on converged captures under a grant. Standing-design: "The choice itself takes no test ... a choice never buys a paid call by itself, and the leaf states what stays unproven" (A).

## Differences

Rule bump (B, C, D) vs keep (A). Real model run for the call (B, C, D) vs read-not-tested (A).
