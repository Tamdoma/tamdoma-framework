/**
 * Site stylesheet generator: emitted as an external hashed asset so the audit's
 * inline <style> scope and semantic-carrier checks see the same file browsers do.
 *
 * Two rule surfaces:
 * - generated block: :root (and @media dark for theme_mode=both) token declarations.
 * - component rules: .bg-surface-* set a background plus --fg-<role> aliases that
 *   resolve through the active scheme, and .text-role-* consume those aliases.
 *   No raw hex outside the generated block; every emitted pair passed AA before write.
 */

import { assertSemanticCarrierPair, resolveHex, type ParsedTokens, type SchemeName, type SchemePalette } from '../scripts/tokens-css';

const SURFACES = ['base', 'card', 'elevated'] as const;
const ROLES = ['body', 'heading', 'muted', 'link', 'inverse'] as const;

function schemeDecls(scheme: SchemeName, palette: SchemePalette): string[] {
  const lines: string[] = [];
  for (const surface of SURFACES) {
    const bg = palette.surface[surface] as string;
    lines.push('  --bg-' + scheme + '-' + surface + ': ' + bg + ';');
    for (const role of ROLES) {
      const ref = (palette.surfaceForeground[surface] as Record<string, string>)[role] as string;
      const fg = resolveHex(palette, ref, scheme + '.' + surface + '.' + role);
      assertSemanticCarrierPair(bg, fg, scheme + '/' + surface + '/' + role);
      lines.push('  --fg-' + scheme + '-' + surface + '-' + role + ': ' + fg + ';');
    }
  }
  lines.push('  --brand-' + scheme + '-accent: ' + palette.brand.accent + ';');
  lines.push('  --brand-' + scheme + '-accent-hover: ' + palette.brand.accentHover + ';');
  lines.push('  --brand-' + scheme + '-on-accent: ' + palette.brand.onAccent + ';');
  lines.push('  --focus-' + scheme + '-ring: ' + palette.brand.accent + ';');
  lines.push('  --border-' + scheme + '-default: ' + palette.border.default + ';');
  return lines;
}

