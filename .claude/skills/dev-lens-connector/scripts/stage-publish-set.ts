#!/usr/bin/env bun
/**
 * Publish-set stager for connectors/publish Step 2.5.
 *
 * Copies the generated gallery index, the intended HTML for the round
 * (round 1: variant-*.html; loop rounds: final.html), the gallery's
 * _font-delivery.json note when present, and only the local
 * assets that HTML references into <deliverable_dir>/_lens-publish/round-NNN/.
 * Plans, briefs, _variant-review/, _lens-review/, Markdown, and YAML are
 * never staged. The staged directory is the Step 3 <publish_dir>.
 */
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { readActiveSet } from '../../_shared/scripts/active-set';
import { mockupDependencyFiles, fileReferenceAttribute, FILE_REFERENCE_SCALAR, FILE_REFERENCE_SRCSET } from '../../_shared/scripts/mockup-dependencies';

const NEVER_STAGED_EXTENSIONS = new Set(['.md', '.yaml', '.yml']);
const NEVER_STAGED_DIRS = new Set(['_variant-review', '_lens-review']);

// Round 1 stages the recorded selection when the workspace carries one
// (variantsDir-relative path of the selected artifact, which need not match
// variant-* and may live in a nested snapshot dir); otherwise every declared
// planned artifact, including missing outputs. Loop rounds stage final.html.
export function intendedHtmlFiles(variantsDir: string, round: number, statePath?: string): string[] {
  if (round === 1) {
    const { artifacts } = readActiveSet({ variantsDir, statePath });
    return artifacts.map((artifact) => artifact.path);
  }
  return existsSync(join(variantsDir, 'final.html')) ? ['final.html'] : [];
}

function isNeverStaged(relPath: string): boolean {
  return NEVER_STAGED_DIRS.has(relPath.split(sep)[0]) || NEVER_STAGED_EXTENSIONS.has(extname(relPath).toLowerCase());
}

/**
 * Local referenced files under root. Shares mockup-dependencies.ts's attribute rule
 * so the staged set equals the reviewed summary files[] set, except
 * root-absolute refs which staging skips outright.
 */
export function localAssetRefs(html: string, htmlDir: string, root: string): { staged: string[]; skipped: string[] } {
  const refs = new Set<string>();
  for (const match of html.matchAll(FILE_REFERENCE_SCALAR)) {
    if (fileReferenceAttribute(match[2].toLowerCase(), html, match.index)) refs.add(match[3]);
  }
  for (const match of html.matchAll(FILE_REFERENCE_SRCSET)) {
    for (const part of match[2].split(',')) refs.add(part.trim().split(/\s+/)[0]);
  }
  for (const match of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.add(match[1]);
  const staged: string[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();
  for (const ref of refs) {
    if (!ref || /^(https?:|data:|mailto:|tel:|#|\/\/)/i.test(ref)) continue;
    const clean = ref.split(/[?#]/)[0];
    if (!clean) continue;
    if (clean.startsWith('/')) {
      skipped.push(ref);
      continue;
    }
    const abs = resolve(htmlDir, clean);
    if (!(abs === root || abs.startsWith(root + sep)) || !existsSync(abs) || !statSync(abs).isFile() || seen.has(abs)) continue;
    seen.add(abs);
    const rel = abs.slice(root.length + 1);
    if (isNeverStaged(rel)) {
      skipped.push(rel);
      continue;
    }
    staged.push(rel);
  }
  return { staged: staged.sort(), skipped };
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

const USAGE = 'Usage: bun stage-publish-set.ts --variants-dir <dir> --round <n> --out <deliverable_dir>/_lens-publish/round-NNN/ [--state <state.md>]';

if (import.meta.main) {
  let args: Record<string, string>;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    process.exit(2);
  }
  const variantsDir = args['variants-dir'] ? resolve(args['variants-dir']) : undefined;
  const out = args.out;
  const roundText = args.round ?? '';
  const round = /^\d+$/.test(roundText) ? Number.parseInt(roundText, 10) : NaN;
  if (!variantsDir || !existsSync(variantsDir) || !out || !Number.isInteger(round) || round < 1) {
    console.error(USAGE);
    process.exit(2);
  }
  const htmlFiles = intendedHtmlFiles(variantsDir, round, args.state);
  if (htmlFiles.length === 0) {
    console.error(round === 1 ? `No variant-*.html files found in ${variantsDir}` : `final.html not found in ${variantsDir}`);
    process.exit(1);
  }
  if (!existsSync(join(variantsDir, 'index.html'))) {
    console.error(`Gallery index.html missing in ${variantsDir}; run generate-gallery.ts first`);
    process.exit(1);
  }
  const staged = new Set<string>(['index.html', ...htmlFiles]);
  if (existsSync(join(variantsDir, '_font-delivery.json'))) staged.add('_font-delivery.json');
  const skipped: string[] = [];
  for (const file of ['index.html', ...htmlFiles]) {
    const refs = file === 'index.html'
      ? localAssetRefs(readFileSync(join(variantsDir, file), 'utf8'), variantsDir, variantsDir)
      : { staged: mockupDependencyFiles(join(variantsDir, file), variantsDir).filter((path) => path !== join(variantsDir, file)).map((path) => relative(variantsDir, path)), skipped: [] };
    // The gallery's HTML refs are variant links already covered by intent;
    // only its non-HTML assets (e.g. a presentation logo) are staged.
    const stagedRefs = file === 'index.html' ? refs.staged.filter((rel) => !rel.toLowerCase().endsWith('.html')) : refs.staged;
    for (const rel of stagedRefs) {
      if (isNeverStaged(rel)) skipped.push(rel);
      else staged.add(rel);
    }
    skipped.push(...refs.skipped);
  }
  mkdirSync(dirname(out), { recursive: true });
  const temp = mkdtempSync(join(dirname(out), '.stage-'));
  try {
    for (const rel of staged) {
      const target = join(temp, rel);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(join(variantsDir, rel), target);
    }
    rmSync(out, { recursive: true, force: true });
    renameSync(temp, out);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  console.log(JSON.stringify({ ok: true, out, staged: [...staged].sort(), skipped }, null, 2));
}
