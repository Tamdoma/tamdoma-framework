/**
 * Site stylesheet generator for the package render surface: emitted as an
 * external hashed asset so the audit's inline <style> scope and
 * semantic-carrier checks see the same file browsers do.
 *
 * Two rule surfaces:
 * - generated block: :root (and @media dark for theme_mode=both) token declarations.
 * - component rules: .bg-surface-* set a background plus --fg-<role> aliases that
 *   resolve through the active scheme, and .text-role-* consume those aliases.
 *   No raw hex outside the generated block.
 */

import { resolveHex, type ParsedTokens, type SchemeName, type SchemePalette } from '../scripts/tokens-css';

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

/**
 * Scriptless-menu focus guard (plan decision D2): an open menu or nav-group
 * panel hides while keyboard focus sits outside its details so tabbed
 * content stays uncovered. visibility, not display: the panel keeps its
 * layout while its links leave the tab order.
 */
export const PANEL_FOCUS_GUARD_RULE =
  'html:has(:focus-visible) :is(details.site-menu, details.site-nav-group)[open]:not(:focus-within) > ul { visibility: hidden; }';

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
 * The generated token block: per-scheme :root declarations plus the
 * .bg-surface-* carrier rules, dark scheme nested in its media query.
 */
function tokenBlocks(tokens: ParsedTokens, schemes: readonly SchemeName[]): string[] {
  const lines: string[] = [];
  for (const scheme of schemes) {
    const decls = schemeDecls(scheme, tokens.schemes[scheme]);
    // Each scheme's .bg-surface-* carriers sit beside its :root block so the
    // active scheme switches background and foreground together (#367):
    // equal specificity means the later dark ruleset overrides the primary
    // rules only inside its media.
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
    lines.push(...fontFaceRules(faces));
  }
  lines.push(...tokenBlocks(tokens, schemes));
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
  lines.push(PANEL_FOCUS_GUARD_RULE);
  // Renderer-injected photo wrapper (render-page bodyWithPhotos): default
  // geometry at zero specificity so any package rule replaces it.
  lines.push(':where(section[data-section][style]) { background-size: cover; background-position: center; padding: clamp(1.5rem, 4vw, 3rem); }');
  // The photo card inside the wrapper needs inner padding its section
  // cannot supply; zero-specificity defaults, package rules win by order.
  lines.push(':where(section[data-section][style] > .bg-surface-card) { padding: clamp(1rem, 3vw, 2rem); }');
  lines.push(':where(section[data-section][style] > .bg-surface-card > :first-child) { margin-top: 0; }');
  lines.push(':where(section[data-section][style] > .bg-surface-card > :last-child) { margin-bottom: 0; }');
  lines.push('.skip-link { position: absolute; left: -9999px; }');
  lines.push('.skip-link:focus { position: static; padding: 0.25rem 0.5rem; outline: 2px solid var(--focus-' + primary + '-ring); }');
  lines.push('');
  lines.push(packageStylesheet.replace(/\n$/, ''));
  return lines;
}

/**
 * The one stylesheet surface: package @font-face rules, generated token
 * blocks, the renderer-owned rule set, then the package stylesheet verbatim
 * (renderer-package-cutover D6).
 */
export function tokensToStylesheet(
  tokens: ParsedTokens,
  faces?: readonly StylesheetFontFace[],
  packageStylesheet?: string,
): string {
  const schemes: SchemeName[] =
    tokens.themeMode === 'both' ? ['light', 'dark'] : [tokens.themeMode];
  const primary: SchemeName = schemes[0] as SchemeName;
  return packageStylesheetLines(tokens, schemes, primary, faces, packageStylesheet ?? '').join('\n') + '\n';
}
