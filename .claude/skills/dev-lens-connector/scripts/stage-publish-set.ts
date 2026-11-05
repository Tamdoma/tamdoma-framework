#!/usr/bin/env bun
/**
 * Publish-set stager for connectors/publish Step 2.5.
 *
 * Copies the generated gallery index, the intended HTML for the round
 * (round 1: variant-*.html; loop rounds: final.html plus the extra_pages
 * record's pages at their served prefixes), the gallery's
 * _font-delivery.json note when present, and only the local
 * assets that HTML references into <deliverable_dir>/_lens-publish/round-NNN/.
 * Plans, briefs, _variant-review/, _lens-review/, Markdown, and YAML are
 * never staged. The staged directory is the Step 3 <publish_dir>.
 */
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { readActiveSet } from '../../_shared/scripts/active-set';
import { readMockupDependencies, fileReferenceAttribute, FILE_REFERENCE_SCALAR, FILE_REFERENCE_SRCSET } from '../../_shared/scripts/mockup-dependencies';

const NEVER_STAGED_EXTENSIONS = new Set(['.md', '.yaml', '.yml']);
const NEVER_STAGED_DIRS = new Set(['_variant-review', '_lens-review']);

export interface PublishPage { sourceRoot: string; sourcePage: string; servedPath: string }

// Malformed arguments or extra-pages records are usage errors (exit 2);
// content problems found while staging halt with exit 1.
export class PublishUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PublishUsageError';
  }
}

const SCHEME_REF: RegExp = /^[A-Za-z][A-Za-z0-9+.-]*:/;

interface ExtraPageEntry { root: string; prefix: string; pages: string[] }

// served_prefix → the fragment prepended to each page's path: '.' means the
// publish root (an empty fragment), 'pages' means 'pages/'.
function parseServedPrefix(value: unknown, field: string): string {
  if (typeof value !== 'string' || value === '') {
    throw new PublishUsageError(`${field} must be a non-empty relative directory`);
  }
  const prefix = value.replace(/\\/g, '/');
  if (prefix === '.') return '';
  if (prefix.startsWith('/') || prefix.startsWith('.') || prefix.startsWith('_')
    || SCHEME_REF.test(prefix) || prefix.split('/').includes('..')) {
    throw new PublishUsageError(`${field} ${value} must be a relative directory: no leading / or _, no scheme, no .. segment`);
  }
  return prefix.replace(/\/+$/, '') + '/';
}

function parseExtraPage(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.toLowerCase().endsWith('.html')
    || value.startsWith('/') || SCHEME_REF.test(value) || value.split('/').includes('..')) {
    throw new PublishUsageError(`${field} ${String(value)} must be a relative .html path: no leading /, no scheme, no .. segment`);
  }
  return value;
}

