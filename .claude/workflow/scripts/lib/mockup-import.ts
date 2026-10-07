#!/usr/bin/env bun
// Dependency-closure snapshotter for 'select-mockup.ts import'.
//
// Walks the local references of an outside entry file (HTML attrs, srcset
// candidates, url() in HTML and in copied CSS, static imports in copied
// .js/.mjs — recursively), copies the closure into a staging dir under the
// mockups dir preserving the source-root-relative layout, then atomically
// renames it into <variantsDir>/imported/<slug>-<hash8>/. Copied bytes are
// never rewritten. Unresolvable local refs, escapes above sourceRoot, and
// missing files refuse; the caller decides the exit.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';

/** A refused import; .code carries the SELECT_MOCKUP_* refusal for the caller. */
export class ImportRefusal extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ImportRefusal';
  }
}

// Never local: remote schemes, data:, mailto:, tel:, bare '#frag', protocol-//.
// Matches the ref set in active-set.ts selectedArtifactDeps.
const NON_LOCAL = /^(https?:|data:|mailto:|tel:|#|\/\/)/i;

function htmlRefs(text: string): string[] {
  const refs = new Set<string>();
  for (const m of text.matchAll(/(?:src|href|poster|action)\s*=\s*["']([^"']+)["']/gi)) refs.add(m[1]);
  for (const m of text.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) {
    for (const part of m[1].split(',')) refs.add(part.trim().split(/\s+/)[0]);
  }
  for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.add(m[1]);
  return [...refs];
}

const CSS_EXTENSIONS = new Set(['.css']);
const HTML_EXTENSIONS = new Set(['.html', '.htm']);
const JS_EXTENSIONS = new Set(['.js', '.mjs']);

function jsRefs(text: string): string[] {
  const refs = new Set<string>();
  for (const m of text.matchAll(/\bfrom\s*["']([^"']+)["']/g)) refs.add(m[1]);
  for (const m of text.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) refs.add(m[1]);
  for (const m of text.matchAll(/\bimport\s*["']([^"']+)["']/g)) refs.add(m[1]);
  return [...refs];
}

// Refs for one copied file, by extension: HTML takes the attr/srcset/url()
// set, CSS takes url() refs (which covers @import url(...)), JS takes static
// imports. JS only counts .//-prefixed module specifiers as local; bare
// specifiers are not filesystem paths.
function refsFor(fileAbs: string): string[] {
  const ext = extname(fileAbs).toLowerCase();
  const text = readFileSync(fileAbs, 'utf8');
  if (HTML_EXTENSIONS.has(ext)) return htmlRefs(text);
  if (CSS_EXTENSIONS.has(ext)) {
    const refs = new Set<string>();
    for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.add(m[1]);
    return [...refs];
  }
  if (JS_EXTENSIONS.has(ext)) return jsRefs(text).filter((ref) => ref.startsWith('.') || ref.startsWith('/'));
  return [];
}

const isUnder = (target: string, dir: string): boolean =>
  target === dir || target.startsWith(dir + sep);

// Queue + copy loop: resolve each local ref (relative against the referring
// file's dir, root-absolute against sourceRoot, ?/# stripped for resolution),
// copy to the same sourceRoot-relative spot in the staging dir, and recurse
// into copied css/js/html. Returns the sorted rel:sha256 manifest.
function copyClosure(entryAbs: string, sourceRoot: string, stageDir: string): string[] {
  const queue = [entryAbs];
  const seen = new Set<string>();
  const manifest: string[] = [];
  while (queue.length > 0) {
    const fileAbs = queue.shift() as string;
    const realAbs = realpathSync(fileAbs);
    if (!isUnder(realAbs, sourceRoot)) {
      throw new ImportRefusal(
        'SELECT_MOCKUP_IMPORT_ESCAPE',
        fileAbs + ' resolves outside --source-root ' + sourceRoot,
      );
    }
    if (seen.has(realAbs)) continue;
    seen.add(realAbs);
    const stageRel = relative(sourceRoot, realAbs);
    const target = join(stageDir, stageRel);
    mkdirSync(dirname(target), { recursive: true });
    const bytes = readFileSync(realAbs);
    copyFileSync(realAbs, target);
    manifest.push(stageRel + ':' + createHash('sha256').update(bytes).digest('hex'));
    for (const ref of refsFor(realAbs)) {
      if (NON_LOCAL.test(ref)) continue;
      const clean = ref.split(/[?#]/)[0];
      if (clean === '') continue;
      const resolved = clean.startsWith('/')
        ? resolve(sourceRoot, '.' + clean)
        : resolve(dirname(fileAbs), clean);
      if (!isUnder(resolved, sourceRoot)) {
        throw new ImportRefusal(
          'SELECT_MOCKUP_IMPORT_ESCAPE',
          ref + ' in ' + fileAbs + ' resolves outside --source-root ' + sourceRoot,
        );
      }
      if (!existsSync(resolved) || !statSync(resolved).isFile()) {
        throw new ImportRefusal(
          'SELECT_MOCKUP_IMPORT_UNRESOLVED',
          ref + ' in ' + fileAbs + ' resolves to missing local file ' + resolved,
        );
      }
      queue.push(resolved);
    }
  }
  return manifest.sort();
}

export interface ImportResult {
  artifactAbs: string;
  snapshotDir: string;
}

/**
 * Stage the closure of entryAbs and rename it into
 * <variantsDir>/imported/<slug>-<hash8>/ (content-bound hash: same bytes land
 * on the same name, so a rerun reuses the snapshot). The staging dir is
 * removed on success and failure.
 */
export function stageImport(entryArg: string, sourceRootArg: string, variantsDir: string): ImportResult {
  const rootArg = resolve(sourceRootArg);
  if (!existsSync(rootArg) || !statSync(rootArg).isDirectory()) {
    throw new ImportRefusal('SELECT_MOCKUP_SOURCE_ROOT', '--source-root is not a directory: ' + sourceRootArg);
  }
  const sourceRoot = realpathSync(rootArg);
  const entryAbs = resolve(entryArg);
  if (!existsSync(entryAbs) || !statSync(entryAbs).isFile()) {
    throw new ImportRefusal('SELECT_MOCKUP_ARTIFACT_MISSING', 'import source not found: ' + entryArg);
  }
  if (isUnder(entryAbs, variantsDir)) {
    throw new ImportRefusal(
      'SELECT_MOCKUP_ALREADY_INSIDE',
      entryArg + ' is already under the mockups dir ' + variantsDir + '; use select',
    );
  }
  const slug = basename(entryAbs).replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'import';
  const stageDir = mkdtempSync(join(variantsDir, '.stage-'));
  try {
    const manifest = copyClosure(entryAbs, sourceRoot, stageDir);
    const hash8 = createHash('sha256').update(manifest.join('\n')).digest('hex').slice(0, 8);
    const parent = join(variantsDir, 'imported');
    mkdirSync(parent, { recursive: true });
    const snapshotDir = join(parent, slug + '-' + hash8);
    rmSync(snapshotDir, { recursive: true, force: true });
    renameSync(stageDir, snapshotDir);
    return { artifactAbs: join(snapshotDir, relative(sourceRoot, realpathSync(entryAbs))), snapshotDir };
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }
}
