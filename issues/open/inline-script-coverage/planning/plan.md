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

- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — all code changes land here: a `rewriteSelectorClasses` helper, `rewriteJsClasses` visitor extensions, a closed executable-script-type classifier, an HTML inline-script walker on the checked path, and an SVG inline-script halt guard.
- `.claude/skills/dev-anonymize-dom/test/` — new failing-before/passing-after fixtures plus regression assertions.
- No `libraries/` change: selector rewriting reuses the `postcss-selector-parser` already imported by `hash-css-classes.ts`; literal replacement reuses `replaceClassLiterals` in `libraries/js-source-replace.ts`; `libraries/dom-utils.ts` needs no policy change (resolved below).

## Non-Goals

- No change to the class-token map format, hashing scheme, or `class-name-map.json` emission.
- No expansion to new file types or external resources outside the current reachable set.
- No substring-replacement fallback; parser-backed rewrites only.
- No template-literal rewriting capability; non-string-literal arguments keep the existing halt behavior (operator-locked).
- No rewriting support for `matches`/`closest`/`getElementsByClassName` in this issue; they halt instead (operator-locked).
- No rewriting of standalone SVG inline `<script>` text in this issue; such scripts halt loudly instead of being fed through the Babel path (synthesis decision — see Judge Synthesis fork 1).
- No script-only token collection: class discovery surfaces stay CSS files plus HTML/SVG `class` attributes and `<style>` text; inline scripts consume the map, never feed it.
- No remediation of the manual `data-astro` strip workaround.

## Deliverables

- Inline `<script>` routing on the checked HTML path (`rewriteHtmlClassesChecked`), guarded by a closed executable-script-type classifier (JSON-LD, import maps, unknown types untouched; `src`-bearing scripts skipped).
- `querySelector`/`querySelectorAll` class-selector string rewriting in `rewriteJsClasses` via a `rewriteSelectorClasses` helper, with whole-literal JavaScript re-encoding, non-class selector parts preserved, and halt behavior for unresolvable selector arguments.
- Loud-halt coverage for `matches`/`closest`/`getElementsByClassName` (any invocation) and for standalone SVG inline `<script>` text.
- Inline-script halt attribution as `<pagePath>#inline-script-<n>` with Babel line/column local to that script.
- Test fixtures per Workstream 3, including an escaped-selector fixture with a parse-after-rewrite assertion.
- Updated planning and implementation consultant positions, rebuttals, and syntheses per the consult workflow.

## Inputs Reviewed

