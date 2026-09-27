# Slot A: tokens, quality proof, anonymizer retirement

## T1 Tokens
- Script from the persona seed. The renderer owns templates and tokens together, so contrast for the closed role set (contrast-core role set, verify-token-contrast.ts) is satisfied by construction: pick palette, reject pairs below threshold, re-pick deterministically. No model session.
- Still checked on final bytes: text over images/overlays, hover/focus states. The renderer knows every such pairing from its templates, so the final-byte audit checks them against rendered CSS. #60A (unsatisfiable rendered contrast) is obsolete under the renderer.
- #59 old token files: running networks finish on their recorded contract with the old checker; new networks use the new token format only. No dual-format reader in the new path.

## P1 Quality proof
- Both impeccable audits leave the route (satellite-network.md:32-33,47-48): one reviews a token yaml the script now guarantees, the other reviews SVG placeholder images.
- Seeded variants are cheap proof of difference by construction but do not prove "looks different" (B earlier: different seeds can look alike).
- Recommend: seeded variants plus one network-level rendered review session that sees screenshots of all sites side by side (1 subscription session per network, not 10). It judges family resemblance and obvious quality defects and writes per-site findings that feed the build gate. Keep it during rollout; decide on evidence whether it stays.

## P2 Structural check
- The current metric is Jaccard over exact per-page tag-sequence hashes (audit-core.ts:1299-1302). One tag difference anywhere changes a page hash, so 10 sites with identical chrome score 0.04 (#63). It measures nothing useful.
- Research: practitioner/primary · Agirre, Jerico, Castaño, Venturi, Zola, "A Tree-Structured Approach for Phishing Template and Attacker Attribution Analysis" (arXiv 2608.16158, Aug 2026, read 2026-09-25) · structural DOM features alone (node/edge counts, per-level tag distributions, level-wise Jaccard) identify shared templates; thresholds set by grid search on labelled clusters. Implication: a renderer with few variants is detectable by exactly this kind of structural clustering, so the check must measure it.
- Recommend: replace the metric (reopens layout-plan-fate "until something replaces it"): level-wise tag distribution plus shared chrome-subtree shingles (header, nav, footer) per site pair on final bytes. Calibrate on labelled fixtures: the #63 identical-chrome network must fail, renderer variant pairs must pass, and a real hand-built pair of unrelated local sites sets the "different" baseline. Byte-identical check stays as is.

## R1 Anonymizer
- New route never calls it. The skill stays until the last network on the old recorded contract has deployed; then one leaf deletes dev-anonymize-dom and its evidence contract readers for old networks. #53 is closed with the deletion (no other caller: only satellite-network.md references it).

## New material questions
- N1 How many layout variants per page kind and what the persona controls (section order, header/nav pattern, typography scale, 404). Decides whether P2's check can pass.
- N2 The network review session: which model/effort, and does a failing finding block the gate or only warn.
