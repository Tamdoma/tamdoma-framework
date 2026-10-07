# direct-route: A view (before reading B)

Evidence HEAD 09f8b8047:
- design-create-mockup routes: default (page mockups), mockup-refine, variant-planner, variant-finalize, targeted (SKILL.md:132-143). No route builds one variant; build/variant-builder is reachable only through design-variant-batch units (design-variant-batch SKILL.md batch.units.variant).
- Empty-route local planning picks variant-planner when no chosen_variant/composition maps (SKILL.md:188), i.e. it plans but never builds.
- Blueprint and domain routing already declare the exploration chain variant-planner -> design-variant-batch -> variant-finalize -> rendered-variants audit (local-business-website.md:68-89, domain-routing.md:23).
- Selection Taken already allows N >= 1 and admits operator-made designs from any source.

View:
- 1a (recommended) A direct single build is the same declared chain with N=1: planner writes one brief, one batch unit builds it, finalize and review run against the active set. Direct Mode and mini-blueprint must be able to dispatch that chain (the reported PLAN_PARSE_FAILED needs B's check of why). No new route on design-create-mockup. Repair of a selected candidate is targeted/apply-change (needs its reference_site_path requirement checked) or batch repair units, not this fork.
- 1b Add `variant-build: [build/variant-builder]` route (Stopsol patch). Cost: second build path that skips planner brief, staging, inventory and batch evidence; duplicates the chain the selection decisions just made N-flexible.
