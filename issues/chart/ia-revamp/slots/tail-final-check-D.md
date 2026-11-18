# Focused final-shape check, tail picks: slot D

2026-11-15. No paid or browser calls. `IA` = `.claude/skills/arch-create-ia`.

## Trust factors
- Agree, one gap. "No page that contradicts a recorded fact" meets the national kit, which lists Pricing as a default page (`IA/kit/process-national.md`, NAT-B2B and NAT-B2C page lists). Those lists need the same condition, and the log place needs a name. I suggest Handoff Notes, Open.

## Support hub
- Defect 1. "The footer link is not IA output" contradicts the navigation file, which has a `## Footer Navigation` section (`.claude/hooks/tests/fixtures/url-rule-local/output/navigation.md`) that compositions parse. Say it this way: IA's targeted change writes the footer entry in the navigation file, and design and dev render it.
- Defect 2. The hub row condition sits in `mapping/content-hub` only. `IA/subroutines/structure/url-design.md`, Hub Pages, also creates "`/resources` or `/blog`". It needs the same condition, or the hub returns through that step.

## IA speed
- Defect 1. Business type is now a per-office fact, but the output keeps one frontmatter value (`business-type:` in `IA/kit/architecture-template-physical-location-business.md`). `arch-create-wireframe/subroutines/extraction/ia-deliverable.md` picks LOCATION or SERVICE-AREA templates from PLB or SAB. A mixed business, such as the Buffalo fixture, has no single value. Carry the fact per office row in the page plan and say what the frontmatter holds.
- Defect 2. An unresolved model "halts through the Missing Business Records lane", but no record path or field for the model is named. That lane creates a record at a declared path, so the implementer would guess one.
- Gap 1. `mapping/local-pages` replaces two steps that load different libraries (`IA/SKILL.md`, `context_loading`: location-page-guide and geo-hierarchy-guide). The geo-hierarchy guide carries the county rule that was removed. Name which library the merged step loads.
- Gap 2. The kept checklists hold lines the taken forks contradict: "Each location has physical address" and "Service areas same as physical location (should be one level up)" (`IA/kit/process-local.md`, validation lists). List them for removal.
- The rest: agree.

## Page-selection, last bullet (non-local location)
- Defect 1, order. The area is inferred, then used for paid volume and the Google reads, and the operator first sees it at the S19 stop after IA. A wrong inference is found after the spend. An optional operator-set record field should win over inference when present, as `read_place` does for offices.
- Defect 2. A served area with no single place-name entry, such as several states, stops every phrase under S10. Add the rule: when no one listed place covers the area, use the country.
- Gap 1. S8's fill says the footer "must name the country". It must now name the chosen area.
- Gap 2. A state place name is unproven in the browser. P29 proved city names only. Add one state read to the S18 proofs.
