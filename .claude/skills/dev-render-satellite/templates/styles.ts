/**
 * Site stylesheet generator: emitted as an external hashed asset so the audit's
 * inline <style> scope and semantic-carrier checks see the same file browsers do.
 *
 * Two rule surfaces:
 * - generated block: :root (and @media dark for theme_mode=both) token declarations.
 * - component rules: .bg-surface-* set a background plus --fg-<role> aliases that
 *   resolve through the active scheme, and .text-role-* consume those aliases.
 *   No raw hex outside the generated block.
 */

import { resolveHex, type ParsedTokens, type SchemeName, type SchemePalette } from '../scripts/tokens-css';
import { loadHeaderMeasurements } from '../scripts/profiles';

/** Profile slice the stylesheet consumes; the full record lives in scripts/profiles.ts. */
export interface ProfileStyleAxes {
  id: string;
  fonts: { heading: { family: string }; body: { family: string } };
  typeScale: { baseRem: string; ratio: string };
  lineHeight: string;
  spacingRem: { sm: string; md: string; lg: string; xl: string };
  radiusRem: string;
  border: { style: string; width: string };
  shadow: string;
  surfaceRhythm: 'card' | 'elevated' | 'flat';
  section: { padYRem: string };
  card: { padRem: string; borderStyle: string };
  hero: { padYRem: string; align: 'left' | 'center' };
}

/** A single woff2 face the stylesheet links into the stylesheet itself. */
export interface StylesheetFontFace {
  family: string;
  weight: number;
  href: string;
  style?: 'normal' | 'italic'; // package faces declare style; pooled faces are all normal
  unicodeRange?: string;
}

const SANS_FALLBACK: Record<string, 'serif' | 'sans-serif'> = {
  'Libre Baskerville': 'serif',
  Lora: 'serif',
  Merriweather: 'serif',
  'Playfair Display': 'serif',
  'PT Serif': 'serif',
  'Source Serif 4': 'serif'
};

export function fontStack(family: string): string {
  const fallback = SANS_FALLBACK[family] ?? 'sans-serif';
  return "'" + family + "', " + fallback;
}

function fontFaceRules(faces: readonly StylesheetFontFace[]): string[] {
  return faces.map((face) => {
    const range = face.unicodeRange === undefined ? '' : ' unicode-range: ' + face.unicodeRange + ';';
    return (
      '@font-face { font-family: \'' + face.family + '\'; font-style: ' + (face.style ?? 'normal') + '; font-weight: ' +
      face.weight + '; font-display: swap; src: url("' + face.href + '") format("woff2");' + range + ' }'
    );
  });
}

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
      lines.push('  --fg-' + scheme + '-' + surface + '-' + role + ': ' + fg + ';');
    }
  }
  lines.push('  --brand-' + scheme + '-accent: ' + palette.brand.accent + ';');
  lines.push('  --brand-' + scheme + '-accent-hover: ' + palette.brand.accentHover + ';');
  lines.push('  --brand-' + scheme + '-on-accent: ' + palette.brand.onAccent + ';');
  lines.push('  --focus-' + scheme + '-ring: ' + palette.brand.accent + ';');
  lines.push('  --border-' + scheme + '-default: ' + palette.border.default + ';');
  lines.push('  --border-' + scheme + '-subtle: ' + palette.border.subtle + ';');
  return lines;
}

/**
 * The generated token block shared by both surfaces: per-scheme :root
 * declarations plus the .bg-surface-* carrier rules, dark scheme nested in
 * its media query. Profile decls join the :root block only on the pooled
 * surface.
 */
