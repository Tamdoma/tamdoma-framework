# Halden homepage variants: review

## Browser and method

- Browser: Google Chrome 153.0.8010.47, `--headless=new`, driven over CDP by a small local script.
- Why not the Claude-in-Chrome tools: `tabs_context_mcp` reported the extension was not connected, and `list_connected_browsers` returned `[]`.
- Pages came from the fixture server at `http://localhost:8787/p/halden-demo/vN/`. It sent the Lens review CSP and injected `widget-runtime.js` and `widget.js`.
- Viewports: 1440x900 and 360x780, set with CDP device metrics. Scrolling used real mouse-wheel events. Reduced motion and no-JS used CDP emulation (`prefers-reduced-motion: reduce` and script execution disabled), backed by a source read.
- Variant files were not edited. `sha256sum -c review/variants.sha256` passes for every file.

## P1: functional review

### v1: fine-line, Mist, scroll-drawn

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Copy fidelity | pass | All copy.md sections present. The only added text is "Skip to content" and "Demo only. This button links nowhere real." The fictional note is in the top strip and the footer. |
| 2 | Booking links demo only | pass | All 3 buttons use `href="#book"`, which targets the local visit block. No external hrefs. |
| 3 | Layout 1440 / 360 | pass | scrollWidth equals viewport at both widths, and stays equal while scrolling the whole page. No off-screen elements. Screenshots show no clipping or overlap. |
| 4 | Keyboard | pass | Tab order: skip link, logo, 5 nav links, Book, hero Book, See treatments, 4 FAQ summaries, Book. 2px Ink outline is visible (Mist outline in the footer). Enter toggles FAQ. |
| 5 | Contrast | pass | Ink on Mist 11.9, ink-soft on Mist 6.6, ink-soft on sea tint 5.6, Mist on Ink button 11.9, footer small text 7.8. Coral is only used on lines and circles. |
| 6 | Reduced motion / no JS | pass (browser emulation + source) | Under reduce: 0 animations and `stroke-dasharray: none`, so every line is fully drawn. No-JS: every text element has opacity 1 at the top of the page and when scrolled into view. `.sk-js` hiding only applies after `sketch.js` runs. |
| 7 | Overlay room | pass | No custom cursor, fixed or sticky layers, scroll lock, wheel handlers or preloader (source grep). Wheel scrolling moved the page normally. |
| 8 | Signature motion | pass | Native ViewTimeline path (49 animations). Stroke-dashoffset on the first-visit rings went from 1.01 to 0.73 to 0.00 over 720px of wheel scrolling each. See `shots/motion-mid.jpg`, top-left two frames. |
| 9 | Network | pass | Requests: same origin, fonts.googleapis.com, fonts.gstatic.com, lens.tamdoma.ai. The only error is a 404 on `/favicon.ico`, which is outside the variant. |
| 10 | Lens widget | overlay-only, widget contract untested | Both scripts loaded with 200 and set `__tamdomaLensLoaded`, with no errors, but nothing rendered. The runtime only boots with `?lens=1&review=<token>` or a stored session. A test with a fake token reached the API through the CSP (`/public/session/exchange` returned 401), and the widget stayed silent. The widget cannot render without a registered project and a real review token. |
| 11 | Avoid-list | pass | Background is Mist only. No italic, no 01/02/03, no monospace. Buttons have a 2px radius. No side borders, no gradient text. Fonts are Instrument Serif and Figtree. |