- `issues/open/inline-script-coverage.md` (seed report; also recorded as `seed_path` in `state.yaml`)
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (live rewriter)
- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` (`canonicalElements`, `collectStructuralSignature`, `serializeHtmlChecked`)
- `.claude/skills/dev-anonymize-dom/libraries/js-source-replace.ts` (`replaceClassLiterals`)
- `.claude/skills/dev-anonymize-dom/SKILL.md` (quality contract)
- `.claude/docs/reference-index.md` (dev-anonymize-dom rows)
- `.claude/skills/dev-anonymize-dom/test/` (existing fixture shapes; `structural-integrity.test.ts` standalone-SVG lock)
- `planning/claude.md` and `planning/codex.md` (both independent positions plus both rebuttal addendums)

## Findings

- `rewriteDocumentClasses` (`hash-css-classes.ts`) handles `class` attributes and `style` element text; it has no `script` branch — seed claim confirmed. It is shared by the checked HTML path (`rewriteHtmlClassesChecked`) and the unchecked standalone-SVG path (`rewriteSvgClasses`).
- The `hashCssClasses` file loop routes `.css`, `.html`, `.svg`, `.js` by extension; `.html` files never reach `rewriteJsClasses` — seed claim confirmed.
- `rewriteJsClasses` has no `querySelector`/`querySelectorAll` visitor — seed claim confirmed. It is StringLiteral-only: any non-string-literal argument trips `haltAmbiguousJS`, and the `unknownClassApiNames` guard halts on member-call name alone without argument inspection.
- JS splices go through `replaceClassLiterals` (`libraries/js-source-replace.ts`), which writes replacement text into raw source ranges — so cooked-value splicing between original quote delimiters is unsafe for literals carrying escapes; the safe mechanism is replacing the whole literal range with a freshly encoded JavaScript literal.
- The `tree-identical` checked-serialization policy accepts rewritten script text: `canonicalElements` drops text nodes from comparison, `collectStructuralSignature` skips raw-text `<script>`/`<style>` bodies, and inline `<style>` text is already mutated through this exact policy today. Both consultants confirmed this independently against `libraries/dom-utils.ts` — no policy change needed.
- `structural-integrity.test.ts` (`standalone svg keeps the existing unchecked serialization behavior`) locks the standalone-SVG serialization contract; its fixture contains no `<script>`, so adding an SVG-script halt does not regress it.
- Test coverage: no test exercises inline-script class references or selector-string arguments (`querySelector` appears nowhere under `test/`); `build-dist-fixture.ts` carries a JSON-LD block — seed test-gap claim confirmed.
- Class tokens are collected only from CSS files and HTML/SVG `class` attributes / `<style>` text; a token appearing only inside script text is absent from the mapping and passes through unchanged, which is correct (a class with no CSS rule has no styling to desync). New tests must not depend on script-only tokens being mapped.
- Hashed mapping values are `_<prefix>_<base36>` shapes containing no escape-needing characters and unable to form a `</script`-like sequence.

## Judge Synthesis

Operator-locked decisions (grill round 1, settled — not re-opened):

- Selector-sink scope: rewrite `querySelector`/`querySelectorAll` string arguments; `matches`, `closest`, and `getElementsByClassName` trip `haltAmbiguousJS`. No known class-carrying sink may silently desync.
- Template-literal posture: StringLiteral-or-halt; no template-literal rewriting capability.
- Unknown script types: rewrite only no-`type`/`module`/known-JS-MIME inline scripts; every other `type` value left byte-for-byte untouched.

Both consultants independently resolved the brief's remaining fork identically: the `tree-identical` policy already accepts script-text mutation; no `dom-utils.ts` change. Shared agreements adopted without contest: reuse `postcss-selector-parser`; reuse `replaceClassLiterals`; closed script-type classifier; inline scripts consume the token map without becoming a token source; JSON-LD/import-map/unknown-type preservation.

Contested forks, resolved on evidence:

1. **SVG inline-script coverage — merged (Codex's routing, Claude's halt floor).** Inline-script rewriting is routed HTML-only via a walker called from `rewriteHtmlClassesChecked`; `rewriteDocumentClasses` stays untouched, so the unchecked `rewriteSvgClasses` path gains no new Babel rewrite contract (the standalone-SVG regression test locks that serialization behavior). But a silent SVG skip would recreate the exact silent-gap class this issue closes, so the SVG path gains a minimal guard: a standalone-SVG executable inline `<script>` with text trips `haltAmbiguousJS` instead of passing silently. SVG behavior is thereby intentional (halt) rather than accidental (skip), without extending rewriting into the unchecked path.
2. **Escaped selector literals — Codex.** Replace the entire `StringLiteral` source range with a freshly encoded JavaScript string literal (not a cooked-value splice between old delimiters, and not Claude's halt-on-quote/backslash). Babel supplies the full literal range and `replaceClassLiterals` accepts arbitrary ranges, so whole-literal re-encoding is mechanical and handles legitimate selectors like `[data-x="y"] .target` that the halt posture would needlessly reject. Verification: escaped-selector fixture plus a parse-the-rewritten-JS assertion (adopted by both sides).
3. **Halt scope for `matches`/`closest`/`getElementsByClassName` — Codex (Claude conceded).** Halt every observed invocation regardless of argument shape, matching the existing `unknownClassApiNames` mechanic, which halts on member-call name alone.
4. **Computed/optional call forms — Codex (Claude accepted).** Rewrite only when the static method name and string literal are recoverable; otherwise halt. Consistent with the existing non-computed guards in `isClassListCall`.
5. **Executable-type classifier — Codex's rebuttal point.** One closed, normalized set defined as a local constant in `hash-css-classes.ts`: rewrite when `src` is absent and normalized `type` (trimmed, lowercased) is absent/empty, `module`, or a member of the HTML-spec JavaScript MIME essence list; everything else untouched. Tests prove the set is closed (unknown type preserved byte-for-byte).
6. **Halt attribution — Codex's rebuttal point.** Inline halts use `<pagePath>#inline-script-<n>` (stable per-page ordinal) so multi-script pages are attributable; Babel line/column stays local to the script.
7. **Parse-failure posture — Codex's rebuttal point (refines Claude's).** Selector-parser failure at a `querySelector` sink converts to `haltAmbiguousJS` with file/location context. A general Babel parse failure propagates as-is, matching the existing external-`.js` contract — adding inline routing does not relabel syntax errors as class ambiguity.
8. **Property-name-only matching — Claude's pushback accepted.** Matching `querySelector` on member-call property name alone is the file's inherited posture (`isSetAttributeClassCall`, `unknownClassApiNames`); no extra receiver-detection machinery.

## Decision

