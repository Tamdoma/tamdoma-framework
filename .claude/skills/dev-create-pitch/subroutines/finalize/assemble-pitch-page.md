# finalize/assemble-pitch-page

Assemble the Astro pitch page with rendered clips and approved copy.

Embed clips with `<hyperframes-player>`. Add `<meta name="robots" content="noindex, nofollow">` and write a matching `_headers` rule for `X-Robots-Tag: noindex, nofollow`.

Mount framework motion through the pitch page or layout when reveal effects are used:

- Copy `kit/pattern-motion-styles.css` to `src/styles/motion.css`.
- Copy `kit/pattern-motion-observer.js` to `src/scripts/motion-observer.js`.
- Import `motion.css` exactly once from `src/styles/app.css` with `@import "./motion.css" layer(components);`.
- Import the observer in the pitch page or layout and call `initMotion()` after the page DOM is available.

Run `scripts/verify-pitch-motion-mount.js <project-path>` before publish. The script is the gate for motion mount, reduced-motion CSS, and component-tier observer duplication.
