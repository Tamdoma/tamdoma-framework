/**
 * tokens.yaml parsing and CSS emission helpers.
 *
 * Token references (text.primary, brand.accent) resolve within their own scheme
 * block; unresolvable references and non-#rrggbb values halt at parse. Rendered
 * contrast on emitted pages is judged by the audit's measured check.
 */

import { load as loadYaml } from 'js-yaml';
import {
  TOKEN_BORDER_KEYS,
  TOKEN_BRAND_KEYS,
  TOKEN_FOREGROUND_ROLES,
  TOKEN_SURFACE_KEYS,
  TOKEN_TEXT_KEYS
} from '../../_shared/libraries/site-design';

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
    for (const surface of TOKEN_SURFACE_KEYS) {
      const roles = foreground[surface];
      if (!isRecord(roles)) halt('TOKEN_SCHEME_MISSING', scheme + '.surface_foreground.' + surface + ' is missing');
      surfaceForeground[surface] = {};
      for (const role of TOKEN_FOREGROUND_ROLES) {
        const ref = roles[role];
        if (typeof ref !== 'string' || ref.length === 0) {
          halt('TOKEN_SEMANTIC_MISSING', scheme + '.surface_foreground.' + surface + '.' + role + ' missing');
        }
        surfaceForeground[surface][role] = ref;
      }
    }
    schemes[scheme] = {
      surface: hexMap(row.surface, scheme + '.surface', TOKEN_SURFACE_KEYS),
      text: hexMap(row.text, scheme + '.text', TOKEN_TEXT_KEYS),
      border: hexMap(row.border, scheme + '.border', TOKEN_BORDER_KEYS),
      brand: hexMap(row.brand, scheme + '.brand', TOKEN_BRAND_KEYS),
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

