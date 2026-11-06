# Territory map: pinning-css-parse (seat C)

## System (1a lens)

- Stock: the rules in the package stylesheet (`pkg.stylesheet`) plus chrome.html `<style>` blocks. `checkPackagePinning` concatenates both into one string.
- Flows (static readers of package CSS): `checkPackagePinning` is the only rule reader (regex `/([^{}]+)\{([^{}]*)\}/g`, split selectors on `,`, `querySelectorAll` catch -> false). `checkSafety` in the same file regex-scans raw content for `url()`/`@import` (not a rule reader). `site-package-render.ts` reads the stylesheet as pass-through text. `motion-vocabulary/index.js` already parses CSS with postcss, for different inputs.
- Loop: false SITE_PACKAGE_PINNING blocks the design phase; the worker edits comments instead of the parser, so the fragile reader survives. Each regex patch (comments, then strings, then nesting) invites the next false gate. A real parser removes the class.
- Downstream truth already exists: `JS_PINNED_COVER` in page-measure.mjs reads computed position in the browser. This chart stays a static fix and adds no browser (signposts).

## Forks

### F1 How to read rules
- O1 Parse with postcss (already a direct dependency in package.json, with postcss-selector-parser). Use `walkRules` + each rule's selectors + `walkDecls('position')`. Pick. Reason: comments, strings holding `/*` or `}`, commas inside `:is(...)` and attribute values all stop being special cases. Cost: postcss throws on malformed CSS where the regex silently found nothing (see F2); import weight (see F5).
- O2 Strip `/*...*/` with a regex, keep the rule regex. Rejected: breaks on `/*` inside strings, keeps the comma-split and brace flaws, and is exactly the stacking pattern 1a rejects.
- O3 Hand-written tokenizer as a shared reader. Rejected: new fragile stock when a maintained parser is already installed.
- Breaks/invites: O1 makes parse errors visible for the first time; O2/O3 invite the next intake of the same shape.

### F2 Malformed CSS behaviour
- Options: (a) catch `CssSyntaxError` and emit a SITE_PACKAGE_PINNING violation naming the parse error and source file; (b) let it throw and crash check-site-design; (c) treat unparseable as no pin found (current regex outcome).
- Pick (a). Reason: unparseable CSS cannot prove sticky, and cannot prove absence of pinning for static either, so failing with a named reason never widens what passes (3a). (c) would pass a static spec on a stylesheet nobody read. (b) loses the violation format every other finding uses.
- Cost: a package with CSS a browser tolerates but postcss rejects (unclosed block, string or comment) now fails at this gate instead of later. That CSS is broken in the browser too (rest of block dropped), so the cost is small.
- Implementation note: parse stylesheet and each chrome `<style>` separately so the violation names the source; the current join-into-one-string loses that.

### F3 Scope of the shared reader
- Options: (a) one small rule-reading helper in site-design.ts used by `checkPackagePinning` only; (b) also move `checkSafety`'s `url()`/`@import` scan onto parsed CSS.
- Pick (a). Reason: the duplicate-reader search found no second rule reader to delete, and `checkSafety` scans HTML template content, not just CSS, so forcing it through a CSS parser risks losing coverage. Name the helper for reuse, do not force reuse.
- Cost: `checkSafety` keeps a known cousin flaw (a `url()` inside a comment can false-flag SITE_PACKAGE_EXTERNAL). That is a separate leaf if it ever fires.

### F4 Cascade, media and nesting semantics
- Options: (a) keep current existence semantics: any matching rule with position sticky or fixed pins, including inside `@media`/`@supports` (postcss `walkRules` recurses), order and later overrides ignored; (b) approximate the cascade (last position wins, skip conditional rules).
- Pick (a). Reason: it matches the contract text in `sitePackageRules` (a rule gives the header position sticky or fixed) and changes outcomes only where comments or strings corrupted the read. (b) is a second, worse browser; the real one already runs downstream.
- Known tightening under (a): a commented-out `/* position: sticky */` inside a declaration block currently counts as pinning; postcss ignores it. That narrows both sticky-pass and static-fail toward the truth, allowed by 3a.
- Breaks later: a sticky rule later overridden to static still passes this static gate. Pre-existing; see fog.

