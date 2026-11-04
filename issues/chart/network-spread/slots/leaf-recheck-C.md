# Leaf recheck C: network-spread

## heading-floor-scale

Holds. Criterion 2 now splits the two missing-body cases exactly as the code
behaves (affected `page_unreadable` verify-network.ts:522-527; read-only peer
contributes nothing :1328).

## directions-variety-axes

F2/F3 corrected (brief criteria 2 and What paragraph; design-prep.ts:477-485
really does plan-repair first, so the adopted repair-route story is the only
one the code supports; spec-path keys are owned via check-design-instructions.ts
SITE_KEYS :23). One remaining defect in criterion 3 / the Correction
paragraph: it says "the pinning and spread rules live in ... SITE_PACKAGE_RULES"
and criterion 3 promises the directions rule is agreed "through the shared rule
definition". SITE_PACKAGE_RULES is the per-site package block
(site-design.ts:147-178); it is verbatim-checked only into site-design.md and
site-design-repair.md (check-design-instructions.ts:51-67), while
network-plan.md is only checked for naming check-homepage-directions.ts
(:69-72). A network-scoped spread rule cannot sit in the per-site block, and
nothing mechanically holds network-plan's rule text to the same definition.
Deliverable as stated only if the spread rule is left to network-plan.md +
check-homepage-directions.ts sharing text manually (its agreement unenforced)
or the shared definition gains a directions-rule sibling; the draft names
neither. Criterion 4's pinning read is otherwise deliverable (spec path
derives from site_root as dirname/00-network/homepage-design-specs/<site>.yaml,
design-prep.ts:106).

## package-text-repeat

Holds. The single network pass after parallel saves is the right fix for the
race (SKILL.md:49 dispatches site designs in parallel, max 5); normalizeSentence
(verify-network.ts:1200) is exported and footer-safe versus pageSentences'
footer strip (:1165-1172); binding stripping reuses the real artifacts
(site-design.ts:63-64, 620-625); the rule joining SITE_PACKAGE_RULES gives the
writer/repair/checker agreement mechanism check-design-instructions.ts
already enforces. Criteria 1-3 are deliverable within the named ownership.
