# Variant 3 notes

- Direction: the page is a run of full-screen colour chapters (Ink teal, Sea glass, Graphite, Coral, Ink teal, then Sea glass for FAQ and visit details), opening on an all-type hero set big and tight in a rounded sans.
- Fonts: Nunito 800 (headings) and Nunito Sans 400/600/700 (body), loaded from Google Fonts with `display=swap`, SIL OFL 1.1.
- Imagery: no photos and no people. Soft light and skin glows are layered radial gradients in palette tints (sea glass, coral, mist). A grain tile (`grain.svg`, SVG feTurbulence) sits over the glows and under the text.
- Motion, colour blend (signature): each chapter enters in the previous chapter's colour, then a wash layer fades to its own colour as the chapter moves up the screen. Scroll drives it. Chrome, Edge and Safari 26+ use native `view-timeline`. Where `animation-timeline: view()` is missing (Firefox, older Safari), `main.js` runs one rAF pass that writes `--entry` and `--cover` per chapter, and those values scrub the same CSS keyframes through paused animations with a negative delay. Reduced motion: no wash, each chapter shows as a solid field.
- Motion, light shapes: each chapter's glows bloom (fade and scale) on the same entry progress and drift up across the chapter's whole pass through the viewport. Same drivers. Reduced motion: static glows.
- Motion, headings: chapter headings settle (fade, rise, slight scale) and finish when the chapter is about three quarters in. Same drivers. Reduced motion: shown in place.
- Motion, hero: headline words rise in on load with a stagger, then the lede and buttons fade up (CSS, time-based). Buttons lift 2px on hover. Reduced motion: both off.
- Without JS: the native path is pure CSS, and the fallback rules only apply after `main.js` adds a class, so every browser shows all content in its final state.
- Not followed: the footer is a short Graphite band, not a full-screen chapter. During the blend, an arriving chapter's text briefly sits on a mixed colour. The heading is faded in that window, and every settled state meets AA.
