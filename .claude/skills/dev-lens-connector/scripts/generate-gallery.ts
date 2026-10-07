#!/usr/bin/env bun
/**
 * Deterministic gallery-index generator for connectors/publish.
 *
 * Input: a directory of variant HTML files. Output: one index.html that links
 * every variant with relative hrefs, sorted by filename. The output carries
 * zero widget markup and zero CSP meta tags — the Mockups Worker injects the
 * Lens widget at serve time, and a second injection surface would collide.
 * Identical inputs produce byte-identical output (no timestamps, no randomness).
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readActiveSet } from '../../_shared/scripts/active-set';
import { intendedHtmlFiles } from './stage-publish-set';

export function listVariantFiles(variantsDir: string): string[] {
  return readdirSync(variantsDir)
    .filter((name) => name.toLowerCase().endsWith('.html') && name !== 'index.html')
    .sort();
}

type PreviewMode = 'iframe' | 'static';

interface BrandTokens {
  accent?: string;
  background?: string;
  surface?: string;
  text?: string;
  font_family?: string;
}

export interface GalleryPresentation {
  logo_path?: string;
  brand_name?: string;
  brand_tokens?: BrandTokens;
  intro?: string;
  guidance?: string;
  display_names?: Record<string, string>;
  preview?: PreviewMode;
}

export interface VariantDisplay {
  chip: string;
  name: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function requireObject(raw: unknown, field: string): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`gallery_presentation.${field} must be an object`);
  }
  return raw as Record<string, unknown>;
}

function assertKnownKeys(record: Record<string, unknown>, allowed: readonly string[], field: string): void {
  const unknownKey = Object.keys(record).find((key) => !allowed.includes(key));
  if (unknownKey !== undefined) {
    throw new Error(`gallery_presentation.${field}${unknownKey} is not supported`);
  }
}

function optionalString(record: Record<string, unknown>, key: string, field: string): string | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new Error(`gallery_presentation.${field}${key} must be a string`);
  return value;
}

function parseColor(value: string, field: string): string {
  const hexColor = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
  const rgbColor = /^rgba?\(\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*\d{1,3}%?(?:\s*,\s*(?:0|1|0?\.\d+|\d+(?:\.\d+)?%))?\s*\)$/;
  const hslColor = /^hsla?\(\s*-?\d+(?:deg|rad|turn)?\s*,\s*-?\d+(?:\.\d+)?%\s*,\s*-?\d+(?:\.\d+)?%(?:\s*,\s*(?:0|1|0?\.\d+|\d+(?:\.\d+)?%))?\s*\)$/;
  if (!hexColor.test(value) && !rgbColor.test(value) && !hslColor.test(value)) {
    throw new Error(`gallery_presentation.brand_tokens.${field} must be a hex, rgb(), rgba(), hsl(), or hsla() color`);
  }
  return value;
}

function parseFontFamily(value: string): string {
  if (!/^[A-Za-z0-9 ,'"-]+$/.test(value)) {
    throw new Error('gallery_presentation.brand_tokens.font_family contains unsupported characters');
  }
  return value;
}

function parseLogoPath(value: string): string {
  if (value.length === 0 || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(value) || value.startsWith('/') || value.startsWith('\\') || value.split(/[\\/]/).includes('..')) {
    throw new Error('gallery_presentation.logo_path must be a relative path without a scheme, leading slash, or .. segment');
  }
  return value;
}

function parsePreviewMode(value: unknown): PreviewMode | undefined {
  if (value === undefined) return undefined;
  if (value !== 'iframe' && value !== 'static') {
    throw new Error('gallery_presentation.preview must be iframe or static');
  }
  return value;
}

function parseBrandTokens(raw: unknown): BrandTokens | undefined {
  if (raw === undefined) return undefined;
  const record = requireObject(raw, 'brand_tokens');
  assertKnownKeys(record, ['accent', 'background', 'surface', 'text', 'font_family'], 'brand_tokens.');
  const tokens: BrandTokens = {};
  const accent = optionalString(record, 'accent', 'brand_tokens.');
  const background = optionalString(record, 'background', 'brand_tokens.');
  const surface = optionalString(record, 'surface', 'brand_tokens.');
  const text = optionalString(record, 'text', 'brand_tokens.');
  const fontFamily = optionalString(record, 'font_family', 'brand_tokens.');
  if (accent !== undefined) tokens.accent = parseColor(accent, 'accent');
  if (background !== undefined) tokens.background = parseColor(background, 'background');
  if (surface !== undefined) tokens.surface = parseColor(surface, 'surface');
  if (text !== undefined) tokens.text = parseColor(text, 'text');
  if (fontFamily !== undefined) tokens.font_family = parseFontFamily(fontFamily);
  return tokens;
}

function parseDisplayNames(raw: unknown, variantFiles: string[]): Record<string, string> | undefined {
  if (raw === undefined) return undefined;
  const record = requireObject(raw, 'display_names');
  const allowed = new Set(variantFiles);
  const displayNames: Record<string, string> = {};
  for (const [file, displayName] of Object.entries(record)) {
    if (!allowed.has(file)) {
      throw new Error(`gallery_presentation.display_names.${file} does not match a variant filename`);
    }
    if (typeof displayName !== 'string') {
      throw new Error(`gallery_presentation.display_names.${file} must be a string`);
    }
    displayNames[file] = displayName;
  }
  return displayNames;
}

export function parsePresentation(raw: unknown, variantFiles: string[]): GalleryPresentation {
  const record = requireObject(raw, '');
  assertKnownKeys(record, ['logo_path', 'brand_name', 'brand_tokens', 'intro', 'guidance', 'display_names', 'preview'], '');
  const presentation: GalleryPresentation = {};
  const logoPath = optionalString(record, 'logo_path', '');
  const brandName = optionalString(record, 'brand_name', '');
  const intro = optionalString(record, 'intro', '');
  const guidance = optionalString(record, 'guidance', '');
  const brandTokens = parseBrandTokens(record.brand_tokens);
  const displayNames = parseDisplayNames(record.display_names, variantFiles);
  const preview = parsePreviewMode(record.preview);
  if (logoPath !== undefined) presentation.logo_path = parseLogoPath(logoPath);
  if (brandName !== undefined) presentation.brand_name = brandName;
  if (brandTokens !== undefined) presentation.brand_tokens = brandTokens;
  if (intro !== undefined) presentation.intro = intro;
  if (guidance !== undefined) presentation.guidance = guidance;
  if (displayNames !== undefined) presentation.display_names = displayNames;
  if (preview !== undefined) presentation.preview = preview;
  return presentation;
}

function titleCase(value: string): string {
  return value
    .split(/[-_\s]+/)
    .filter((part) => part.length > 0)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(' ');
}

export function deriveVariantDisplay(file: string, sortIndex: number, overrides: Record<string, string> = {}): VariantDisplay {
  const stem = file.split('/').pop()!.replace(/\.html$/i, '');
  const variantMatch = stem.match(/^variant-(\d+)-(.+)$/);
  return {
    chip: variantMatch?.[1] ?? String(sortIndex + 1).padStart(2, '0'),
    name: overrides[file] ?? titleCase(variantMatch?.[2] ?? stem)
  };
}

function cssTokenLines(tokens: BrandTokens | undefined): string[] {
  return [
    `  --gallery-accent:${tokens?.accent ?? '#2563eb'};`,
    `  --gallery-background:${tokens?.background ?? '#f8fafc'};`,
    `  --gallery-surface:${tokens?.surface ?? '#ffffff'};`,
    `  --gallery-text:${tokens?.text ?? '#172033'};`,
    `  --gallery-font:${tokens?.font_family ?? 'Inter, ui-sans-serif, system-ui, sans-serif'};`
  ];
}

function renderBrandRow(presentation: GalleryPresentation): string[] {
  if (presentation.logo_path !== undefined) {
    const logoPath = presentation.logo_path.startsWith('./') ? presentation.logo_path : `./${presentation.logo_path}`;
    return [
      '      <div class="brand-row">',
      `        <img class="brand-logo" src="${escapeHtml(logoPath)}" alt="${escapeHtml(presentation.brand_name ?? 'Brand')}">`,
      presentation.brand_name === undefined ? '' : `        <span>${escapeHtml(presentation.brand_name)}</span>`,
      '      </div>'
    ].filter((line) => line.length > 0);
  }
  if (presentation.brand_name !== undefined) {
    return [
      '      <div class="brand-row">',
      `        <span>${escapeHtml(presentation.brand_name)}</span>`,
      '      </div>'
    ];
  }
  return [];
}

function renderPreview(file: string, preview: PreviewMode): string {
  const escapedFile = escapeHtml(file);
  if (preview === 'static') {
    return [
      '          <div data-preview-pane class="preview-pane preview-pane-static">',
      '            <span>Static preview</span>',
      '          </div>'
    ].join('\n');
  }
  return [
    '          <div data-preview-pane class="preview-pane">',
    `            <iframe src="./${escapedFile}" loading="lazy" aria-hidden="true" tabindex="-1"></iframe>`,
    '          </div>'
  ].join('\n');
}

export function generateGalleryHtml(
  variantFiles: string[],
  title: string,
  round: number,
  presentation: GalleryPresentation = {}
): string {
  const preview = presentation.preview ?? 'iframe';
  const items = variantFiles
    .map((file, index) => {
      const display = deriveVariantDisplay(file, index, presentation.display_names ?? {});
      const escapedFile = escapeHtml(file);
      return [
        `        <a href="./${escapedFile}" data-variant-card class="variant-card">`,
        renderPreview(file, preview),
        '          <span class="variant-meta">',
        `            <span class="variant-chip">${escapeHtml(display.chip)}</span>`,
        `            <span class="variant-name">${escapeHtml(display.name)}</span>`,
        '          </span>',
        '        </a>'
      ].join('\n');
    })
    .join('\n');
  const brandRow = renderBrandRow(presentation);
  const intro = presentation.intro === undefined ? [] : [`      <p class="intro">${escapeHtml(presentation.intro)}</p>`];
  const guidance = presentation.guidance === undefined ? [] : [`      <p class="guidance">${escapeHtml(presentation.guidance)}</p>`];
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
    '<style>',
    ':root{',
    ...cssTokenLines(presentation.brand_tokens),
    '}',
    '*{box-sizing:border-box}',
    'body{margin:0;background:var(--gallery-background);color:var(--gallery-text);font-family:var(--gallery-font);line-height:1.5}',
    '.shell{min-height:100vh;padding:clamp(24px,5vw,64px);display:grid;gap:32px}',
    '[data-gallery-header]{max-width:980px;display:grid;gap:16px}',
    '.brand-row{display:flex;align-items:center;gap:12px;font-weight:700;letter-spacing:0;color:var(--gallery-text)}',
    '.brand-logo{max-width:150px;max-height:48px;object-fit:contain}',
    '.eyebrow{margin:0;color:var(--gallery-accent);font-size:.78rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}',
    'h1{margin:0;font-size:clamp(2rem,5vw,4.5rem);line-height:.98;letter-spacing:0;max-width:880px}',
    '[data-round-pill]{width:max-content;border:1px solid color-mix(in srgb,var(--gallery-accent) 28%,transparent);border-radius:999px;padding:7px 12px;color:var(--gallery-accent);font-size:.84rem;font-weight:700;background:color-mix(in srgb,var(--gallery-surface) 82%,transparent)}',
    '.intro,.guidance{margin:0;max-width:760px;font-size:1rem;color:color-mix(in srgb,var(--gallery-text) 76%,transparent)}',
    '.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:18px;align-items:stretch}',
    '.variant-card{display:grid;gap:14px;min-width:0;padding:14px;border:1px solid color-mix(in srgb,var(--gallery-text) 12%,transparent);border-radius:8px;background:var(--gallery-surface);color:inherit;text-decoration:none;box-shadow:0 14px 35px color-mix(in srgb,var(--gallery-text) 9%,transparent);transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}',
    '.variant-card:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--gallery-accent) 45%,transparent);box-shadow:0 18px 44px color-mix(in srgb,var(--gallery-text) 13%,transparent)}',
    '.preview-pane{aspect-ratio:16/10;overflow:hidden;border-radius:6px;background:#eef2f7;border:1px solid color-mix(in srgb,var(--gallery-text) 10%,transparent)}',
    '.preview-pane iframe{width:128%;height:128%;border:0;transform:scale(.78);transform-origin:0 0;pointer-events:none;background:white}',
    '.preview-pane-static{display:grid;place-items:center;color:color-mix(in srgb,var(--gallery-text) 56%,transparent);font-weight:700}',
    '.variant-meta{display:flex;align-items:center;gap:10px;min-width:0}',
    '.variant-chip{display:grid;place-items:center;flex:0 0 auto;width:36px;height:36px;border-radius:999px;background:var(--gallery-accent);color:white;font-weight:800}',
    '.variant-name{min-width:0;overflow-wrap:anywhere;font-size:1.04rem;font-weight:800}',
    '.footer{margin:0;color:color-mix(in srgb,var(--gallery-text) 55%,transparent);font-size:.9rem}',
    '@media (prefers-reduced-motion:reduce){.variant-card{transition:none}.variant-card:hover{transform:none}}',
    '</style>',
    '</head>',
    '<body>',
    '  <main class="shell">',
    '    <header data-gallery-header>',
    ...brandRow,
    '      <p class="eyebrow">Design Review</p>',
    `      <h1>${escapeHtml(title)}</h1>`,
    `      <div data-round-pill>Design Review &middot; Round ${round}</div>`,
    ...intro,
    ...guidance,
    '    </header>',
    '    <section class="grid" aria-label="Design variants">',
    items,
    '    </section>',
    '    <p class="footer">Open a variant to review the full page.</p>',
    '  </main>',
    '</body>',
    '</html>',
    ''
  ].join('\n');
}

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key.startsWith('--') || value === undefined) {
      throw new Error(`Invalid argument pair: ${key} ${value ?? ''}`);
    }
    args[key.slice(2)] = value;
  }
  return args;
}

/**
 * Round-1 variant list for the gallery: when the workspace selection record
 * carries a selection, the gallery links only that artifact's
 * variantsDir-relative path (imported snapshots may be nested);
 * otherwise every variant HTML file in the directory.
 */
