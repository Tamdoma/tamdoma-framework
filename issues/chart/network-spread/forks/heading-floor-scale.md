# Heading floor at network scale (#530 uncovered part)

## Question

Q1. Exact cross-site heading repeats ("What we cover" on 6 of 10 sites) produced no `cross_site_heading_repeat`; what does the network do about it when the run records are unavailable?

### Carries

- Lock: issues/chart/sameness-contracts/ (Taken: exact-repeat floor kept, no paraphrase detector; Off route: #530's uncovered part, consumer evidence absent).

## Findings

- The floor (`headingRepeatFindings`, .claude/skills/write-satellite-content/scripts/verify-network.ts:1441-1476) was in the network's release 521ffe4a (merge-base check 2026-11-03; floor commit 0c971d4f98 in release 083f4c5a). It groups exact normalized headings, fires at 2 or more sites, attaches findings to affected carriers only; the floor runs only when the affected set is non-empty (:2436-2448); peers can contribute no pages when content is missing (:1331) (A,B,C).
- Consumer records for dr-v-wellness-2026-q4 are absent from MDConsultingNY/dr-v-wellness main and master (A fact read, GitHub tree 2026-11-03). The historical cause cannot be attributed (B R3).
- Template headings: sameness-contracts' writer-part-lists (8d3af2bd2d, 2026-11-03) landed after 521ffe4a and removed named-part mandates (A).
- Tier: better-than-training.

## Taken

A's pick (autopilot, 2026-11-03), A, B and C agree with B's R3 wording: one leaf runs the real floor path at 10-site scale with the #530 heading table (affected/peer mix, an empty affected set, missing bodies), fixes any defect it reproduces, and states that the historical cause stays unverified. #530 goes into its sources: its expected behaviour for exact repeats is what the leaf proves; paraphrases stay off route by lock.
Reason: the only available evidence is the code path; a scale test either finds a defect or proves current coverage.
Rejected: paraphrase or semantic detector (locked); an evidence leaf waiting on consumer artifacts (absent).
Dissent: none.
Final-shape check 2026-11-03 (issues/chart/stale-dispatch-close/slots/final-shape-{B,C}.md): B and C hold.
Leaf review 2026-11-03: missing affected body raises page_unreadable, missing peer content contributes nothing (B). No decision change.
