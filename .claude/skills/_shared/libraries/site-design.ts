// site-design-contract: the single rule definition for the whole-site design
// package (plan D1, D2, D9-D15). The manifest boundary parse, the save-time
// validator, the palette -> tokens.yaml conversion and the declared-file hash
// all live here so the save check and the build can never drift on what a
// valid package is. tokens-css.ts imports the token key sets from this module.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, join, posix } from 'node:path';
import { dump as dumpYaml } from 'js-yaml';
import { NodeType, parse as parseHtml, type HTMLElement } from 'node-html-parser';
import postcss, { CssSyntaxError, type Declaration, type Root, type Rule } from 'postcss';
import valueParser from 'postcss-value-parser';
import { checkSatellitePairs, type YamlValue } from '../../test-audit-satellite-network/scripts/contrast-core';
import type { ContactFieldProfile } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

export const SITE_PACKAGE_DIR = join('05-design-system', 'site-design');
export const MANIFEST_VERSION = 2;
// The one name every details.site-nav-group carries so groups open
// exclusively by native details behaviour (scriptless-menu D3).
export const NAV_GROUP_NAME = 'site-nav';
export const THEME_MODES = ['light', 'dark', 'both'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
export type PageKind = string;

export class SitePackageViolation extends Error {
  constructor(
    public readonly rule: string,
    public readonly detail: string
  ) {
    super(rule + ': ' + detail);
    this.name = 'SitePackageViolation';
  }
}

const violation = (rule: string, detail: string): SitePackageViolation =>
  new SitePackageViolation(rule, detail);

// ---------- Token key sets (single definition shared with tokens-css.ts) ----------

export const TOKEN_SURFACE_KEYS = ['base', 'card', 'elevated'] as const;
export const TOKEN_TEXT_KEYS = ['primary', 'secondary', 'muted', 'inverse'] as const;
export const TOKEN_BORDER_KEYS = ['default', 'subtle'] as const;
export const TOKEN_BRAND_KEYS = ['accent', 'accentHover', 'onAccent'] as const;
export const TOKEN_FOREGROUND_ROLES = ['body', 'heading', 'muted', 'link', 'inverse'] as const;

export const PALETTE_KEY_SETS: Readonly<Record<string, readonly string[]>> = {
  surface: TOKEN_SURFACE_KEYS,
  text: TOKEN_TEXT_KEYS,
  border: TOKEN_BORDER_KEYS,
  brand: TOKEN_BRAND_KEYS,
  surface_foreground: TOKEN_FOREGROUND_ROLES
};

// ---------- Binding grammar (plan D9) ----------
// {{name}} is text, {{{name}}} is renderer-owned HTML. Templates keyed by an
// unknown kind fall back to the generic set.

export interface BindingSet {
  html: readonly string[];
  text: readonly string[];
}

const GENERIC_BINDINGS: BindingSet = { html: ['body', 'logo'], text: ['page.title', 'site.name'] };
const LIST_BINDINGS: BindingSet = { html: ['body', 'items', 'logo'], text: ['page.title', 'site.name'] };
// home carries the generic set plus the renderer-owned display.lines
// collection the home-display sidecar feeds; kept a distinct object so the
// rule text names the home-only set.
const HOME_BINDINGS: BindingSet = { html: ['body', 'logo', 'display.lines'], text: ['page.title', 'site.name'] };

export const PAGE_KIND_BINDINGS: Readonly<Record<string, BindingSet>> = {
  chrome: { html: ['body', 'logo', 'nav', 'nav_links', 'client_link'], text: ['site.name', 'page.title'] },
  home: HOME_BINDINGS,
  service: GENERIC_BINDINGS,
  service_city: GENERIC_BINDINGS,
  blog_post: GENERIC_BINDINGS,
  about: GENERIC_BINDINGS,
  comparison: LIST_BINDINGS,
  provider_review: LIST_BINDINGS,
  topn_list: LIST_BINDINGS,
  topic_hub: LIST_BINDINGS,
  topic_cluster: LIST_BINDINGS,
  geo_cluster: LIST_BINDINGS,
  contact: GENERIC_BINDINGS,
  thank_you: GENERIC_BINDINGS
};

// ---------- Validator fact constants ----------
// The enumerable conditions the validator enforces. The published rule
// statement below is rendered from these constants, so a change to a rule's
// enforced values changes the text and breaks the instruction agreement.

export const EXTERNAL_ATTRIBUTES = ['href', 'src', 'xlink:href', 'data', 'cite', 'poster', 'formaction', 'action'] as const;
export const SRCSET_ATTRIBUTES = ['srcset', 'imagesrcset'] as const;
export const FONT_FACE_NAME = /^(.+)-([a-z0-9]+)-(\d{3})-(normal|italic)\.woff2$/;

// The inline wrappers a {{{client_link}}} slot may sit inside; every other
// element around it is the block it must own (footer-link-block Q1/1a).
export const CLIENT_LINK_INLINE_TAGS = ['a', 'span', 'small', 'strong', 'em', 'b', 'i'] as const;

const isClientLinkInline = (element: HTMLElement): boolean =>
  (CLIENT_LINK_INLINE_TAGS as readonly string[]).includes((element.tagName ?? '').toLowerCase());

// Header pinning (directions-variety-axes D4/D5): the site spec's `pinning`
// value binds the chrome header's CSS position. The chrome header is the
// first <header> element in chrome.html, else the first element carrying
// site-header, else site-topbar — the same hooks SITE_PACKAGE_HEADER names.
// check-site-design.ts enforces this from the spec at
// <artifact_root>/00-network/homepage-design-specs/<site_id>.yaml.
export const PINNING_VALUES = ['sticky', 'static'] as const;
export type HeaderPinning = (typeof PINNING_VALUES)[number];
export const PINNING_POSITIONS = ['sticky', 'fixed'] as const;
export const HEADER_SELECTOR_PRIORITY = ['header', '.site-header', '.site-topbar'] as const;

// --- site-package-rules begin ---
// The published rule statement the design instructions carry verbatim
// (BINDING_RULE precedent): a sibling unit embeds this text in its
// subroutines, so any drift between the two fails the agreement check. The
// text is rendered from the validator fact constants above and
// PAGE_KIND_BINDINGS so an enumerable-condition change under an existing
// rule id cannot leave the instructions behind (review-B F2).

export interface SitePackageRuleFacts {
  manifestVersion: number;
  themeModes: readonly string[];
  paletteGroups: readonly string[];
  externalAttributes: readonly string[];
  srcsetAttributes: readonly string[];
  bindings: Readonly<Record<string, BindingSet>>;
  genericBindings: BindingSet;
  clientLinkInlineTags: readonly string[];
}

const ruleFacts = (overrides?: Partial<SitePackageRuleFacts>): SitePackageRuleFacts => ({
  manifestVersion: MANIFEST_VERSION,
  themeModes: THEME_MODES,
  paletteGroups: Object.keys(PALETTE_KEY_SETS),
  externalAttributes: EXTERNAL_ATTRIBUTES,
  srcsetAttributes: SRCSET_ATTRIBUTES,
  bindings: PAGE_KIND_BINDINGS,
  genericBindings: GENERIC_BINDINGS,
  clientLinkInlineTags: CLIENT_LINK_INLINE_TAGS,
  ...overrides
});

const bindingSetLabel = (set: BindingSet): string =>
  set.text.map((name: string): string => '{{' + name + '}}').join(', ') +
  ' text, ' + set.html.map((name: string): string => '{{{' + name + '}}}').join(', ') + ' HTML';

const bindingSetsText = (facts: SitePackageRuleFacts): string => {
  const groups = new Map<BindingSet, string[]>();
  for (const [kind, set] of Object.entries(facts.bindings)) {
    groups.set(set, [...(groups.get(set) ?? []), kind]);
  }
  const parts: string[] = [];
  for (const [set, kinds] of groups) {
    const listed = kinds.filter((kind) => kind !== 'chrome');
    if (listed.length === 0) continue;
    const label = listed.join(', ') + (set === facts.genericBindings ? ' (the generic fallback for any unlisted kind)' : '');
    parts.push(`${label}: ${bindingSetLabel(set)}`);
  }
  parts.push(`chrome.html: ${bindingSetLabel(facts.bindings.chrome)}`);
  return parts.join('; ');
};

export function sitePackageRules(overrides?: Partial<SitePackageRuleFacts>): string {
  const facts = ruleFacts(overrides);
  return [
    'The site design package lives at SITE_PACKAGE_DIR (05-design-system/site-design): manifest.json plus every file the manifest declares — one template per sitemap page kind, chrome.html, site.css, logo.svg, mark.svg and fonts/.',
    'The save check is `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>`; it exits 1 printing "rule: detail" lines until every violation is fixed.',
    `SITE_PACKAGE_MANIFEST: manifest.json parses, manifest_version is ${facts.manifestVersion}, cycle/revision/repairs_used are numbers, theme_mode is ${facts.themeModes.join('|')}, direction and the declared-file paths are non-empty strings, palette and templates are objects, fonts is an array, acceptance is present, repair_cycle_id is an optional string-or-null field.`,
    'SITE_PACKAGE_FILE_MISSING: every declared file exists under the package dir.',
    `SITE_PACKAGE_THEME_MODE: palette carries exactly the scheme set theme_mode declares (${facts.themeModes.filter((mode) => mode !== 'both').join('|')}, or both when theme_mode is both).`,
    `SITE_PACKAGE_PALETTE_KEY: palette groups stay inside ${facts.paletteGroups.join('|')} and keys stay inside the renderer token key sets.`,
    'SITE_PACKAGE_PALETTE_VALUE: every token key carries a #rrggbb hex value; surface_foreground.<surface>.<role> is a <group>.<key> token reference inside the token key sets.',
    `SITE_PACKAGE_BINDING: templates and chrome carry only bindings inside their kind\'s set — {{name}} text positions, {{{name}}} renderer-owned HTML; unknown ids and stray braces are violations. The sets: ${bindingSetsText(facts)}.`,
    'SITE_PACKAGE_TEMPLATE: every sitemap page kind declares a template.',
    'SITE_PACKAGE_SCRIPT: no template, chrome or SVG carries <script>.',
    'SITE_PACKAGE_HANDLER: no element carries an on* attribute.',
    `SITE_PACKAGE_EXTERNAL: ${facts.externalAttributes.join('/')} and ${facts.srcsetAttributes.join('/')} never carry external or javascript: references; CSS url() and @import never reference external URLs.`,
    'SITE_PACKAGE_CONTACT_FORM: the contact template carries exactly one form matching the site\'s drawn contact field profile — every field the profile names present with its required state and no other named field — and no action attribute.',
    'SITE_PACKAGE_VIEWBOX: logo.svg and mark.svg declare a viewBox.',
    'SITE_PACKAGE_MARK_TEXT: mark.svg carries no <text> element.',
    'SITE_PACKAGE_FONT_NAME: every font file is named <family>-<subset>-<weight>-<style>.woff2 and its declared weight/style agree with the decoded name.',
    'SITE_PACKAGE_FONT_SHA: every font file\'s sha256 matches the manifest.',
    'SITE_PACKAGE_CONTRAST: every declared semantic contrast pair of each scheme meets its ratio.',
    'SITE_PACKAGE_MAIN: every template carries a <main> element for the skip-link target.',
    `SITE_PACKAGE_HEADER: chrome's {{{nav}}} menu sits under a <header> element or an element carrying site-header or site-topbar, so the header measure can identify the chrome. The renderer also emits details.site-nav-group disclosures carrying name="${NAV_GROUP_NAME}", a value reserved for the renderer, with a summary per group in {{{nav_links}}} — renderer-owned hooks a package may style.`,
    'SITE_PACKAGE_HEADER_FIT: the save check measures the prepared preview\'s home header at the rendered review\'s widths (360, 390, 1024, 1440) and refuses a clipped or overflowing phone header, a wrapped or overflowing desktop header, or a word-splitting header text — the brand included — at any of the four widths: at 1024 and 1440 (800 high) the desktop menu must be fully on the first screen, shown as links or as the closed menu button, so a menu item or the closed button past any screen edge (top and bottom count with 1px of slack, sideways exact) refuses as overflow; the brand inherits overflow-wrap: anywhere through its text role and the package\'s own header CSS resets it, a soft hyphen, <wbr> or hyphens: auto split counts, a between-word wrap is not a split, and a logo-only brand has no text to split. A sticky header also sets scroll-padding-top covering its drawn height at every width where it is sticky: the save check measures the anchor arrival on the longest preview page carrying a heading at 390 and 1440 and refuses a heading the pinned header covers, naming the width; enough scroll-padding-top, or a header that does not stick, is accepted, and when no page has a heading to jump to the cover is not measured and nothing is refused for it. SATELLITE_REVIEW_CAPTURE_STUB=1 skips the measures for suite runs that have no browser.',
    'SITE_PACKAGE_STATE_CONTRAST: the save check hovers (real pointer) and keyboard-focuses (real Tab) every link, button and summary of the prepared home preview at 360, 390, 1024 and 1440, in every scheme the package emits, with menus closed and each menu and nav group open, after transitions finish, and refuses text below WCAG AA (4.5:1, 3:1 for large text) naming width, scheme, state, selector and ratio; backgrounds with an image or gradient, opacity below 1 and targets that do not hit-test are listed unmeasured and never refuse; renderers older than 1.19.0 carry a link hover color rule; SATELLITE_REVIEW_CAPTURE_STUB=1 skips it.',
    'SITE_PACKAGE_PINNING: the site spec\'s pinning value (sticky|static) binds the chrome header\'s position — a sticky spec needs a CSS rule giving the chrome\'s first <header> element or element carrying site-header or site-topbar position sticky or fixed, a static spec forbids such a rule, and a site root whose spec declares no pinning is not checked for it.',
    'SITE_PACKAGE_SPEC_AGREEMENT: when the site\'s spec exists, its revision equals the manifest\'s revision and it carries the key, the manifest\'s cycle, repairs_used and repair_cycle_id equal the spec\'s — each key stands down on its own when absent.',
    'SITE_PACKAGE_H1: chrome and templates carry no literal <h1>; each template emits exactly one h1 source through {{page.title}}.',
    'SITE_PACKAGE_CARRIER: rendered pages place every text element under exactly one bg-surface-<role> class and one text-role-<role> class (the semantic-carrier contract the audited contrast check enforces).',
    'SITE_PACKAGE_RENDER: the real page emitter accepts the package — chrome parses, every binding expands, logo.svg viewBox carries unitless width and height.',
    'SITE_PACKAGE_CLIENT_LINK: rendered pages carry the link plan\'s client link — a footer-placement site\'s chrome carries {{{client_link}}} in its footer, and every sitemap route\'s client-anchor count, position, text and target match the audit\'s link payload rule. Every {{{client_link}}} slot in chrome.html sits alone in its own block: its nearest non-inline ancestor holds no text other than the slot and no non-inline child elements (inline wrappers ' + facts.clientLinkInlineTags.join(', ') + ' allowed).',
    'SITE_PACKAGE_REACHABILITY: reachability is judged on rendered links by this save check and the audit, so every indexable page needs a link chain from home through chrome or content — nav_routes remains only the menu selection.',
    'SITE_PACKAGE_TEXT_REPEAT: the network save pass (`bun .claude/skills/_shared/scripts/check-site-design.ts --network <network_root>`, run once per design round after its site packages are saved) refuses each site whose package literal text repeats another site\'s text from any source — a literal heading at any length and other literal text of four words or more, plan-made page titles such as "Contact" included — naming the text and the other sites. Bindings are never compared, and refused sites take a design-review-request repair like the gate\'s other violations.',
    'SITE_PACKAGE_CSS_CONTENT: content values must be glyph-only strings, counters, quote keywords, non-external url() or none|normal — letters, digits, attr(), var() and other functions refuse.',
    'SITE_PACKAGE_PHOTO_PIXELS: photos render as supplied; the package frames them (crop, shape, size, position) and never changes their pixels — filter passes only none or a list of drop-shadow(), backdrop-filter only none or blur(), mix-blend-mode and background-blend-mode only normal, and var(), initial, unset and revert refuse in any of them.'
  ].join('\n');
}

export const SITE_PACKAGE_RULES = sitePackageRules();
// --- site-package-rules end ---

/** A site carries the whole-site design package when its manifest exists (plan D1). */
export function hasSitePackage(siteRoot: string): boolean {
  return existsSync(join(siteRoot, SITE_PACKAGE_DIR, 'manifest.json'));
}

// ---------- Manifest types ----------

export interface FontFace {
  path: string;
  sha256: string;
  first_screen: boolean;
  weight: number;
  style: 'normal' | 'italic';
}

export interface SitePackageFont {
  family: string;
  role: string;
  licence: string;
  licence_path: string;
  files: FontFace[];
}

export type PaletteRow = Record<string, unknown>;

export interface SitePackage {
  manifest_version: typeof MANIFEST_VERSION;
  cycle: number;
  revision: number;
  repairs_used: number;
  repair_cycle_id: string | null;
  theme_mode: ThemeMode;
  direction: string;
  palette: Record<string, PaletteRow>;
  fonts: SitePackageFont[];
  templates: Record<PageKind, string>;
  chrome: string;
  stylesheet: string;
  logo: string;
  mark: string;
  acceptance: unknown;
}

// ---------- Manifest parse ----------

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const requireString = (value: Record<string, unknown>, key: string, label = key): string => {
  const entry = value[key];
  if (typeof entry !== 'string' || entry === '') {
    throw violation('SITE_PACKAGE_MANIFEST', label + ': ' + (entry === undefined ? 'missing' : 'expected non-empty string, got ' + typeof entry));
  }
  return entry;
};

const requireNumber = (value: Record<string, unknown>, key: string, label = key): number => {
  const entry = value[key];
  if (typeof entry !== 'number') {
    throw violation('SITE_PACKAGE_MANIFEST', label + ': ' + (entry === undefined ? 'missing' : 'expected number, got ' + typeof entry));
  }
  return entry;
};

const requireRecord = (value: unknown, field: string): Record<string, unknown> => {
  if (!isRecord(value)) {
    throw violation('SITE_PACKAGE_MANIFEST', field + ': ' + (value === undefined ? 'missing' : 'expected object'));
  }
  return value;
};

const decodeFontFace = (path: string): { weight: number; style: 'normal' | 'italic' } => {
  const match = basename(path).match(FONT_FACE_NAME);
  if (match === null) {
    throw violation('SITE_PACKAGE_FONT_NAME', basename(path) + ': expected <family>-<subset>-<weight>-<style>.woff2');
  }
  return { weight: Number.parseInt(match[3], 10), style: match[4] as 'normal' | 'italic' };
};

const parseFontFace = (value: unknown, field: string): FontFace => {
  const record = requireRecord(value, field);
  const path = requireString(record, 'path', field + '.path');
  const decoded = decodeFontFace(path);
  const declaredWeight = record.weight;
  if (declaredWeight !== undefined && declaredWeight !== decoded.weight) {
    throw violation('SITE_PACKAGE_FONT_NAME', basename(path) + ': declared weight ' + String(declaredWeight) + ' disagrees with decoded ' + String(decoded.weight));
  }
  const declaredStyle = record.style;
  if (declaredStyle !== undefined && declaredStyle !== decoded.style) {
    throw violation('SITE_PACKAGE_FONT_NAME', basename(path) + ': declared style ' + String(declaredStyle) + ' disagrees with decoded ' + decoded.style);
  }
  const firstScreen = record.first_screen;
  if (typeof firstScreen !== 'boolean') {
    throw violation('SITE_PACKAGE_MANIFEST', field + '.first_screen: ' + (firstScreen === undefined ? 'missing' : 'expected boolean'));
  }
  return { path, sha256: requireString(record, 'sha256', field + '.sha256'), first_screen: firstScreen, weight: decoded.weight, style: decoded.style };
};

const parseFont = (value: unknown, field: string, fontFiles: { basename: string }[]): SitePackageFont => {
  const record = requireRecord(value, field);
  if (!Array.isArray(record.files)) {
    throw violation('SITE_PACKAGE_MANIFEST', field + '.files: ' + (record.files === undefined ? 'missing' : 'expected array'));
  }
  const licencePath = requireString(record, 'licence_path', field + '.licence_path');
  // The licence lands at <out>/<licence_path> beside the fonts/ font copies,
  // so it must be a normalized fonts/-relative path and may not equal any
  // declared font file's output path fonts/<basename> (a collision would
  // overwrite the copied font).
  if (
    licencePath.includes('\\') ||
    posix.normalize(licencePath) !== licencePath ||
    !licencePath.startsWith('fonts/')
  ) {
    throw violation('SITE_PACKAGE_MANIFEST', field + '.licence_path: expected a normalized fonts/-relative path, got ' + JSON.stringify(licencePath));
  }
  if (fontFiles.some((file) => 'fonts/' + file.basename === licencePath)) {
    throw violation('SITE_PACKAGE_MANIFEST', field + '.licence_path: ' + licencePath + ' collides with a declared font file output path');
  }
  return {
    family: requireString(record, 'family', field + '.family'),
    role: requireString(record, 'role', field + '.role'),
    licence: requireString(record, 'licence', field + '.licence'),
    licence_path: licencePath,
    files: record.files.map((file, index) => parseFontFace(file, field + '.files[' + index + ']'))
  };
};

/** Structural parse only: shape, field types and font-face name decode. */
export function parseSitePackage(jsonText: string): SitePackage {
  let value: unknown;
  try {
    value = JSON.parse(jsonText);
  } catch (error) {
    throw violation('SITE_PACKAGE_MANIFEST', 'file: ' + (error instanceof Error ? error.message : String(error)));
  }
  const root = requireRecord(value, 'root');
  if (root.manifest_version !== MANIFEST_VERSION) {
    throw violation('SITE_PACKAGE_MANIFEST', 'manifest_version: expected ' + String(MANIFEST_VERSION) + ', got ' + JSON.stringify(root.manifest_version));
  }
  const themeMode = root.theme_mode;
  if (!THEME_MODES.includes(themeMode as ThemeMode)) {
    throw violation('SITE_PACKAGE_MANIFEST', 'theme_mode: expected ' + THEME_MODES.join(', ') + ', got ' + JSON.stringify(themeMode));
  }
  if (!Array.isArray(root.fonts)) {
    throw violation('SITE_PACKAGE_MANIFEST', 'fonts: ' + (root.fonts === undefined ? 'missing' : 'expected array'));
  }
  if (!('acceptance' in root)) {
    throw violation('SITE_PACKAGE_MANIFEST', 'acceptance: missing');
  }
  // repair-allowance-per-walk: the walk repair stamps the manifest with the
  // cycle it spent its repair in; absent or null reads null, anything but a
  // string violates.
  const repairCycleId = root.repair_cycle_id;
  if (repairCycleId !== undefined && repairCycleId !== null && typeof repairCycleId !== 'string') {
    throw violation('SITE_PACKAGE_MANIFEST', 'repair_cycle_id: expected string or null, got ' + typeof repairCycleId);
  }
  const fontFileBasenames = (root.fonts as unknown[]).flatMap((font) =>
    isRecord(font) && Array.isArray(font.files)
      ? font.files.map((file) => ({ basename: basename(isRecord(file) && typeof file.path === 'string' ? file.path : '') }))
      : []
  );
  const templates = requireRecord(root.templates, 'templates');
  const parsedTemplates: Record<string, string> = {};
  for (const [kind, path] of Object.entries(templates)) {
    if (typeof path !== 'string' || path === '') {
      throw violation('SITE_PACKAGE_MANIFEST', 'templates.' + kind + ': expected non-empty string path');
    }
    parsedTemplates[kind] = path;
  }
  return {
    manifest_version: MANIFEST_VERSION,
    cycle: requireNumber(root, 'cycle'),
    revision: requireNumber(root, 'revision'),
    repairs_used: requireNumber(root, 'repairs_used'),
    theme_mode: themeMode as ThemeMode,
    direction: requireString(root, 'direction'),
    palette: requireRecord(root.palette, 'palette') as Record<string, PaletteRow>,
    fonts: root.fonts.map((font, index) => parseFont(font, 'fonts[' + index + ']', fontFileBasenames)),
    templates: parsedTemplates,
    chrome: requireString(root, 'chrome'),
    stylesheet: requireString(root, 'stylesheet'),
    logo: requireString(root, 'logo'),
    mark: requireString(root, 'mark'),
    acceptance: root.acceptance,
    repair_cycle_id: typeof repairCycleId === 'string' ? repairCycleId : null
  };
}

// ---------- Declared files ----------

export const declaredFiles = (pkg: SitePackage): string[] => {
  const paths = [
    ...Object.values(pkg.templates),
    pkg.chrome,
    pkg.stylesheet,
    pkg.logo,
    pkg.mark,
    ...pkg.fonts.flatMap((font) => [font.licence_path, ...font.files.map((file) => file.path)])
  ];
  return [...new Set(paths)].sort();
};

// ---------- Palette checks ----------

const HEX = /^#[0-9a-fA-F]{6}$/;

const checkPaletteRow = (scheme: string, row: PaletteRow, push: (rule: string, detail: string) => void): boolean => {
  let bad = false;
  const fail = (rule: string, detail: string): void => {
    bad = true;
    push(rule, detail);
  };
  for (const group of Object.keys(row)) {
    if (!(group in PALETTE_KEY_SETS)) {
      fail('SITE_PACKAGE_PALETTE_KEY', scheme + '.' + group + ': unknown palette group');
    }
  }
  for (const [group, keys] of Object.entries(PALETTE_KEY_SETS)) {
    if (group === 'surface_foreground') continue;
    const entries = row[group];
    if (!isRecord(entries)) {
      fail('SITE_PACKAGE_PALETTE_VALUE', scheme + '.' + group + ': ' + (entries === undefined ? 'missing' : 'expected object'));
      continue;
    }
    for (const key of Object.keys(entries)) {
      if (!keys.includes(key)) {
        fail('SITE_PACKAGE_PALETTE_KEY', scheme + '.' + group + '.' + key + ': key outside renderer set');
      }
    }
    for (const key of keys) {
      const entry = entries[key];
      if (entry === undefined) {
        fail('SITE_PACKAGE_PALETTE_VALUE', scheme + '.' + group + '.' + key + ': missing');
      } else if (typeof entry !== 'string' || !HEX.test(entry)) {
        fail('SITE_PACKAGE_PALETTE_VALUE', scheme + '.' + group + '.' + key + ': expected #rrggbb, got ' + JSON.stringify(entry));
      }
    }
  }
  const foreground = row.surface_foreground;
  if (!isRecord(foreground)) {
    fail('SITE_PACKAGE_PALETTE_VALUE', scheme + '.surface_foreground: ' + (foreground === undefined ? 'missing' : 'expected object'));
    return bad;
  }
  for (const key of Object.keys(foreground)) {
    if (!TOKEN_SURFACE_KEYS.includes(key as (typeof TOKEN_SURFACE_KEYS)[number])) {
      fail('SITE_PACKAGE_PALETTE_KEY', scheme + '.surface_foreground.' + key + ': key outside renderer set');
    }
  }
  for (const surface of TOKEN_SURFACE_KEYS) {
    const roles = foreground[surface];
    if (!isRecord(roles)) {
      fail('SITE_PACKAGE_PALETTE_VALUE', scheme + '.surface_foreground.' + surface + ': ' + (roles === undefined ? 'missing' : 'expected object'));
      continue;
    }
    for (const role of Object.keys(roles)) {
      if (!TOKEN_FOREGROUND_ROLES.includes(role as (typeof TOKEN_FOREGROUND_ROLES)[number])) {
        fail('SITE_PACKAGE_PALETTE_KEY', scheme + '.surface_foreground.' + surface + '.' + role + ': role outside renderer set');
      }
    }
    for (const role of TOKEN_FOREGROUND_ROLES) {
      const ref = roles[role];
      const field = scheme + '.surface_foreground.' + surface + '.' + role;
      if (ref === undefined) {
        fail('SITE_PACKAGE_PALETTE_VALUE', field + ': missing');
        continue;
      }
      if (typeof ref !== 'string') {
        fail('SITE_PACKAGE_PALETTE_VALUE', field + ': expected a group.key token reference, got ' + JSON.stringify(ref));
        continue;
      }
      const dot = ref.indexOf('.');
      const refGroup = dot < 0 ? ref : ref.slice(0, dot);
      const refKey = dot < 0 ? '' : ref.slice(dot + 1);
      const refKeys = PALETTE_KEY_SETS[refGroup];
      if (refKeys === undefined || refGroup === 'surface_foreground' || !refKeys.includes(refKey)) {
        fail('SITE_PACKAGE_PALETTE_VALUE', field + ': ' + ref + ' is outside the token key set');
      }
    }
  }
  return bad;
};

// ---------- Binding check ----------

const BINDING_PATTERN = /\{\{\{([^{}]*)\}\}\}|\{\{([^{}]*)\}\}|\{\{+|\}\}+/g;

const checkBindings = (rel: string, content: string, set: BindingSet, push: (rule: string, detail: string) => void): void => {
  for (const match of content.matchAll(BINDING_PATTERN)) {
    const [text, triple, double] = match;
    if (triple !== undefined) {
      if (!set.html.includes(triple.trim())) push('SITE_PACKAGE_BINDING', rel + ': ' + text);
    } else if (double !== undefined) {
      if (!set.text.includes(double.trim())) push('SITE_PACKAGE_BINDING', rel + ': ' + text);
    } else {
      push('SITE_PACKAGE_BINDING', rel + ': stray braces ' + text);
    }
  }
};

// ---------- Safety scan ----------

const isExternalReference = (value: string): boolean => {
  const trimmed: string = value.replace(/[\t\n\r]/g, '').trim();
  return trimmed.startsWith('//') || /^(?:https?:|javascript:)/i.test(trimmed);
};

const checkSafety = (rel: string, content: string, push: (rule: string, detail: string) => void): void => {
  if (/<script(?=[\s/>]|$)/i.test(content)) {
    push('SITE_PACKAGE_SCRIPT', rel);
  }
  const root = parseHtml(content);
  for (const element of root.querySelectorAll('*')) {
    for (const [name, value] of Object.entries(element.attributes)) {
      if (/^on/i.test(name)) {
        push('SITE_PACKAGE_HANDLER', rel + ': ' + name);
      } else if (name.toLowerCase() === 'srcdoc') {
        checkSafety(rel, value, push);
      } else if ((SRCSET_ATTRIBUTES as readonly string[]).includes(name.toLowerCase()) && value.split(',').some(isExternalReference)) {
        push('SITE_PACKAGE_EXTERNAL', rel + ': ' + value.trim());
      } else if ((EXTERNAL_ATTRIBUTES as readonly string[]).includes(name.toLowerCase()) && isExternalReference(value)) {
        push('SITE_PACKAGE_EXTERNAL', rel + ': ' + value.trim());
      }
    }
  }
  for (const match of content.matchAll(/url\(\s*['"]?([^'")\s]*)['"]?\s*\)|@import\b/gi)) {
    if (match[1] !== undefined && match[1].startsWith('#')) continue;
    push('SITE_PACKAGE_EXTERNAL', rel + ': ' + (match[1] !== undefined && match[1] !== '' ? match[1] : match[0]));
  }
};

// ---------- Contact form ----------

const checkContactForm = (rel: string, content: string, push: (rule: string, detail: string) => void, profile?: ContactFieldProfile): void => {
  const root = parseHtml(content);
  const forms = root.querySelectorAll('form');
  if (forms.length !== 1) {
    push('SITE_PACKAGE_CONTACT_FORM', rel + ': expected exactly one form, found ' + String(forms.length));
    return;
  }
  if (forms[0].hasAttribute('action')) {
    push('SITE_PACKAGE_CONTACT_FORM', rel + ': form must have no action attribute');
  }
  if (profile === undefined) {
    push('SITE_PACKAGE_CONTACT_FORM', rel + ': contact page declares no resolvable contact field profile');
    return;
  }
  const named = forms[0].querySelectorAll('[name]').map((element) => ({ name: element.getAttribute('name') ?? '', element }));
  for (const field of profile.fields) {
    const elements = named.filter((entry) => entry.name === field.id).map((entry) => entry.element);
    if (elements.length === 0) {
      push('SITE_PACKAGE_CONTACT_FORM', rel + ': missing field ' + field.id);
      continue;
    }
    for (const element of elements) {
      if (field.required && !element.hasAttribute('required')) {
        push('SITE_PACKAGE_CONTACT_FORM', rel + ': field ' + field.id + ' must carry the required attribute');
      } else if (!field.required && element.hasAttribute('required')) {
        push('SITE_PACKAGE_CONTACT_FORM', rel + ': field ' + field.id + ' must not carry the required attribute');
      }
    }
  }
  const profileIds = new Set(profile.fields.map((field) => field.id));
  const counts = new Map<string, number>();
  for (const entry of named) {
    counts.set(entry.name, (counts.get(entry.name) ?? 0) + 1);
    if (!profileIds.has(entry.name)) {
      push('SITE_PACKAGE_CONTACT_FORM', rel + ': unexpected field ' + entry.name);
    }
  }
  for (const [name, count] of counts) {
    if (count > 1) push('SITE_PACKAGE_CONTACT_FORM', rel + ': field ' + name + ' appears more than once');
  }
};

// ---------- SVG shape ----------

const checkSvg = (rel: string, content: string, isMark: boolean, push: (rule: string, detail: string) => void): void => {
  const svg = parseHtml(content).querySelector('svg');
  const viewBox = svg?.getAttribute('viewBox') ?? svg?.getAttribute('viewbox');
  if (viewBox === undefined || viewBox === '') {
    push('SITE_PACKAGE_VIEWBOX', rel);
  }
  if (isMark && /<text(?=[\s/>]|$)/i.test(content)) {
    push('SITE_PACKAGE_MARK_TEXT', rel);
  }
};

// ---------- Validator ----------

export function validateSitePackage(packageDir: string, requiredKinds: readonly string[], contactProfile?: ContactFieldProfile): SitePackageViolation[] {
  const violations: SitePackageViolation[] = [];
  const push = (rule: string, detail: string): void => {
    violations.push(violation(rule, detail));
  };

  const manifestPath = join(packageDir, 'manifest.json');
  if (!existsSync(manifestPath)) {
    return [violation('SITE_PACKAGE_MANIFEST', 'manifest.json: missing')];
  }
  let pkg: SitePackage;
  try {
    pkg = parseSitePackage(readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    if (error instanceof SitePackageViolation) return [error];
    throw error;
  }

  const present = new Set<string>();
  for (const rel of declaredFiles(pkg)) {
    if (existsSync(join(packageDir, rel))) {
      present.add(rel);
    } else {
      push('SITE_PACKAGE_FILE_MISSING', rel);
    }
  }

  const wantedSchemes = pkg.theme_mode === 'both' ? ['light', 'dark'] : [pkg.theme_mode];
  for (const scheme of wantedSchemes) {
    if (!(scheme in pkg.palette)) push('SITE_PACKAGE_THEME_MODE', scheme + ': required by theme_mode ' + pkg.theme_mode);
  }
  for (const scheme of Object.keys(pkg.palette)) {
    if (!wantedSchemes.includes(scheme)) push('SITE_PACKAGE_THEME_MODE', scheme + ': not in theme_mode ' + pkg.theme_mode);
  }

  const paletteBad = new Set<string>();
  for (const [scheme, row] of Object.entries(pkg.palette)) {
    if (checkPaletteRow(scheme, row, push)) paletteBad.add(scheme);
  }

  for (const font of pkg.fonts) {
    for (const file of font.files) {
      if (!present.has(file.path)) continue;
      const digest = createHash('sha256').update(readFileSync(join(packageDir, file.path))).digest('hex');
      if (digest !== file.sha256.toLowerCase()) {
        push('SITE_PACKAGE_FONT_SHA', file.path + ': sha256 mismatch');
      }
    }
  }

  for (const kind of requiredKinds) {
    if (!(kind in pkg.templates)) push('SITE_PACKAGE_TEMPLATE', kind + ': no template declared');
  }

  const checkFile = (rel: string, fn: (content: string) => void): void => {
    if (!present.has(rel)) return;
    fn(readFileSync(join(packageDir, rel), 'utf8'));
  };

  const bindingTargets = new Map<string, BindingSet>();
  for (const [kind, rel] of Object.entries(pkg.templates)) {
    bindingTargets.set(rel, PAGE_KIND_BINDINGS[kind] ?? GENERIC_BINDINGS);
  }
  bindingTargets.set(pkg.chrome, PAGE_KIND_BINDINGS.chrome);
  for (const [rel, set] of bindingTargets) {
    checkFile(rel, (content) => checkBindings(rel, content, set, push));
  }

  const safetyFiles = new Set<string>([...Object.values(pkg.templates), pkg.chrome, pkg.logo, pkg.mark]);
  for (const rel of safetyFiles) {
    checkFile(rel, (content) => checkSafety(rel, content, push));
  }

  const contactRel = pkg.templates.contact;
  if (contactRel !== undefined) {
    checkFile(contactRel, (content) => checkContactForm(contactRel, content, push, contactProfile));
  }

  checkFile(pkg.logo, (content) => checkSvg(pkg.logo, content, false, push));
  checkFile(pkg.mark, (content) => checkSvg(pkg.mark, content, true, push));

  for (const scheme of wantedSchemes) {
    const row = pkg.palette[scheme];
    if (row === undefined || paletteBad.has(scheme)) continue;
    let findings: ReturnType<typeof checkSatellitePairs>;
    try {
      findings = checkSatellitePairs({
        meta: { theme_mode: scheme },
        semantic: { colors: { [scheme]: row as YamlValue } }
      });
    } catch (error) {
      push('SITE_PACKAGE_CONTRAST', scheme + ': ' + (error instanceof Error ? error.message : String(error)));
      continue;
    }
    for (const finding of findings) {
      push(
        'SITE_PACKAGE_CONTRAST',
        finding.scheme + ': ' + finding.pair.state + ' ' + finding.pair.use + ' ' + finding.pair.foreground +
          ' on ' + finding.pair.background + ' ratio ' + finding.ratio.toFixed(3) + ' < ' + String(finding.required)
      );
    }
  }

  violations.push(...checkPackageCssDecls(packageDir, pkg));
  return violations;
}

// ---------- Render rules (renderer-package-cutover D4) ----------
// Rules validateSitePackage cannot see because they bind two surfaces at
// once: binding counts across chrome and templates, the <main> the skip-link
// targets, and the single h1 a rendered page must carry.

const countOccurrences = (content: string, needle: string): number =>
  content.split(needle).length - 1;

const LITERAL_H1 = /<h1(?=[\s/>]|$)/gi;
const TITLE_BINDING = /\{\{\s*page\.title\s*\}\}/g;
const CLIENT_LINK_BINDING = /\{\{\{\s*client_link\s*\}\}\}/;
const CLIENT_LINK_BINDING_ALL = /\{\{\{\s*client_link\s*\}\}\}/g;

export function checkPackageRender(packageDir: string, pkg: SitePackage): SitePackageViolation[] {
  const violations: SitePackageViolation[] = [];
  const push = (rule: string, detail: string): void => {
    violations.push(violation(rule, detail));
  };
  const read = (rel: string): string | null => {
    const path = join(packageDir, rel);
    return existsSync(path) ? readFileSync(path, 'utf8') : null;
  };

  const chrome = read(pkg.chrome);
  if (chrome !== null) {
    for (const required of ['{{{nav}}}', '{{{body}}}']) {
      const count = countOccurrences(chrome, required);
      if (count !== 1) push('SITE_PACKAGE_BINDING', pkg.chrome + ': expected exactly one ' + required + ', found ' + String(count));
    }
    const logos = countOccurrences(chrome, '{{{logo}}}');
    if (logos > 1) push('SITE_PACKAGE_BINDING', pkg.chrome + ': expected at most one {{{logo}}}, found ' + String(logos));
    const navLinks = countOccurrences(chrome, '{{{nav_links}}}');
    if (navLinks > 1) push('SITE_PACKAGE_BINDING', pkg.chrome + ': expected at most one {{{nav_links}}}, found ' + String(navLinks));
    // The header-ancestor check runs only on a clean {{{nav}}} count — a
    // missing or doubled binding is already a SITE_PACKAGE_BINDING failure.
    if (countOccurrences(chrome, '{{{nav}}}') === 1) {
      const navHost = parseHtml(chrome)
        .querySelectorAll('*')
        .find((element) => element.childNodes.some((node) => node.nodeType === NodeType.TEXT_NODE && node.rawText.includes('{{{nav}}}')));
      // A binding no element contains is a structural failure the render
      // pass already owns (no <body>); only an element's missing header
      // ancestor is this rule's finding.
      if (
        navHost !== undefined &&
        (navHost.closest('header') ?? navHost.closest('.site-header') ?? navHost.closest('.site-topbar')) === null
      ) {
        push('SITE_PACKAGE_HEADER', pkg.chrome + ': {{{nav}}} outside <header>/.site-header/.site-topbar');
      }
    }
    const literalH1s = chrome.match(LITERAL_H1)?.length ?? 0;
    if (literalH1s > 0) push('SITE_PACKAGE_H1', pkg.chrome + ': ' + String(literalH1s) + ' literal <h1> element(s); the h1 must come from {{page.title}}');

    // footer-link-block: every {{{client_link}}} sits alone in its own block.
    // The nearest non-inline ancestor of the slot's text node may hold no
    // text other than the slot (other bindings count as text) and no
    // non-inline child elements; a, span, small, strong, em, b and i may
    // wrap the slot. The rule is unconditional — on rank and home
    // placements the slot renders empty and a labelled empty slot is the
    // same #527 shape, so the check needs no link plan.
    if (CLIENT_LINK_BINDING.test(chrome)) {
      const chromeRoot = parseHtml(chrome);
      const checked = new Set<HTMLElement>();
      for (const host of [chromeRoot, ...chromeRoot.querySelectorAll('*')]) {
        if (!host.childNodes.some((node) => node.nodeType === NodeType.TEXT_NODE && CLIENT_LINK_BINDING.test(node.rawText))) continue;
        let block = host;
        while (isClientLinkInline(block)) block = block.parentNode;
        if (checked.has(block)) continue;
        checked.add(block);
        const residual = block.rawText.replace(CLIENT_LINK_BINDING_ALL, '').trim();
        const nestedBlock = block.childNodes.find((node) => node.nodeType === NodeType.ELEMENT_NODE && !isClientLinkInline(node as HTMLElement)) as HTMLElement | undefined;
        if (residual === '' && nestedBlock === undefined) continue;
        const faults = [
          residual !== '' ? 'holds other text ' + JSON.stringify(residual.slice(0, 60)) : '',
          nestedBlock !== undefined ? 'holds non-inline child <' + nestedBlock.tagName.toLowerCase() + '>' : ''
        ].filter((fault) => fault !== '').join(' and ');
        push('SITE_PACKAGE_CLIENT_LINK', pkg.chrome + ': {{{client_link}}} must sit alone in its own block; its nearest non-inline ancestor <' + (block.tagName ?? '#document').toLowerCase() + '> ' + faults);
      }
    }
  }

  for (const [kind, rel] of Object.entries(pkg.templates)) {
    const content = read(rel);
    if (content === null) continue;
    const bodies = countOccurrences(content, '{{{body}}}');
    if (bodies !== 1) push('SITE_PACKAGE_BINDING', rel + ': expected exactly one {{{body}}}, found ' + String(bodies));
    if (!/<main(?=[\s/>]|$)/i.test(content)) push('SITE_PACKAGE_MAIN', rel + ' (' + kind + '): no <main> for the skip-link target');
    // The one emitted h1 is the title binding; a second source (or none)
    // breaks the single-h1 page contract. Literal <h1> elements are refused
    // outright so authored markup can never shadow the title.
    const literalH1s = content.match(LITERAL_H1)?.length ?? 0;
    if (literalH1s > 0) push('SITE_PACKAGE_H1', rel + ': ' + String(literalH1s) + ' literal <h1> element(s); the h1 must come from {{page.title}}');
    const titles = content.match(TITLE_BINDING)?.length ?? 0;
    if (literalH1s + titles !== 1) {
      push('SITE_PACKAGE_H1', rel + ' (' + kind + '): emits ' + String(literalH1s + titles) + ' h1 sources, expected exactly one ({{page.title}})');
    }
  }
  return violations;
}

// directions-variety-axes D5: the spec's declared pinning binds the chrome
// header's CSS position. A rule matches the header when one of its
// selectors selects the header element in chrome.html — the first <header>,
// else .site-header, else .site-topbar (HEADER_SELECTOR_PRIORITY).
export function checkPackagePinning(
  packageDir: string,
  pkg: SitePackage,
  pinning: HeaderPinning,
): SitePackageViolation[] {
  const violations: SitePackageViolation[] = [];
  const chromePath = join(packageDir, pkg.chrome);
  const cssPath = join(packageDir, pkg.stylesheet);
  // Missing package files are already SITE_PACKAGE_MANIFEST findings; the
  // header hook's absence is SITE_PACKAGE_HEADER's, so this check adds no
  // finding of its own for either.
  if (!existsSync(chromePath) || !existsSync(cssPath)) return violations;
  const chromeRoot = parseHtml(readFileSync(chromePath, 'utf8'));
  const header = HEADER_SELECTOR_PRIORITY
    .map((selector) => chromeRoot.querySelector(selector))
    .find((element) => element !== null);
  if (header === undefined) return violations;
  // Every source is parsed before any verdict (pinning-postcss-reader D1/D2):
  // a CssSyntaxError anywhere yields only parse violations, never a sticky or
  // static verdict. Selector comments are stripped before the comma split
  // because postcss keeps a comment inside rule.selector when it borders a
  // comma and list.comma would split inside it.
  const sources: Array<{ name: string; css: string }> = [
    { name: pkg.stylesheet, css: readFileSync(cssPath, 'utf8') },
    ...chromeRoot.querySelectorAll('style').map((style, index) => ({
      name: pkg.chrome + ' <style> block ' + String(index + 1),
      css: style.rawText,
    })),
  ];
  const roots: Root[] = [];
  for (const source of sources) {
    try {
      roots.push(postcss.parse(source.css));
    } catch (error) {
      if (!(error instanceof CssSyntaxError)) throw error;
      violations.push(violation(
        'SITE_PACKAGE_PINNING',
        source.name + ': CSS cannot be parsed: ' + error.reason + ' (line ' + String(error.line ?? '?') + ', column ' + String(error.column ?? '?') + ')',
      ));
    }
  }
  if (violations.length > 0) return violations;
  const pinsHeader = roots.some((root) => {
    let pins = false;
    root.walkRules((rule) => {
      if (!rule.some(
        (node) => node.type === 'decl'
          && node.prop.toLowerCase() === 'position'
          && (PINNING_POSITIONS as readonly string[]).includes(node.value.toLowerCase()),
      )) return;
      const selectors = postcss.list.comma(rule.selector.replace(/\/\*[\s\S]*?\*\//g, ''));
      if (selectors.some((rawSelector) => {
        const selector = rawSelector.trim();
        if (selector === '') return false;
        try {
          return chromeRoot.querySelectorAll(selector).includes(header);
        } catch {
          // A selector the parser rejects cannot match the header.
          return false;
        }
      })) pins = true;
    });
    return pins;
  });
  if (pinning === 'sticky' && !pinsHeader) {
    violations.push(violation(
      'SITE_PACKAGE_PINNING',
      pkg.stylesheet + ': the spec declares sticky; no rule gives the chrome header position: sticky or fixed',
    ));
  }
  if (pinning === 'static' && pinsHeader) {
    violations.push(violation(
      'SITE_PACKAGE_PINNING',
      pkg.stylesheet + ': the spec declares static; a rule gives the chrome header position: sticky or fixed',
    ));
  }
  return violations;
}

// repair-allowance-per-walk: the spec bookkeeping the save check compares
// against the manifest. The whole check stands down when the spec is absent
// or its revision differs from the manifest's (an older spec never binds a
// newer package); inside a matching revision each key stands down on its
// own when the spec does not carry it.
export function checkPackageSpecAgreement(
  pkg: SitePackage,
  specValues: { cycle?: unknown; revision?: unknown; repairs_used?: unknown; repair_cycle_id?: unknown } | null,
): SitePackageViolation[] {
  if (specValues === null || specValues.revision !== pkg.revision) return [];
  const violations: SitePackageViolation[] = [];
  for (const key of ['cycle', 'repairs_used', 'repair_cycle_id'] as const) {
    if (key in specValues && specValues[key] !== pkg[key]) {
      violations.push(violation(
        'SITE_PACKAGE_SPEC_AGREEMENT',
        key + ': spec carries ' + JSON.stringify(specValues[key]) + ', manifest carries ' + JSON.stringify(pkg[key]),
      ));
    }
  }
  return violations;
}

// ---------- CSS declaration rules (network-text-gates D9, photos-render-as-supplied D1-D3) ----------
// Two rules share one source list and one parse per source, running
// wherever the package declares CSS — the stylesheet, <style> blocks and
// style attributes in chrome and templates. SITE_PACKAGE_CSS_CONTENT
// refuses content values that render words: legal output is non-textual
// by construction — glyph-only strings, counters, quote keywords,
// non-external url() or none|normal — so a letter or digit, attr()/var()
// or any other function is a violation. SITE_PACKAGE_PHOTO_PIXELS
// refuses declarations that change a photo's pixels (PHOTO_PIXEL_PROPS).

const CONTENT_QUOTE_KEYWORDS: ReadonlySet<string> = new Set([
  'open-quote', 'close-quote', 'no-open-quote', 'no-close-quote',
]);

// CSS string escape resolution: a backslash + 1-6 hex digits (+ optional
// whitespace) decodes to the code point, backslash + newline is a line
// continuation (drops), backslash + anything else is the literal char.
const cssUnescape = (value: string): string =>
  value.replace(/\\([0-9a-fA-F]{1,6}\s?|\r?\n|[^\r\n0-9a-fA-F])/g, (_match, escaped: string) => {
    if (/^[0-9a-fA-F]{1,6}\s?$/.test(escaped)) {
      const code = Number.parseInt(escaped.trim(), 16);
      return code === 0 || code > 0x10ffff ? '\uFFFD' : String.fromCodePoint(code);
    }
    if (/^\r?\n$/.test(escaped)) return '';
    return escaped;
  });

const contentNodeOk = (node: valueParser.Node): boolean => {
  if (node.type === 'space') return true;
  if (node.type === 'string') return !/[\p{L}\p{N}]/u.test(cssUnescape(node.value));
  if (node.type === 'word') {
    const word = node.value.toLowerCase();
    return word === 'none' || word === 'normal' || CONTENT_QUOTE_KEYWORDS.has(word);
  }
  if (node.type === 'function') {
    const name = node.value.toLowerCase();
    if (name === 'counter' || name === 'counters') return true;
    if (name === 'url') {
      const target = valueParser.stringify(node.nodes).trim().replace(/^["']|["']$/g, '');
      return !/^(https?:)?\/\//i.test(target);
    }
    return false;
  }
  return false;
};

const contentValueOk = (value: string): boolean =>
  valueParser(value).nodes.every(contentNodeOk);

// SITE_PACKAGE_PHOTO_PIXELS (photos-render-as-supplied D2/D3): the
// properties that can repaint a photo's pixels. A value may frame the
// photo — drop-shadow() under filter, blur() under backdrop-filter — or
// declare no effect at all (none / normal); every other shape, every
// var() at any depth and every global keyword refuses.
const PHOTO_PIXEL_PROPS = ['filter', 'backdrop-filter', 'mix-blend-mode', 'background-blend-mode'] as const;

const cssPropName = (prop: string): string =>
  cssUnescape(prop).toLowerCase().replace(/^-webkit-/, '');

// Strings and comments atomize before escapes resolve — the browser's
// tokenization order, so an escaped var() still refuses, escaped allowed
// names still pass (check.review F1), an escape inside a comment can
// never decode a comment delimiter (check.review F3) and a /* inside
// quotes is string content, never a comment start (check.review F4);
// comment nodes carry no meaning between functions (check.review F2).
const skipCssEscape = (value: string, i: number): number => {
  // value[i] === '\'; consume the atom cssUnescape decodes: 1-6 hex
  // digits plus optional whitespace, a \r?\n continuation, or one char.
  const next = value[i + 1];
  if (next === undefined) return i + 1;
  if (next === '\r') return value[i + 2] === '\n' ? i + 3 : i + 2;
  if (next === '\n') return i + 2;
  if (!/[0-9a-fA-F]/.test(next)) return i + 2;
  let j = i + 1;
  let digits = 0;
  while (j < value.length && digits < 6 && /[0-9a-fA-F]/.test(value[j])) {
    j++;
    digits++;
  }
  if (j < value.length && /\s/.test(value[j])) j++;
  return j;
};

const skipCssString = (value: string, i: number): number => {
  // value[i] is a quote; a string ends at its unescaped matching quote.
  const quote = value[i];
  let j = i + 1;
  while (j < value.length) {
    if (value[j] === '\\') {
      j = skipCssEscape(value, j);
      continue;
    }
    if (value[j] === quote) return j + 1;
    j++;
  }
  return value.length;
};

const cssUnescapeOutsideComments = (value: string): string => {
  let out = '';
  let runStart = 0;
  let i = 0;
  while (i < value.length) {
    if (value[i] === '\\') {
      i = skipCssEscape(value, i);
      continue;
    }
    if (value[i] === '/' && value[i + 1] === '*') {
      out += cssUnescape(value.slice(runStart, i));
      const close = value.indexOf('*/', i + 2);
      const end = close === -1 ? value.length : close + 2;
      out += value.slice(i, end);
      i = end;
      runStart = i;
      continue;
    }
    if (value[i] === '"' || value[i] === "'") {
      // Strings atomize before comments, so a /* inside quotes is content
      // (check.review F4); the raw slice stays for valueParser.
      const end = skipCssString(value, i);
      out += cssUnescape(value.slice(runStart, i));
      out += value.slice(i, end);
      i = end;
      runStart = i;
      continue;
    }
    i++;
  }
  out += cssUnescape(value.slice(runStart));
  return out;
};

const photoPixelsValueOk = (prop: string, value: string): boolean => {
  const parsed = valueParser(cssUnescapeOutsideComments(value));
  let hasVar = false;
  parsed.walk((node) => {
    if (node.type === 'function' && node.value.toLowerCase() === 'var') hasVar = true;
  });
  if (hasVar) return false;
  const nodes = parsed.nodes.filter((node) => node.type !== 'space' && node.type !== 'comment');
  if (nodes.length === 0) return false;
  if (prop === 'filter' || prop === 'backdrop-filter') {
    if (nodes.length === 1 && nodes[0].type === 'word' && nodes[0].value.toLowerCase() === 'none') return true;
    const allowed = prop === 'filter' ? 'drop-shadow' : 'blur';
    return nodes.every((node) => node.type === 'function' && node.value.toLowerCase() === allowed);
  }
  return nodes.length === 1 && nodes[0].type === 'word' && nodes[0].value.toLowerCase() === 'normal';
};

const declSourceLabel = (decl: Declaration, attributeSource: boolean): string => {
  if (attributeSource) return 'style attribute';
  const parent = decl.parent;
  return parent !== undefined && parent.type === 'rule' ? (parent as Rule).selector : 'top level';
};

const packageCssSources = (packageDir: string, pkg: SitePackage): { name: string; css: string; attribute: boolean }[] => {
  const sources: { name: string; css: string; attribute: boolean }[] = [];
  const read = (rel: string): string | null => {
    const path = join(packageDir, rel);
    return existsSync(path) ? readFileSync(path, 'utf8') : null;
  };
  const stylesheet = read(pkg.stylesheet);
  if (stylesheet !== null) sources.push({ name: pkg.stylesheet, css: stylesheet, attribute: false });
  for (const rel of new Set([pkg.chrome, ...Object.values(pkg.templates)])) {
    const html = read(rel);
    if (html === null) continue;
    const root = parseHtml(html);
    root.querySelectorAll('style').forEach((style, index) => {
      sources.push({ name: rel + ' <style> block ' + String(index + 1), css: style.rawText, attribute: false });
    });
    for (const element of root.querySelectorAll('[style]')) {
      const value = element.getAttribute('style');
      if (value === undefined || value.trim() === '') continue;
      sources.push({ name: rel, css: 'a{' + value + '}', attribute: true });
    }
  }
  return sources;
};

const checkPackageCssDecls = (packageDir: string, pkg: SitePackage): SitePackageViolation[] => {
  const violations: SitePackageViolation[] = [];
  for (const source of packageCssSources(packageDir, pkg)) {
    let root: Root;
    try {
      root = postcss.parse(source.css);
    } catch (error) {
      if (!(error instanceof CssSyntaxError)) throw error;
      violations.push(violation('SITE_PACKAGE_CSS_CONTENT', source.name + ': CSS cannot be parsed'));
      continue;
    }
    root.walkDecls((decl) => {
      if (cssUnescape(decl.prop).toLowerCase() === 'content' && !contentValueOk(decl.value)) {
        violations.push(violation(
          'SITE_PACKAGE_CSS_CONTENT',
          source.name + ': ' + declSourceLabel(decl, source.attribute) + ': content ' + decl.value,
        ));
      }
      const prop = cssPropName(decl.prop);
      if ((PHOTO_PIXEL_PROPS as readonly string[]).includes(prop) && !photoPixelsValueOk(prop, decl.value)) {
        violations.push(violation(
          'SITE_PACKAGE_PHOTO_PIXELS',
          source.name + ': ' + declSourceLabel(decl, source.attribute) + ': ' + prop + ' ' + decl.value,
        ));
      }
    });
  }
  return violations;
};

export function checkPackageCssContent(packageDir: string, pkg: SitePackage): SitePackageViolation[] {
  return checkPackageCssDecls(packageDir, pkg).filter((violation) => violation.rule === 'SITE_PACKAGE_CSS_CONTENT');
}

// ---------- tokens.yaml conversion ----------

export function sitePackageToTokensYaml(pkg: SitePackage): string {
  for (const [scheme, row] of Object.entries(pkg.palette)) {
    let first: SitePackageViolation | null = null;
    checkPaletteRow(scheme, row, (rule, detail) => {
      if (first === null) first = violation(rule, detail);
    });
    if (first !== null) throw first;
  }
  const scheme: 'light' | 'dark' = pkg.theme_mode === 'dark' ? 'dark' : 'light';
  const brand: Record<(typeof TOKEN_BRAND_KEYS)[number], string> = pkg.palette[scheme].brand as Record<(typeof TOKEN_BRAND_KEYS)[number], string>;
  return dumpYaml(
    {
      meta: { name: pkg.direction, theme_mode: pkg.theme_mode },
      primitive: {
        colors: {
          brand: {
            primary: { '500': brand.accent },
            secondary: { '500': brand.accentHover },
            accent: { '500': brand.accent }
          }
        }
      },
      semantic: { colors: pkg.palette }
    },
    { sortKeys: true, noRefs: true }
  );
}

// ---------- Design families ----------

// Stack resolution mirror of designFontStack in homepage-design.ts and
// fontStack in templates/styles.ts: 'Family', <fallback>. Kept local so the
// shared contract never imports a render-side module.
const SERIF_FALLBACK_FAMILIES = new Set([
  'Libre Baskerville',
  'Lora',
  'Merriweather',
  'Playfair Display',
  'PT Serif',
  'Source Serif 4'
]);

const packageFontStack = (family: string): string =>
  "'" + family + "', " + (SERIF_FALLBACK_FAMILIES.has(family) ? 'serif' : 'sans-serif');

/**
 * fontStack-resolved heading/body family stacks for the package's role fonts
 * (renderer-package-cutover D10): the families verify-rendered-review expects
 * a measured profile to name. Null without a package; a role absent from the
 * manifest falls back to the other role's family.
 */
export function packageDesignFamilies(siteRoot: string): { heading_family: string; body_family: string } | null {
  if (!hasSitePackage(siteRoot)) return null;
  const manifestPath = join(siteRoot, SITE_PACKAGE_DIR, 'manifest.json');
  const pkg = parseSitePackage(readFileSync(manifestPath, 'utf8'));
  const heading = pkg.fonts.find((font) => font.role === 'heading') ?? pkg.fonts[0];
  const body = pkg.fonts.find((font) => font.role === 'body') ?? pkg.fonts[0];
  if (heading === undefined || body === undefined) return null;
  return {
    heading_family: packageFontStack(heading.family),
    body_family: packageFontStack(body.family)
  };
}

// ---------- Hash ----------

const manifestObject = (jsonText: string): Record<string, unknown> => {
  let value: unknown;
  try {
    value = JSON.parse(jsonText);
  } catch (error) {
    throw violation('SITE_PACKAGE_MANIFEST', 'manifest.json: ' + (error instanceof Error ? error.message : String(error)));
  }
  return requireRecord(value, 'manifest.json');
};

const manifestDeclaredPaths = (manifest: Record<string, unknown>): string[] => {
  const paths: string[] = [];
  if (isRecord(manifest.templates)) {
    for (const path of Object.values(manifest.templates)) if (typeof path === 'string') paths.push(path);
  }
  for (const key of ['chrome', 'stylesheet', 'logo', 'mark']) {
    const value = manifest[key];
    if (typeof value === 'string') paths.push(value);
  }
  if (Array.isArray(manifest.fonts)) {
    for (const font of manifest.fonts) {
      if (!isRecord(font)) continue;
      if (typeof font.licence_path === 'string') paths.push(font.licence_path);
      if (Array.isArray(font.files)) {
        for (const file of font.files) {
          if (isRecord(file) && typeof file.path === 'string') paths.push(file.path);
        }
      }
    }
  }
  return [...new Set(paths)].sort();
};

// One sha256 over manifest.json and every declared file, each pushed as a
// length-prefixed name:len:bytes pair; declared files in canonical sorted
// order. A declared file absent on disk is a violation, undeclared files are
// ignored (homepageDesignHash pattern, plan D2).
export async function sitePackageHash(siteRoot: string): Promise<string> {
  const packageDir = join(siteRoot, SITE_PACKAGE_DIR);
  const manifestPath = join(packageDir, 'manifest.json');
  const manifest = manifestObject(await readFile(manifestPath, 'utf8'));
  const hash = createHash('sha256');
  const push = async (name: string, body: Uint8Array): Promise<void> => {
    hash.update(Buffer.concat([Buffer.from(name + ':' + String(body.length) + ':', 'utf8'), body]));
  };
  // The manifest is hashed with acceptance and repairs_used nulled: both are
  // downstream bookkeeping verify/design-prep write, not package input —
  // hashing acceptance would mark every accepted site stale on `design`
  // forever (same reason homepageDesignHash excludes review fields), and
  // hashing repairs_used would stale captures on a counter-only change even
  // though every real repair already changes declared file bytes.
  // repair-allowance-per-walk: repair_cycle_id is the walk repair's stamp,
  // not package input, so the key is omitted from the hashed object — never
  // nulled, a present null would change the bytes.
  const { repair_cycle_id: _omit, ...hashableManifest } = manifest;
  await push('manifest.json', Buffer.from(JSON.stringify({ ...hashableManifest, acceptance: null, repairs_used: 0 }), 'utf8'));
  const pushFile = async (name: string, path: string): Promise<void> => {
    await push(name, await readFile(path));
  };
  for (const rel of manifestDeclaredPaths(manifest)) {
    const path = join(packageDir, rel);
    if (!existsSync(path)) {
      throw violation('SITE_PACKAGE_FILE_MISSING', rel);
    }
    await pushFile(rel, path);
  }
  return hash.digest('hex');
}

// Synchronous twin of sitePackageHash: same name:len:bytes update order and
// the same acceptance/repairs_used-nulled, repair_cycle_id-omitted manifest
// push, so the digests are identical.
export function sitePackageHashSync(siteRoot: string): string {
  const packageDir = join(siteRoot, SITE_PACKAGE_DIR);
  const manifestPath = join(packageDir, 'manifest.json');
  const manifest = manifestObject(readFileSync(manifestPath, 'utf8'));
  const hash = createHash('sha256');
  const push = (name: string, body: Uint8Array): void => {
    hash.update(Buffer.concat([Buffer.from(name + ':' + String(body.length) + ':', 'utf8'), body]));
  };
  const { repair_cycle_id: _omit, ...hashableManifest } = manifest;
  push('manifest.json', Buffer.from(JSON.stringify({ ...hashableManifest, acceptance: null, repairs_used: 0 }), 'utf8'));
  for (const rel of manifestDeclaredPaths(manifest)) {
    const path = join(packageDir, rel);
    if (!existsSync(path)) {
      throw violation('SITE_PACKAGE_FILE_MISSING', rel);
    }
    push(rel, readFileSync(path));
  }
  return hash.digest('hex');
}

// ---------- Plan inputs record (replan-walk D7/D8) ----------
// The save check writes DESIGN_PLAN_INPUTS_FILE beside the accepted package;
// design-prep and the plan preview compare it against the current inputs so
// a package saved under a different site name or page list is never admitted
// as finished. Both sides are loose reads: a missing or unparseable file
// reads null, and any null in the compare counts as differ.

export const DESIGN_PLAN_INPUTS_FILE = 'plan-inputs.json';

export function isDesignRequestConsumed(
  record: { consumed_at?: string; design_revisions?: Record<string, number> } | null,
  siteId: string,
  revision: number
): boolean {
  if (record === null) return true;
  if (record.consumed_at === undefined) return false;
  if (record.design_revisions === undefined) return true;
  const target: number | undefined = record.design_revisions[siteId];
  return target !== undefined && revision >= target;
}

export interface DesignPlanInputs {
  site_name: string | null;
  page_paths: string[];
}

/** Loose doc read over raw bytes; null when the sitemap is absent or unparseable. */
export function designPlanInputsDoc(personaBytes: Buffer | null, sitemapBytes: Buffer | null): DesignPlanInputs | null {
  if (sitemapBytes === null) return null;
  let sitemap: unknown;
  try {
    sitemap = JSON.parse(sitemapBytes.toString('utf8'));
  } catch {
    return null;
  }
  const pages = (sitemap as { pages?: unknown }).pages;
  if (!Array.isArray(pages)) return null;
  let persona: unknown = null;
  if (personaBytes !== null) {
    try {
      persona = JSON.parse(personaBytes.toString('utf8'));
    } catch {
      persona = null;
    }
  }
  const name = (persona as { business_name?: unknown } | null)?.business_name;
  return {
    site_name: typeof name === 'string' && name !== '' ? name : null,
    page_paths: pages
      .map((page) => (page as { url_path?: unknown }).url_path)
      .filter((path): path is string => typeof path === 'string')
      .sort()
  };
}

/** Current inputs from the site root: 01-persona/persona.json + 03-ia/sitemap.json. */
export function designPlanInputs(siteRoot: string): DesignPlanInputs | null {
  const read = (rel: string): Buffer | null => {
    const path = join(siteRoot, rel);
    return existsSync(path) ? readFileSync(path) : null;
  };
  return designPlanInputsDoc(read(join('01-persona', 'persona.json')), read(join('03-ia', 'sitemap.json')));
}

/** The recorded inputs the accepted package was designed under; absent or unreadable reads null. */
export function readDesignPlanInputsRecord(siteRoot: string): DesignPlanInputs | null {
  const path = join(siteRoot, SITE_PACKAGE_DIR, DESIGN_PLAN_INPUTS_FILE);
  if (!existsSync(path)) return null;
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
  const record = value as { site_name?: unknown; page_paths?: unknown };
  if (record.site_name !== null && typeof record.site_name !== 'string') return null;
  if (!Array.isArray(record.page_paths) || record.page_paths.some((entry) => typeof entry !== 'string')) return null;
  return { site_name: record.site_name ?? null, page_paths: [...record.page_paths].sort() };
}

/** Anything unproven differs: a missing record or missing current inputs counts as moved. */
export function planInputsDiffer(recorded: DesignPlanInputs | null, current: DesignPlanInputs | null): boolean {
  if (recorded === null || current === null) return true;
  return recorded.site_name !== current.site_name
    || recorded.page_paths.length !== current.page_paths.length
    || recorded.page_paths.some((path, index) => current.page_paths[index] !== path);
}

