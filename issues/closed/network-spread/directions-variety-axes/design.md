# Design: directions-variety-axes

## Binding decisions, verbatim

From issues/chart/network-spread/forks/design-axes.md, Taken (Q1; Q2 and Q3 excluded here except as noted):

Q1: lockup (integrated or separate) and header pinning (sticky or static) become declared per-site fields in homepage-directions.json; network-plan.md and check-homepage-directions.ts share one rule: for 3 or more sites each axis takes at least two values and no value covers more than two thirds of the sites; site-design reads the fields and check-site-design.ts verifies pinning in the package (header position sticky or fixed). Done-criteria are deterministic; the leaf claims no change in model output (limit stated). B dissents on the two-thirds cap (no operator ratio); A keeps it because "at least two values" alone passes 9 of 10, and the operator's own repair (5 of 10, 6 of 10) sits inside it.
Q2 (excluded): #536 item 3, the per-kind about composition formula, is off route for this pass; #536 stays open as a partial match.
Q3 (excluded): package-authored text belongs to leaf package-text-repeat.
Rejected: catalogs or per-site uniqueness on binary axes; a prose-only rule (rule 5 shows the check is what holds); extending content-verify to packages (packages do not exist there).

Correction 2026-11-03 after implementer leaf review (slots/leaf-review-B.md F2-F4, slots/leaf-review-C.md 2-3), A's pick under autopilot: the declared values travel through design-prep.ts into the site's designer spec (first design and repair) and check-site-design.ts reads pinning from that spec, not from the directions file; an existing directions file without the fields enters plan repair on its next design prep (no compatibility layer); the pinning rule lives in the existing per-site shared rule definition (sitePackageRules / SITE_PACKAGE_RULES in .claude/skills/_shared/libraries/site-design.ts) so site-design.md, site-design-repair.md and check-site-design.ts agree; the network spread rule text is exported by check-homepage-directions.ts and check-design-instructions.ts verifies network-plan.md carries it verbatim, extending its existing network-plan check (leaf recheck C, 2026-11-03); the header selector set is the chrome's first `header` element, `.site-header` and `.site-topbar`.

Carried lock: issues/chart/nav-hierarchy/ (rule 5 nav treatment variety stays as is).

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: writer and checker share one rule definition (the per-site block and the exported spread-rule text, both checked verbatim by check-design-instructions.ts); the group-size rule is tested at target size 10 with an accepted and a refused file; the design-plan and site-package fixtures are hand-written (test/fixture-network/README.md "homepage-chain"), so they are edited, not re-recorded; no model call; the leaf does not claim generated designs change, and says so in its report. Lockup is declared and handed to the designer but not machine-checked in the package (no deterministic read of logo artwork); that limit is stated.

## Leaf architecture

- Owned: .claude/skills/design-satellite-homepage/subroutines/units/network-plan.md (output format and rule text), units/site-design.md and repairs/site-design-repair.md (rule block), .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts, .claude/skills/design-satellite-homepage/scripts/design-prep.ts (directions validation leading to plan repair; site spec construction carrying the two values), .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts (SITE_KEYS gains the two keys), .claude/skills/_shared/libraries/site-design.ts (shared rule definition), .claude/skills/_shared/scripts/check-site-design.ts (pinning rule reading the site spec), homepage-chain design-plan and site-packages fixtures.
- State altered: homepage-directions.json entries gain two required fields; the site designer spec gains two keys. Consumers: check-homepage-directions.ts, design-prep.ts plan-repair and site-work selection, check-design-instructions.ts, check-site-design.ts, homepage-design-request.json redesign route (reads directions through design-prep), the satellite fixture spine (`chain-network-design-plan`, `chain-per-site-design-check`).
- Existing networks: a directions file without the fields is refused at the next design prep and goes through plan repair; frozen networks that never rerun design prep are untouched.
- Pinning read: CSS rules in the package that match the header selector set with `position: sticky` or `fixed`.
