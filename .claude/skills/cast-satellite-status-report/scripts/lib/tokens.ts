import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { haltCodes, StatusHalt } from './halt-codes';

export interface TokenPalette {
  colors?: Record<string, string>;
  spacing?: Record<string, string | number>;
  typography?: Record<string, string | number>;
}

export interface TokensYaml {
  schema_version?: string;
  _schema_version?: string;
  light?: TokenPalette;
  dark?: TokenPalette;
  colors?: Record<string, string>;
  spacing?: Record<string, string | number>;
  typography?: Record<string, string | number>;
}

export interface CssVars {
  lightCss: string;
  darkCss: string | null;
  colorScheme: Array<'light' | 'dark'>;
}

export function readTokens(path: string): TokensYaml {
  return load(readFileSync(path, 'utf8')) as TokensYaml;
}

export function assertTokenVersion(tokens: TokensYaml): void {
  const version = tokens.schema_version || tokens._schema_version || '1.0.0';
  if (!version.startsWith('1.')) throw new StatusHalt(haltCodes.operatorDsTokenVersionDrift, version);
}

export function tokensToCssVars(tokens: TokensYaml): CssVars {
  assertTokenVersion(tokens);
  const light = tokens.light || { colors: tokens.colors, spacing: tokens.spacing, typography: tokens.typography };
  const dark = tokens.dark;
  return {
    lightCss: `:root{${paletteToVars(light)}}`,
    darkCss: dark === undefined ? null : `@media (prefers-color-scheme: dark){:root{${paletteToVars(dark)}}}`,
    colorScheme: dark === undefined ? ['light'] : ['light', 'dark']
  };
}

function paletteToVars(palette: TokenPalette): string {
  return [
    entriesToVars('color', palette.colors || {}),
    entriesToVars('space', palette.spacing || {}),
    entriesToVars('type', palette.typography || {})
  ].join('');
}

function entriesToVars(prefix: string, entries: Record<string, string | number>): string {
  return Object.entries(entries)
    .map(([key, value]) => `--ds-${prefix}-${key.replace(/[^a-zA-Z0-9_-]/g, '-')}:${String(value)};`)
    .join('');
}
