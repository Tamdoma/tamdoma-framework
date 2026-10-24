# Placement mix (#340)

## Question

Q1. When sites share the same set of photo placement types, should the reviewer stop failing them (photo findings only for concrete defects), or should one shared signature function be enforced at the gate and recomputed by verify?

### Carries

- No locks. Lesson: LESSONS.md 2026-09-29 integration deferred to the last leaf (writer and checker share one rule; prove satisfiable at target scale).
- Related: [variant-pool](variant-pool.md) (the enforced visible distinctness).

## Findings

Map exchange: [../slots/map-merged.md](../slots/map-merged.md) (M8, D6), rebuttals B and C.

- better-than-training · `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` Placement agent instructions; `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Step 3 Photos and Step 4; `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` `mergeReviewFindings` · read 2026-10-21 · four types give 15 non-empty sets, one-photo sites only 4; photo findings halt `PHOTO_REPAIR_REQUIRED` with no repair entry.
- B: equal counts or sets do not prove visible sameness; no evidence a placement-type mix is a detection signal; remove set equality, keep concrete photo defects.
- C: dropping the fail leaves "vary placements" unenforced and same (page kind, placement) templating passes; enforce one signature at the gate.
- Practitioner search for placement-mix fingerprinting: none found (model-knowledge only: footprint detection relies on shared templates, hosting and links).

## Taken

A's pick under autopilot, 2026-10-21 (not operator words): 1a.

- Q1 1a: the reviewer no longer fails a site pair on equal placement-type sets; the `photo` finding stays for concrete photo defects; the producer chooses placements by page fit and varies them across sites where pages allow, with no claim that a mix rule is enforced. Producer and reviewer text state the same rule. Rejected 1b (a new gate whose collisions are not shown to matter, unsatisfiable for small photo counts without extra scope rules). Reason: removes a rule with no repair route and no shown value; the layout pair rules already enforce visible distinctness.
- Standing dissent: C holds 1b (the vary goal becomes guidance only).
