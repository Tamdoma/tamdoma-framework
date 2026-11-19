# Final check C: dilutor-attestation (#706) (2026-11-19)

1. **Item 4's claim *"so the render pre-pass halt classification is unchanged"* is false at `.claude/skills/dev-render-satellite/scripts/render-sites.ts:807-829` (verified 2026-11-19):**
   - Lines 807-813 classify the halt code using `failure.rows.some((row) => row.outcome === "challenge" || row.outcome === "unverified")`.
   - Line 818 builds the offending-URL list using `failure.rows.filter((row) => row.outcome !== "live")`.
   - If a site has one **attested** `challenge` URL (still carrying `outcome: "challenge"` plus an attested marker) AND one **dead** `404` URL (`outcome: "dead"`), `checkDilutorLiveness` halts `DILUTOR_LIVENESS_FAILED` with both rows in `details.urls`, and `render-sites.ts:807-829` **misclassifies the halt as `DILUTOR_LIVENESS_UNVERIFIED`** AND **names the passing attested URL as failing**.
   - Fix: update `render-sites.ts:807-829` (and its `LivenessRow` type) to exclude attested rows when computing the halt code and failure message, and add a mixed-site (1 attested challenge + 1 dead 404) test to Item 9 Proof.