export function tokensToStylesheet(tokens: ParsedTokens): string {
  const schemes: SchemeName[] =
    tokens.themeMode === 'both' ? ['light', 'dark'] : [tokens.themeMode];
  const primary: SchemeName = schemes[0] as SchemeName;
  const lines: string[] = [];
  lines.push('/* generated block: satellite design tokens (' + tokens.themeMode + ') */');
  for (const scheme of schemes) {
    const decls = schemeDecls(scheme, tokens.schemes[scheme]);
    if (scheme === 'dark' && tokens.themeMode === 'both') {
      lines.push('@media (prefers-color-scheme: dark) {', '  :root {', decls.map((l) => '  ' + l).join('\n'), '  }', '}');
    } else {
      lines.push(':root {', decls.join('\n'), '}');
    }
  }
  lines.push('/* component rules: semantic carriers */');
  for (const surface of SURFACES) {
    const aliases = ROLES.map((role) => '--fg-' + role + ': var(--fg-' + primary + '-' + surface + '-' + role + ')').join('; ');
    lines.push('.bg-surface-' + surface + ' { background: var(--bg-' + primary + '-' + surface + '); ' + aliases + '; }');
  }
  for (const role of ROLES) {
    lines.push('.text-role-' + role + ' { color: var(--fg-' + role + '); }');
  }
  lines.push('.text-role-link { text-decoration: underline; }');
  lines.push('.text-role-link:hover { color: var(--brand-' + primary + '-accent-hover); }');
  lines.push('a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--focus-' + primary + '-ring); outline-offset: 2px; }');
  lines.push('hr { border: 0; border-top: 1px solid var(--border-' + primary + '-default); }');
  lines.push('.accent-block { border-left: 3px solid var(--brand-' + primary + '-accent); padding-left: 1rem; }');
  lines.push('body { margin: 0; font-family: system-ui, sans-serif; line-height: 1.6; }');
  // Global cap: a placed photo wider than its container would widen the whole
  // page (satellite-viewport-fit D1). Class rules like .site-mark still win on
  // specificity, so mark height is unchanged.
  lines.push('img { max-width: 100%; height: auto; }');
  lines.push('.container { max-width: 68rem; margin: 0 auto; padding: 0 1rem; }');
  lines.push('.layout-two-col { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 2rem; }');
  lines.push('.layout-two-col-left { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 2rem; }');
  lines.push('.layout-cards { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }');
  lines.push('.body-card { padding: 1rem 1.25rem; border-radius: 0.5rem; }');
  lines.push('.site-header { padding: 1rem 0; }');
  lines.push('.site-header > .container { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }');
  // Row headers wrap: brand + menu fill line 1 and the strapline drops to
  // its own line instead of shrinking into a sliver beside them (the squeeze
  // clipped long words at 360 and overlapped the nav, live replay run 19).
  // Scoped off brand-center: its column layout already gives the nav its own
  // row, and wrap-mode would start-align an overwide nav instead of the
  // centered overflow sites were tuned to (site-nav e2e site-4).
  lines.push('.site-header:not(.brand-center) > .container { flex-wrap: wrap; row-gap: 0.25rem; }');
  lines.push('.site-header.brand-right > .container, .site-topbar.brand-right > .container { flex-direction: row-reverse; }');
  lines.push('.site-header.brand-center { padding: 1.75rem 0; }');
  lines.push('.site-header.brand-center > .container { flex-direction: column; align-items: center; gap: 0.75rem; }');
  lines.push('.site-header.nav-minimal { padding: 0.375rem 0; }');
  lines.push('.site-header nav ul { list-style: none; margin: 0; padding: 0; display: flex; gap: 1rem; flex-wrap: nowrap; white-space: nowrap; }');
  lines.push('.site-header nav li, .site-topbar nav li { flex-shrink: 1; min-width: 0; }');
  lines.push('.site-header nav li > a, .site-topbar nav li > a { display: block; overflow: hidden; text-overflow: ellipsis; }');
  // The brand anchor wraps instead of ellipsizing: a clipped business name
  // fails the rendered review at phone widths (phone-chrome-fit). flex-shrink
  // 1 + min-width 0 let it take a second line beside the toggle.
  lines.push('.site-header > .container > a, .site-topbar > .container > a { flex-shrink: 1; min-width: 0; overflow-wrap: break-word; }');
  lines.push('.site-header .brand-strapline, .site-topbar .brand-strapline { flex-shrink: 1; min-width: 0; }');
  lines.push('.site-header.brand-center .brand-strapline, .site-topbar.brand-center .brand-strapline { text-align: center; }');
  lines.push('.site-header.brand-center nav ul { justify-content: center; }');
  // vertical-align: top puts the mark on the first brand line when the name
  // wraps (phone-chrome-fit); margin uses logical end for wrapped rows.
  lines.push('.site-mark { height: 2rem; width: auto; vertical-align: top; margin-right: 0.5rem; }');
  lines.push('.site-header.nav-minimal .site-mark, .site-topbar.nav-minimal .site-mark { height: 1.25rem; }');
  // brand-center sets align-items: center on the column container, which
  // makes this details content-sized at the ul's natural width; nothing
  // inside ever shrinks and the last link overflows the container (site-4
  // fixture: 5px at 1440). max-width: 100% clamps the item to the container
  // so the li shrink/ellipsis rules above can engage; min-width: 0 covers
  // the row-direction case.
  lines.push('.site-menu { position: relative; min-width: 0; max-width: 100%; }');
  // The summary is one touch-sized toggle carrying an icon and the label.
  // position/z-index lift it above the open fixed panel inside the same
  // stacking context, and details[open] swaps the glyph to a close mark with
  // CSS alone so a JS-off page shows the affordance (phone-chrome-fit D1/D2).
  lines.push('.site-menu > summary { list-style: none; cursor: pointer; position: relative; z-index: 2; display: inline-flex; align-items: center; gap: 0.5rem; min-height: 2.75rem; min-width: 2.75rem; }');
  lines.push('.site-menu > summary::-webkit-details-marker { display: none; }');
  lines.push('.site-menu > summary .menu-icon { display: inline-block; width: 1.25rem; text-align: center; flex-shrink: 0; }');
  lines.push('.site-menu > summary .menu-icon::before { content: "\\2630"; }');
  lines.push('.site-menu[open] > summary .menu-icon::before { content: "\\00D7"; }');
  lines.push('.site-menu > nav ul { list-style: none; margin: 0; padding: 0; display: block; }');
  lines.push('.site-topbar > .container { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; row-gap: 0.25rem; padding-top: 0.5rem; padding-bottom: 0.5rem; }');
  lines.push('header.site-header[data-behaviour="pinned"], .site-topbar { position: sticky; top: 0; z-index: 50; }');
  lines.push('body[data-behaviour="static"] { --pinned-offset: 0; }');
  // Pinned offsets cover the tallest measured sticky chrome per variant plus
  // a 16px margin (re-measured headless 1440px with the wrapping brand,
  // longest fixture name, strapline on: nav-minimal 99.2px, brand-left/right
  // 125.6px, brand-center 195.2px, pinned-bar 109.6px). The pinned-offset
  // test re-measures and fails below height + margin.
  lines.push('body[data-behaviour="pinned-bar"] { --pinned-offset: 8rem; }');
  lines.push('body[data-behaviour="pinned"][data-header-variant="nav-minimal"] { --pinned-offset: 7.5rem; }');
  lines.push('body[data-behaviour="pinned"][data-header-variant="brand-left"] { --pinned-offset: 9rem; }');
  lines.push('body[data-behaviour="pinned"][data-header-variant="brand-right"] { --pinned-offset: 9rem; }');
  lines.push('body[data-behaviour="pinned"][data-header-variant="brand-center"] { --pinned-offset: 13.5rem; }');
  lines.push('h1, h2, h3, [id] { scroll-margin-top: var(--pinned-offset, 6rem); }');
  // Below 70rem the menu presentation shows: the summary is the button and the
  // panel stays hidden until open. Above it the summary is hidden and the
  // panel is forced visible as the one-row desktop nav (::details-content
  // carries the UA hiding on closed details).
  // Pinned offsets at phone widths: the brand wraps below 70rem, so the
  // sticky chrome grows past the desktop-measured values (re-measured headless
  // at 320-390, longest fixture brand, strapline on: pinned brand-center 316px,
  // brand-left/right 276px, nav-minimal 250px; pinned-bar 260px). Each value
  // clears that height + 16px; desktop keeps the values above unchanged.
  lines.push('@media (width < 70rem) {');
  lines.push('  body[data-behaviour="pinned-bar"] { --pinned-offset: 17.5rem; }');
  lines.push('  body[data-behaviour="pinned"][data-header-variant="nav-minimal"] { --pinned-offset: 17rem; }');
  lines.push('  body[data-behaviour="pinned"][data-header-variant="brand-left"] { --pinned-offset: 18.5rem; }');
  lines.push('  body[data-behaviour="pinned"][data-header-variant="brand-right"] { --pinned-offset: 18.5rem; }');
  lines.push('  body[data-behaviour="pinned"][data-header-variant="brand-center"] { --pinned-offset: 21rem; }');
  lines.push('  .site-topbar + .site-header { display: none; }');
  lines.push('  .site-menu > nav { position: fixed; z-index: 1; max-height: 100dvh; overflow: auto; padding: 1rem; transition: transform 0.2s ease; }');
  lines.push('  .site-menu.menu-drawer > nav { top: 0; left: 0; bottom: 0; width: 22rem; max-width: 85vw; }');
  lines.push('  .site-menu.menu-overlay > nav { inset: 0; }');
  lines.push('  .site-menu.menu-sheet > nav { top: 0; left: 0; right: 0; }');
  lines.push('}');
  lines.push('@media (width >= 70rem) {');
  lines.push('  .site-topbar .site-menu { display: none; }');
  lines.push('  .site-menu > summary { display: none; }');
  lines.push('  .site-menu::details-content { content-visibility: visible; }');
  lines.push('  .site-menu:not([open]) > nav { display: block; }');
  lines.push('  .site-header .site-menu nav ul { display: flex; }');
  lines.push('}');
  lines.push('@media (prefers-reduced-motion: reduce) { .site-menu > nav { transition: none; } }');
  lines.push('.hero { padding: 2rem 0; }');
  lines.push('.hero-split { border-radius: 0.5rem; padding: 3rem 0; }');
  // hero-band: full-bleed band with a left-aligned card so the h1 starts at
  // card padding, not the centred column edge (variant-pool D1).
  lines.push('.hero-band { padding: 3rem 0; }');
  lines.push('.hero-band-card { padding: 1.5rem 2rem; border-radius: 0.5rem; }');
  lines.push('.hero-split .hero-split-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 2rem; align-items: start; }');
  lines.push('@media (max-width: 48rem) { .hero-split .hero-split-grid, .layout-two-col, .layout-two-col-left { grid-template-columns: minmax(0, 1fr); } }');
  lines.push('.hero-side { padding: 1rem; border-radius: 0.5rem; }');
  lines.push('.hero-side ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }');
  lines.push('.hero-plain { padding: 3.5rem 0 3rem; }');
  // Title plus photo share one row while two flex-basis widths fit the
  // container; below that the photo wraps under the title (D3). min-width: 0
  // lets each item shrink below its content, flex-basis 30rem keeps the h1's
  // max-content from claiming the whole first line at 68rem.
  lines.push('.hero-plain > .container { display: flex; justify-content: center; flex-wrap: wrap; column-gap: 1rem; row-gap: 1rem; }');
  lines.push('.hero-plain > .container > * { min-width: 0; flex: 1 1 30rem; }');
  lines.push('.breadcrumbs { font-size: 0.875rem; margin-bottom: 1rem; }');
  lines.push('.breadcrumbs ol { list-style: none; margin: 0; padding: 0; display: flex; gap: 0.5rem; flex-wrap: wrap; }');
  lines.push('.site-footer { margin-top: 3rem; padding: 1.5rem 0; }');
  lines.push('.site-footer.grid .footer-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }');
  lines.push('.site-footer.centered > .container { text-align: center; }');
  lines.push('.footer-cta { padding: 1rem 1.5rem; margin-bottom: 1.25rem; border: 1px solid var(--border-' + primary + '-default); border-radius: 0.5rem; }');
  // A table wider than the container scrolls inside this wrapper instead of
  // widening the page (D4); the table keeps native display and semantics.
  lines.push('.table-scroll { max-width: 100%; overflow-x: auto; }');
  lines.push('.skip-link { position: absolute; left: -9999px; }');
  lines.push('.skip-link:focus { position: static; padding: 0.25rem 0.5rem; outline: 2px solid var(--focus-' + primary + '-ring); }');
  return lines.join('\n') + '\n';
}
