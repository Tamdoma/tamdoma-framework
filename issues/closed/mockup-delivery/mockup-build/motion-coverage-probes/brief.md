# Brief: motion-coverage-probes

## What
Scripts are classified by the HTML spec before parsing: classic (absent or empty type, JavaScript MIME labels case-insensitive, legacy `language`) and module run as code. Data blocks (JSON, JSON-LD, importmap, speculationrules and others) are not parsed and keep their own gates. `src` script bodies are not driver evidence, and real JavaScript parse errors keep their locations. The static motion checker covers declared `data-animate` reveals only on both shared entry points (mockups, and Astro and pitch checkers), and the "hidden plus transition equals reveal" inference is removed, with custom-reveal fixtures migrated and the README stating the scope. Rendered probes in the initial rendered review (existing blepsis page-measure) build an inventory from the writer's content and requirements, map each required item to a rendered target and reachable state, and check visibility (opacity, zero scale, ancestor hiding, geometry) after scrolling reveals, activating mapped controls (before and after state, aria-expanded, focus, modal open, close and focus return), and on fresh reduced-motion and JS-off loads. Unmapped items stay unknown with a next action, and the agent judges. Finalize records the structural result and review records behavior, both on the active set and bound to the selected revision.

It consumes selection-active-set's active set and selection record (which designs and revision the results bind to).

## Why
GitHub Tamdoma/tamdoma-framework#126: the motion coverage CLI parses JSON scripts as JavaScript and misses click-driven state, so compliant mockups fail and broken reveals can pass.

## Done-criteria
1. A mockup with a font JSON block and a JSON-LD block beside a declared reveal passes the static checker. A real syntax error in a classic script fails with its line and column.
2. A declared `data-animate` reveal with no working trigger fails the static checker, and an element that is hidden with a transition but not declared is not reported as a reveal.
3. Both shared entry points (`verify-motion-coverage.js` and `verify-pitch-motion-coverage.js` through `motion-vocabulary/index.js`) give the same verdict on the same input.
4. The rendered probe marks a reveal visible after scroll, an accordion's collapsed content visible in its opened state, and a drawer hidden by an ancestor as not visible until its control opens it.
5. A working control and a disconnected control (no effect on click) are told apart in the probe record.
6. Under fresh reduced-motion and JS-off loads, required content is visible, or the probe records which item is not.
7. An item the probe cannot map is recorded unknown with a next action, never passed.
8. Probe and static results are recorded only for active-set designs and name the selected revision. Refine rounds keep their review exemption and record no probe evidence.
9. Browser acceptance (A,B): criteria 4-6 are checked in consumer-local Playwright (headless Chromium, trace on, no video) on the fixture pages. The blepsis page-measure probe runs on the same pages as a separate recorded product-probe stage, and its records match the Playwright-observed states.
10. Recorded judgment (A,B): one real judgment run on a known-acceptable page and a known-unacceptable page (a required item never reachable) records acceptable and unacceptable. The recording keeps model, date, source revision and capture command and is replayed in `bun run hooks:selftest`.