### v2: technical, treatment explorer

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Copy fidelity | pass, with one flag | All sections are present, and all six treatments appear as tabs, or stacked without JS. Added text: section labels ("Medical aesthetics clinic", "Approach", "How it starts", "Questions", "Location"), "Two families. Six treatments.", and spec rows that reword copy.md. Flag for the operator: the diagram labels and aria-labels add mechanism detail that copy.md does not have. Examples: the relaxer is shown injected into "Muscle", IPL reaches "small vessels that cause redness", and the filler diagram is labelled "Before" / "Restored contour". The brief asked for "what each treatment does" diagrams, so I have not called this a fail. |
| 2 | Booking links demo only | pass | Every Book link uses `href="#book"`, including the six in-panel links. The target block says "Demo only". |
| 3 | Layout 1440 / 360 | pass | No horizontal scroll at either width. At 360 the Book button wraps to its own row in the header. The SVG diagram labels scale down to about 11px at 360 (readability note only). |
| 4 | Keyboard | pass | Nav, both hero buttons, the family tab, the active treatment tab (roving tabindex), the panel Book link and the 4 FAQ summaries are all reachable. Arrow keys switch families (Left/Right) and treatments (Up/Down). 2px Mist outline. |
| 5 | Contrast | pass | Mist on Ink 11.9, mist-dim on Ink 7.4, mist-dim on the diagram background 8.4, coral text 6.2, sea glass on Ink 7.1, Ink on Mist button 11.9. |
| 6 | Reduced motion / no JS | pass (browser emulation + source) | Without JS, both families and all 6 panels show stacked, and every text element is at full opacity. The tablists stay `hidden` until JS runs. Under reduce there are 0 animations, the hero beam is `display: none`, and switching tabs happens instantly with no sweep. |
| 7 | Overlay room | pass | No cursor changes, fixed layers, scroll lock or preloader. The only `preventDefault` is for arrow, Home and End keys inside the tablists. |
| 8 | Signature motion | pass | The hero beam moved from translateX 73px to 513px within 250ms of load. The treatment switch ran a WAAPI sweep and clip-path reveal (running at 83ms). The family switch did the same. The hero scan moved from 84px to 220px on a 360px wheel scroll. See `shots/motion-mid.jpg`: frame 3 is the hero sweep, frames 4 and 5 are switch sweeps. |
| 9 | Network | pass | Requests: same origin, Google Fonts, lens.tamdoma.ai. No console errors. |
| 10 | Lens widget | overlay-only, widget contract untested | Same as v1. The scripts loaded and set the flag, nothing rendered and there were no errors. |
| 11 | Avoid-list | pass | Background is Ink. No italic, no 01/02/03. Labels are uppercase Barlow Condensed, not monospace. 2px radius. The 3px accent under the selected family tab is on the bottom edge, not the side. No gradient text. No nested cards: the `.dg-frame` boxes are not inside another card. Fonts are Barlow Condensed and IBM Plex Sans. |

### v3: colour-field chapters

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Copy fidelity | pass | All sections present, and nothing added beyond "Skip to content". The fictional note is in a Mist strip at the top and in the footer. |
| 2 | Booking links demo only | pass | All Book links use `href="#book"`. The page has no `#book` element, so the button does nothing. That still meets the demo-only rule, but unlike v1 and v2 there is no "Demo only" text next to the button. |
| 3 | Layout 1440 / 360 | pass | No horizontal scroll at either width. `.chapter { overflow: clip }` contains the glows. The header Book button hides under 900px, and the hero Book button covers that width. |
| 4 | Keyboard | pass | Same order as v1. The 3px outline follows each field's text colour (Mist on dark fields, Ink on Sea glass). Enter toggles FAQ. |
| 5 | Contrast | pass | Mist on Ink 11.9, Ink on Sea glass 7.1, Mist on Graphite 13.4, Graphite-deep on Coral 5.4, and the same pairs on buttons. The Coral period in the hero is 4.3 on Ink, which is fine for large text. The glows lighten or darken the fields slightly, and my estimated mixes all stay above 4.5. While a chapter blends in, its heading sits on a mixed colour at part opacity. This is temporary and disclosed in notes.md. |
| 6 | Reduced motion / no JS | pass (browser emulation + source) | Under reduce there are 0 animations, the wash has opacity 0, and every heading is visible without scrolling. Without JS the native CSS path still runs. Headings start at opacity 0 and reach 1 when scrolled into view, which is a CSS scroll reveal that does not depend on JS. `.scroll-js` rules only apply after `main.js` adds the class. |
| 7 | Overlay room | pass | No cursor changes, fixed layers, scroll lock, wheel handlers or preloader. |
| 8 | Signature motion | pass | Native path. While the Lasers chapter moved from top 900 to 180 under wheel scrolling, the wash went 1.00, 0.56, 0.11, 0.00 and the heading opacity went 0, 0, 0.52, 1. See `shots/motion-mid.jpg`, bottom-right frame. |
| 9 | Network | pass | Requests: same origin (including grain.svg), Google Fonts, lens.tamdoma.ai. No console errors. |
| 10 | Lens widget | overlay-only, widget contract untested | Same as v1. |
| 11 | Avoid-list | pass | No cream background. No italic, no 01/02/03, no monospace. The 12px radius on a 48px-tall button is not a pill. No side borders, no gradient text. Fonts are Nunito and Nunito Sans. |

