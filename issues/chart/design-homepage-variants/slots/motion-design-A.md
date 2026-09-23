# Motion design, slot A

## Findings
- Mockup side has plumbing, not design: animation-strategy.md 381 lines, gsap-patterns.md 640, motion-patterns.md 399 (1,420 lines) are library API, CDN guards, fade-up, stagger, card lift. None of the operator's techniques appear (no scroll-driven CSS, masked line reveal, clip-path reveal, ink-fill, sticky split, velocity).
- Build side caps motion at five reveals: `_shared/libraries/motion-vocabulary/README.md:15-19` (fade-up, fade-in, slide-left, slide-right, scale-in), `:27` bans pinning and parallax as default. `index.js:738-752` fails hidden content without a verified driver. Components preserve only `data-animate`/`data-delay` (`design-create-components/subroutines/analysis/section-extraction.md:69,82`) but may escalate to GSAP per component (`build/component-construction.md:92`). Result: any richer mockup motion is lost or reimplemented ad hoc.
- Motion tokens: `design-create-design-system/kit/design-system-template.md:142-151` writes duration/easing/spring. The build runtime reads them (`motion-vocabulary/README.md` ownership list).
- Research, better-than-training: Anthropic prompting-claude-opus-5-5 #frontend-design-defaults (read 2026-09-23): without named direction Opus 5.5 reverts to defaults; naming specific patterns works. Unprompted motion from this model is fade-up on scroll.
- Research, practitioner: Emil Kowalski, emilkowal.ski/ui/great-animations and github emilkowalski/skills (read 2026-09-23): CSS/WAAPI suffice without a library, animate transform/opacity, purposeful motion, reduced-motion handling.
- Research, primary: MDN animation-timeline and caniuse (read 2026-09-23): scroll-driven CSS in Chrome/Edge 115+, Safari 26; Firefox stable behind a flag. Needs `@supports` plus the rAF fallback the operator doc already describes (1.2).

## M1 options
- A (recommended): one compact technique library built from sources/motion-techniques.md, native CSS plus one vanilla rAF pass, the five system rules, reduced-motion final states. Replaces the three GSAP/Motion.js files. Each brief names 2-4 techniques and one signature moment for its variant; no two variants share a signature. The library grows when an E2E or client run shows a gap, and the named-avoid list grows when a pattern repeats.
- B: agent invents motion each time with only the system rules. Per Opus 5.5 docs this drifts to fade-ups.
- C: keep GSAP/Motion.js libraries. Adds CDN dependency and 1,420 lines of API per worker.
- Pitfalls: the library turning into a menu the planner cycles through (brief must justify the pick for this brand); Firefox fallback; motion on a medical site should support trust, so preloader curtains, custom cursors and velocity skew need a reason.

## M2 options
- A (recommended): one shared runtime in the build kit implementing the library (one rAF loop, IntersectionObserver, `@supports` scroll-timeline path), with the motion-vocabulary contract expanded to the library's technique names so components and the verifier recognise them. Mockups use the same runtime file, so what the client approves is what ships.
- B: components carry per-component scripts. Duplicated observers, which the contract forbids today.
- C: mockup-only motion, build keeps five reveals. Motion approved by the client disappears.
- Pitfalls: verifier `index.js` must learn new terminal states or it fails masked and clip reveals; dev-create-pitch shares the contract.

## M3 options
- A (recommended): the library ships one easing family and duration defaults as CSS custom properties (system rule 2). A variant may override them in its own `:root`, components copy that block, the build reads it. No design-system motion tokens. Build runtime stops reading `motion:` tokens.
- B: keep a thin motion token block in the design system (reopens Q2-A).
