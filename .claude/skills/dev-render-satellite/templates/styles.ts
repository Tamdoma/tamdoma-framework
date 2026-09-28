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
  lines.push('a:focus-visible { outline: 2px solid var(--focus-' + primary + '-ring); outline-offset: 2px; }');
  lines.push('hr { border: 0; border-top: 1px solid var(--border-' + primary + '-default); }');
  lines.push('.accent-block { border-left: 3px solid var(--brand-' + primary + '-accent); padding-left: 1rem; }');
  lines.push('body { margin: 0; font-family: system-ui, sans-serif; line-height: 1.6; }');
  lines.push('.container { max-width: 68rem; margin: 0 auto; padding: 0 1rem; }');
  lines.push('.layout-two-col { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 2rem; }');
  lines.push('.site-header { padding: 1rem 0; }');
  lines.push('.site-header > .container { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }');
  lines.push('.site-header.brand-center { padding: 1.75rem 0; }');
  lines.push('.site-header.brand-center > .container { flex-direction: column; align-items: center; gap: 0.75rem; }');
  lines.push('.site-header.nav-minimal { padding: 0.375rem 0; }');
  lines.push('.site-header nav ul { list-style: none; margin: 0; padding: 0; display: flex; gap: 1rem; flex-wrap: wrap; }');
  lines.push('.site-header.brand-center nav ul { justify-content: center; }');
  lines.push('.site-logo { height: 2rem; width: auto; vertical-align: middle; margin-right: 0.5rem; }');
  lines.push('.site-header.nav-minimal .site-logo { height: 1.25rem; }');
  lines.push('.hero { padding: 2rem 0; }');
  lines.push('.hero-split { border-radius: 0.5rem; padding: 3rem 0; }');
  lines.push('.hero-split .hero-split-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 2rem; align-items: start; }');
  lines.push('@media (max-width: 48rem) { .hero-split .hero-split-grid { grid-template-columns: minmax(0, 1fr); } }');
  lines.push('.hero-side { padding: 1rem; border-radius: 0.5rem; }');
  lines.push('.hero-side ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }');
  lines.push('.hero-plain { padding: 3.5rem 0 3rem; }');
  lines.push('.hero-plain > .container { display: flex; justify-content: center; }');
  lines.push('.breadcrumbs { font-size: 0.875rem; margin-bottom: 1rem; }');
  lines.push('.breadcrumbs ol { list-style: none; margin: 0; padding: 0; display: flex; gap: 0.5rem; flex-wrap: wrap; }');
  lines.push('.site-footer { margin-top: 3rem; padding: 1.5rem 0; }');
  lines.push('.site-footer.grid .footer-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }');
  lines.push('.skip-link { position: absolute; left: -9999px; }');
  return lines.join('\n') + '\n';
}