## P2: distinctness

Clearly different across all three:
- Type pairing: display serif, condensed sans, rounded sans.
- Colour: light Mist page, dark Ink frame, full-screen colour fields.
- Imagery: line drawings, SVG diagrams, glows with grain.
- Motion: scroll-drawn strokes, laser sweep, scroll colour wash.
- v2's structure: the tabbed explorer makes it unlike the other two.

Shared parts that make two variants feel like one template:
- **v1 and v3 have the same section order**: hero, Injectables, Lasers, First visit, Why, FAQ, Visit. v3 only merges the last two.
- **v1 and v3 share the treatment composition**: a big heading and intro on the left, three items on the right separated by hairlines. v3 swaps sides for Lasers.
- **v1 and v3 share the "Why Halden" composition**: a big heading over three columns, each with a top hairline, heading and one line. v2 uses the same row with icons.
- **v2 and v3 share the first-visit layout**: three columns with a small marker and a horizontal connector, stacked vertically at 360.
- **v2 and v3 share the closing layout**: FAQ on the left, Visit on the right with address, Hours/Phone rows and a Book button.
- **All three share the FAQ style**: a hairline-ruled `details` list with a plus/minus icon on the right.
- **All three share the header**: note strip, then logo on the left, then 5 links and Book on the right. The fixed nav explains most of this.
- **v2 and v3 share the button pair**: a solid primary next to an outlined ghost.

Verdict: v3 needs a repair. It has its own colour, type and motion. Take the colour fields away and every chapter is a layout already used by v1 or v2. v1's hairline lists follow its brief ("a short, calm list"). v2's explorer is its own structure.

## Repair (v3 only)

Replacement Structure paragraph for `briefs/v3.md`:

> Structure: chapters. Each section fills the screen as its own colour field, and the page moves from one field to the next. The hero is almost all type. Put Why Halden straight after the hero as its own short chapter, then the two treatment chapters, then your first visit, then one closing chapter that brings the FAQ and visit details together. Inside each chapter, the type is the layout. Do not split chapters into heading-left and list-right, do not use rows of three items over hairline rules, do not use a dot-and-connector step timeline, and do not use a ruled accordion with plus icons. Set treatment and step names large and stacked down the field, with each one-line description in a narrow column beside or under its name, so each chapter reads like a poster rather than a list. Keep the current type, colour, imagery and motion.

## Not checked

- Firefox, Safari and Edge, including the JS fallback paths that `sketch.js` and `main.js` run when `animation-timeline` is missing. Only Chrome's native path was run. I read the fallback code but did not execute it.
- A headed Chrome window, because the Chrome extension was not connected. I used headless Chrome 153 with CDP viewport emulation, not an actual window resize.
- The Lens widget UI with a real review token and a registered project.
- Contrast from sampled pixels. Ratios come from the source colour tokens plus estimated glow and grain mixes.
- Widths between 360 and 1440, such as 768 and 900 to 1100.
- Screen reader output beyond roles and aria-labels in the source.
