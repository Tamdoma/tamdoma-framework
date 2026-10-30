# Slot C rebuttal: declared-facts (disagreements only)

Tiers as in declared-facts-C.md: T1 live source read 2026-10-29, T2 self-test run 2026-10-29, T3 INTAKE.md.

## Q1

1. Custom page file via `.page-map.json` (A,B): still disagree. `verify-astro-architecture.js` also runs at the pre-page gate with `--composition-maps-path`, before any build, so no page map can exist there. The merged notes record no answer for that invocation. A page-map-only resolver either breaks the pre-page gate or forces a second pre-build path. My Astro file-route rule works in both places with no new input. Evidence: T1 `dev-build-astro/subroutines/phases/pre-page-gate.md` automated check, read 2026-10-29; T1 `kit/pattern-page-map-writer.cjs` is invoked at `astro:build:done` per `page-assembly-finalize.md`, read 2026-10-29.
2. Template route via writer manifest join ending at page-map `sources` (B): disagree on timing and cost, not correctness. B's join is unambiguous where my tag match can be ambiguous, and `family-membership.ts` is the named membership authority. But its last step needs the page map, so it has the same pre-build problem as point 1, and it wires a writer-manifest path as a new explicit gate input. My tag match needs only records the checkers already load (composition plus component map) and runs pre-build. Evidence: T1 `_shared/scripts/family-membership.ts` exists and `page-assembly.md` "Choose each page's file" names it with `--compositions` and `--writer-manifest`, read 2026-10-29.

## Q2

3. Footer-only scope for the action entry (B): still disagree. `invalidLink` is shared by footer links, desktop `link`/`cta` items, dropdown items and mega-menu items. Restricting the action shape to the footer means a caller-specific validator branch, for no current failure. The entry kind is the same wherever it sits. Evidence: T1 `lib/navigation/index.js` `invalidLink` and its callers in `invalidNavigationItem` and `invalidNavigationSpec`, read 2026-10-29.
4. Browser fixture proving the button reopens the banner (B): disagree for this leaf. The leaf's outcome is the spec shape and its declared render marker. A runtime reopen proof is a second outcome with browser cost, and no gate in the set clicks the footer today. Validator, projection and nav-closure fixtures prove what this leaf changes. Evidence: T1 `verify-nav-closure.js` is a static spec and dist check, read 2026-10-29; T3 #484 reports the built button already opens the banner.

## Q3

5. Merged wording "make the marker blocking for `simple_banner` so two gates agree (C asks)": clarifying my position. I raised that as an unasked question, not a pick. My pick only fails named inside `verify-script-execution` when no accept control is found. Changing marker severity in `verify-consent-lifecycle.js` is a separate contract decision for the operator round. Evidence: T1 `verify-consent-lifecycle.js` emits `CONSENT_ACCEPT_MARKER_MISSING` as a review finding with passing fixture `simple_banner-marker-review-pass`, read 2026-10-29.
6. Real browser transition fixture reusing `test/lead-trigger` (B): disagree for this leaf, same reason as point 4. The gate's existing proof mechanism is the stub-adapter self-test, and A's probe already showed the real blepsis click path works once. Stub cases (grant flips state, loader appears) prove the script logic the leaf changes, at self-test speed. Evidence: T2 `verify-script-execution.js --self-test` PASS with stub cases only, run 2026-10-29; merged probe line (A), 2026-10-29.

## Q4

7. Keep scoring `aria-hidden` text (B): still disagree. B's WCAG point is right that the exemption is by function, but the gate has no function record to read. `aria-hidden="true"` is the only producer declaration present in the rendered page, and in the reported case it marks exactly the decorative word the approved mockup carries. Skip and count trusts that declaration and keeps the count visible. Keep-scoring leaves an approved decorative word as a permanent gate fail with no fix short of changing the design. Evidence: T3 #490 (2 of 205 fails are the `aria-hidden` decorative hero word, matching the approved mockup); T1 `measure-text-contrast.ts` collector reads no function or role record, read 2026-10-29.
