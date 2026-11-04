# Design: heading-floor-scale

## Binding decisions, verbatim

From issues/chart/network-spread/forks/heading-floor-scale.md, Taken:

A's pick (autopilot, 2026-11-03), A, B and C agree with B's R3 wording: one leaf runs the real floor path at 10-site scale with the #530 heading table (affected/peer mix, an empty affected set, missing bodies), fixes any defect it reproduces, and states that the historical cause stays unverified. #530 goes into its sources: its expected behaviour for exact repeats is what the leaf proves; paraphrases stay off route by lock.
Reason: the only available evidence is the code path; a scale test either finds a defect or proves current coverage.
Rejected: paraphrase or semantic detector (locked); an evidence leaf waiting on consumer artifacts (absent).

Carried lock: issues/chart/sameness-contracts/ Taken (exact-repeat floor kept, no paraphrase detector).
Exclusion: directions and package checks (leaves directions-variety-axes, package-text-repeat) are not part of this leaf.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: a group-size-dependent check is tested at real target size (10 sites); proof is the real verify CLI over a temporary network built with the existing verify-network test helpers; no model call (no judge verdict needed for the floor); a fix shows its case failing first. If criteria 1-2 pass unchanged, the leaf's product is the network-scale proof and the stated historical limit.

## Leaf architecture

- Owned: `headingRepeatFindings` and its call site in verify-network.ts only if a defect is reproduced; tests at network scale.
- Reused: `collectAffectedCopy`, `collectPeerCopy`, the affected-set rule from .claude/workspaces/seo/satellite-network/lib/update-cycle.ts.
- State altered: none unless a defect is fixed; then the consumer is the copy repair routing (`repairs.json`) and the verify envelope.
- Open for the plan: the smallest network fixture that has 10 sites with manifests and bodies (reuse the existing verify-network test builders; no new fixture factory).
