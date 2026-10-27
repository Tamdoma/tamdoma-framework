# Rebuttal C: satellite-generated-design

## K4 design skill

The merged reading “not exclusive” is too easy. A pipeline step and craft guidance can coexist, but B and C named different authorities for the operator’s words. C named `design-satellite-homepage` as the skill being extended and reduced Impeccable to a rulebook.

That reduction rests on a false fact in my map. `_shared/libraries/impeccable-design-contract/SKILL.md:12` describes a full frontend creation skill, and its “How to design” section starts at line 35. It is not only the `rules/` contract. I also find no reference to it under `design-satellite-homepage/`, so no design session loads it today.

I withdraw “Impeccable as rulebook only.” If “your own specific front end design skill” names Impeccable, B is right: load that creation skill inside each design and repair session, with `design-satellite-homepage` kept as the satellite pipeline that supplies facts, outputs, and validation. If it names the satellite skill, C is right. The merged file should keep this as an operator decision, not merge it away.

## K7 frozen pooled renderers

I hold A/C: remove the pool completely from the new renderer, source path, assignment, review, and any new network. Do not delete or rewrite frozen pooled renderers.

The lock governs what generates future designs. It does not require erasing shipped renderer artifacts that pinned, already-built sites still name. `dev-render-satellite/scripts/profiles.ts:1-8` states the current rule plainly: pools are append-only per renderer line because a recorded site profile must still resolve. INTAKE reports live sites on renderer 1.10.8 and 1.11.2. Deleting those bundles breaks rebuild and defect reproduction for sites that have not migrated.

B’s rollback point is still valid for migrated sites: rollback should use the previous static dist, not a new pooled render. The line to draw is no callable pool for new or migrated work, with frozen bundles kept only as pinned history.

## K10 repair allowance

The merged fact check is right and my map was wrong. `homepage-design.ts:16` sets `DESIGN_REPAIR_ALLOWANCE = 2`, but `design-prep.ts:416` blocks when `repairs_used + 1 >= 2`. Current behaviour is therefore one automatic repair, not two.

I also change my pick to one automatic whole-site design repair per revision, then operator block. A whole-site package has a larger blast radius and cost than a homepage fragment, so spending two silent redesigns before showing the operator is worse, not safer.

## K13 menu behaviour layer

I change from my map’s no-script implication to B. Current `render-page.ts:196-221` already carries one sanctioned script in `siteMenu()`: Escape closes the menu and refocuses the summary, and focus leaving closes it. Removing that in the name of generated design would lose keyboard and focus behaviour that styling cannot provide.

Hold: the model writes no script. The renderer keeps one trusted behaviour layer for menu state, Escape, and focus return, while the design controls menu layout, position, size, and appearance. Function checks must test that behaviour, not force one menu shape.

## K16 directory hashing

I withdraw my directory-hashing pick and hold B: declare files, with the design manifest as the unit’s canonical path.

`unit-outcomes.ts:214-221` shows the defect: `fileBytes` calls `readFileSync` inside a catch-all and returns null, so a directory becomes “missing.” Hashing a whole directory would also hash stray and control files and would need a new rule for which files count. The design manifest already lists fonts and can list every package file. Declaring those files uses the existing `artifactRevisionFor` file model at `unit-outcomes.ts:226-235`, removes the special case, and keeps binding-repair and other control files out of the design revision. The catch-all in `fileBytes` must still go, and the `closeDesignPhase` fallback must still be deleted.

## Live-run timing

No disagreement with the merged line. I hold early and repeated: a thin real path from the first leaf, then again at the end. `learnings/LESSONS.md:122` records the reason: deferring integration to the last leaf surfaced 17 cross-leaf defects one run at a time. Putting the live run last, as A proposes, repeats that failure.
