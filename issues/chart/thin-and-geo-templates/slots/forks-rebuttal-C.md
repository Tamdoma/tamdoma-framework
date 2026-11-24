# Forks Rebuttal (Slot C), thin-and-geo-templates, 2026-11-22

## Attribution fixes in `forks-merged.md`

- **Proof line 65 (`stage 6 ... in the same leaf as the switch (B, C)`):** misattributes B's bundling to C (`map-C.md` §6 put the stage 6 re-record in separate Leaf 6). That said, after re-checking `ia-spine.test.ts` stage 6, I yield to B on item 4 below.

## On "Where slots differ"

1. **Q2 (geo wireframe evidence):**
   - **Disagree with A (keep lender's read):** keeping `borrows` for evidence preserves #797's named contributing cause (`arch-create-wireframe/scripts/plan-units.ts` `evidenceOf` borrows the parent homepage/office read, inflating town briefs) and leaves `BORROWING_ROLES`/`borrowOf`/`BORROWS_MISMATCH` in `arch-create-ia/scripts/ia-plan.ts` and `stamp-page-plan.ts` (`stampPlan`).
   - **B vs C (model-picked skeleton vs fixed geo list):** no disagreement — yield to B's Q2a. `arch-create-wireframe/subroutines/definition/section-skeleton.md` Step 2 already lets the finalize model pick sections from the pattern library (plus Step 4 `local-area`) and record choices in the sidecar, avoiding a hardcoded list without a named operator source (standing-design).

2. **Q3 (thin state — component-owned [B, C] vs build-level swap [A]):**
   - **Disagree with A:** a build-level swap splits thin-state logic between `dev-build-astro/subroutines/phases/page-assembly.md` and per-component overrides (`trust-signals`, 1-FAQ), violating signpost 3a (one home per contract). Component-owned states (Buffalo's `Section*.astro` + B's `data-state` attribute) keep logic, `_component-map.json` declaration, and `_component-library.html` specimen together.
   - **Length fallback:** no disagreement with B PF3 (no word cap); note Buffalo's `SectionNote.astro` uses a structural check (`paragraphGroups(text).length > 1` → `SectionSplitProse`), which N3 should confirm or replace with an explicit prose thin form.

3. **Q4 (split gate — `family-membership.ts` [B, C] vs no gate [A]):**
   - **Disagree with A:** geo stems do not stop item-count splits on `service-location` families (Buffalo's 10→49 repair wrote 38 `SERVICE-LOCATION` files and bypassed `page-planner.md` Step 2b). An executable stem check in `_shared/scripts/family-membership.ts` `resolveFamilies`/`check` is required by #805 Expected behavior and signpost 3a.

4. **Geo leaf free (C) vs paid with stage 6 re-record (B):**
   - **No disagreement — yield to B.** `.claude/hooks/tests/ia-spine.test.ts` `describe('stage 6: wireframes')` directly replays `plan-units.ts`, `assemble-wireframes.ts`, and `verify-section-traceability.ts` over `FX/ia-spine/wireframes/buffalo/` sidecars (which have no `service-area` sidecar). Switching `resolveStem` and deleting `borrows` cannot pass `ia-spine.test.ts` without re-recording stage 6 (or adding a throwaway shim against signpost 1a/3a). One N2-gated leaf is cleaner.

5. **Review-reading as its own leaf (C) vs inside B's L4 (`thin-states-declared`):**
   - **Disagree with B bundling N2 re-record and review edits into L4.**
     - First, `.claude/hooks/tests/declared-surfaces.test.ts` `describe('components recording output')` checks `_component-map.json`/`_component-library.html` existence and the stats band's `component_owned` background — not thin states. Re-recording `FX/declared-surfaces/recordings/components/` (B's Proof, line 68) is an unnecessary paid N2 call unless a criterion explicitly breaks it; bundling N2 into L4 violates signpost 5a and blocks the N3 thin-state leaf on both N2 and N3.
     - Second, `test-verify/subroutines/verify/finished-site-review.md` and `structure_signature` are currently owned by open leaves under `issues/open/review-by-template/` (`review-capture-by-unit`, `review-findings-by-cause`). Keeping `review-reads-thin-specimens` (including B's `data-state` addition to `structure_signature`) as a separate free leaf avoids blocking the thin-state library/shown-rule leaf on `review-by-template`.

6. **#818 split into free script leaf + paid guidance leaf (B) vs one free leaf (C, A):**
   - **No disagreement — yield to B's split** (free script/derivation leaf L3; paid guidance/re-record leaf L5 batched once over `FX/composition-spine/recordings/` stage 2 and finalize). This matches signpost 5a and cleanly retires unused `propsSource`/`canonical_section_props`/Rule 16 (verified absent from `.claude/skills/dev-build-astro/`).

## Remaining items in `forks-merged.md`

- **Baseline, Q1, Q5 (including B's `data-state` in `structure_signature`), Q6a (page-plan office-scoped self-excluded town list + retiring `propsSource`), Q7, Pitfalls:** no disagreement.
