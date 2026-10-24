# Rebuttal: focus-walk-identity (slot C)

## Q1. Element identity

No disagreement.

## Q2. 20-Tab cap

No disagreement.

## Q3. Same element on two presses in a row

Disagree with B's pick: stop as at a return.

- Claim: a consecutive repeat of the top-document `activeElement` is not a proven return to a visited element, and skipping it is not frame or shadow descent. The walk still records the host once, exactly as today; it only refuses to call the host's second report a cycle. Recording inner controls is the separate descent contract, which I also leave out.
- Evidence: practitioner, my probe on the real page-measure + blepsis + managed-Chromium stack, 2026-10-21 (results in `focus-walk-identity-C.md`, Q3 part 3): a cross-origin iframe gives `Before, IFRAME, IFRAME, After` and an open shadow host gives `Before, X-HOST, X-HOST, After`, so stopping at the second host report drops the controls after the embed. B's position is model-knowledge and, per the merged notes, was not exercised on frames or shadow roots. Better-than-training, `rendered-satellite-review.md` and `rendered-variant-review.md` at `fe67110ec`, 2026-10-21: `focus_order` not reaching the controls or CTAs is a P1 fail, so the false stop produces a false fail, while the cost of skipping a truly stuck element is bounded by the 20-press cap with the same recorded order.
- What would change my mind: probe evidence on this stack that focus inside frames or shadow trees does not behave as above, or evidence that pages under rendered review carry no multi-stop frames or shadow hosts but do carry single-element Tab traps where burning the remaining presses causes real harm (not just spent ops), or an operator ruling that "visited element" in the destination means the top-document reported element even when it is a retargeted host.

## Body entry

Disagree with B's pick: keep body handling unchanged.

- Claim: `document.body` past the last control is not a focusable element in the order; recording it puts a `{tag:"body", text:<first 60 chars of page text>}` entry into `focus_order`. It should not be recorded. Whether the walk then stops at body or presses on to the wrap-to-first repeat is secondary; either removes the false entry.
- Evidence: practitioner, same probe, 2026-10-21 (`focus-walk-identity-C.md`, "Past the last element in headless Chromium"): after the last focusable, Tab sets `activeElement` to `document.body` and the next Tab wraps to the first element. Better-than-training, `EXPR_FOCUS_DESC` in `page-measure.mjs` at `fe67110ec`, 2026-10-21: only `document.documentElement` is nulled, so body is described like a control. Better-than-training, consumers at the same commit (`review-variants.mjs` length check, both subroutines' reach-the-controls rule), 2026-10-21: nothing reads a body entry as an end-of-page signal.
- What would change my mind: a consumer that uses the body entry as a deliberate end-of-order marker, or an operator ruling that entry-for-entry output compatibility outranks removing a non-control from `focus_order`.
