# Brief: variant-count-and-briefs

## What
The blueprints' existing mockup phases (variant-planner, design-variant-batch, variant-finalize, test-verify mockup-content, rendered-variants) build N >= 1 designs. The variant-planner handoff takes `inputs.variant_count` (positive integer, explicit versus default 3 kept distinct) and `inputs.supplied_briefs`, validated before planning writes anything: positive count, readable nonempty briefs, supplied count no larger than the design count, no truncation and no silent count increase. Each supplied brief becomes a prepared unit spec with the supplied text verbatim and its provenance plus resolved section order, requirements, fonts and staged assets, delivered through the single `spec_path` injection and exempt from the planner's structural-repeat rewrite, with conflicts reported. Review reads the same requirements. A design request outside a project run is served by an orchestrator-built mini-blueprint walk running the same phases. Prep, review and repair keep requiring real blueprint identity. Mini-blueprint guidance (`admin-design-mini-blueprint/SKILL.md:132`) and the planner handoff example (`variant-planner.md:344-374`) follow the explicit-route handoff contract. Operator edits go through targeted with no mandatory external reference (at most one, required only when the change depends on it). An edited revision refreshes the selection identity through the guarded selection writer and reruns affected review and content coverage, keeping the refine-round review exemption.

It consumes selection-active-set's free count (no fixed count or ceiling), active set and guarded selection writer (identity refresh after edits).

## Why
GitHub Tamdoma/tamdoma-framework#123: design-create-mockup has no way to build a single mockup or the operator's own briefs, Direct mode cannot run prep, review or repair, and targeted edits demand a reference site.

## Done-criteria
1. A blueprint walk with `inputs.variant_count: 1` and one supplied brief builds one design through the existing phases with staged assets and a real rendered review. The recorded walk shows the supplied brief verbatim in the unit spec the worker read (A,B).
2. Handoffs with count 0, an unreadable brief, an empty brief, or more briefs than the count are refused before the planner writes any file, each naming the reason. A walk with no count records the default 3 as default, distinct from an explicit 3.
3. A supplied brief appears verbatim in its unit spec with provenance, survives planning without the structural-repeat rewrite, and a conflict between it and the plan's requirements is reported. The review for that design reads the same requirements.
4. A design request outside a project run produces a mini-blueprint walk that runs planner, batch, finalize, content verify and rendered review with real blueprint identity. No step runs with a null blueprint.
5. An operator edit of a built design through targeted runs without any reference site, shown by one recorded real targeted run whose handoff carries no reference (A,B). An edit naming a missing target design stays a repair failure.
6. After an edit, the selection identity holds the edited revision's hash, and affected review and content coverage rerun, while a refine-round edit keeps its review exemption.
7. The planner's handoff example and the mini-blueprint guidance contain no `outputs.deliverable_path` or `subroutines` fields and validate against the handoff contract.
