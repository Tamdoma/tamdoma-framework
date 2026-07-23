# Planning Brief

Seed: `issues/open/inline-script-coverage.md`
Issue root: `issues/open/inline-script-coverage/`

## User Intent Snapshot

- Requested change: Close the class-reference coverage gaps in the `dev-anonymize-dom` class-hashing pass so inline `<script>` text and `querySelector`/`querySelectorAll` class-selector strings are rewritten (or loudly halted) like every other reachable class reference.
- Outcome sought: Anonymized `dist/` artifacts whose runtime behavior is identical to the pre-anonymization build — no inline script left pointing at pre-hash class names, and no silent half-rewritten reference graph.
- Why this matters now: A real satellite-network build shipped with permanently invisible content because an inline `IntersectionObserver` reveal script kept stale class names after hashing; the failure was silent because inline scripts bypass both the JS rewriter and its `haltAmbiguousJS` guard.
- Constraints and exclusions: Do not change the class-token map format, per-site hashing scheme, or class-map emission. Keep scope to HTML/CSS/JS reference alignment inside the existing rewrite surfaces. Preserve halt-over-guess discipline. The separate manual `data-astro` strip remediation is out of scope (only the forward constraint survives: future generator-fingerprint stripping must not remove the ViewTransitions/ClientRouter runtime).
- Decision trigger: The observed production failure plus the skill's own quality contract ("Keep parser-backed rewrites aligned across HTML, CSS, JS, and asset references"; bad output: "Rewrite only part of a reference graph") being demonstrably violated by the live code.

## Observed Symptom

After `hash-css-classes` renamed a site's class tokens, pages using an inline scroll-reveal `<script>` rendered with main content pinned at `opacity: 0`: the observer's `classList.add("<visible-class>")` argument kept the pre-hash name (matching no CSS rule), and its `querySelectorAll(".reveal, .reveal-stagger")` selector matched zero hashed elements. CSS and HTML `class` attributes were internally consistent; only class references inside inline `<script>` text were stale.

## Expected Behavior

Every class reference the anonymizer can reach — CSS selectors, HTML `class` attributes, inline `<style>` text, external `.js` class APIs, and inline `<script>` class APIs — is rewritten to the same hashed token. Where a construct cannot be safely resolved, the pass halts via `haltAmbiguousJS` instead of emitting a silently half-rewritten artifact.

## Broken Systemic Contract

The class remap keeps DOM, CSS, and JS mutually consistent for three surfaces and breaks it for a fourth:

- CSS files → selector classes rewritten (`rewriteCssClasses`).
- HTML/SVG files → `class` attributes and inline `<style>` text rewritten (`rewriteDocumentClasses`).
- External `.js` files → class-API literals rewritten with an ambiguous-JS halt guard (`rewriteJsClasses`).
- Inline `<script>` text → not routed to the JS rewriter at all; `rewriteDocumentClasses` has a `<style>` branch but no `<script>` branch.

A second facet: `rewriteJsClasses` covers `classList.add/remove/toggle/contains`, `className =`, and `setAttribute("class", …)`, but has no visitor for `querySelector`/`querySelectorAll` class-selector string arguments, so selector strings stay stale even in external `.js`.

## Scope

- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — route inline `<script>` text through `rewriteJsClasses`; add selector-string coverage to `rewriteJsClasses`.
- `.claude/skills/dev-anonymize-dom/test/` — new failing-before/passing-after fixtures.
- Possibly `.claude/skills/dev-anonymize-dom/libraries/` if selector-string rewriting needs a shared helper (planning to confirm; prefer reuse of the existing `postcss-selector-parser` path already imported by `hash-css-classes.ts`).

## Non-Goals

- No change to the class-token map format, hashing scheme, or `class-name-map.json` emission.
- No expansion to new file types or external resources outside the current reachable set.
- No substring-replacement fallback; parser-backed rewrites only.
- No template-literal rewriting capability; non-string-literal arguments keep the existing halt behavior (operator-locked).
- No rewriting support for `matches`/`closest`/`getElementsByClassName` in this issue; they halt instead (operator-locked).
- No remediation of the manual `data-astro` strip workaround.

## Deliverables

- Inline `<script>` routing in the HTML class rewriter, mirroring the `<style>` branch, with a non-JS-type guard (JSON-LD, import maps untouched).
- `querySelector`/`querySelectorAll` class-selector string rewriting in `rewriteJsClasses`, preserving non-class selector parts, with halt behavior for unresolvable selector arguments.
- Test fixtures: inline `classList` call on a hashed class; inline class-selector query; untouched JSON-LD block; ambiguous inline script that halts.
- Updated planning and implementation consultant positions, rebuttals, and syntheses per the consult workflow.

