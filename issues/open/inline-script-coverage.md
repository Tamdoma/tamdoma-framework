# Seeded Issue

## User Intent Snapshot

An operator ran `dev-dom-anonymize` against Astro 5 site builds to produce anonymized `dist/` artifacts for satellite-network deployment. The operator expected the anonymized output to render and behave identically to the pre-anonymization build — the skill's stated contract is to "keep parser-backed rewrites aligned across HTML, CSS, JS, and asset references." Instead, page content rendered invisible after anonymization.

## Observed Symptom

After the `hash-css-classes` pass renamed each site's class tokens, the built pages rendered with their main content permanently invisible: elements occupied layout space (hover cursors changed) but stayed at `opacity: 0`. The pages use an inline `<script>` scroll-reveal pattern — an `IntersectionObserver` that selects elements by class and toggles a visibility class on scroll. After anonymization:

- The observer's `classList.add("<visible-class>")` argument still held the **pre-hash** class name, while the CSS rule that sets `opacity: 1` had been renamed to a per-site hashed token. Adding the stale class name matched no CSS rule, so nothing ever became visible.
- Where the observer also selected targets by class literal (`querySelectorAll(".reveal, .reveal-stagger")`), the selector matched **zero** elements after their `class` attributes were hashed, so nothing was even observed.

The class-token map itself was internally consistent between the CSS and the HTML `class` attributes; only the class references living inside inline `<script>` text were left pointing at the old names.

## Expected Behavior

After `hash-css-classes` renames a site's class tokens, every class reference that the anonymizer can reach — in CSS selectors, HTML `class` attributes, inline `<style>` text, external `.js` class APIs, **and inline `<script>` class APIs** — must be rewritten to the same hashed token, so runtime behavior is preserved. Where a class reference is expressed through a construct the rewriter cannot safely resolve, the skill must halt loudly (its existing ambiguous-JS guard), never emit a silently half-rewritten artifact.

## Violated Intent

The skill's own quality contract is explicit:

- Good outputs: "Keep parser-backed rewrites aligned across HTML, CSS, JS, and asset references."
- Bad outputs: "Rewrite only part of a reference graph."

The anonymizer produced exactly the bad output it names: the class reference graph was rewritten in CSS, HTML attributes, and external JS, but not in inline scripts, leaving part of the graph dangling. Because inline scripts are never parsed, they also escape the skill's `haltAmbiguousJS` safety net — the failure is silent rather than a loud halt.

## Why This Is Systemic

Reproduction needs only:

1. Any build whose pages carry an inline `<script>` that references component class names through a class API (`classList.add/remove/toggle`, `className =`, `setAttribute("class", …)`) or a `querySelector`/`querySelectorAll` class selector — inline reveal/animation scripts, menu toggles, and tab controllers are all common shapes.
2. The `dev-dom-anonymize` class-hashing pass run against that build.

No project-specific internals are involved. Inline behavioral scripts that key off class names are a routine output of component frameworks. Any future site anonymized by this skill with such a script will have that script silently desynchronized from the hashed classes, breaking whatever behavior the script drives.

## Broken Systemic Contract

The class-token remap is supposed to keep the DOM, CSS, and JS reference graph mutually consistent, or halt when it cannot. The pass honors this for three surfaces and breaks it for a fourth:

- CSS files → selector classes rewritten.
- HTML files → `class` attributes rewritten, and inline `<style>` text rewritten.
- External `.js` files → class-API literals rewritten by a dedicated JS rewriter, with an ambiguous-JS halt guard for constructs it cannot resolve.
- Inline `<script>` text inside HTML files → **not routed to the JS rewriter at all.** The HTML rewriter handles sibling `<style>` text but has no `<script>` branch, so inline script class references are neither rewritten nor halted.

A second, narrower facet compounds it: the JS rewriter resolves class **APIs** (`classList`, `className`, `setAttribute("class")`, class-bearing template literals) but has **no coverage for `querySelector`/`querySelectorAll` class-selector string arguments**. So even an external `.js` file (or an inline script, once routed) that selects elements by class literal would keep a stale selector.

The unifying contract failure: the anonymizer's reachable-reference set does not include inline-script text, and its JS class-reference set does not include selector strings — yet both carry live class references that the rest of the rewrite renames out from under them.

## Scope Of The Problem

- The class-hashing pass routes files by extension: `.css` and `.html`/`.svg` go through their respective attribute/text rewriters; `.js` files go through the JS class rewriter. HTML files are never scanned for inline `<script>` text, so inline scripts bypass the JS rewriter entirely.
- The HTML class rewriter descends into `<style>` element text but has no symmetric `<script>` element branch.
- The JS class rewriter covers class-API call sites and assignments but has no visitor for `querySelector`/`querySelectorAll` class-selector string arguments.
- The pass's test coverage does not exercise an inline `<script>` that references a hashed class, nor a class-selector string argument, so neither gap fails a test.

## Recommended Direction

Three targeted changes, smallest blast radius first:

