import { parse, type HTMLElement } from 'node-html-parser';
import {
  SEMANTIC_SURFACE_CLASS_PATTERN,
  SEMANTIC_SURFACE_PREFIX,
  SEMANTIC_SURFACE_ROLES,
  SEMANTIC_TEXT_CLASS_PATTERN,
  SEMANTIC_TEXT_PREFIX,
  SEMANTIC_TEXT_ROLES,
  type SurfaceRole,
  type TextRole
} from '../../_shared/schemas/semantic-carrier-contract';

export type { SurfaceRole, TextRole };

export type ThemeMode = 'light' | 'dark' | 'both';
export type Scheme = 'light' | 'dark';

export type YamlValue = null | string | number | boolean | YamlValue[] | { [key: string]: YamlValue };
type YamlMap = { [key: string]: YamlValue };

export interface Rgba {
  red: number;
  green: number;
  blue: number;
  alpha: number;
}

export interface SchemeTokens {
  scheme: Scheme;
  surfaces: Record<SurfaceRole, Rgba>;
  foregroundBySurface: Record<SurfaceRole, Record<TextRole, Rgba>>;
}

export interface ContrastTokenModel {
  themeMode: ThemeMode;
  schemes: Partial<Record<Scheme, SchemeTokens>>;
}

export interface BackgroundEvidence {
  selector: string;
  color: string;
  image: string;
  opacity: number;
}

export interface TextStyleEvidence {
  selector: string;
  excerpt: string;
  foreground: string;
  fontSizePx: number;
  fontWeight: number;
  opacity: number;
  backgrounds: BackgroundEvidence[];
  unresolvedReason?: string;
}

export interface ContrastFinding {
  selector: string;
  excerpt: string;
  foreground: string;
  background?: string;
  measuredRatio?: number;
  requiredRatio?: number;
  unresolvedReason?: string;
}

const surfaceRoles: SurfaceRole[] = [...SEMANTIC_SURFACE_ROLES];
const textRoles: TextRole[] = [...SEMANTIC_TEXT_ROLES];

function assertExactKeys(map: YamlMap, expected: string[], field: string): void {
  const actual = Object.keys(map).sort();
  const wanted = [...expected].sort();
  if (actual.join(',') !== wanted.join(',')) {
    throw new Error(`Expected ${field} keys ${wanted.join(',')}; received ${actual.join(',')}`);
  }
}

function asMap(value: YamlValue, field: string): YamlMap {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value;
  throw new Error(`Expected ${field} to be a mapping`);
}

function asString(value: YamlValue, field: string): string {
  if (typeof value === 'string' && value.length > 0) return value;
  throw new Error(`Expected ${field} to be a non-empty string`);
}

function themeMode(value: YamlValue): ThemeMode {
  if (value === 'light' || value === 'dark' || value === 'both') return value;
  throw new Error('Expected meta.theme_mode to be light, dark, or both');
}

function schemeValue(scheme: YamlMap, reference: string, field: string): string {
  const value = reference.split('.').reduce<YamlValue>((current, segment) => asMap(current, field)[segment], scheme);
  return asString(value, `${field}.${reference}`);
}

function assertSupersetKeys(map: YamlMap, expected: string[], field: string): void {
  const missing = expected.filter((key) => !(key in map));
  if (missing.length > 0) {
    throw new Error(`Expected ${field} keys to include ${expected.join(',')}; missing ${missing.join(',')}`);
  }
}