export function galleryVariantFiles(variantsDir: string, statePath?: string): string[] {
  const { artifacts } = readActiveSet({ variantsDir, statePath });
  return artifacts.map((artifact) => artifact.path);
}

if (import.meta.main) {
  let args: Record<string, string>;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error('Usage: bun generate-gallery.ts --variants-dir <dir> --title <title> --round <round> [--presentation <path>] [--out <path>] [--state <state.md>]');
    process.exit(2);
  }
  const variantsDir = args['variants-dir'];
  const title = args.title;
  const roundText = args.round ?? '';
  const round = /^\d+$/.test(roundText) ? Number.parseInt(roundText, 10) : NaN;
  if (!variantsDir || !title || !Number.isInteger(round) || round < 1) {
    console.error('Usage: bun generate-gallery.ts --variants-dir <dir> --title <title> --round <round> [--presentation <path>] [--out <path>] [--state <state.md>]');
    process.exit(2);
  }
  const variantFiles = round === 1 ? galleryVariantFiles(variantsDir, args.state) : intendedHtmlFiles(variantsDir, round, args.state);
  if (variantFiles.length === 0) {
    console.error(`No variant HTML files found in ${variantsDir}`);
    process.exit(1);
  }
  let presentation: GalleryPresentation | undefined;
  if (args.presentation !== undefined) {
    try {
      presentation = parsePresentation(JSON.parse(readFileSync(args.presentation, 'utf8')), variantFiles);
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exit(2);
    }
  }
  const outPath = args.out ?? join(variantsDir, 'index.html');
  writeFileSync(outPath, generateGalleryHtml(variantFiles, title, round, presentation), 'utf8');
  console.log(JSON.stringify({ ok: true, out: outPath, variants: variantFiles }, null, 2));
}
