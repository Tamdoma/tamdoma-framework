---
name: finalize/assemble-pitch-page
parent_skill: dev-create-pitch
version: "1.0.0"
description: Assemble the Astro pitch page with rendered clips and approved copy.
inputs:
  required:
    - key: project_path
      type: path
      description: "Path to the built pitch project root; bound by the assemble-phase gates."
---

# finalize/assemble-pitch-page

Assemble the Astro pitch page with rendered clips and approved copy.

Writer-authored pitch copy is markdown-typed when declared in the copy artifact's `markdownFields` array. Import the pitch markdown helpers in the generated Astro page, render block prose with `set:html={md(copyField)}`, render inline contexts with `set:html={mdInline(copyField)}`, and never render declared copy as bare `{copyField}`.

Embed clips with `<hyperframes-player>`. Add `<meta name="robots" content="noindex, nofollow">` and write a matching `_headers` rule for `X-Robots-Tag: noindex, nofollow`.

Mount framework motion through the pitch page or layout when reveal effects are used:

- Copy `kit/pattern-motion-styles.css` to `src/styles/motion.css`.
- Copy `kit/pattern-motion-observer.js` to `src/scripts/motion-observer.js`.
- Import `motion.css` exactly once from `src/styles/app.css` with `@import "./motion.css" layer(components);`.
- Import the observer in the pitch page or layout and call `initMotion()` after the page DOM is available.

Run `scripts/verify-pitch-motion-mount.js <project-path>` and `scripts/verify-markdown-leak.js <project-path>` before publish. The motion script gates motion mount, reduced-motion CSS, and component-tier observer duplication. The markdown leak script gates rendered pitch HTML for unpiped writer markdown.