## Inputs Reviewed

- `issues/open/inline-script-coverage.md` (seed report; also recorded as `seed_path` in `state.yaml`)
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (live rewriter)
- `.claude/skills/dev-anonymize-dom/SKILL.md` (quality contract)
- `.claude/docs/reference-index.md` (dev-anonymize-dom rows)
- `.claude/skills/dev-anonymize-dom/test/` (existing fixture shapes)

## Findings

- `rewriteDocumentClasses` (`hash-css-classes.ts`) handles `class` attributes and `style` element text; it has no `script` branch — seed claim confirmed.
- The `hashCssClasses` file loop routes `.css`, `.html`, `.svg`, `.js` by extension; `.html` files never reach `rewriteJsClasses` — seed claim confirmed.
- `rewriteJsClasses` has no `querySelector`/`querySelectorAll` visitor — seed claim confirmed.
- The JS rewriter is StringLiteral-only: any non-string-literal argument (including template literals) trips `haltAmbiguousJS`. The seed's claim that class-bearing template literals are "resolved" diverges from live code (see Doc/Code Tensions).
- Test coverage: no test exercises inline-script class references or selector-string arguments (`querySelector` appears nowhere under `test/`); `structural-integrity.test.ts` only uses an inline script as an HTML-parsing edge case, and `build-dist-fixture.ts` carries a JSON-LD block — seed test-gap claim confirmed.
- HTML rewrites go through `serializeHtmlChecked` with a `tree-identical` policy; rewriting script text mutates a text node, so implementation planning must confirm the checked serializer accepts that mutation.
- Class tokens collected for the mapping come only from CSS files and HTML `class` attributes / `<style>` text; a token appearing only inside script text is not in the mapping and would pass through unchanged, which is consistent with CSS behavior.
- Selector parsing infrastructure already exists in this file: `postcss-selector-parser` is imported and used for CSS selectors, so selector-string rewriting can reuse it rather than adding a new parser.

## Decision Framing

Operator-locked decisions (grill round 1, settled — not re-opened by consultants):

- Selector-sink scope: rewrite `querySelector`/`querySelectorAll` string arguments; `matches`, `closest`, and `getElementsByClassName` calls with string arguments trip the existing `haltAmbiguousJS` guard rather than passing silently. No class-carrying sink the rewriter knows about may silently desync.
- Template-literal posture: keep the existing StringLiteral-or-halt discipline. Template literals (and any other non-string-literal expression) halt loudly; no template-literal rewriting capability is added. The seed's template-literal acceptance clause is amended accordingly.
- Unknown script types: rewrite only no-`type`/`module`/known-JS-MIME inline scripts; every other `type` value (JSON-LD, import maps, unrecognized types) is left byte-for-byte untouched, matching browser non-execution of unknown types.

Remaining fork for planning:

- Does the `tree-identical` checked-serialization policy accept rewritten script text, or does the policy need a scoped allowance? (Implementation-detail fork; consultants resolve against `libraries/dom-utils`.)

## Detailed Checklist

- [ ] Workstream 1 — inline script routing
  - [ ] Add a `script` branch to `rewriteDocumentClasses` (or its checked HTML path) that routes inline text through `rewriteJsClasses`.
  - [ ] Classify script type per the operator-locked decision: rewrite no-`type`/`module`/known-JS-MIME; leave every other `type` value (JSON-LD, import maps, unrecognized types) byte-for-byte untouched; skip `src`-bearing scripts.
  - [ ] Ensure `haltAmbiguousJS` fires with a useful location for inline scripts (page path, not just a raw file path).
  - [ ] Confirm SVG path (`rewriteSvgClasses`) behavior for `<script>` inside SVG is intentional and consistent.
  - [ ] Confirm `serializeHtmlChecked` `tree-identical` policy accepts rewritten script text nodes.
- [ ] Workstream 2 — selector-string coverage in `rewriteJsClasses`
  - [ ] Add a visitor for `querySelector`/`querySelectorAll` string arguments; rewrite class tokens via the existing selector parser; preserve non-class selector parts verbatim.
  - [ ] Halt on non-string-literal selector arguments (template literals included) per the ambiguous-JS discipline.
  - [ ] Make `matches`, `closest`, and `getElementsByClassName` calls with string arguments trip `haltAmbiguousJS` (extend the unknown-class-API halt set) rather than passing silently.
  - [ ] Apply identically to external `.js` and inline scripts (same function).