function parseScheme(root: YamlMap, schemeName: Scheme, strictSurfaces: boolean): SchemeTokens {
  const scheme = asMap(root[schemeName], `semantic.colors.${schemeName}`);
  const surfaces = asMap(scheme.surface, `semantic.colors.${schemeName}.surface`);
  const roleMap = asMap(scheme.surface_foreground, `semantic.colors.${schemeName}.surface_foreground`);
  (strictSurfaces ? assertExactKeys : assertSupersetKeys)(surfaces, surfaceRoles, `semantic.colors.${schemeName}.surface`);
  assertExactKeys(roleMap, surfaceRoles, `semantic.colors.${schemeName}.surface_foreground`);
  const tokens: SchemeTokens = {
    scheme: schemeName,
    surfaces: Object.fromEntries(surfaceRoles.map((surface) => [
      surface,
      parseColor(asString(surfaces[surface], `semantic.colors.${schemeName}.surface.${surface}`))
    ])) as Record<SurfaceRole, Rgba>,
    foregroundBySurface: Object.fromEntries(surfaceRoles.map((surface) => {
      const roles = asMap(roleMap[surface], `semantic.colors.${schemeName}.surface_foreground.${surface}`);
      assertExactKeys(roles, textRoles, `semantic.colors.${schemeName}.surface_foreground.${surface}`);
      return [surface, Object.fromEntries(textRoles.map((role) => {
        const reference = asString(roles[role], `semantic.colors.${schemeName}.surface_foreground.${surface}.${role}`);
        return [role, parseColor(schemeValue(scheme, reference, `semantic.colors.${schemeName}`))];
      }))];
    })) as Record<SurfaceRole, Record<TextRole, Rgba>>
  };
  validateSchemeContrast(tokens);
  return tokens;
}

export function parseContrastTokens(value: YamlValue): ContrastTokenModel {
  return parseTokensWithSurfaceRule(value, true);
}

// #59: legacy token files ship fill-only surface keys (e.g. surface.tint) with no
// surface_foreground row; the shipped file still has to pass the audit. Fill-only
// extras never carry text, so the surface set may be a superset while
// surface_foreground and the text roles stay exact.
export function parseLegacyContrastTokens(value: YamlValue): ContrastTokenModel {
  return parseTokensWithSurfaceRule(value, false);
}

function parseTokensWithSurfaceRule(value: YamlValue, strictSurfaces: boolean): ContrastTokenModel {
  const root = asMap(value, 'tokens.yaml');
  const meta = asMap(root.meta, 'meta');
  const mode = themeMode(meta.theme_mode);
  const colors = asMap(asMap(root.semantic, 'semantic').colors, 'semantic.colors');
  const requiredSchemes: Scheme[] = mode === 'both' ? ['light', 'dark'] : [mode];
  return {
    themeMode: mode,
    schemes: Object.fromEntries(requiredSchemes.map((scheme) => [scheme, parseScheme(colors, scheme, strictSurfaces)]))
  };
}

function channel(value: number): number {
  return Math.min(255, Math.max(0, value));
}

function parseHexColor(value: string): Rgba | null {
  const hex = value.match(/^#([0-9a-f]{3,8})$/i)?.[1];
  if (hex === undefined) return null;
  const expanded = hex.length === 3 || hex.length === 4 ? [...hex].map((digit) => digit + digit).join('') : hex;
  if (expanded.length !== 6 && expanded.length !== 8) return null;
  return {
    red: Number.parseInt(expanded.slice(0, 2), 16),
    green: Number.parseInt(expanded.slice(2, 4), 16),
    blue: Number.parseInt(expanded.slice(4, 6), 16),
    alpha: expanded.length === 8 ? Number.parseInt(expanded.slice(6, 8), 16) / 255 : 1
  };
}

function parseRgbColor(value: string): Rgba | null {
  const rgb = value.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i);
  if (rgb === null) return null;
  const alphaText = rgb[4];
  const alpha = alphaText === undefined
    ? 1
    : Number.parseFloat(alphaText) / (alphaText.endsWith('%') ? 100 : 1);
  return {
    red: channel(Number(rgb[1])),
    green: channel(Number(rgb[2])),
    blue: channel(Number(rgb[3])),
    alpha: Math.min(1, Math.max(0, alpha))
  };
}

export function parseColor(value: string): Rgba {
  const normalized = value.trim();
  const color = parseHexColor(normalized) ?? parseRgbColor(normalized);
  if (color !== null) return color;
  if (normalized === 'transparent') return { red: 0, green: 0, blue: 0, alpha: 0 };
  throw new Error(`Unsupported color: ${value}`);
}

