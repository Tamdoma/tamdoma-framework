# Final check B: homepage-photo-subjects (#715)

Checked 2026-11-19 at HEAD 682e96b9e.

- X1 (items 1 and 2, trap). The variety unit's spec lists every config site, while site units cover only the sites affected this cycle (`test-audit-satellite-network/subroutines/phases/rendered-review-prep.md:49-50`). So on an update cycle that touches one site of a deployed network, the block judges all sites, and a converged call halts `PHOTO_REPAIR_REQUIRED` over photos on live sites that are not in the cycle and that the operator approved at an earlier human gate. INTAKE #715 says earlier networks converged the same way, so each of them would halt on its next update. The shape must say what happens then. One mechanical option: verify routes a group only when it contains an affected site, and records the other groups without halting. Membership in the affected set has one right answer, so a script may decide it.
- X2 (item 2, trap). The halt repeats each round the unit calls `converged`, and the shape names no bound. The leaf should name the existing round limit of the rendered-review repair loop that applies, or say that the loop ends at the human gate. I did not find a bound in `rendered-review-verify.md` (grep for rounds and allowance, today, no match).
- X3 (item 2, order). "Halts before any design-request write" means a run with both a converged block and `same_design` pairs writes no design request, so the design repair starts one full round later. The leaf should state this cost or let both routes record in the same run.
- X4 (item 1, small). "Required also when fewer than two sites carry home photos" is fine, but the unit only exists at two or more sites (`rendered-review-prep.md:50`, "consumed only at two or more" at `:54`). Verify must not demand the block on a one-site network.

No defect in items 3, 4, 5, 6.
