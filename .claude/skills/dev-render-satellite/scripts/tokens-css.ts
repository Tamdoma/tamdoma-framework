/**
 * tokens.yaml parsing and contrast-safe CSS emission helpers.
 *
 * The renderer asserts every semantic carrier pair (bg-surface-*, text-role-*) against
 * WCAG 2.1 AA at build time, so unrenderable palettes halt with SEMANTIC_CONTRAST
 * instead of shipping low-contrast pages. Token references (text.primary, brand.accent)
 * resolve within their own scheme block.
 */

import { load as loadYaml } from 'js-yaml';

export type SchemeName = 'light' | 'dark';

export interface SchemePalette {
  surface: Record<string, string>; // base|card|elevated -> hex
  text: Record<string, string>; // primary|secondary|muted|inverse -> hex
  border: Record<string, string>; // default|subtle -> hex
  brand: Record<string, string>; // accent|accentHover|onAccent -> hex
  surfaceForeground: Record<string, Record<string, string>>; // surface -> role -> ref
}

export interface ParsedTokens {
  themeMode: 'light' | 'dark' | 'both';
  schemes: Record<SchemeName, SchemePalette>;
}

export class TokenHalt extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'TokenHalt';
  }
}

function halt(code: string, message: string): never {
  throw new TokenHalt(code, message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hexString(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value)) {
    halt('TOKEN_SEMANTIC_MISSING', 'token ' + label + ' is missing or not a #rrggbb value');
  }
  return value.toLowerCase();
}

function hexMap(value: unknown, label: string, keys: readonly string[]): Record<string, string> {
  if (!isRecord(value)) halt('TOKEN_SEMANTIC_MISSING', 'token group ' + label + ' is missing');
  const out: Record<string, string> = {};
  for (const key of keys) {
    out[key] = hexString(value[key], label + '.' + key);
  }
  return out;
}

/** Parse generate-satellite-tokens output into per-scheme palettes. */
export function parseTokensYaml(content: string): ParsedTokens {
  let doc: unknown;
  try {
    doc = loadYaml(content);
  } catch (error) {
    halt('TOKEN_YAML_MALFORMED', 'tokens.yaml parse failed: ' + (error as Error).message);
  }
  if (!isRecord(doc)) halt('TOKEN_YAML_MALFORMED', 'tokens.yaml is not a mapping');
  const meta = doc.meta;
  const modeRaw = isRecord(meta) ? meta.theme_mode : undefined;
  const themeMode = modeRaw === 'dark' || modeRaw === 'both' ? modeRaw : 'light';
  const semantic = doc.semantic;
  const colors = isRecord(semantic) ? semantic.colors : undefined;
  if (!isRecord(colors)) halt('TOKEN_YAML_MALFORMED', 'tokens.yaml missing semantic.colors');
  const schemes = {} as Record<SchemeName, SchemePalette>;
  const needed: SchemeName[] = themeMode === 'both' ? ['light', 'dark'] : [themeMode];
  for (const scheme of needed) {
    const row = colors[scheme];
    if (!isRecord(row)) halt('TOKEN_SCHEME_MISSING', 'semantic.colors.' + scheme + ' is missing');
    const foreground = row.surface_foreground;
    if (!isRecord(foreground)) halt('TOKEN_SCHEME_MISSING', 'semantic.colors.' + scheme + '.surface_foreground is missing');
    const surfaceForeground: Record<string, Record<string, string>> = {};
    for (const surface of ['base', 'card', 'elevated']) {
      const roles = foreground[surface];
      if (!isRecord(roles)) halt('TOKEN_SCHEME_MISSING', scheme + '.surface_foreground.' + surface + ' is missing');
      surfaceForeground[surface] = {};
      for (const role of ['body', 'heading', 'muted', 'link', 'inverse']) {
        const ref = roles[role];
        if (typeof ref !== 'string' || ref.length === 0) {
          halt('TOKEN_SEMANTIC_MISSING', scheme + '.surface_foreground.' + surface + '.' + role + ' missing');
        }
        surfaceForeground[surface][role] = ref;
      }
    }
    schemes[scheme] = {
      surface: hexMap(row.surface, scheme + '.surface', ['base', 'card', 'elevated']),
      text: hexMap(row.text, scheme + '.text', ['primary', 'secondary', 'muted', 'inverse']),
      border: hexMap(row.border, scheme + '.border', ['default', 'subtle']),
      brand: hexMap(row.brand, scheme + '.brand', ['accent', 'accentHover', 'onAccent']),
      surfaceForeground
    };
  }
  return { themeMode, schemes };
}

/** Resolve a scheme-local token reference (text.primary, brand.accent) or literal hex. */
export function resolveHex(palette: SchemePalette, ref: string, label: string): string {
  if (/^#[0-9a-fA-F]{6}$/.test(ref)) return ref.toLowerCase();
  const dot = ref.indexOf('.');
  const group = dot < 0 ? ref : ref.slice(0, dot);
  const key = dot < 0 ? '' : ref.slice(dot + 1);
  const table =
    group === 'text' ? palette.text : group === 'brand' ? palette.brand : group === 'border' ? palette.border : group === 'surface' ? palette.surface : null;
  const value = table === null ? undefined : table[key];
  if (value === undefined) halt('TOKEN_REF_UNRESOLVED', 'token reference ' + ref + ' for ' + label + ' did not resolve');
  return value;
}

function luminance(hex: string): number {
  const channel = (index: number): number => {
    const raw = parseInt(hex.slice(index, index + 2), 16) / 255;
    return raw <= 0.03928 ? raw / 12.92 : Math.pow((raw + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = luminance(foregroundHex);
  const l2 = luminance(backgroundHex);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG AA gate for one carrier pair; halts SEMANTIC_CONTRAST on failure. */
export function assertSemanticCarrierPair(backgroundHex: string, foregroundHex: string, label: string): void {
  const ratio = contrastRatio(foregroundHex, backgroundHex);
  if (ratio < 4.5) {
    halt('SEMANTIC_CONTRAST', label + ' pair fails WCAG AA: ' + ratio.toFixed(2) + ' < 4.5 (' + foregroundHex + ' on ' + backgroundHex + ')');
  }
}