export function compositeColor(foreground: Rgba, background: Rgba): Rgba {
  const alpha = foreground.alpha + background.alpha * (1 - foreground.alpha);
  if (alpha === 0) return { red: 0, green: 0, blue: 0, alpha: 0 };
  return {
    red: (foreground.red * foreground.alpha + background.red * background.alpha * (1 - foreground.alpha)) / alpha,
    green: (foreground.green * foreground.alpha + background.green * background.alpha * (1 - foreground.alpha)) / alpha,
    blue: (foreground.blue * foreground.alpha + background.blue * background.alpha * (1 - foreground.alpha)) / alpha,
    alpha
  };
}

function linearChannel(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: Rgba): number {
  return 0.2126 * linearChannel(color.red) + 0.7152 * linearChannel(color.green) + 0.0722 * linearChannel(color.blue);
}

export function contrastRatio(left: Rgba, right: Rgba): number {
  const light = Math.max(relativeLuminance(left), relativeLuminance(right));
  const dark = Math.min(relativeLuminance(left), relativeLuminance(right));
  return (light + 0.05) / (dark + 0.05);
}

function validateSchemeContrast(tokens: SchemeTokens): void {
  for (const surfaceRole of surfaceRoles) {
    const surface = tokens.surfaces[surfaceRole];
    if (surface.alpha !== 1) {
      throw new Error(`semantic.colors.${tokens.scheme}.surface.${surfaceRole} must be opaque`);
    }
    for (const textRole of textRoles) {
      const foreground = compositeColor(tokens.foregroundBySurface[surfaceRole][textRole], surface);
      const ratio = contrastRatio(foreground, surface);
      if (ratio < 4.5) {
        throw new Error(`semantic.colors.${tokens.scheme}.surface_foreground.${surfaceRole}.${textRole} contrast ${ratio.toFixed(3)} is below 4.5`);
      }
    }
  }
}

// WCAG large text is 18pt / 14pt bold, which is 24px and 18.67px.
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  return fontSizePx >= 24 || (fontWeight >= 700 && fontSizePx >= 18.67);
}

// #59 legacy build path: repair replaces a carrier the contract does not admit
// (bg-surface-<other>, e.g. tint) with one of the closed surface roles. Only
// base, card and elevated may be produced; a token already on a role survives.
export function repairLegacyCarrierClasses(tokens: string[]): string[] {
  return [...new Set(tokens.map((token) => {
    if (!token.startsWith(SEMANTIC_SURFACE_PREFIX) || SEMANTIC_SURFACE_CLASS_PATTERN.test(token)) return token;
    return SEMANTIC_SURFACE_PREFIX + 'base';
  }))];
}

function cssColor(color: Rgba): string {
  return `rgba(${Math.round(color.red)}, ${Math.round(color.green)}, ${Math.round(color.blue)}, ${Number(color.alpha.toFixed(4))})`;
}

function boundedBackgroundLayers(record: TextStyleEvidence): { colors?: Rgba[]; reason?: string } {
  const colors: Rgba[] = [];
  try {
    for (const entry of record.backgrounds) {
      if (entry.image !== 'none') return { reason: `background image or gradient at ${entry.selector}: ${entry.image}` };
      if (entry.opacity !== 1) return { reason: `ancestor opacity ${entry.opacity} at ${entry.selector}` };
      const color = parseColor(entry.color);
      colors.push(color);
      if (color.alpha === 1) break;
    }
    return { colors };
  } catch (error) {
    return { reason: error instanceof Error ? error.message : String(error) };
  }
}

function resolvedBackground(record: TextStyleEvidence): { color?: Rgba; reason?: string } {
  if (record.opacity !== 1) return { reason: `text opacity ${record.opacity} requires compositing beyond the bounded evidence model` };
  const layers = boundedBackgroundLayers(record);
  if (layers.colors === undefined) return { reason: layers.reason };
  return {
    color: layers.colors
      .reverse()
      .reduce((background, layer) => compositeColor(layer, background), parseColor('#ffffff'))
  };
}

