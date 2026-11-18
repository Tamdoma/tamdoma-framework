# Tail forks: slot A

2026-11-15.

## Part 0
A's own pick (L-b); not self-checked.

## Trust factors
- Pick: IA carries no trust field, slot or section. Trust facts are records (S4, S13); wireframing places them by competitor evidence (serp-wireframing chart). Reason: S13 puts placement in wireframing; an IA slot would be a second home for the same decision. Cost: none in IA.
- Rejected: IA trust slots per page (duplicates wireframing placement); required trust sections (invents sections without evidence, against S1/S13).
- Evidence: better-than-training, `.claude/skills/arch-create-ia/` grep 2026-11-15: no trust or clutter term in IA today, so nothing to remove.
- Pitfall: trust facts missing from records get invented downstream. Removed by S13 gap rule, owned by the wireframing leaf.

## Support hub
- Pick: IA plans no hub page, no route, no footer link (S14). The hub is added later by IA's existing `targeted/apply-change` route when the first article exists. `mapping/content-hub` on the national route is unaffected by S14 (it plans pillar guides, not a support hub); its fate is IA speed.
- Rejected: indexable empty hub (thin page); noindex placeholder (a page with no reader).
- Evidence: `.claude/skills/arch-create-ia/SKILL.md` routes (targeted route exists); no support hub in IA today.

## IA speed
- Pick: one home per step. Business type and offices come from records (`gbp-profiles.yaml`, `read_place`), so `detection/business-type` stops asking anyone. The local `default` route becomes: read keyword groups + competition reads → page list (merge test) → locations → url-design → tree + plan YAML → keyword duplicate check. `plb-locations` and `sab-service-areas` fold into one locations step that branches on the record field. Kit process files keep only what no subroutine says. National and e-commerce routes take the same read-competition-first order; steps whose output no reader uses are dropped after a reader inventory.
- Evidence: SKILL.md routes (default runs both plb and sab); contracts.md "Every page has exactly five columns" is the reader-facing row; reader list from grep: arch-create-wireframe, write-content, design-create-compositions, dev-build-astro, test-audit-technical-seo and the batch skills.
- Pitfall (LESSONS): route changes leave dead variant conditions. Removed by a done-criterion grep for removed subroutine names across skills and blueprints.
