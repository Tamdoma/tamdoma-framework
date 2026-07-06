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
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function listVariantFiles(variantsDir: string): string[] {
  return readdirSync(variantsDir)
    .filter((name) => name.toLowerCase().endsWith('.html') && name !== 'index.html')
    .sort();
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function generateGalleryHtml(variantFiles: string[], title: string): string {
  const items = variantFiles
    .map((file) => `      <li><a href="./${encodeURI(file)}">${escapeHtml(file.replace(/\.html$/i, ''))}</a></li>`)
    .join('\n');
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
    '<style>',
    'body{font-family:system-ui,sans-serif;margin:2rem auto;max-width:40rem;padding:0 1rem;color:#1a1a1a}',
    'h1{font-size:1.5rem}',
    'ul{list-style:none;padding:0}',
    'li{margin:.5rem 0}',
    'a{color:#0a5adb;text-decoration:none;font-size:1.1rem}',
    'a:hover{text-decoration:underline}',
    '</style>',
    '</head>',
    '<body>',
    `    <h1>${escapeHtml(title)}</h1>`,
    '    <ul>',
    items,
    '    </ul>',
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

if (import.meta.main) {
  const args = parseArgs(process.argv.slice(2));
  const variantsDir = args['variants-dir'];
  const title = args.title;
  if (!variantsDir || !title) {
    console.error('Usage: bun generate-gallery.ts --variants-dir <dir> --title <title> [--out <path>]');
    process.exit(2);
  }
  const variantFiles = listVariantFiles(variantsDir);
  if (variantFiles.length === 0) {
    console.error(`No variant HTML files found in ${variantsDir}`);
    process.exit(1);
  }
  const outPath = args.out ?? join(variantsDir, 'index.html');
  writeFileSync(outPath, generateGalleryHtml(variantFiles, title), 'utf8');
  console.log(JSON.stringify({ ok: true, out: outPath, variants: variantFiles }, null, 2));
}
