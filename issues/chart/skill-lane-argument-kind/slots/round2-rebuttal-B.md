# B disagreement-only rebuttal

## Q1
No disagreement with O1 as the recommended direction. Withdraw the stale attribution that B recommends O2. The updated round2-B.md already recommends preserving context-family placement and correcting parity. `.claude/skills/arch-create-wireframe/SKILL.md:131–133` declares that placement, and `.claude/hooks/validation/validate-spec-path.ts:192–197` recognizes the family.

**R1:** Correct the shared fact: `_section-research.yaml` is written to the wireframe output directory at `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md:291`. SKILL.md:131–133 names unit specs, manifest and batch assignments, not research. Do not move research into context as part of this fix.

**R2:** Remove “bounded by per-agent write gates” as established protection. `.claude/hooks/validation/validate-spec-path.ts:597–610` checks whether the path's category is a known agent, not whether the invoking skill owns that category or project. O1 must use valid normalized context-family paths, not a substring exemption, and must not claim ownership enforcement this check does not provide.

**R3:** Parity acceptance alone does not establish write authority. `.claude/hooks/pretool/declared-output-window.ts:22–27` grants the log and deliverable directory only. Verify the existing context lane permits the declared intermediate writes. If more authority is needed, limit it to declared paths.

**R4:** “Every reader of the unit-specs family must migrate” overstates O2's impact. `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md:118` and `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md:153` write their own category-specific artifacts. Shared family membership does not prove they read the wireframe inventory. O2 is unnecessary contract churn, not proven to break every family consumer.

No disagreement with rejecting O3 as the preferred mechanism. Consumption at `.claude/hooks/validation/validate-handoff-schema.ts:353–365` establishes producer order, not permitted output placement.

## Q2–Q4
No disagreement.

## Q5
No disagreement with a separate #12 leaf. Disagree that a scope question is required before proceeding: `.claude/hooks/validation/validate-placeholders.ts:133` is independent of skill-lane normalization at `.claude/hooks/infrastructure/enforcement/normalize.ts:66`. The recorded fixer assignment covers argument-kind. Unknown adjacent scope alone does not justify another operator question. Reconcile only if actual overlapping ownership is reported.
