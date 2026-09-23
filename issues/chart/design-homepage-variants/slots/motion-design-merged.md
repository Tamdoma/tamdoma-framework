# Motion design, merged (A + B)

Lock added mid-round, operator 2026-09-23: "no hardcoding for design, Every library and instruction has to be loose enough so that the creativity of the model can come out."

## Findings
- F11 Mockup libraries are engine plumbing, not motion design: animation-strategy.md 381 lines, gsap-patterns.md 640, motion-patterns.md 399, all injected into every batch worker (`design-variant-batch/SKILL.md:15-18`). The strategy maps DNA subtypes to engines (`animation-strategy.md:216-228`) and leaves with DNA. None of the operator's techniques (scroll-linked progress, masked line, clip reveal, ink-fill, path drawing) are documented. (both)
- F12 The five `data-animate` values are the build's reveal namespace (`_shared/libraries/motion-vocabulary/README.md:15-19`). Other motion is allowed on paper (mockup-owned escalation), but component extraction records only `data-animate`/`data-delay` (`design-create-components/subroutines/analysis/section-extraction.md:64-82`, `build/component-construction.md:105-106`). No handoff exists for timelines, SVG paths, scroll ranges or cleanup, so richer approved motion is dropped or reinvented at build. (both, B narrowed A's "ban")
- F13 Build verification proves reveal content becomes visible, not that approved motion survived: `index.js:724-753` returns no findings without hidden candidates, and `dev-build-astro/scripts/lib/architecture/motion-check.js:28-60,100-106` requires the fixed observer and rejects component observers. dev-create-pitch shares the analyzer. (B)
- F14 Motion tokens are not actually read by the runtime: observer hardcodes a 100 ms step (`dev-build-astro/kit/pattern-motion-observer.js:6,10-15,44-46`), CSS kit hardcodes durations and easing (`pattern-motion-styles.css:2-10`), `typed-nav-rendering.md:46` still points at design-system motion values. Removing tokens (Q2-A) means reconciling docs and kits, not building a replacement loader. (B, corrects A's carry)
- F15 The operator doc is a strong seed but not an executable standard: the view-progress formula is incomplete (`sources/motion-techniques.md:37-39`), "transform and clip-path only" omits opacity and SVG stroke, and one rAF pass applies to bespoke JS, not CSS timelines. It also mixes layout techniques (4.x) with motion. (B)
- F16 Scroll-driven CSS: Chrome/Edge 115+, Safari 26, Firefox behind a flag. No browser floor is set, and the build CSS hides reveal content until JS runs (`pattern-motion-styles.css:13-19`). (both)

## Research
- Better-than-training, platform.claude.com prompting-claude-opus-5-5 (read 2026-09-23): without specific direction Opus 5.5 reverts to defaults; specific direction and observed-pattern feedback work. Supports briefs that say what moves and why, not a menu. (both)
- Practitioner, Emil Kowalski, emilkowal.ski/ui/great-animations (read 2026-09-23): CSS/WAAPI cover most motion, purposeful motion, reduced-motion handling. (A)
- Practitioner, Bramus, developer.chrome.com/docs/css-ui/scroll-driven-animations (read 2026-09-23): scroll-linked progress differs from threshold entrance reveals; test start, middle, end and reverse. (B)
- Primary, web.dev animations-guide, MDN animation-timeline, caniuse, GSAP matchMedia (read 2026-09-23). (B, A)

## M1 · Where does motion come from?
- A (recommended, both, reshaped by lock): brief states what moves, why, what drives it and what makes it distinct. The builder invents the choreography. A small on-demand reference seeded from the operator doc (corrected per F15) is loaded only for techniques the builder picks, and is framed as examples, never a list to choose from. Native CSS/WAAPI first, one engine only where the builder justifies it. The reference grows when a run exposes a real gap. Replaces the three engine libraries.
- B: prescribed effect catalogue. Violates the lock.
- C: no reference at all. Repeats browser-support and lifecycle mistakes each run.
- Dropped from A draft: "brief names 2-4 techniques and one signature moment". It is a quota, which the lock forbids. (A withdrew)

## M2 · How does motion survive to the built site?
- A (recommended, B; A switched): carry the chosen variant's own CSS/JS forward. The component handoff records per section what moves, trigger, start/end states, dependencies and reduced-motion/touch behaviour, pointing at source code. Keep the shared reveal runtime where used. Extend verification to non-reveal motion and compare behaviour in the browser. Update motion-check so component-owned motion is not rejected. Keep pitch fixtures green.
- B: grow the framework vocabulary into named presets (A's draft). Hardcodes effects, violates the lock.
- C: build reinterprets motion. Client-approved motion disappears.

## M3 · Where do motion values live?
- A (recommended, B; A switched from a fixed library easing): in each variant's own CSS custom properties and JS config, carried by components. Framework defaults only for the generic reveal runtime. Fix the disconnected stagger step, update README, typed-nav and templates. No renamed motion token file.
- B: one fixed framework timing palette (A's draft). Hardcodes timing, violates the lock.

## M4 · Browser floor (new, B)
- A (recommended, B): signature motion works on the agreed browser set, native where supported, a chosen compatible implementation elsewhere (for Firefox scroll-driven CSS: a JS path). Reduced motion and failed JS leave all content visible.
- B: native-first. Unsupported browsers get a static page and never see the signature motion.

## Carried to e2e-proof (B M5)
Three moving previews do not test M2. Proposal: review all three previews, then carry one selected variant through components and an Astro build, and exercise its motion at desktop/mobile, normal/reduced motion, keyboard/touch, reload/back navigation, with recordings. No motion quota or numeric quality score. Asked in the e2e-proof round.

## Rebuttal resolution (slots/motion-design-rebuttal-B.md)
- D1 accepted: existing libraries already cover parallax, pin+scrub and scroll progress (`gsap-patterns.md:379-422`, `animation-strategy.md:33-48`). Coverage is uneven, not absent. M1-A consolidates useful material on demand rather than deleting it wholesale.
- D2 accepted: motion loss at build is an unverified risk, not an observed result. The browser parity test establishes it.
- D3 accepted: keep the no-duplicate-reveal-observer rule (`motion-check.js:100-106`). Allow independent component motion, not a second driver for reveal targets.
- D4 principle accepted (floor first, then pick by capability). Fact disputed: MDN browser-compat-data main (read 2026-09-23) lists Firefox `animation-timeline` as `preview` only, so Firefox stable has no support today.
