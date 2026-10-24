# Intake: astro-hero-lcp

## Scope

Destination: Hero and above-the-fold content on built Astro sites is visible from first paint, and build verification flags a hero or LCP element that starts hidden. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#336
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#336

# Built Astro sites hide hero headlines and above-the-fold text behind opacity-0 reveal animations, delaying mobile LCP by 2-3 s

Source: Tamdoma/tamdoma-framework#336
URL: https://github.com/Tamdoma/tamdoma-framework/issues/336

Origin repo: MDConsultingNY/lily-oak-wellness-spa

Unverified intake.

## Observation

On www.lilyoakspa.com (built with dev-build-astro from a design-create-mockup mockup), mobile PageSpeed reported LCP of 5.5-10.7 s on 6 pages (/, /contact/, /services/botox/, /services/facials/, /skin-concerns/acne-texture/, /treatment-menu/). TTFB was ~3 ms, and 2.1-3.3 s of the LCP time was "element render delay".

- On /contact/ the LCP element is the hero `<h1>`. On /services/botox/ and /services/facials/ it is a hero `<p>`. All carry class `reveal`.
- In the project, `.reveal { opacity: 0; transform: translateY(22px) scale(0.985); filter: blur(3px) }` stays hidden until a bundled module script (`src/scripts/reveal-observer.js`) adds `.is-visible`.
- On the homepage, the LCP element is the first hero slide (a video with poster), which also starts at opacity 0 through a CSS keyframe (`heroFade 0% { opacity: 0 }`), with ~2.1 s render delay.

## Location

dev-build-astro build output and design-create-mockup motion guidance. Project: website workspace, local-business-website blueprint.

## Reproduction

Build a site whose mockup uses the `.reveal` pattern on hero content, deploy it, and run mobile PageSpeed. Seen on every page tested (6 of 6).

## Expected behavior

Hero and above-the-fold content renders visible from first paint without waiting for JS, as the framework's own LCP contract requires, and build verification flags a hero/LCP element that starts hidden.

## Urgency

Every page of a built site loses about 2-3 s of mobile LCP, which pushes LCP well past the 2.5 s "good" threshold and hurts Core Web Vitals and SEO. Workaround: a targeted dev-build-astro change exempting first-section content from the reveal (being applied on this project now).

## Suspected cause

Supported hypothesis: the framework states the rule but the guidance that produces the code contradicts it and nothing enforces it.
- `.claude/skills/dev-build-astro/libraries/performance-checklist.md`, "LCP Contract (MANDATORY)", Rule 2 "Never Hide LCP With Opacity/Visibility", prohibits an `opacity: 0` initial state on LCP elements.
- `.claude/skills/design-create-mockup/libraries/motion-reference.md` ("Staggered reveals", ~line 110) teaches `.reveal { opacity: 0; transform: translateY(30px) }` with no exemption for hero or first-section content, so mockups apply it to hero headlines and the build ports it.
- `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css` (~line 14) sets `[data-animate] { opacity: 0 }`, also with no first-section exemption.
- `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` checks the motion-observer contract and coverage, not whether an LCP candidate starts hidden. No `data-lcp` or LCP check was found in `.claude` scripts apart from a test in test-audit-technical-seo.

Whose view: both (reporter observed, agent inspected).
Files read: the four framework files above (consumer copies under `.claude/` installed from the framework release), plus the project's `src/styles/app.css`, `src/styles/motion.css`, `src/scripts/reveal-observer.js` and `SectionHeroHomeImage.astro`.
Not inspected: design-create-components and the mockup-to-component porting step, which might be where a first-section exemption was expected to be added. Not inspected: whether other built projects show the same pattern.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-10-18 (limit 30), "reveal opacity LCP" (limit 10), "motion-reference reveal" (limit 10).

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
