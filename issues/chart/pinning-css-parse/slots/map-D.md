# Territory Map — Seat D (`pinning-css-parse`, #552)

## System Dynamics: Stock, Flows, and Feedback Loop
- **Stock**: Site-package CSS rule tree (`site.css` concatenated with inline `<style>` raw text from `chrome.html`).
- **Flows**:
  - *Static pinning gate*: `checkPackagePinning` in `.claude/skills/_shared/libraries/site-design.ts` (invoked by `check-site-design.ts` in `main`) scans CSS rules and tests whether any rule setting `position: sticky | fixed` matches the resolved chrome header in `node-html-parser` (`chromeRoot.querySelectorAll`).
  - *Browser pinning reader*: `JS_PINNED_COVER` in `.claude/skills/_shared/libraries/page-measure.mjs` checks runtime `getComputedStyle(chromeRoot).position` (`sticky|fixed`) during Playwright capture/audit.
  - *Sibling static CSS readers*: `checkSafety` in `site-design.ts` (`url()`/`@import` regex), `check-font-delivery.ts` (`@font-face` regex), `css-checks.js` (comment-stripping state machine + `@font-face` regex), and `motion-vocabulary/index.js` (`postcss` + `postcss-selector-parser` AST).
- **Feedback Loop**: `checkPackagePinning`'s `/([^{}]+)\{([^{}]*)\}/g` regex + `.split(',')` swallows CSS comments into `rule[1]` and `rule[2]`. A comment before a rule (especially with a comma, or any `/* ... */` rejected by `node-html-parser` selector parsing) causes `querySelectorAll` to throw inside `catch { return false }`:
  - When `pinning: 'sticky'`, valid sticky headers falsely fail `SITE_PACKAGE_PINNING` (the #552 symptom).
  - When `pinning: 'static'`, a comment before a sticky header rule causes a **false pass** (a forbidden sticky header slips through static validation).
  - Conversely, a commented-out `/* position: sticky; */` inside a non-sticky rule matches `rule[2]`'s regex, causing a non-sticky header to **falsely pass** `sticky` and **falsely fail** `static` (violating signpost `3a`).

## Material Forks

### Fork 1: CSS Rule, At-Rule, and Declaration Parsing in `checkPackagePinning`
- **Option 1A (Pick)**: Parse CSS with `postcss.parse` (already in `package.json` and used in `motion-vocabulary/index.js`), walk rules via `root.walkRules` (skipping `@keyframes` ancestors), and evaluate `decl` nodes where `decl.prop.toLowerCase() === 'position'` using the rule's last `position` declaration (`sticky` or `fixed`, case-insensitive).
- **Option 1B**: Strip `/*[\s\S]*?\*/` via regex before the existing `/([^{}]+)\{([^{}]*)\}/g` loop.
- **Reason & Cost**: **1A** (~25 LOC, zero new dependencies) honours signpost `1a` and `3a`. It removes comments from both selectors and declarations, handles rules nested inside `@media` / `@supports` / `@layer` blocks (which `[^{}]+` misparses when outer braces wrap inner rules), and respects intra-rule declaration overrides (`position: sticky; position: relative;`). **1B** (~3 LOC) is a minimal patch.
- **What each could break or invite later**:
  - **1A**: `postcss.parse` throws `CssSyntaxError` on malformed user CSS; if uncaught, `checkPackagePinning` would crash instead of returning a `SitePackageViolation`. Must wrap `postcss.parse` (see Fork 3). Also, `site-design.ts` is bundled into frozen renderers via `freeze-renderer.ts` (`Bun.build`), so top-level imports must remain pure-JS and `tsc --noEmit` clean.
  - **1B**: Breaks on `/*` inside CSS strings (`content: "/*"`), fails to extract the first rule inside `@media (...) { .site-header { ... } }` because `rule[1]` captures `@media (...) { .site-header`, and counts overridden `position: sticky; position: static` as pinned. Invites another regex band-aid next time `@media` or `@layer` is used in `site.css`.

### Fork 2: Selector List Splitting, Inline Comments, and Pseudo-Elements
- **Option 2A (Pick)**: Parse each `rule.selector` with `postcss-selector-parser` (already in `package.json`), strip `comment` AST nodes from each top-level selector branch, reject branches targeting pseudo-elements (`::before`, `::after`, etc.) or negated header targets, and pass each normalized branch to `chromeRoot.querySelectorAll(selector)`.
- **Option 2B**: Use `rule.selectors` (PostCSS's built-in comma split) and strip `/*[\s\S]*?\*/` before `chromeRoot.querySelectorAll`.
- **Reason & Cost**: **2A** (~15 LOC) prevents splitting on commas inside `:is(header, .site-header)` or `:where(...)`, strips comments embedded inside multi-line selector lists, and prevents `.site-header::after { position: fixed }` from masquerading as a pinned header element. **2B** (~5 LOC) is simpler but splits inside `:is()`/`:where()` and lets pseudo-element rules match the host element in `node-html-parser`.
- **What each could break or invite later**:
  - **2A**: If `node-html-parser` (`css-what`) does not support a modern pseudo-class, `querySelectorAll` may still throw; keeping the per-branch `try / catch` around `chromeRoot.querySelectorAll` ensures unsupported selector branches fail safe without poisoning sibling branches in the same rule.
  - **2B**: Invites silent false negatives whenever modern grouped selectors (`:is`, `:where`) are authored in `site.css`, and false positives on `.site-header::before { position: fixed }`.

### Fork 3: Handling Unparseable CSS and Scope of Sibling CSS Readers
- **Option 3A (Pick)**: Keep this change scoped to `checkPackagePinning` (via a small internal CSS rule helper in `site-design.ts`), and on `postcss.parse` syntax error, treat the broken CSS source as matching no sticky rules for `'sticky'` (reporting `SITE_PACKAGE_PINNING` violation) or raise a `SITE_PACKAGE_PINNING` violation rather than throwing raw exceptions; do **not** alter `SITE_PACKAGE_RULES` string constants.
- **Option 3B**: Add a new `SITE_PACKAGE_CSS` rule to `SITE_PACKAGE_RULES` / `validateSitePackage` and refactor `checkSafety` + `check-font-delivery.ts` in the same patch.
- **Reason & Cost**: **3A** preserves the locked `SITE_PACKAGE_RULES` contract verified by `check-design-instructions.ts` and avoids mutating `validateSitePackage` (which is bundled into frozen `renderers/<version>/render.js`). **3B** expands blast radius into frozen-renderer parity and prompt instruction gates.
- **What each could break or invite later**:
  - **3A**: Leaves `checkSafety` (`url()`/`@import`) and `check-font-delivery.ts` (`@font-face`) on regexes for now; should be noted as follow-up if commented-out `@import` or `@font-face` blocks cause false positives later.
  - **3B**: Editing `SITE_PACKAGE_RULES` in `site-design.ts` without updating `design-satellite-homepage/SKILL.md` breaks `check-design-instructions.ts`, and changing `validateSitePackage` creates drift between live `site-design.ts` and frozen `renderers/1.12.0`–`1.16.0`.

## Practitioner Questions, Pitfalls, and Proof Calls
- **Header resolution parity pitfall**: `site-design.ts` (`HEADER_SELECTOR_PRIORITY`) resolves the first match among `['header', '.site-header', '.site-topbar']`, whereas `page-measure.mjs` (`JS_CHROME_ROOT`) resolves `.site-topbar ?? .site-header ?? details.site-menu?.closest('header')`. If `chrome.html` has an outer `<header>` wrapping an inner `.site-topbar` with `position: sticky` on `.site-topbar`, `checkPackagePinning` picks `<header>` and fails even though the browser pins `.site-topbar`. Question: should `checkPackagePinning` stick strictly to `HEADER_SELECTOR_PRIORITY` (as contracted in `SITE_PACKAGE_RULES`) or check any matched header candidate? (Recommend keeping `HEADER_SELECTOR_PRIORITY` per `SITE_PACKAGE_RULES` unless chart widens scope.)
- **Conditional `@media` pinning pitfall**: If `site.css` pins `.site-header` only inside `@media (min-width: 768px)`, `root.walkRules` visits it. Does a media-scoped sticky rule satisfy `pinning: 'sticky'` and violate `pinning: 'static'`? Yes for `static` (forbidden at any breakpoint); for `sticky`, `walkRules` (excluding `@keyframes` and `print`) matches desktop/mobile breakpoint rules.
- **External operations & required proof calls**: No network or external service is called. Before handoff, run:
  1. `bun test .claude/skills/_shared/libraries/site-design.test.ts .claude/skills/_shared/scripts/check-site-design.test.ts`
  2. `bun run test:homepage-design`
  3. `bun run skills:typecheck`

## Evidence (Read 2026-11-05)
- `operator` | `issues/chart/pinning-css-parse/INTAKE.md` (`Problem`, `Reproduction`) & `forks/signposts.md` (`Taken`: `1a`, `2a`, `3a`) — read 2026-11-05.
- `better-than-training` | `.claude/skills/_shared/libraries/site-design.ts` (`SITE_PACKAGE_RULES`, `HEADER_SELECTOR_PRIORITY`, `checkSafety`, `validateSitePackage`, `checkPackagePinning`) — regex CSS rule matcher `/([^{}]+)\{([^{}]*)\}/g`, `.split(',')`, and swallowed `querySelectorAll` catch block; read 2026-11-05.
- `better-than-training` | `.claude/skills/_shared/scripts/check-site-design.ts` (`main`, `runFrozenPrepare`) — invokes `checkPackagePinning` on live code after `runFrozenPrepare`; read 2026-11-05.
- `better-than-training` | `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` & `freeze-renderer.ts` (`freezeRenderer`) — bundles `site-design.ts` via `Bun.build` into `renderers/<version>/render.js`; read 2026-11-05.
- `better-than-training` | `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` (`checkDesignInstructions`) — enforces exact `SITE_PACKAGE_RULES` parity with `SKILL.md`; read 2026-11-05.
- `better-than-training` | `.claude/skills/_shared/libraries/page-measure.mjs` (`JS_CHROME_ROOT`, `JS_PINNED_COVER`) — browser computed-style `position` check; read 2026-11-05.
- `better-than-training` | `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`parseCssRecord`, `extractCssEvidence`, `selectorBranches`) & `package.json` (`dependencies`, `scripts`) — existing `postcss` (`^8.4.49`) and `postcss-selector-parser` (`^7.0.0`) usage in `_shared/libraries`; read 2026-11-05.
- `better-than-training` | `.claude/skills/_shared/libraries/site-design.test.ts` (`checkPackagePinning` suite) & `.claude/skills/_shared/scripts/check-site-design.test.ts` (`pinning enforcement` suite) — existing unit and CLI test surfaces; read 2026-11-05.

## Fog
- Whether existing production satellite packages in downstream workspaces ever scope header sticky positioning exclusively inside `@media` queries or CSS `@layer` blocks, or place `position: sticky` on an inner `.site-topbar` wrapper inside a `<header>` tag.
