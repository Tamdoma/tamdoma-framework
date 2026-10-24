# Review teeth

## Question

Q1. How does the rendered review fail a site that is plain or looks like a peer?
- 1a Measured only: the review checks from computed styles that the site's recorded profile applied (fonts loaded, key tokens), and P2 treats the profile as a slot so a pair sharing a profile fails; phone header and menu-close checks from [phone-chrome](phone-chrome.md).
- 1b 1a plus a named-evidence visual judgment: the reviewer may fail a pair it names with capture evidence, routed to the existing `assignment` repair.
- 1c A blocking similarity score (reopens simplify Q11).

### Carries

- simplify Q11 (`issues/chart/satellite-network-simplify/forks/quality-proof.md`): near-similarity advisory until calibrated on operator-labelled pairs.
- P2 rule "no named evidence means no fail" (`rendered-satellite-review.md` Step 3).
- `verify-rendered-review.ts` halts on module/content/photo defects instead of creating repairs (B).
- Depends on [design-profiles](design-profiles.md).

## Findings

Merged notes [review-teeth-merged](../slots/review-teeth-merged.md), rebuttals [B](../slots/review-teeth-rebuttal-B.md) and [C](../slots/review-teeth-rebuttal-C.md).

- Distinctness belongs to a rendered pair, not to the pool: persona colours, content length, photos and hero modules vary per site, so two pool-distinct profiles can converge on real pages (C, rebuttal).
- A's pool invariant "no two profiles share a heading family" is unpriced: at least 16 heading families in every frozen closure, against the small font pool taken in design-profiles (C, rebuttal). B: no evidence shows such invariants are needed or enough (B, rebuttal).
- Profile repair needs the assignment repair contract changed under any option: `satellite-review-records.ts:62-75,387-415` and `apply-review-repair.ts` carry only the five `VariantSlot`s (B,C).
- `page-measure.mjs` returns no computed font family, spacing or radius today (C).
- A computed-value mismatch is a renderer defect, not an assignment repair (B, rebuttal).
- Single-site defects already have routes: P1 measured fails, impeccable hard-fails, `module_defect`, `page_content` (`verify-rendered-review.ts:199-293`) (C, rebuttal).
- WebDevJudge (arXiv 2510.18560): model judges lag experts, pairwise beats single grading (A).

## Taken

A's pick (autopilot, 2026-10-21): `1b` in C's shape. A changed from its map pick 1a after C's rebuttal.

- Layer 1, pool time (design-profiles leaf): pairwise checks over the profile pool and the contact sheet. No unique-heading-family invariant.
- Layer 2, network review, measured: new computed-style fields (heading and body family, spacing and radius) compared by exact value with the site's recorded profile. A mismatch is a renderer defect and halts like `module_defect`.
- Layer 3, network review, judged: the reviewer may fail a pair of sites it names, with page, region and both capture paths. The finding is an `assignment` finding carrying `profile`. The occupancy-aware spreader picks the replacement profile. The reviewer only fails. `apply-review-repair.ts` and the review records gain `profile`.
- Bound: one judgment repair round per site per review cycle, then the operator decides at the human gate.
- No standalone per-site plainness verdict. Single-site finish fails only on concrete named defects through existing routes. Plainness is handled at pool acceptance.
- Rejected 1a: pool checks cannot see per-site rendering. Rejected 1c: simplify Q11 unmet, no labelled pairs, `network-near-similarity.ts` scores DOM structure, not look.
- Standing dissent: B wants a per-site quality verdict for an unfinished site with no similar peer.

Correction appended 2026-10-21 (A's, under autopilot, after leaf review [B](../slots/leaf-review-B.md)): the bound "then the operator decides at the human gate" becomes a named halt at `network-review-verify` that keeps the failed review, so the operator decides there. No new gate disposition. Reason: an empty repairs list must not read as acceptance, and a halt needs no new transition (B).