- [ ] Workstream 3 — tests
  - [ ] Fixture: inline `<script>` with `classList.add("<class>")` on a hashed class — fails before, passes after.
  - [ ] Fixture: inline `<script>` with `querySelectorAll(".<class>")` — fails before, passes after.
  - [ ] Fixture: `application/ld+json` block byte-for-byte unchanged.
  - [ ] Fixture: ambiguous inline script triggers halt (no silent pass-through).
  - [ ] Regression: existing `css-class-rewrite-correctness`, `js-rewriting-boundary`, `structural-integrity` suites stay green.
- [ ] Preservation constraints
  - [ ] Deterministic per-site output unchanged for inputs without inline-script class references.
  - [ ] Idempotency (`ALREADY_ANONYMIZED`) and drift detection unaffected.
  - [ ] Class-map format and emission unchanged.

## Acceptance Criteria

- [ ] After the class-hashing pass, a page with an inline `<script>` that adds/removes/toggles a hashed class, or selects elements by a hashed class selector, behaves identically to the pre-anonymization build.
- [ ] Inline `<script>` text is rewritten by the same parser-backed JS rewriter used for external `.js`, including its ambiguous-JS halt behavior.
- [ ] `querySelector`/`querySelectorAll` class-selector string-literal arguments are rewritten to hashed tokens in both external `.js` and inline scripts, with non-class selector parts preserved; non-string-literal arguments (template literals included) halt via `haltAmbiguousJS`.
- [ ] `matches`, `closest`, and `getElementsByClassName` calls with string arguments halt the pass rather than passing through silently.
- [ ] Non-JavaScript and unrecognized-type `<script>` blocks (e.g. `application/ld+json`, import maps, unknown `type` values) are left byte-for-byte unchanged.
- [ ] New tests fail before the fix and pass after for: inline `classList` call, inline class-selector query, untouched JSON-LD block, ambiguous inline script halt.

## Done Means

An anonymized dist with inline behavioral scripts renders and behaves identically to its pre-anonymization build, and any inline script the rewriter cannot safely resolve halts the pass loudly.

## Grounding Anchors

- `.claude/docs/reference-index.md` - index row for `dev-anonymize-dom` (pipeline shape, pass inventory, artifact contract).
- `.claude/skills/dev-anonymize-dom/SKILL.md` - quality-contract vocabulary ("aligned across HTML, CSS, JS", "Rewrite only part of a reference graph").
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - live rewriter carrying both coverage gaps.
- `.claude/skills/dev-anonymize-dom/test/` - existing fixture and suite shapes for the new tests.
- `issues/config.yaml` - grounding configuration.
- `issues/.scripts/lifecycle.ts` - `createIssueState` / phase lifecycle contract.

## Doc/Code Tensions

- Confirmed: `hash-css-classes.ts` / `rewriteDocumentClasses` has a `<style>` branch and no `<script>` branch; the file loop routes `.html` only through the HTML rewriter — matches the seed's core claims.
- Confirmed: `rewriteJsClasses` has no `querySelector`/`querySelectorAll` visitor — matches the seed.
- Diverged: the seed's `## Sanitized Evidence Summary` states the JS rewriter resolves "class-bearing template literals"; the live `rewriteJsClasses` halts on any non-`StringLiteral` argument, so template literals are halted, not rewritten. Resolved in grill round 1: the acceptance criterion is amended to string-literal-or-halt; no template-literal capability is added.
- Confirmed: `SKILL.md` Quality Criteria language matches the seed's quotes verbatim (`Keep parser-backed rewrites aligned across HTML, CSS, JS, and asset references`; `Rewrite only part of a reference graph`).
- Open: whether `serializeHtmlChecked`'s `tree-identical` policy accepts mutated script text nodes is unverified; implementation planning must confirm against `libraries/dom-utils`.

## Addendum Log

- 2026-07-23: Issue imported from portable seed `issues/open/inline-script-coverage.md`; planning brief seeded and grounded against live `hash-css-classes.ts`.
- 2026-07-23: Grill round 1 — operator locked sink scope (rewrite qS/qSA, halt matches/closest/getElementsByClassName), template posture (string-literal-or-halt, no template capability), and unknown-script-type posture (leave untouched).
