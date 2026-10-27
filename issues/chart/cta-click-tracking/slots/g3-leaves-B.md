# G3 leaf review B

Evidence tiers: T1 = binding decision or handoff rule, T2 = repository source or local execution, T3 = inference. All observations below dated 2026-10-25.

## F1 — Parser success does not fulfill the shared validation contract

Evidence: T2, installed `postcss-selector-parser`, local invocation of `parser().astSync(selector)`: `a,`, `a,,b`, `a >` and `:made-up-pseudo` all return successfully. T1, `click-fix-shape.md` Taken Q1/Q2 requires invalid selectors to stop before output and claims the shared refusal ensures `closest` never throws. The selector leaf owns only expansion and parser refusal, while the GA4 leaf relies on that stronger browser-validity guarantee.

Exact change: make the selector leaf explicitly own rejection of empty branches and incomplete combinators, with contextual errors and no import output, and expose the validation operation the GA4 leaf consumes. Resolve browser selector validity separately in the GA4 design before claiming `closest` cannot throw. AST parsing alone must not be described as that guarantee. Keep consequential invalid-input cases in the responsible leaf's done-criteria.

## F2 — GA4 done-criterion names a test file

Evidence: T1, `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, Leaf files: a done-criterion is an observable result, “never a test file, assertion or test count.” T2, `ga4-direct-click-binding/brief.md`, criterion 1 specifies `dev-build-astro/test/<name>/run.js`.

Exact change: retain the browser outcomes and headless Chromium trace proof in criterion 1, but move the test-folder and `run.js` convention to Leaf architecture. The click-selector leaf's generic own-test proof form does not need this change.

## F3 — GA4 parameter binding lacks an explicit consumer contract

Evidence: T2, `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`, Tracking configuration: `params` maps outgoing parameter names to data-attribute names. Its example uses `location_attr: data-cta-location`. T2, the GA4 leaf's What and criterion 1 require “its params” and “right ... params”, while its design leaves that mapping and compatibility with existing `cta_location`/`cta_text` open. A literal pass-through would emit attribute names as values and still look like it emitted the configured object.

Exact change: state in the GA4 brief that configured parameter values are read from attributes on the matched element, not sent as literal attribute names. Resolve and record the example's `location_attr` mapping versus existing `cta_location`/`cta_text` compatibility in the design, including absent-attribute behavior. Make criterion 1 require the resolved values so the proof cannot pass by echoing config.
