# Motion design

## Question
Operator 2026-09-23: "motion is very very important. We don't have any motion design inside. This is an example of motion design techniques: [sources/motion-techniques.md] , do we need a library for that? If yes, we should also expand it? Or should we maybe let the agent come up with motion design techniques on its own every time?"

M1 · Where do the motion techniques a variant uses come from?
M2 · How does the motion chosen in the mockup survive components and the Astro build?
M3 · Where do motion values (easing, durations, distances) live now that Q2-A removed motion tokens from the design system?
M4 · Which browsers must show the signature motion, and what do the others get?

### Carries
- From exploration-freedom Q2-A: motion tokens leave the design system, but `_shared/libraries/motion-vocabulary/README.md` owns `motion:` token names the build runtime reads (`duration_scale`, `easing`, `reveal_distance`, `stagger_step`, `enabled_by_default`).
- From exploration-freedom Q3-A: each planner brief commits to its own motion; the library must not become a new DNA menu.

## Findings
Full round: slots/motion-design-A.md, slots/motion-design-B.md, slots/motion-design-merged.md (F11-F16 and rebuttal resolution), slots/motion-design-rebuttal-B.md.
- Lock added mid-round (INTAKE, operator 2026-09-23): no hardcoded design. Libraries and instructions stay loose.
- M4 browser floor added by B. B's M5 (E2E motion depth) carried to e2e-proof.

## Taken
Operator 2026-09-23: "1a | 2a - but it also gets created with variants. The variants are shown to the client, always (through Lens, look it up) | 3a | 4a"

- M1-A: the brief states what moves, why, what drives it and what makes it distinct. The builder invents the choreography. A small reference seeded from sources/motion-techniques.md (corrected per F15) plus the useful parts of the three engine files is loaded on demand, written as examples, never a menu. Native CSS/WAAPI first, an engine only where the builder justifies it. It grows when a run exposes a gap. Foreclosed: effect catalogue (B), no reference (C), technique quotas per brief.
- M2-A: the variant's own motion code carries forward through refine, components and build. The handoff records per section what moves, trigger, start/end states, dependencies and reduced-motion/touch behaviour. Browser parity check on the build. The no-duplicate-reveal-observer rule stays. Foreclosed: named presets (B), build reinterpretation (C).
  Operator addition: motion is authored in the variant stage, and every variant, motion included, always goes to the client through Lens. Checked: `dev-lens-connector/subroutines/connectors/publish.md:53` and `integrations/lens/README.md:133,141-145`: Lens mirrors the variant files as served HTML and injects its widget at serve time, so the client sees motion live. Constraints this puts on variants: relative references only (root-absolute rejected), allowed extensions only, mockup-host CSP is owned by Lens and was not inspected, and motion must not block the annotation widget (custom cursors, scroll locks, preloader overlays). `upload` is now in `integrations/lens/config.yaml:37`, so the blueprint note that publish halts with UPLOAD_COMMAND_UNAVAILABLE is stale. Carried to e2e-proof.
- M3-A: motion values live in each variant's own CSS custom properties and JS, carried by components. Framework defaults only for the generic reveal runtime. Fix the disconnected stagger step. Update the motion-vocabulary README, typed-nav and templates. Foreclosed: fixed framework timing (B), a renamed motion token file.
- M4-A: signature motion works on every agreed browser. Native where supported, chosen by capability, a compatible JS path elsewhere (today Firefox stable lacks `animation-timeline`, MDN BCD read 2026-09-23). Reduced motion and failed JS leave all content visible. Foreclosed: static page for unsupported browsers (B).