1. **Route inline `<script>` text through the existing JS rewriter.** In the HTML class rewriter, mirror the existing `<style>` handling: when a node is a `<script>` element with inline text (no `src`, and a JS/module type or no type), pass its text content through the same JS class-rewriter used for `.js` files, then write the rewritten text back. This reuses the parser-backed rewriter and — critically — its `haltAmbiguousJS` guard, so ambiguous inline scripts halt loudly instead of silently desyncing. Guard against non-JS script types (e.g. `application/ld+json`, import maps) so structured-data blocks are left untouched.

2. **Add class-selector-string coverage to the JS rewriter.** Handle `querySelector`/`querySelectorAll` (and equivalent selector-string sinks) whose argument is a string literal or class-bearing template literal: parse the selector, rewrite its class tokens through the same mapping, and preserve non-class parts of the selector verbatim. Keep the ambiguous-JS halt behavior for selector arguments that cannot be safely parsed.

3. **Extend tests.** Add fixtures that fail before the fix and pass after: (a) an inline `<script>` calling `classList.add("<class>")` on an element whose class is hashed; (b) an inline `<script>` calling `querySelectorAll(".<class>")`; (c) an inline `application/ld+json` block that must be left byte-for-byte unchanged; (d) an ambiguous inline script that must trigger the halt guard rather than silent pass-through.

## Acceptance Criteria

- [ ] After the class-hashing pass, a page with an inline `<script>` that adds/removes/toggles a hashed class, or selects elements by a hashed class selector, behaves identically to the pre-anonymization build — no class reference in inline script text is left pointing at a pre-hash name.
- [ ] Inline `<script>` text is rewritten by the same parser-backed JS rewriter used for external `.js` files, including its ambiguous-JS halt behavior; an unresolvable inline script halts loudly rather than emitting a half-rewritten artifact.
- [ ] `querySelector`/`querySelectorAll` class-selector string arguments (literal and class-bearing template literal) are rewritten to hashed tokens in both external `.js` and inline scripts, with non-class selector parts preserved.
- [ ] Non-JavaScript `<script>` blocks (e.g. `application/ld+json`, import maps) are left unchanged.
- [ ] New tests fail before the fix and pass after for each of: inline `classList` call on a hashed class, inline class-selector query, untouched JSON-LD block, and an ambiguous inline script that must halt.

## Constraints And Exclusions

- The observed reproduction also involved a separate, local one-off remediation — a manual `data-astro` strip applied to some builds that removed the Astro ViewTransitions/ClientRouter `<script>` tag, so reveal scripts bound only to `astro:page-load` never ran. That local workaround is out of scope for this systemic issue. Capture only the forward constraint it implies: whatever mechanism eventually performs generator-fingerprint stripping must not remove or disable the ViewTransitions/ClientRouter runtime that dispatches page-lifecycle events. Do not fold the local strip's remediation into this issue.
- Do not change the class-token map format, the per-site hashing scheme, or the class-map emission artifact. The fix belongs inside the existing rewrite surfaces.
- Keep scope to HTML (inline scripts, inline styles), CSS, and JS reference alignment. Do not expand the anonymizer to new file types or to external CSS/JS not already in its reachable set beyond what selector coverage requires.
- Preserve the existing halt-over-guess discipline. The goal is to widen what the rewriter reaches, not to replace precise parsing with substring replacement.

## Sanitized Evidence Summary

- After the class-hashing pass, inline reveal scripts kept pre-hash class references while the CSS and HTML `class` attributes were renamed to per-site hashed tokens. The observer added a visibility class name that no CSS rule used, and where it selected targets by class literal it matched nothing, leaving revealed content pinned at `opacity: 0`.
- The pass rewrites CSS selector classes, HTML `class` attributes, inline `<style>` text, and external `.js` class-API literals. It does not scan HTML for inline `<script>` text, so inline scripts reach neither the JS rewriter nor its ambiguous-JS halt guard.
- The JS rewriter resolves `classList`, `className`, `setAttribute("class", …)`, and class-bearing template literals, but has no handling for `querySelector`/`querySelectorAll` class-selector string arguments.
- The skill's own quality criteria require rewrites "aligned across HTML, CSS, JS, and asset references" and name "rewrite only part of a reference graph" as a bad output; the inline-script gap is that bad output.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`
- `.claude/skills/dev-anonymize-dom/SKILL.md`
- `issues/config.yaml`

## Doc/Code Tensions

- `.claude/skills/dev-anonymize-dom/SKILL.md` Quality Criteria claims parser-backed rewrites are kept "aligned across HTML, CSS, JS, and asset references" and lists "Rewrite only part of a reference graph" as a bad output. The live `hashCssClasses` file loop routes `.js` files to the JS class rewriter but routes `.html` files only to the HTML rewriter, which handles `<style>` text and not `<script>` text — so inline-script class references are left out of alignment, contradicting the stated contract.
- The HTML rewriter's own structure is internally asymmetric: it descends into `<style>` element text but has no `<script>` element branch. The doc gives no indication that inline scripts are an intentional exclusion, so the omission reads as a coverage gap rather than a declared boundary.