// extra-pages.json: [{root: string, served_prefix: string, pages: string[]}].
// Any malformed record is a usage error naming the file and entry index.
function readExtraPages(path: string): ExtraPageEntry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new PublishUsageError(`--extra-pages ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!Array.isArray(parsed)) {
    throw new PublishUsageError(`--extra-pages ${path}: expected an array of {root, served_prefix, pages} entries`);
  }
  return parsed.map((entry: unknown, index: number): ExtraPageEntry => {
    const field = `--extra-pages ${path} entry ${index}`;
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new PublishUsageError(`${field} must be an object`);
    }
    const record = entry as Record<string, unknown>;
    const unknown = Object.keys(record).find((key) => !['root', 'served_prefix', 'pages'].includes(key));
    if (unknown !== undefined) throw new PublishUsageError(`${field}.${unknown} is not supported`);
    if (typeof record.root !== 'string' || record.root === '') {
      throw new PublishUsageError(`${field}.root must be a non-empty path`);
    }
    if (!Array.isArray(record.pages)) {
      throw new PublishUsageError(`${field}.pages must be an array`);
    }
    return {
      root: resolve(record.root),
      prefix: parseServedPrefix(record.served_prefix, `${field}.served_prefix`),
      pages: record.pages.map((page) => parseExtraPage(page, `${field}.pages`))
    };
  });
}

// The pages a round publishes, in card order. Round 1 stages the recorded
// selection when the workspace carries one (variantsDir-relative path of the
// selected artifact, which need not match variant-* and may live in a nested
// snapshot dir); otherwise every declared planned artifact, including missing
// outputs. Loop rounds stage final.html first, then each extra_pages entry's
// pages at '<served_prefix>/<page>' in input order.
export function publishPages(variantsDir: string, round: number, extraPagesPath?: string, statePath?: string): PublishPage[] {
  const root = resolve(variantsDir);
  if (round === 1) {
    if (extraPagesPath !== undefined) {
      throw new PublishUsageError('--extra-pages names extra pages for loop rounds only; remove it for round 1');
    }
    const { artifacts } = readActiveSet({ variantsDir, statePath });
    return artifacts.map((artifact) => ({ sourceRoot: root, sourcePage: artifact.path, servedPath: artifact.path }));
  }
  if (!existsSync(join(root, 'final.html'))) return [];
  const pages: PublishPage[] = [{ sourceRoot: root, sourcePage: 'final.html', servedPath: 'final.html' }];
  if (extraPagesPath !== undefined) {
    for (const entry of readExtraPages(extraPagesPath)) {
      for (const page of entry.pages) {
        pages.push({ sourceRoot: entry.root, sourcePage: page, servedPath: entry.prefix + page });
      }
    }
  }
  return pages;
}

export function intendedHtmlFiles(variantsDir: string, round: number, extraPagesPath?: string, statePath?: string): string[] {
  // Round-1 callers predate extra pages: their third argument is the state path.
  const pages = round === 1
    ? publishPages(variantsDir, round, undefined, statePath ?? extraPagesPath)
    : publishPages(variantsDir, round, extraPagesPath, statePath);
  return pages.map((page) => page.servedPath);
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

// The full dependency closure of one page under its source root, including
// the page itself. A reference that climbs out of the root re-anchors at the
// root edge: the page is served mounted under its prefix, so '<root>/<x>' is
// the source of '<prefix>/<x>' no matter which segment the climb started
// from. A reference still outside after re-anchoring, or a missing member,
// halts naming the path.
function pageClosure(entry: string, sourceRoot: string): string[] {
  const found = new Set<string>();
  const walked = new Set<string>();
  const worklist: string[] = [resolve(entry)];
  while (worklist.length > 0) {
    const file = worklist.pop()!;
    if (walked.has(file)) continue;
    walked.add(file);
    for (const dependency of readMockupDependencies(file, sourceRoot)) {
      if (dependency.status === 'missing') {
        throw new Error(`${dependency.path} is missing under ${sourceRoot}`);
      }
      if (dependency.status === 'outside') {
        const reanchored = resolve(sourceRoot, relative(dirname(sourceRoot), dependency.path));
        if (!(reanchored === sourceRoot || reanchored.startsWith(sourceRoot + sep))) {
          throw new Error(`${dependency.path} is outside ${sourceRoot}`);
        }
        if (!walked.has(reanchored)) worklist.push(reanchored);
      } else {
        found.add(dependency.path);
      }
    }
  }
  return [...found].sort();
}

// The complete served-path → source-file map, fully built and checked before
// any copy. Halts name the offending path: a served path mapped to a different
// source file, a served path colliding with a variants_dir file, a missing or
// root-escaping dependency, or an .html file entering only through a closure.
function buildPublishMap(variantsDir: string, pages: PublishPage[]): { staged: Map<string, string>; skipped: string[] } {
  const staged = new Map<string, string>();
  const skipped: string[] = [];
  const register = (servedPath: string, sourceAbs: string): void => {
    const existing = staged.get(servedPath);
    if (existing !== undefined) {
      if (existing !== sourceAbs) {
        throw new Error(`served path ${servedPath} maps to both ${existing} and ${sourceAbs}`);
      }
      return;
    }
    const resident = join(variantsDir, servedPath);
    if (resolve(resident) !== sourceAbs && existsSync(resident)) {
      throw new Error(`served path ${servedPath} collides with variants_dir file ${resident}`);
    }
    staged.set(servedPath, sourceAbs);
  };
  register('index.html', join(variantsDir, 'index.html'));
  const fontNote = join(variantsDir, '_font-delivery.json');
  if (existsSync(fontNote)) register('_font-delivery.json', fontNote);
  for (const page of pages) {
    // The '<served_prefix>/' fragment: 'pages/' for 'pages/x.html', '' at the
    // publish root, so deps land at '<served_prefix>/<dep rel to sourceRoot>'.
    const prefix = page.servedPath.slice(0, page.servedPath.length - page.sourcePage.length);
    const entry = resolve(page.sourceRoot, page.sourcePage);
    register(page.servedPath, entry);
    for (const depAbs of pageClosure(entry, page.sourceRoot)) {
      if (depAbs === entry) continue;
      const rel = relative(page.sourceRoot, depAbs);
      if (isNeverStaged(rel)) {
        skipped.push(rel);
      } else if (rel.toLowerCase().endsWith('.html')) {
        throw new Error(`${rel} under ${page.sourceRoot} enters the publish set only as a dependency of ${page.servedPath}`);
      } else {
        register(prefix + rel, depAbs);
      }
    }
  }
  // The gallery's HTML refs are variant links already covered by intent;
  // only its non-HTML assets (e.g. a presentation logo) are staged.
  const refs = localAssetRefs(readFileSync(join(variantsDir, 'index.html'), 'utf8'), variantsDir, variantsDir);
  for (const rel of refs.staged) {
    if (!rel.toLowerCase().endsWith('.html')) register(rel, join(variantsDir, rel));
  }
  skipped.push(...refs.skipped);
  return { staged, skipped };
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

const USAGE = 'Usage: bun stage-publish-set.ts --variants-dir <dir> --round <n> --out <deliverable_dir>/_lens-publish/round-NNN/ [--state <state.md>] [--extra-pages <extra-pages.json>]';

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
  let pages: PublishPage[];
  try {
    pages = publishPages(variantsDir, round, args['extra-pages'], args.state);
  } catch (error) {
    if (error instanceof PublishUsageError) {
      console.error(error.message);
      console.error(USAGE);
      process.exit(2);
    }
    throw error;
  }
  if (pages.length === 0) {
    console.error(round === 1 ? `No variant-*.html files found in ${variantsDir}` : `final.html not found in ${variantsDir}`);
    process.exit(1);
  }
  if (!existsSync(join(variantsDir, 'index.html'))) {
    console.error(`Gallery index.html missing in ${variantsDir}; run generate-gallery.ts first`);
    process.exit(1);
  }
  let publish: { staged: Map<string, string>; skipped: string[] };
  try {
    publish = buildPublishMap(variantsDir, pages);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
  mkdirSync(dirname(out), { recursive: true });
  const temp = mkdtempSync(join(dirname(out), '.stage-'));
  try {
    for (const [rel, source] of publish.staged) {
      const target = join(temp, rel);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(source, target);
    }
    rmSync(out, { recursive: true, force: true });
    renameSync(temp, out);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  console.log(JSON.stringify({ ok: true, out, staged: [...publish.staged.keys()].sort(), skipped: publish.skipped }, null, 2));
}