function tokenBlocks(tokens: ParsedTokens, schemes: readonly SchemeName[], profile: ProfileStyleAxes | undefined): string[] {
  const lines: string[] = [];
  for (const scheme of schemes) {
    const decls = schemeDecls(scheme, tokens.schemes[scheme]);
    if (profile !== undefined) {
      // Scheme-resolved profile surfaces: .flat cards fall back to the page
      // base of the active scheme; card borders track the scheme's subtle
      // border token so dark mode stays on-palette.
      decls.push('  --profile-card-bg: var(--bg-' + scheme + '-' + (profile.surfaceRhythm === 'flat' ? 'base' : profile.surfaceRhythm) + ');');
      decls.push('  --profile-border-color: var(--border-' + scheme + '-subtle);');
    }
    // Each scheme's .bg-surface-* carriers sit beside its :root block so the
    // active scheme switches background and foreground together (#367):
    // equal specificity means the later dark ruleset overrides the primary
    // rules only inside its media. The .body-card.bg-surface-card overrides
    // below still win by later source order.
    const surfaceRules = SURFACES.map((surface) => {
      const aliases = ROLES.map((role) => '--fg-' + role + ': var(--fg-' + scheme + '-' + surface + '-' + role + ')').join('; ');
      return '.bg-surface-' + surface + ' { background: var(--bg-' + scheme + '-' + surface + '); ' + aliases + '; }';
    });
    if (scheme === 'dark' && tokens.themeMode === 'both') {
      lines.push('@media (prefers-color-scheme: dark) {', '  :root {', decls.map((l) => '  ' + l).join('\n'), '  }', surfaceRules.map((r) => '  ' + r).join('\n'), '}');
    } else {
      lines.push(':root {', decls.join('\n'), '}', ...surfaceRules);
    }
  }
  return lines;
}

/**
 * The package surface (renderer-package-cutover D6): package @font-face
 * rules, the generated token block, the carrier aliases and the reduced
 * renderer rule set, then the model stylesheet verbatim last so its rules
 * win by source order. Layout and typography are model-owned here.
 */
function packageStylesheetLines(
  tokens: ParsedTokens,
  schemes: readonly SchemeName[],
  primary: SchemeName,
  faces: readonly StylesheetFontFace[] | undefined,
  packageStylesheet: string,
): string[] {
  const lines: string[] = [];
  if (faces !== undefined && faces.length > 0) {
    lines.push('/* package fonts (woff2, copied into dist/assets/fonts) */');
    lines.push(...fontFaceRules(faces));
  }
  lines.push('/* generated block: satellite design tokens (' + tokens.themeMode + ') */');
  lines.push(...tokenBlocks(tokens, schemes, undefined));
  lines.push('/* component rules: semantic carriers and renderer-owned behaviours */');
  for (const role of ROLES) {
    lines.push('.text-role-' + role + ' { color: var(--fg-' + role + ');' + (role === 'body' || role === 'heading' ? ' overflow-wrap: anywhere;' : '') + ' }');
  }
  lines.push('.text-role-link { text-decoration: underline; }');
  lines.push('.text-role-link:hover { color: var(--brand-' + primary + '-accent-hover); }');
  lines.push('a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--focus-' + primary + '-ring); outline-offset: 2px; }');
  lines.push('img { max-width: 100%; height: auto; }');
  lines.push('.site-logo { max-width: 100%; height: auto; }');
  lines.push('.site-menu > summary { list-style: none; cursor: pointer; }');
  lines.push('.site-menu > summary::-webkit-details-marker { display: none; }');
  lines.push('.site-menu > summary .menu-icon { display: inline-block; width: 1.25rem; text-align: center; }');
  lines.push('.site-menu > summary .menu-icon::before { content: "\\2630"; }');
  lines.push('.site-menu[open] > summary .menu-icon::before { content: "\\00D7"; }');
  lines.push('.skip-link { position: absolute; left: -9999px; }');
  lines.push('.skip-link:focus { position: static; padding: 0.25rem 0.5rem; outline: 2px solid var(--focus-' + primary + '-ring); }');
  lines.push('');
  lines.push('/* package stylesheet (verbatim; model-owned rules win by source order) */');
  lines.push(packageStylesheet.replace(/\n$/, ''));
  return lines;
}

