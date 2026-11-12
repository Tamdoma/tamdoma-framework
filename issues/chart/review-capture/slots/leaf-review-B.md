# Slot B leaf review

Read 2026-11-12. T3 = local source/probe. Paths beginning with a leaf name below are under `issues/chart/review-capture/slots/leaf-drafts/`.

## capture-settle

- CS1 · Criterion 2 omits a running, document-timeline animation with playbackRate 0. That is distinct from paused state and is why the binding filter retains its nonzero-rate condition: finish() otherwise throws. Add to criterion 2 that this animation keeps its value/state and the capture completes. Evidence T3: `capture-settle/capture-settle/design.md` correction; T1: https://drafts.csswg.org/web-animations-1/#dom-animation-finish, read 2026-11-12.
- CS2 · No done-criterion protects the binding decision that a static defect stays visible. Criterion 1 proves a fade ends correctly but does not reject a menu-specific forced opacity fix. Add a synthetic menu with permanent opacity below 1 and no animation whose PNG and computed opacity retain that defect. Evidence T3: capture-settle Taken and draft design, “A static defect stays visible”; standing-design.md requires a named consequential negative case to be a done-criterion, read 2026-11-12.
- CS3 · The brief's “every capture op shows the resting state a visitor sees” overclaims the explicit loop limitation. Qualify the observable outcome to completion of eligible finite running document-timeline effects; retain the stated untouched paused/loop/scroll-driven behavior. Evidence T3: capture-settle Taken Q2 and correction, and draft brief What, read 2026-11-12.
- Readiness/state: none. The local proof limits are stated and no model grant is needed. Placement and filter refinements match the correction.

## label-lines

- LL1 · The brand rule excludes valid action labels. On the home page `href="#contact"` resolves to pathname `/`, as does `https://booking.example/`; both would be dropped, and an ordinary Home nav item is dropped too. These are not branding invariants in the package contract. Restrict the non-logo brand exclusion to a same-origin, fragment-free, query-free home link outside the discovered navigation items, and add criterion 3 cases proving the fragment CTA, external-root CTA and Home nav remain measurable when wrapped. Keep the logo-bearing-anchor exclusion. Evidence T3: draft brief What/criterion 3, corrected label-lines Taken, `.claude/skills/_shared/libraries/site-design.ts:SITE_PACKAGE_RULES`; local `new URL(href, "https://site.example/")` probe confirmed both CTA pathnames are `/`, 2026-11-12.
- LL2 · readiness.yaml lacks `retained`. Add `retained: []`. A local YAML parse confirms the draft has inputs/produces/grants/proofs only; `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, Leaf files/readiness.yaml requires all five sections. Evidence T3, read 2026-11-12.
- State/dependency: none. `blocked-by: capture-settle` now records the real font-ready prerequisite, and the completion sources are separate. The PENDING model grant is a held draft, not permission to run; keep handoff held until N1/N4 answers are recorded and the brief reflects each answer.

## Implementer guesses

After the fixes above, none blocking: line clustering tolerance is explicitly assigned to the plan with representative fixtures, and the variety-rubric consumer question is explicitly open for the plan. Run recorder invocations sequentially against their named shared `.temp/proof-34b/consumer` root; `run-unit-outcome-proof.ts`/`context-acceptance-consumer.ts` use that one mutable consumer (T3, read 2026-11-12).
