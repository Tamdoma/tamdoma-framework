# Final check 3 B: homepage-photo-subjects (#715)

Checked 2026-11-19 at HEAD 682e96b9e.

- X1 ([c3] item 2 routing, will not work as written). `photo-carry.json` does not record "new or changed this cycle". It records "changed since the prior site review": prep carries "every prior photo verdict whose `input_key` still matches the current inputs" from the prior `site-review.json`, on every fresh request (`test-audit-satellite-network/subroutines/phases/rendered-review-prep.md:50`, `_shared/libraries/satellite-review-records.ts:581-595`). The site units pass in the round that halts, so that round leaves a passed `site-review.json` behind. Consequence: on a fresh network, round 1 halts on a converged group of 7. Rerunning prep and the review with no photo changed makes all 7 carry, so round 2 does not halt and only prints the group line. The halt is cleared by a plain rerun.
- X2 (same cause, the partial repair). If the operator changes 2 of the 7, the other 5 carry in round 2 and pass as "earlier approved", though no human approved them. The shape accepts printing the remainder (D D1), but here the remainder was never at a human gate.
- X3 (a fact that does survive reruns, offered as the fix). What the shape wants is "photos the operator already approved". That is the deployed state, not the last review: a group halts when it holds a site that was never deployed, or whose home photos differ from its deployed snapshot. Prep already tells a peer "still bound to the live build record, dist tree and `site_package_hash`" from one that is not (`rendered-review-prep.md:50`). I did not check that the snapshot allows a per-photo comparison, so the leaf must confirm the source before it names it.
- X4 ([c3] proof, missing case). Add: a never-deployed converged network halts again on a second run with no photo changed.

No defect in the halt text or the printed group line.