export function tokensToStylesheet(
  tokens: ParsedTokens,
  profile?: ProfileStyleAxes,
  faces?: readonly StylesheetFontFace[],
  surface: 'pooled' | 'package' = 'pooled',
  packageStylesheet?: string,
): string {
  const schemes: SchemeName[] =
    tokens.themeMode === 'both' ? ['light', 'dark'] : [tokens.themeMode];
  const primary: SchemeName = schemes[0] as SchemeName;
  if (surface === 'package') {
    return packageStylesheetLines(tokens, schemes, primary, faces, packageStylesheet ?? '').join('\n') + '\n';
  }
  const lines: string[] = [];
  if (faces !== undefined && faces.length > 0) {
    lines.push('/* embedded profile fonts (woff2, OFL-licensed, copied into dist/assets/fonts) */');
    lines.push(...fontFaceRules(faces));
  }
  lines.push('/* generated block: satellite design tokens (' + tokens.themeMode + ') */');
  lines.push(...tokenBlocks(tokens, schemes, profile));
  if (profile !== undefined) {
    lines.push('/* profile block: --profile-* axes for the drawn design profile */');
    lines.push(':root {');
    lines.push('  --profile-type-scale: ' + profile.typeScale.ratio + ';');
    lines.push('  --profile-type-base: ' + profile.typeScale.baseRem + 'rem;');
    lines.push('  --profile-line-height: ' + profile.lineHeight + ';');
    lines.push('  --profile-spacing: ' + profile.spacingRem.md + 'rem;');
    lines.push('  --profile-radius: ' + profile.radiusRem + 'rem;');
    lines.push('  --profile-border-width: ' + profile.border.width + ';');
    lines.push('  --profile-card-border-style: ' + profile.card.borderStyle + ';');
    lines.push('  --profile-card-pad: ' + profile.card.padRem + 'rem;');
    lines.push('  --profile-shadow: ' + profile.shadow + ';');
    lines.push('  --profile-surface-rhythm: ' + profile.surfaceRhythm + ';');
    lines.push('  --profile-section-pad: ' + profile.section.padYRem + 'rem;');
    lines.push('  --profile-hero-pad: ' + profile.hero.padYRem + 'rem;');
    lines.push('  --profile-hero-align: ' + profile.hero.align + ';');
    lines.push('  --profile-font-body: ' + fontStack(profile.fonts.body.family) + ';');
    lines.push('  --profile-font-heading: ' + fontStack(profile.fonts.heading.family) + ';');
    lines.push('}');
  }
  lines.push('/* component rules: semantic carriers */');
  // anywhere-wrap on body/heading prose only: a long unbroken word must wrap
  // inside its box at phone widths (#364); .text-role-muted keeps code/pre
  // horizontal overflow and links keep native anchor behavior.
  for (const role of ROLES) {
    lines.push('.text-role-' + role + ' { color: var(--fg-' + role + ');' + (role === 'body' || role === 'heading' ? ' overflow-wrap: anywhere;' : '') + ' }');
  }
  lines.push('.text-role-link { text-decoration: underline; }');
  lines.push('.text-role-link:hover { color: var(--brand-' + primary + '-accent-hover); }');
  lines.push('a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--focus-' + primary + '-ring); outline-offset: 2px; }');
  lines.push('hr { border: 0; border-top: 1px solid var(--border-' + primary + '-default); }');
  lines.push('.accent-block { border-left: 3px solid var(--brand-' + primary + '-accent); padding-left: 1rem; }');
  lines.push('body { margin: 0; font-family: var(--profile-font-body, system-ui, sans-serif); line-height: var(--profile-line-height, 1.6); font-size: var(--profile-type-base, 1rem); }');
  lines.push('h1 { font-family: var(--profile-font-heading, inherit); font-size: calc(1em * var(--profile-type-scale, 2)); }');
  lines.push('h2, h3 { font-family: var(--profile-font-heading, inherit); }');
  // Global cap: a placed photo wider than its container would widen the whole
  // page (satellite-viewport-fit D1). Class rules like .site-mark still win on
  // specificity, so mark height is unchanged.
  lines.push('img { max-width: 100%; height: auto; }');
  lines.push('.container { max-width: 68rem; margin: 0 auto; padding: 0 1rem; }');
  lines.push('.layout-two-col { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 2rem; }');
  lines.push('.layout-two-col-left { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 2rem; }');
  lines.push('.layout-cards { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }');
  lines.push('.body-card { padding: var(--profile-spacing, 1.25rem) calc(var(--profile-spacing, 1.25rem) * 1.1); border-radius: var(--profile-radius, 0.5rem); margin-bottom: var(--profile-section-pad, 1.25rem); }');
  lines.push('.body-card.bg-surface-card, .hero-side.bg-surface-card, .hero-band-card.bg-surface-card { background: var(--profile-card-bg, var(--bg-' + primary + '-card)); border: var(--profile-border-width, 0) var(--profile-card-border-style, none) var(--profile-border-color, transparent); box-shadow: var(--profile-shadow, none); }');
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
  lines.push('.site-header > .container > a, .site-topbar > .container > a { flex-shrink: 1; min-width: 0; overflow-wrap: break-word; line-height: 1.4; }');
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
  // Pinned offsets ship per profile from header-measurements.json
  // (generated by scripts/measure-header-offsets.ts, headless Chromium, longest
  // fixture brand, max header height + 16px, ceil to quarter-rem). Profiles
  // drawn on the fallback row keep the hand-measured constants below.
  const measured = profile === undefined ? undefined : loadHeaderMeasurements().profiles[profile.id];
  const offsetFor = (band: 'desktop' | 'phone', key: string, fallback: string): string =>
    measured?.[band]?.[key] ?? fallback;
  lines.push('body[data-behaviour="pinned-bar"] { --pinned-offset: ' + offsetFor('desktop', 'pinned-bar', '8rem') + '; }');
  lines.push('body[data-behaviour="pinned"][data-header-variant="nav-minimal"] { --pinned-offset: ' + offsetFor('desktop', 'pinned|nav-minimal', '7.5rem') + '; }');
  lines.push('body[data-behaviour="pinned"][data-header-variant="brand-left"] { --pinned-offset: ' + offsetFor('desktop', 'pinned|brand-left', '9rem') + '; }');
  lines.push('body[data-behaviour="pinned"][data-header-variant="brand-right"] { --pinned-offset: ' + offsetFor('desktop', 'pinned|brand-right', '9rem') + '; }');
  lines.push('body[data-behaviour="pinned"][data-header-variant="brand-center"] { --pinned-offset: ' + offsetFor('desktop', 'pinned|brand-center', '13.5rem') + '; }');
  lines.push('h1, h2, h3, [id] { scroll-margin-top: var(--pinned-offset, 6rem); }');
  // Below 70rem the menu presentation shows: the summary is the button and the
  // panel stays hidden until open. Above it the summary is hidden and the
  // panel is forced visible as the one-row desktop nav (::details-content
  // carries the UA hiding on closed details).
  // Pinned offsets at phone widths come from the same measurements file
  // (phone band); fallbacks retain the last hand-measured values.
  lines.push('@media (width < 70rem) {');
  lines.push('  body[data-behaviour="pinned-bar"] { --pinned-offset: ' + offsetFor('phone', 'pinned-bar', '17.5rem') + '; }');
  lines.push('  body[data-behaviour="pinned"][data-header-variant="nav-minimal"] { --pinned-offset: ' + offsetFor('phone', 'pinned|nav-minimal', '17rem') + '; }');
  lines.push('  body[data-behaviour="pinned"][data-header-variant="brand-left"] { --pinned-offset: ' + offsetFor('phone', 'pinned|brand-left', '18.5rem') + '; }');
  lines.push('  body[data-behaviour="pinned"][data-header-variant="brand-right"] { --pinned-offset: ' + offsetFor('phone', 'pinned|brand-right', '18.5rem') + '; }');
  lines.push('  body[data-behaviour="pinned"][data-header-variant="brand-center"] { --pinned-offset: ' + offsetFor('phone', 'pinned|brand-center', '21rem') + '; }');
  lines.push('  .site-topbar + .site-header { display: none; }');
  // Open menu owns the fixed viewport box: DOM order puts the summary toggle
  // first in the column so links flow below it (#373), and z-index 60 clears
  // the z-index-50 sticky chrome. The box paints one opaque card surface over
  // the whole viewport, toggle row included, and the card carrier rule
  // restamps the --fg-* aliases so the toggle's glyph and label sit on the
  // card foreground in every scheme (#382). ::details-content is the flex
  // item that fills the rest of the column and itself columns the nav.
  const openMenuRules = (scheme: SchemeName): string[] => {
    const aliases = ROLES.map((role) => '--fg-' + role + ': var(--fg-' + scheme + '-card-' + role + ')').join('; ');
    return [
      '.site-menu[open] { position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: flex-end; background: var(--bg-' + scheme + '-card); }',
      '.bg-surface-card .site-menu[open] { ' + aliases + '; }'
    ];
  };
  lines.push(...openMenuRules(primary).map((rule) => '  ' + rule));
  if (tokens.themeMode === 'both') {
    lines.push('  @media (prefers-color-scheme: dark) {');
    lines.push(...openMenuRules('dark').map((rule) => '    ' + rule));
    lines.push('  }');
  }
  lines.push('  .site-menu[open]::details-content { flex: 1; min-height: 0; display: flex; flex-direction: column; align-self: stretch; }');
  lines.push('  .site-menu > nav { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 1rem; margin: 0; }');
  lines.push('  .site-menu.menu-drawer > nav { width: 22rem; max-width: 85vw; }');
  lines.push('  .site-menu.menu-overlay > nav { align-self: stretch; }');
  lines.push('  .site-menu.menu-sheet > nav { align-self: stretch; }');
  lines.push('}');
  lines.push('@media (width >= 70rem) {');
  lines.push('  .site-topbar .site-menu { display: none; }');
  lines.push('  .site-menu > summary { display: none; }');
  lines.push('  .site-menu::details-content { content-visibility: visible; }');
  lines.push('  .site-menu:not([open]) > nav { display: block; }');
  lines.push('  .site-header .site-menu nav ul { display: flex; }');
  lines.push('}');
  lines.push('.hero { padding: var(--profile-hero-pad, 2rem) 0; text-align: var(--profile-hero-align, left); }');
  lines.push('.hero-split { border-radius: 0.5rem; padding: var(--profile-hero-pad, 3rem) 0; }');
  // hero-band: full-bleed band with a left-aligned card so the h1 starts at
  // card padding, not the centred column edge (variant-pool D1).
  lines.push('.hero-band { padding: var(--profile-hero-pad, 3rem) 0; }');
  lines.push('.hero-band-card { padding: 1.5rem 2rem; border-radius: 0.5rem; }');
  lines.push('.hero-split .hero-split-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 2rem; align-items: start; }');
  lines.push('@media (max-width: 48rem) { .hero-split .hero-split-grid, .layout-two-col, .layout-two-col-left { grid-template-columns: minmax(0, 1fr); } }');
  lines.push('.hero-side { padding: 1rem; border-radius: 0.5rem; }');
  lines.push('.hero-side ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }');
  lines.push('.hero-plain { padding: var(--profile-hero-pad, 3.5rem) 0 var(--profile-hero-pad, 3rem); }');
  // Title plus photo share one row while two flex-basis widths fit the
  // container; below that the photo wraps under the title (D3). min-width: 0
  // lets each item shrink below its content, flex-basis 30rem keeps the h1's
  // max-content from claiming the whole first line at 68rem.
  lines.push('.hero-plain .container { display: flex; justify-content: center; flex-wrap: wrap; column-gap: 1rem; row-gap: 1rem; }');
  lines.push('.hero-plain .container > * { min-width: 0; flex: 1 1 30rem; }');
  // Hero with a background photo: opaque white backing under the absolute
  // <img>, then an in-flow scrim that forces white heading/muted aliases over
  // the photo in every scheme (#371/#366). Literal values are the allowlist's
  // scoped hero allowance; no gradient, opacity or blend.
  lines.push('.hero-has-photo { position: relative; background-color: #fff; }');
  lines.push('.hero-has-photo .hero-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }');
  lines.push('.hero-has-photo > .container { position: relative; z-index: 1; }');
  lines.push('.hero-scrim { position: relative; z-index: 1; display: inline-block; background: rgba(0,0,0,.65); --fg-heading: #fff; --fg-muted: #fff; padding: 1rem 1.5rem; }');
  lines.push('.breadcrumbs { font-size: 0.875rem; margin-bottom: 1rem; }');
  lines.push('.breadcrumbs ol { list-style: none; margin: 0; padding: 0; display: flex; gap: 0.5rem; flex-wrap: wrap; }');
  lines.push('.site-footer { margin-top: 3rem; padding: 1.5rem 0; }');
  lines.push('.site-footer.grid .footer-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }');
  lines.push('.site-footer.centered > .container { text-align: center; }');
  lines.push('.footer-cta { padding: 1rem 1.5rem; margin-bottom: 1.25rem; border: 1px solid var(--border-' + primary + '-default); border-radius: var(--profile-radius, 0.5rem); }');
  // A table wider than the container scrolls inside this wrapper instead of
  // widening the page (D4); the table keeps native display and semantics.
  lines.push('.table-scroll { max-width: 100%; overflow-x: auto; }');
  // anywhere-wrap on td/th would collapse the table's min-content into the
  // wrapper so nothing ever scrolls; cells keep their unbreakable width and
  // the wrapper keeps the scroll (tables keep their own scroll, #364).
  lines.push('.table-scroll .text-role-body, .table-scroll .text-role-heading { overflow-wrap: normal; }');
  lines.push('.skip-link { position: absolute; left: -9999px; }');
  lines.push('.skip-link:focus { position: static; padding: 0.25rem 0.5rem; outline: 2px solid var(--focus-' + primary + '-ring); }');
  return lines.join('\n') + '\n';
}