Fix both gaps inside `hash-css-classes.ts` with no new libraries and no `dom-utils` policy change: (a) a `rewriteSelectorClasses` helper on the existing selector parser, wired into `rewriteJsClasses` for static `querySelector`/`querySelectorAll` string literals with whole-literal re-encoding and halt-on-ambiguity; (b) loud halts for `matches`/`closest`/`getElementsByClassName` on any invocation; (c) an HTML-only inline-script walker on the checked path, gated by a closed executable-type classifier, routing text through `rewriteJsClasses` with per-script ordinal halt attribution; (d) a standalone-SVG inline-script halt guard. All forks are resolved; the phase awaits operator approval to begin implementation planning.

## Detailed Checklist

- [ ] Workstream 1 — inline script routing (checked HTML path)
  - [ ] Add a closed executable-script-type classifier (local constant in `hash-css-classes.ts`): `src` present → skip; normalized `type` (trim, lowercase) absent/empty, `module`, or HTML-spec JavaScript MIME essence → rewrite; anything else → byte-for-byte untouched.
  - [ ] Add an HTML inline-script walker invoked from `rewriteHtmlClassesChecked` (not from `rewriteDocumentClasses`); route executable inline text through `rewriteJsClasses`.
  - [ ] Halt attribution: pass `<pagePath>#inline-script-<n>` so `JS_AMBIGUOUS_CLASS_CONSTRUCTION` names the page and script ordinal; Babel line/column local to the script.
  - [ ] Babel parse failure on inline text propagates as-is (matches external `.js` contract); no relabeling as class ambiguity.
  - [ ] Add SVG guard: standalone-SVG executable inline `<script>` with text trips `haltAmbiguousJS`; no SVG script rewriting.
  - [ ] No change to `rewriteDocumentClasses` or `libraries/dom-utils.ts`.
- [ ] Workstream 2 — selector-string coverage in `rewriteJsClasses`
  - [ ] Add `rewriteSelectorClasses` beside `rewriteCssClasses`: parse with `postcss-selector-parser`, rewrite only mapped class nodes, preserve combinators, attributes, IDs, pseudo-classes, selector lists, and unmapped classes.
  - [ ] Add a `CallExpression` case for member calls named `querySelector`/`querySelectorAll`: string-literal argument → rewrite; replace the entire literal range with a freshly encoded JavaScript string literal via `replaceClassLiterals`.
  - [ ] Halt non-string-literal selector arguments (template literals included) via `haltAmbiguousJS`.
  - [ ] Computed/optional call forms: rewrite only when static method name and literal are recoverable; otherwise halt.
  - [ ] Selector-parser failure at a sink → `haltAmbiguousJS` with file/location context, not a raw postcss stack trace.
  - [ ] Halt every `matches`/`closest`/`getElementsByClassName` invocation regardless of argument shape (extend the `unknownClassApiNames` mechanic).
  - [ ] Behavior identical for external `.js` and inline scripts (same function).
- [ ] Workstream 3 — tests
  - [ ] Fixture: production regression — inline `<script>` with `querySelectorAll(".<class>")` plus `classList.add("<class>")`, proving both resolve to the emitted map; fails before, passes after.
  - [ ] Fixture: external `.js` selector rewrite (proves the shared-rewriter contract beyond the inline case).
  - [ ] Fixture: escaped selector literal (quotes/backslashes, e.g. `[data-x="y"] .target`) — rewritten output re-parses as valid JS and preserves non-class parts.
  - [ ] Fixture: `application/ld+json` block byte-for-byte unchanged; import-map and unknown-`type` cases prove the classifier is closed.
  - [ ] Fixture: ambiguous inline script (template-literal selector or dynamic class argument) triggers halt with `<pagePath>#inline-script-<n>` attribution.
  - [ ] Fixture: unsupported sinks (`matches`/`closest`/`getElementsByClassName`) halt on any argument shape.
  - [ ] Fixture: standalone SVG with executable inline `<script>` halts; existing standalone-SVG serialization test stays green.
  - [ ] Regression: `bun test .claude/skills/dev-anonymize-dom/test` — CSS rewrite, JS boundary, structural integrity, determinism, idempotency, drift, and failure-artifact suites all green.
- [ ] Preservation constraints
  - [ ] Deterministic per-site output unchanged for inputs without inline-script class references.
  - [ ] Idempotency (`ALREADY_ANONYMIZED`) and drift detection unaffected.
  - [ ] Class-map format and emission unchanged; token-collection surfaces unchanged.
  - [ ] Standalone-SVG unchecked serialization behavior unchanged for script-free SVGs.

## Acceptance Criteria

