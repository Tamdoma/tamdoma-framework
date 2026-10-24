# Chart map A: satellite-visual-design (main 042d4644d, 2026-10-21)

## Causes at main

- Renderer 1.9.1 (`render-sites.ts` RENDERER_VERSION, `modules.json`). The report ran 1.8.7 with 2-3 choices per slot. Main now has 4 per slot (variant-pool, closed). Look-alike risk is lower but not gone.
- One fixed stylesheet: `templates/styles.ts` (168 lines), `body { font-family: system-ui, sans-serif }` (styles.ts:64). Only colour tokens vary per site. No per-site type, scale, radius or section treatment. Holds.
- No design step: blueprint `satellite-network-v2.md` runs no design skill. `git log -S` shows no removal reason. Holds.
- Menu: `siteMenu()` (render-page.ts) emits `<details class="site-menu menu-{drawer|overlay|sheet}">`, summary = label text, Escape-only close script. Below 70rem the panel is `position: fixed` (styles.ts:124-130). In `menu-overlay` the panel is `inset: 0` and paints over the summary. On a touch phone the open overlay has no close control at all. Functional defect, not only looks.
- Header at phone: brand link and nav links use `text-overflow: ellipsis` (styles.ts header rules). A long business name is clipped at 360. Review measures `header_fit` only at 1024/1440 (rendered-satellite-review.md Step 2 `header`). Holds.
- Logo: `generate-logo.mjs` picks 1 of 8 families, 4 compositions. Text in Arial/Helvetica (`_lib/text-rendering.mjs`). No model SVG by rule (design-bootstrap-image-slots SKILL.md). Favicon from `favicon-assign.ts` catalog (shape + accent + first letter, LiberationSans). No shared input with the logo. Holds.
- Review: impeccable `density-capped`/`advisory` never fail (Step 2). P2 fails only on both slots shared (Step 3). "Styling overlap never fails". Holds.

## Material forks

1. Where does a site's visual design come from?
   - a (pick) Renderer theme pool: N complete themes (font pairing from bundled OFL woff2, type scale, spacing, radius, border/shadow style, section and card treatment, header and hero treatment), assigned per site with the same network spread as variants, frozen with the renderer. Deterministic, testable, no model cost. Breaks later: finite pool caps distinctness on large networks; fonts add bytes (LCP).
   - b Blueprint design step per site (design-create-design-system/mockup). Distinct but model cost per site, nondeterministic, renderer must accept arbitrary CSS. Breaks: frozen-render determinism, the review loses fixed expectations.
   - c Review-only. Enforcement without capability stalls every network.
2. Phone menu and header: keep `<details>` or move to button disclosure?
   - a (pick) Keep `<details>` (works with JS off, existing site-nav e2e), add a close button inside the panel, a styled toggle (icon + label), panel surface, and keep the toggle reachable in overlay. Cost: details semantics vary by screen reader (Scott O'Hara 2018).
   - b `<button aria-expanded>` disclosure (W3C APG, Cloud Four). Needs JS, no-JS fallback must show the nav.
   - Header: brand wraps at phone instead of ellipsis; no clipped name.
3. Logo and favicon: reopen the satellite-favicon lock ("separate from its logo")?
   - a (pick) One mark: the favicon catalog's assigned mark (already network-distinct) becomes the logo's icon; wordmark is the business name in the theme's heading font. Reopens the lock explicitly. Operator's newer view in #344 asks for a matching favicon.
   - b Keep the lock, restyle logos only.
4. How does the review fail plain or look-alike sites?
   - a (pick) Mechanical: review checks the assigned theme actually applied (computed font-family and key tokens from measured JSON) and P2 adds the theme as a third slot (a pair sharing a theme plus one other slot fails). Phone widths 360/390 added to `header`, menu-open requires a visible close control. Model visual-quality verdicts stay advisory per simplify Q11 until calibrated.
   - b Model judge fails "plain" pages. WebDevJudge (arXiv 2510.18560, ICLR 2026) found model judges lag human experts; Q11 lock requires calibration on operator-labelled pairs first.
5. Existing networks (sbb-scarsdale on 1.8.7): fix reaches them only through an operator renderer upgrade (simplify Q16 pin, ledger `renderer_upgrade`). No migration in this chart.

## Practitioner questions

- How many themes give enough spread for the largest network size? (variant-assignment caps; review refuses 11+ units.)
- Font licensing and bytes: OFL only, woff2 subset, `font-display: swap`, preload one face.
- Does a theme change touch measured offsets (pinned-offset values are hand-measured per variant in styles.ts)?

## Pitfalls

- Reopening the favicon lock silently. Removed by an explicit fork question.
- Parallel renderer leaves collide on one frozen version (`freeze-renderer.ts` refuses an existing version). Existing practice resolves at rebase by refreezing the next version (commit f4c0e6ac5). Not a dependency.
- Theme fonts change header widths and pinned offsets. Removed by a done-criterion: header fit and pinned-offset tests at every theme.
- Model judge becomes a flaky gate. Removed by keeping it advisory.

## External operations and supplies

- None for picks 1a-4a: fonts come from npm `@fontsource/*` packages or committed woff2 (dependency install, no outside API). A model judge (4b) would need a grant.

## Split

- `phone-menu-header`: close control, toggle, overlay, header wrap at 360/390, review `header` at phone widths and menu close check. Independent.
- `design-themes`: theme pool, assignment spread, review theme-applied and P2 theme slot. Independent.
- `logo-favicon-mark`: logo from the favicon mark plus wordmark. Needs the theme heading font only if the wordmark uses it: blocked-by `design-themes`, or keep Arial and stay independent.
