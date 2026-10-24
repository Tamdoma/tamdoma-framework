# Name rule

## Question

Q1 Which sibling names count as too close?
- 1a (recommended) Word rule on the final compacted string: normalize case, punctuation and "&"/"and" to word lists; strip the longest common prefix and suffix; clash when the names are equal, or when the shared words number at least 2 and each name's remainder is at most 2 words (covers a one-word adjective, a two-word descriptor or stem swap, and an inserted or dropped word).
- 1b Exact normalized equality only.
- 1c Structural key from rendered parts (topic plus fixed tail).
- 1d Edit distance or similarity threshold.
- 1e Model or operator judgment.

### Carries

- #322 Expected behavior: "No two sites in a network share a business name, and near-identical names (same words apart from one adjective) are avoided." (INTAKE.md)
- Destination: distinct, truthful brands. Concealing common ownership is off route (CHART.md Off route).

## Findings

- Opening map [merged](../slots/map-merged.md) N1 Q1, rebuttals [B](../slots/map-rebuttal-B.md) F1 and [C](../slots/map-rebuttal-C.md) N1 Q1.
- better-than-training, `generate-persona.ts` `renderBusinessName` and `compactBusinessName`, read 2026-10-21: compaction drops trailing words past 64 characters, so the rule runs on the final string (B,C). Legacy pools use two-word descriptors and stems ("Trusted Metric", "Metric Anchor"), so a one-word-only rule misses a descriptor swap (C).
- operator, INTAKE #322: "same words apart from one adjective" is the report's own definition (C).
- C withdrew 1c: in a one-topic network it allows one site per topic-and-tail and wastes the descriptors (C rebuttal).
- B: the rule needs positive and negative examples before handoff (B F1). B also notes a city change may be meaningful; under 1a "Austin Lip Enhancement Guide" vs "Dallas Lip Enhancement Guide" clashes, which costs only a redraw.

Examples that bind the rule:
- clash: "Patient Lip Enhancement Desk" / "Patient Lip Enhancement Desk" (equal)
- clash: "Patient Lip Enhancement Desk" / "Plain Lip Enhancement Desk" (#322)
- clash: "Trusted Metric Lip Enhancement Review" / "Clear Standard Lip Enhancement Review" (two-word descriptor swap)
- clash: "Lip Enhancement Notes" / "Careful Lip Enhancement Notes" (inserted word)
- clash: "Metric Anchor Journal" / "Metric Anchor Notes"
- pass: "Austin Lip Enhancement Answers" / "Patient Lip Enhancement Desk" (shared topic only)
- pass: "Careful Lip Enhancement Notes" / "Austin Lip Enhancement Guide"
- pass: "Metric Anchor Journal" / "Vector Ridge Notes"

## Taken

2026-10-21, A's pick in autopilot (not an operator answer), after the merged map and both rebuttals.

1a. Reason: deterministic, matches the report's definition, and the remainder bound of 2 words covers the two-word pool parts C found, which a one-word rule misses. A shared niche topic alone stays allowed, as B asked. Rejected: 1b misses #322's own pair (A,B,C); 1c withdrawn by C, wastes descriptors in one-topic networks; 1d threshold is a guess (A,B,C); 1e nondeterministic (B,C). The examples above bind the rule. Standing dissent: none; B's city-change concern is accepted as a redraw cost.
