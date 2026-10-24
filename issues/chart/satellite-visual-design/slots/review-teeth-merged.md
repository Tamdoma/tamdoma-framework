# Merged notes: review-teeth

Sources: [map-A](map-A.md) plus A below, [B](review-teeth-B.md), [C](review-teeth-C.md).

## Q1
- 1a measured only (A). A's reason, stated after design-profiles was taken: distinctness is a property of the fixed profile pool, decided once when a profile enters the pool, not per network. Checking it once at pool build (pairwise contact sheet plus mechanical pool invariants, such as no two profiles sharing a heading family, every pair differing on at least two axes) removes the need to re-judge the same pool pairs in every network. The network review then proves what can break per network: the recorded profile applied (computed heading and body family, spacing and radius tokens from new measured fields), profiles distinct across the network (an assignment bypass), phone header and menu close. No judgment variance and no new repair route.
- 1b measured plus named-evidence visual judgment (B,C). Reason: computed values prove application, not finish or distinguishability; 1a's P2 profile check restates the spread guarantee (B,C); only judgment can fail two different profiles that render near-identically (C). B adds a per-site quality verdict for one unfinished site with no similar peer. Cost: profile must become repairable end to end: `satellite-review-records.ts:62-75,387-415` limits assignment findings to `VariantSlot`; `apply-review-repair.ts` merges only five slots (B,C). Spreader picks the replacement, reviewer only fails (C). One profile change stales peer reviews citing its capture hash (C). Bounded repair rounds (B,C).
- 1c rejected (A,B,C): Q11 unmet; no labelled pairs exist; `network-near-similarity.ts` scores DOM tag shingles, structure not look (C).

## Evidence
- `verify-rendered-review.ts:199-293`: assignment and chrome findings become repairs; module_defect halts; content/photo block with no repair file (B,C).
- `page-measure.mjs` returns no computed font-family, spacing or radius today; both 1a and 1b need new measured fields (C).
- WebDevJudge (arXiv 2510.18560, ICLR 2026): model judges lag human experts on web quality (A).

## Pitfalls
- Judgment by taste: named page, region, defect and capture (B,C).
- Replacement profile collides: occupancy-aware spreader picks (B,C).
- Single spare consumed by several fails: merged allocation or halt (B).
- Computed-style checks drifting into judgment: exact expected values from the recorded profile, mismatch only (C).
- "Plain" is single-site; pair judgment alone does not detect it (B,C).

## Where slots differ
- A 1a (pool-time distinctness, network-time application); B, C 1b.
- B adds a per-site quality verdict; C leaves plainness to pool acceptance and impeccable hard-fails.