export function evaluateTextStyleEvidence(records: TextStyleEvidence[]): ContrastFinding[] {
  return records.flatMap<ContrastFinding>((record) => {
    if (record.unresolvedReason !== undefined) {
      return [{
        selector: record.selector,
        excerpt: record.excerpt,
        foreground: record.foreground,
        unresolvedReason: record.unresolvedReason
      }];
    }
    const background = resolvedBackground(record);
    if (background.color === undefined) {
      return [{
        selector: record.selector,
        excerpt: record.excerpt,
        foreground: record.foreground,
        unresolvedReason: background.reason
      }];
    }
    let foreground: Rgba;
    try {
      foreground = compositeColor(parseColor(record.foreground), background.color);
    } catch (error) {
      return [{
        selector: record.selector,
        excerpt: record.excerpt,
        foreground: record.foreground,
        background: cssColor(background.color),
        unresolvedReason: error instanceof Error ? error.message : String(error)
      }];
    }
    const measuredRatio = contrastRatio(foreground, background.color);
    const requiredRatio = isLargeText(record.fontSizePx, record.fontWeight) ? 3 : 4.5;
    return measuredRatio < requiredRatio ? [{
      selector: record.selector,
      excerpt: record.excerpt,
      foreground: cssColor(foreground),
      background: cssColor(background.color),
      measuredRatio: Number(measuredRatio.toFixed(3)),
      requiredRatio
    }] : [];
  });
}

function classTokens(element: HTMLElement): string[] {
  return (element.attributes.class || '').split(/\s+/).filter(Boolean);
}

function ancestors(element: HTMLElement): HTMLElement[] {
  const result: HTMLElement[] = [];
  let current: HTMLElement | null = element;
  while (current !== null) {
    result.push(current);
    current = current.parentNode instanceof Object && 'tagName' in current.parentNode
      ? current.parentNode as HTMLElement
      : null;
  }
  return result;
}

