# Rebuttal A: lane-orphan-check

Both positions converge on one shared span extractor driving the missing-annotation finding, the orphan pass and `crossSkillCalls`, plus the mirrored local window for orphan target recovery and same-file tests. Real deltas, resolved:

## F1 — T34 contradicts the orphan rule (concede to B)

B's F2 is a defect in my position. T34 (`scan-skill-shape.test.ts`) builds `\`\`\`markdown\nRun \`admin-target-skill\`.\n\`\`\`\n\n${laneSentence}` and asserts exit 0 — the sentence sits unfenced and standalone, which the orphan rule must flag. The test's name even documents the old contract ("the canonical sentence alone are clean"). It must be rewritten: keep the fenced-directive-is-clean clause and replace the standalone-sentence clause with a blocking orphan expectation (or move the sentence inside the fence and add a separate standalone-orphan test — the second option preserves both assertions in one file). I missed this; B's live-surface read was more careful. Adopted into the test list.

## F2 — finding kind (defend `cross_skill_lane_orphan`)

B prefers reusing `cross_skill_lane` with a distinct message; the design explicitly permits either. New kind is the better pick:

- The downstream consumer (rewrite-proof-harness, its design :62-66) identifies findings by skill, kind, file, message. A dedicated kind removes the only message-text dependence for this class — an orphan and a missing annotation on the same file at the same line stay distinguishable by kind alone.
- Cost is two lines: one `FindingKind` union member, one `FINDING_CLASSIFICATION` entry. Serialization and the human renderer are generic over kinds; nothing else touches it.
- The design names the kind (`cross_skill_lane_orphan`) first in its either/or, which reads as the intended shape.

Not blocking: if review favors reuse, the claim machinery is identical; only the `makeFinding` call differs.

## F3 — `args` spec (adopt B's precision)

B's wording is strictly better: trim only, preserve punctuation, backticks, interior whitespace and newlines verbatim between the target's closing backtick and the sentence. Byte-stable action text is what the register hashes; collapsing whitespace would silently change rows across rewrites that only reflow text. My "trimmed span text" is amended to match. For directive rows with no sentence in span: trimmed remainder of the span after the target — B's R2 lands on the same rule; no fork.

## F4 — full containment, not line overlap (adopt B)

Claims must require the full occurrence inside `[start, end)` of the checked slice, mapped to a file position — not "the sentence's line intersects the span". A sentence starting before the directive's window opens stays an orphan even on the same line (T41 shapes). My offset-map claim already implies this; B makes the invariant explicit. Adopted verbatim into the plan.

## F5 — contract doc (adopt B's out-of-scope call, record the gap)

B is right that `skill-shape-contract.md` sits outside the design's owned paths and no doc edit belongs in this leaf. My R3 is downgraded from implementer decision to recorded limitation: the plan names the missing orphan clause as a known doc gap for a follow-up seed. No edit this leaf.

## F6 — criterion-2 evidence (adopt B's stricter compare)

Compare every stable JSON field before/after, excluding only `elapsed_ms`, instead of only the five findings arrays — same cost, stronger proof. Evidence files land under the authoritative leaf's implementation artifacts (the leaf folder), not the worktree issues tree, per the 2026-09-13 leaf-artifacts lesson. Adopted.

## No other forks

Orphan window shape (mirrored preceding-block for paragraph form, list-item continuations, same row for tables — never donating a target across cell/item boundaries), `findSkillDirs` for known names, ENOENT on missing SKILL.md, one implementation unit owning scanner plus test file, fenced exemption retained: agreement or compatible detail.
