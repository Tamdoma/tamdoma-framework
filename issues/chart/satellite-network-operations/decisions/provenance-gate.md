# Is a rebuild-and-compare provenance gate built?

## Question
Report artifact-provenance-unverified asks for a gate that rebuilds from recorded source in scratch and diffs against the published artifact, plus a sanctioned record of post-build enrichment.

### Carries
A leaf if kept; nothing if dropped.

## Findings
(A) Drop. Fail-closed hash baseline plus a required `site_url` build input covers the observed failure; the gate is a new subsystem with no code overlap. (B) Keep. The hash certifies the artifact against its own recorded baseline; it cannot detect that the recorded source cannot produce the artifact, which was the primary symptom (links present in neither source nor content). Enrichment before baseline recording is invisible to a hash check by construction. If dropped, record it as accepted risk.

## Resolution
Operator 2026-09-13: "2a". Dropped. Accepted risk: edits to the built folder after the build are not detected; the fail-closed hash and the required site_url input cover the observed deploy blockers. Foreclosed: a rebuild-and-compare gate and an enrichment record.
