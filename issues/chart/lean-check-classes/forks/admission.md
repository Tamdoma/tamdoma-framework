# Admission: what the skill-start check refuses

## Question

1. `validate-handoff-schema.ts` (1,718 lines, 26 refusal ids) runs when a skill starts. Sample: 21 of 29 stops right (missing inputs, wrong skill for phase, write window), 8 wrong (removed fields, a safe `..`, phase drift). How is it split: which ids are protection (N3), which are objective input facts kept, which are walk-state parts that go to lean-walk-control, and which are form cut under classes 2a? Removed-field ids: collapse into one "unknown field" refusal (B) or cut (C).
2. `context-embed` (0 stops): delete (C), keep because `write-content` declares `embed_as` for voice (D), or judge by name (B).
3. `undeclared-agent` (8 of 8 sampled right): keep as an objective fact, or an N3 row (open row in the N3 proposal).
4. The three validators with no runtime importer (`handoff-fixtures`, `producer-consumer-bindings`, `write-lane-reachability`), run in verify as static conformance scans hosted in test files: keep, cut, or hand to their lean-tests owner.

Show which of these is a real operator choice by name and which falls under a taken answer (classes 1a-4a, wrong-stops) or is a leaf detail.

### Carries

Signposts 3a, 4a with the deterministic-code rule, 5a, 8a. Split 2a. Classes taken "1a | 2a | 3a | 4a" and wrong-stops taken "1a ... | 2b | 3b", including the parallel-workspace constraint (forks/wrong-stops.md `## Taken`). Map: slots/map-merged.md (E3, E8, X6-X8, After rebuttals). N3 pending: no protection branch is cut before the operator's N3 answer. Boundary: a refusal whose answer can change with phase, dispatch, lease, manifest, checkpoint, completion or approval records for the same bytes and caller goes to lean-walk-control.

## Findings

- Notes: slots/admission-A.md, -B.md, -C.md, -D.md; merged with rebuttals in slots/admission-merged.md (`## After rebuttals`).
- Door's reading, shown to the operator with the next round for correction: no operator question here. Cuts fall under classes 1a (three `handoff-warning` branches), classes 2a (three inert removed-field ids with their stale skill instructions, nominated form members), signposts 8a (`context-embed`, unreachable), split 2a (walk ids move with their part). Kept: subroutine pair, objective input ids, `undeclared-agent`, protection ids pending N3. N3 proposal gains `INV_*` and `undeclared-agent` (resource use). Conformance scans go to named owners in fork `split`.
- Evidence: fleet sample 29 (21 right, 8 wrong), per-id tables in B, C, D notes; `context-embed` cannot fire (B F7-F9); `undeclared-agent` 8 of 8 right.
- Research: Bauer (SonarSource), anthropics/claude-code #104295 (2026-10-22); wudstrand, #113626 (2026-12-02) (D).

## Taken

- 2026-12-05, door's reading shown with round 3 for correction; the operator's reply made no correction, so the reading stands: the cuts and keeps in `## Findings`, and the N3 additions (`INV_*`, undeclared-agent).