### F5 Where the parser import lives
- Options: (a) top-level postcss import in site-design.ts; (b) separate module; (c) move `checkPackagePinning` out of site-design.ts.
- Pick (a). Reason: smallest diff, postcss is already a runtime dependency used by motion-vocabulary, and site-design.ts already imports js-yaml and node-html-parser for all its importers. (b) changes nothing transitively. (c) churns the public API other scripts import.
- Cost: every importer of site-design.ts (render-sites, site-package-render, tokens-css) loads postcss. Frozen renderer bundles stay frozen (4a); only new builds pick this up. Verify the bundle build that includes check-site-design resolves postcss; that is a leaf test, not a guess.
- Selector matching stays node-html-parser `querySelectorAll` with catch -> false. Pre-existing asymmetry: an unreadable selector fails sticky (safe) but passes static (unsafe). Not widened or fixed here; postcss only improves splitting.

## Practitioner questions and pitfalls

- Q1 Do real packages pin only inside `@media`, use CSS nesting (`&`), or `position: var(--x)`? Existence semantics (F4a) covers `@media`; nesting selectors will not match via `querySelectorAll` and `var()` position reads as not sticky. Both fail closed for sticky. Leaf should grep existing packages/fixtures before claiming no impact.
- Q2 Does any existing package carry a commented-out sticky declaration or a comment before its header rule? Those flip outcome under F1 (correctly). The 7a rerun on an existing package must be a real one, not only a fixture.
- Q3 Tests to add beside the existing pinning cases in check-site-design.test.ts: comma comment before the header rule (the intake repro), comma-less comment before the rule, commented-out sticky declaration (sticky spec must fail, static must pass), comment inside a selector list, string holding `/*` and `}`, `:is(a, b)` selector, malformed CSS (F2 wording), non-sticky header with comments everywhere (must still fail, 3a guard).
- Pitfall: `rule.selectors` from postcss splits top-level commas; do not re-split on `,` by hand, that reintroduces the bug for `:is()` and attribute values.

## External operations and proof

None. The fix calls no network, browser or new binary. Proof call run 2026-11-05 with the installed postcss: parsing CSS with a comma comment before `.site-header { position: sticky }`, an `@media` override, a string holding `/*`, and `header:is(.a,.b)` yielded clean selectors and position values per rule, and unclosed-block CSS raised `CssSyntaxError` (the F2 case).

## Evidence

- Operator: INTAKE.md, provenance and door instruction (systems lens, remove redundancy), read 2026-11-05.
- Practitioner (unverified intake): #552 observation, repro and suspected cause in INTAKE.md; exact original comment text not inspected there.
- Better-than-training (inspected code, 2026-11-05): `checkPackagePinning`, `checkSafety`, `sitePackageRules` in .claude/skills/_shared/libraries/site-design.ts; pinning call in .claude/skills/_shared/scripts/check-site-design.ts (function `checkPackagePinning` invoked when declaredPinning is defined); `JS_PINNED_COVER` in page-measure.mjs; `parseCssRecord` in motion-vocabulary/index.js; stylesheet pass-through read in site-package-render.ts; postcss and postcss-selector-parser listed as direct dependencies in package.json; repo-wide search found the `[^{}]` rule regex only in `checkPackagePinning`; signposts section Taken (1a, 3a, 4a, 7a).
- Model-knowledge: postcss `walkRules` recurses into at-rules and its comma splitting respects parentheses and strings; browsers drop the remainder of an unclosed block.

## Fog

- Whether anything downstream compares computed pinning against the declared spec value (JS_PINNED_COVER only tests cover). If nothing does, the F4a override gap is real but belongs to another chart.
- Whether real packages use nesting, `var()` position, or SCSS-like syntax postcss would reject (Q1); unanswerable from this repo alone.
- Whether the frozen-bundle prepare path tree-shakes or externalizes new imports in site-design.ts; needs the leaf's build run, not reasoning.