- [ ] After the class-hashing pass, a page with an inline `<script>` that adds/removes/toggles a hashed class, or selects elements by a hashed class selector, behaves identically to the pre-anonymization build.
- [ ] Inline `<script>` text on the checked HTML path is rewritten by the same parser-backed JS rewriter used for external `.js`, including its ambiguous-JS halt behavior, with `<pagePath>#inline-script-<n>` halt attribution.
- [ ] `querySelector`/`querySelectorAll` class-selector string-literal arguments are rewritten to hashed tokens in both external `.js` and inline scripts via whole-literal re-encoding; rewritten files re-parse as valid JavaScript; non-class selector parts preserved; non-string-literal arguments (template literals included) halt via `haltAmbiguousJS`.
- [ ] `matches`, `closest`, and `getElementsByClassName` invocations halt the pass regardless of argument shape.
- [ ] Non-JavaScript and unrecognized-type `<script>` blocks (e.g. `application/ld+json`, import maps, unknown `type` values) are left byte-for-byte unchanged; `src`-bearing scripts skipped.
- [ ] Standalone-SVG executable inline `<script>` text halts the pass loudly; script-free SVG behavior is byte-identical to today.
- [ ] New tests fail before the fix and pass after for: inline classList+selector regression, external selector rewrite, escaped-literal validity, untouched JSON-LD/import-map/unknown-type, ambiguous inline halt, unsupported-sink halts, SVG-script halt.

## Done Means

An anonymized dist with inline behavioral scripts renders and behaves identically to its pre-anonymization build, and any script the rewriter cannot safely resolve — including standalone-SVG scripts — halts the pass loudly.

## Grounding Anchors

- `.claude/docs/reference-index.md` - index row for `dev-anonymize-dom` (pipeline shape, pass inventory, artifact contract).
- `.claude/skills/dev-anonymize-dom/SKILL.md` - quality-contract vocabulary ("aligned across HTML, CSS, JS", "Rewrite only part of a reference graph").
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - live rewriter carrying both coverage gaps; `rewriteDocumentClasses`, `rewriteHtmlClassesChecked`, `rewriteSvgClasses`, `rewriteJsClasses`, `unknownClassApiNames`, `isClassListCall`.
- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` - `canonicalElements`, `collectStructuralSignature`, `serializeHtmlChecked` (tree-identical fork resolution).
- `.claude/skills/dev-anonymize-dom/libraries/js-source-replace.ts` - `replaceClassLiterals` range-splice mechanism (escaping fork resolution).
- `.claude/skills/dev-anonymize-dom/test/` - fixture and suite shapes; `structural-integrity.test.ts` standalone-SVG lock; `build-dist-fixture.ts` JSON-LD block.
- `issues/config.yaml` - grounding configuration.
- `issues/.scripts/lifecycle.ts` - `createIssueState` / phase lifecycle contract.

## Doc/Code Tensions

- Confirmed: `hash-css-classes.ts` / `rewriteDocumentClasses` has a `<style>` branch and no `<script>` branch; the file loop routes `.html` only through the HTML rewriter — matches the seed's core claims.
- Confirmed: `rewriteJsClasses` has no `querySelector`/`querySelectorAll` visitor — matches the seed.
- Diverged: the seed's `## Sanitized Evidence Summary` states the JS rewriter resolves "class-bearing template literals"; the live `rewriteJsClasses` halts on any non-`StringLiteral` argument, so template literals are halted, not rewritten. Resolved in grill round 1: the acceptance criterion is amended to string-literal-or-halt; no template-literal capability is added.
- Confirmed: `SKILL.md` Quality Criteria language matches the seed's quotes verbatim (`Keep parser-backed rewrites aligned across HTML, CSS, JS, and asset references`; `Rewrite only part of a reference graph`).
- Resolved (was Open): `serializeHtmlChecked`'s `tree-identical` policy accepts mutated script text nodes — `canonicalElements` excludes text nodes from the canonical tree and `collectStructuralSignature` skips raw-text `<script>`/`<style>` bodies; inline `<style>` mutation through the same policy is existing precedent. Confirmed independently by both consultants against `libraries/dom-utils.ts`; no `dom-utils` change.

## Addendum Log

- 2026-07-23: Issue imported from portable seed `issues/open/inline-script-coverage.md`; planning brief seeded and grounded against live `hash-css-classes.ts`.
- 2026-07-23: Grill round 1 — operator locked sink scope (rewrite qS/qSA, halt matches/closest/getElementsByClassName), template posture (string-literal-or-halt, no template capability), and unknown-script-type posture (leave untouched).
- 2026-07-23: Planning synthesis — merged both consultant positions and rebuttals; eight forks resolved (HTML-only routing with SVG halt floor, whole-literal re-encoding, any-invocation halt scope, recoverable-or-halt optional forms, closed MIME classifier, inline-script ordinals, parse-failure split, inherited matcher posture); tree-identical fork moved to resolved.
