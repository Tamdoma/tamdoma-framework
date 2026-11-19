# Final check 2 D: homepage-photo-subjects (#715)

Basis: live code read 2026-11-19. Only [c2] items checked.

- D1 Item 2's affected-site filter can leave a converged remainder that never halts again. A group halts only while it contains a site affected this cycle, and a repair cycle can only re-place photos on affected sites: peers enter rendered review as comparison inputs, never as site units (`rendered-review-prep.md` Units). So a repair that changes the one affected member's photo can leave the remaining peers still sharing the subject, and from the next cycle that peer-only group is "recorded without halting" forever, which is the original defect (convergence reaching the human gate) reduced to the peer subset. The shape needs the repair side stated: a halting group sends every group member to re-place (making them affected), or a recorded peer-only converged group still surfaces at the human gate instead of passing silently.
