# Proposed final shape, check 2: homepage-photo-subjects (#715)

Base: homepage-photo-subjects-final-shape.md. Corrections from the first final check, marked [c2]; every other item stands.

- [c2] Item 1 scope: the block is required wherever variety findings are required (two or more sites, `rendered-review-prep.md` Units, `rendered-review-verify.md` Network variety), including when fewer than two of those sites carry home photos (B X4, D D3).
- [c2] Item 1 invariants (D D2): a per-site entry for exactly the sites in the findings; when `converged`, at least one group, each of two or more sites drawn from those sites, with the shared subject named; the parser refuses anything else.
- [c2] Item 1 record: `writeVarietyFindings` writes the block (it writes a literal object today), and `VARIETY_FINDINGS_SCHEMA_VERSION` moves to 1.1.0 so one version names one shape; an old 1.0.0 file fails loud (D D1, signpost 7a).
- [c2] Item 2 affected sites (B X1): the unit judges every site, and verify sends to the photo repair halt only the converged groups that contain a site affected this cycle; other groups are recorded in the findings without halting. Membership in the affected set has one right answer, so the script decides it.
- [c2] Item 2 costs stated in the leaf (B X2, X3): the repair loop ends at the existing human gate, and the leaf names by path whatever bound the photo repair route already has, adding none; a run with both a converged block and `same_design` pairs writes no design request that run, so design repair starts one round later.