function directText(element: HTMLElement): string {
  return element.childNodes
    .filter((node) => node.nodeType === 3)
    .map((node) => node.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tailwindUtility(token: string): string {
  let bracketDepth = 0;
  let parenthesisDepth = 0;
  let separatorIndex = -1;
  for (let index = 0; index < token.length; index += 1) {
    const character = token[index];
    bracketDepth += Number(character === '[') - Number(character === ']');
    parenthesisDepth += Number(character === '(') - Number(character === ')');
    if (character === ':' && bracketDepth === 0 && parenthesisDepth === 0) separatorIndex = index;
  }
  return token.slice(separatorIndex + 1);
}

function arbitraryTextSize(utility: string): boolean {
  const arbitraryValue = utility.match(/^text-\[(.+)\]$/)?.[1];
  if (arbitraryValue === undefined) return false;
  const value = arbitraryValue.startsWith('length:') ? arbitraryValue.slice('length:'.length) : arbitraryValue;
  return /^(?:[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[a-z]+|%)|(?:calc|clamp|min|max)\(.+\))$/i.test(value);
}

function explicitNonSemanticTextColor(token: string): boolean {
  const utility = tailwindUtility(token);
  if (!utility.startsWith('text-') || utility.startsWith(SEMANTIC_TEXT_PREFIX)) return false;
  return !/^text-(xs|sm|base|lg|xl|[2-9]xl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)$/.test(utility)
    && !arbitraryTextSize(utility);
}

export function validateStaticSemanticCarrier(html: string): ContrastFinding[] {
  const root = parse(html);
  const ignoredTags = new Set(['HEAD', 'SCRIPT', 'STYLE', 'TITLE', 'NOSCRIPT', 'SVG']);
  const textElements = root.querySelectorAll('*').filter((element) => !ignoredTags.has(element.tagName) && directText(element).length > 0);
  return textElements.flatMap((element) => {
    const ancestry = ancestors(element);
    const surfaceIndex = ancestry.findIndex((candidate) => classTokens(candidate).some((token) => token.startsWith(SEMANTIC_SURFACE_PREFIX)));
    const surfaceElement = surfaceIndex === -1 ? element : ancestry[surfaceIndex];
    const surfaceAncestry = surfaceIndex === -1 ? ancestry : ancestry.slice(0, surfaceIndex + 1);
    const surfaceClasses = classTokens(surfaceElement)
      .filter((token) => token.startsWith(SEMANTIC_SURFACE_PREFIX));
    const roleClasses = classTokens(surfaceAncestry.find((candidate) => classTokens(candidate).some((token) => token.startsWith(SEMANTIC_TEXT_PREFIX))) ?? element)
      .filter((token) => token.startsWith(SEMANTIC_TEXT_PREFIX));
    const nonSemanticColors = surfaceAncestry.flatMap(classTokens).filter(explicitNonSemanticTextColor);
    const findings: ContrastFinding[] = [];
    if (surfaceClasses.length !== 1 || !SEMANTIC_SURFACE_CLASS_PATTERN.test(surfaceClasses[0])) {
      findings.push({
        selector: element.tagName.toLowerCase(),
        excerpt: directText(element).slice(0, 120),
        foreground: roleClasses.join(',') || 'unresolved',
        unresolvedReason: `expected exactly one semantic surface class, found ${surfaceClasses.length}`
      });
    }
    if (roleClasses.length !== 1 || !SEMANTIC_TEXT_CLASS_PATTERN.test(roleClasses[0])) {
      findings.push({
        selector: element.tagName.toLowerCase(),
        excerpt: directText(element).slice(0, 120),
        foreground: roleClasses.join(',') || 'unresolved',
        unresolvedReason: `expected exactly one semantic foreground role class, found ${roleClasses.length}`
      });
    }
    if (nonSemanticColors.length > 0) {
      findings.push({
        selector: element.tagName.toLowerCase(),
        excerpt: directText(element).slice(0, 120),
        foreground: nonSemanticColors.join(','),
        unresolvedReason: 'explicit text color utilities must use the closed text-role vocabulary'
      });
    }
    return findings;
  });
}

export function schemePasses(model: ContrastTokenModel): Scheme[] {
  return model.themeMode === 'both' ? ['light', 'dark'] : [model.themeMode];
}

export const SATELLITE_CONTRAST_MARGIN = 0.5;

export type ColourState = 'rest' | 'hover' | 'focus';
export type ColourToken =
  | `surface.${SurfaceRole}`
  | `text.${'primary' | 'secondary' | 'muted' | 'inverse'}`
  | 'border.default'
  | `brand.${'accent' | 'accentHover' | 'onAccent'}`;

export interface ColourPair {
  state: ColourState;
  use: string;
  foreground: ColourToken;
  background: ColourToken;
  min: 3 | 4.5;
}

const textPairRows = (surfaces: SurfaceRole[]): ColourPair[] =>
  surfaces.flatMap((surface) => ([
    { state: 'rest', use: 'body', foreground: 'text.primary', background: `surface.${surface}`, min: 4.5 },
    { state: 'rest', use: 'heading', foreground: 'text.primary', background: `surface.${surface}`, min: 4.5 },
    { state: 'rest', use: 'muted', foreground: 'text.muted', background: `surface.${surface}`, min: 4.5 },
    { state: 'rest', use: 'link', foreground: 'brand.accent', background: `surface.${surface}`, min: 4.5 },
    { state: 'rest', use: 'inverse', foreground: 'text.inverse', background: `surface.${surface}`, min: 4.5 }
  ])) as ColourPair[];

export const SATELLITE_COLOUR_PAIRS: readonly ColourPair[] = [
  ...textPairRows(surfaceRoles),
  ...surfaceRoles.map((surface): ColourPair => ({ state: 'rest', use: 'accent-indicator', foreground: 'brand.accent', background: `surface.${surface}`, min: 3 })),
  { state: 'rest', use: 'button', foreground: 'brand.onAccent', background: 'brand.accent', min: 4.5 },
  ...surfaceRoles.map((surface): ColourPair => ({ state: 'rest', use: 'button-fill', foreground: 'brand.accentHover', background: `surface.${surface}`, min: 3 })),
  ...surfaceRoles.map((surface): ColourPair => ({ state: 'rest', use: 'divider', foreground: 'border.default', background: `surface.${surface}`, min: 3 })),
  ...surfaceRoles.map((surface): ColourPair => ({ state: 'hover', use: 'link', foreground: 'brand.accentHover', background: `surface.${surface}`, min: 4.5 })),
  { state: 'hover', use: 'button', foreground: 'brand.onAccent', background: 'brand.accentHover', min: 4.5 },
  ...surfaceRoles.map((surface): ColourPair => ({ state: 'focus', use: 'focus-ring', foreground: 'brand.accent', background: `surface.${surface}`, min: 3 }))
];

export interface PairFinding {
  scheme: Scheme;
  pair: ColourPair;
  ratio: number;
  required: number;
}

function pairColor(scheme: YamlMap, reference: ColourToken, field: string): Rgba {
  const colorPath = `${field}.${reference}`;
  const raw = reference.split('.').reduce<YamlValue>(
    (current, segment) => asMap(current, colorPath)[segment],
    scheme
  );
  const text = asString(raw, colorPath);
  try {
    return parseColor(text);
  } catch (error) {
    throw new Error(`Expected ${colorPath} to be a parseable color: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function pairForegroundReference(scheme: YamlMap, pair: ColourPair, field: string): ColourToken {
  if (!(pair.state === 'rest' && textRoles.includes(pair.use as TextRole))) return pair.foreground;
  const roleMap = asMap(scheme.surface_foreground, `${field}.surface_foreground`);
  assertExactKeys(roleMap, surfaceRoles, `${field}.surface_foreground`);
  const surfaceRole = pair.background.split('.')[1] as SurfaceRole;
  const roles = asMap(roleMap[surfaceRole], `${field}.surface_foreground.${surfaceRole}`);
  assertExactKeys(roles, textRoles, `${field}.surface_foreground.${surfaceRole}`);
  return asString(roles[pair.use], `${field}.surface_foreground.${surfaceRole}.${pair.use}`) as ColourToken;
}

function checkSchemePairs(scheme: YamlMap, name: Scheme, field: string): PairFinding[] {
  const surfaces = asMap(scheme.surface, `${field}.surface`);
  assertExactKeys(surfaces, surfaceRoles, `${field}.surface`);
  const roleMap = asMap(scheme.surface_foreground, `${field}.surface_foreground`);
  assertExactKeys(roleMap, surfaceRoles, `${field}.surface_foreground`);
  for (const surface of surfaceRoles) {
    assertExactKeys(asMap(roleMap[surface], `${field}.surface_foreground.${surface}`), textRoles, `${field}.surface_foreground.${surface}`);
  }
  return SATELLITE_COLOUR_PAIRS.flatMap((pair) => {
    const foreground = pairColor(scheme, pairForegroundReference(scheme, pair, field), field);
    const background = pairColor(scheme, pair.background, field);
    const measured = compositeColor(foreground, background);
    const ratio = contrastRatio(measured, background);
    const required = pair.min + SATELLITE_CONTRAST_MARGIN;
    return background.alpha !== 1 || ratio < required
      ? [{ scheme: name, pair, ratio, required }]
      : [];
  });
}

export function checkSatellitePairs(value: YamlValue): PairFinding[] {
  const root = asMap(value, 'tokens.yaml');
  const meta = asMap(root.meta, 'meta');
  const mode = themeMode(meta.theme_mode);
  const colors = asMap(asMap(root.semantic, 'semantic').colors, 'semantic.colors');
  const requiredSchemes: Scheme[] = mode === 'both' ? ['light', 'dark'] : [mode];
  return requiredSchemes.flatMap((name) =>
    checkSchemePairs(asMap(colors[name], `semantic.colors.${name}`), name, `semantic.colors.${name}`));
}
