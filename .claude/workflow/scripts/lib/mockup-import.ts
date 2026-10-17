#!/usr/bin/env bun
// Dependency-closure snapshotter for 'select-mockup.ts import'.
//
// Walks the local references of an outside entry file (HTML attrs, srcset
// candidates, url() in HTML and in copied CSS, static imports in copied
// .js/.mjs — recursively), copies the closure into a staging dir under the
// mockups dir preserving the source-root-relative layout, then atomically
// renames it into <variantsDir>/imported/<slug>-<hash8>/. Copied bytes are
// mapped to snapshot-relative URLs with query/fragment suffixes retained.
// Navigation references (page links, canonical/alternate links, form
// destinations) are never demanded nor rewritten; unresolvable local
// resource refs, escapes above sourceRoot, and missing files refuse;
// the caller decides the exit.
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
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { MockupDependencyError, mapMockupReferences, mockupDependencyFiles } from '../../../skills/_shared/scripts/mockup-dependencies';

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

const isUnder = (target: string, dir: string): boolean =>
  target === dir || target.startsWith(dir + sep);

// Queue + copy loop: resolve each local ref (relative against the referring
// file's dir, root-absolute against sourceRoot, ?/# stripped for resolution),
// copy to the same sourceRoot-relative spot in the staging dir, and recurse
// into copied css/js/html. Returns the sorted rel:sha256 manifest.
function copyClosure(entryAbs: string, sourceRoot: string, stageDir: string): string[] {
  const files: string[] = mockupDependencyFiles(entryAbs, sourceRoot);
  return files.map((file: string): string => {
    const stageRel: string = relative(sourceRoot, file);
    const target: string = join(stageDir, stageRel);
    mkdirSync(dirname(target), { recursive: true });
    const extension: string = extname(file).toLowerCase();
    if (['.html', '.htm', '.css', '.js', '.mjs'].includes(extension)) {
      const mapped: string = mapMockupReferences(readFileSync(file, 'utf8'), extension, (ref: string): string => {
        if (!ref.startsWith('/') || ref.startsWith('//')) return ref;
        const clean: string = ref.split(/[?#]/)[0];
        const relativePath: string = relative(dirname(file), resolve(sourceRoot, '.' + clean)).split(sep).join('/');
        return (relativePath.startsWith('.') ? relativePath : './' + relativePath) + ref.slice(clean.length);
      });
      writeFileSync(target, mapped);
    } else {
      copyFileSync(file, target);
    }
    return stageRel + ':' + createHash('sha256').update(readFileSync(target)).digest('hex');
  }).sort();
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
  const entryPath: string = resolve(entryArg);
  if (!existsSync(entryPath) || !statSync(entryPath).isFile()) {
    throw new ImportRefusal('SELECT_MOCKUP_ARTIFACT_MISSING', 'import source not found: ' + entryArg);
  }
  const entryAbs: string = realpathSync(entryPath);
  if (isUnder(entryAbs, variantsDir)) {
    throw new ImportRefusal(
      'SELECT_MOCKUP_ALREADY_INSIDE',
      entryArg + ' is already under the mockups dir ' + variantsDir + '; use select',
    );
  }
  const slug = basename(entryPath).replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'import';
  const stageDir = mkdtempSync(join(variantsDir, '.stage-'));
  try {
    const manifest = copyClosure(entryAbs, sourceRoot, stageDir);
    const hash8 = createHash('sha256').update(manifest.join('\n')).digest('hex').slice(0, 8);
    const parent = join(variantsDir, 'imported');
    mkdirSync(parent, { recursive: true });
    const snapshotDir = join(parent, slug + '-' + hash8);
    rmSync(snapshotDir, { recursive: true, force: true });
    renameSync(stageDir, snapshotDir);
    return { artifactAbs: join(snapshotDir, relative(sourceRoot, entryAbs)), snapshotDir };
  } catch (error) {
    if (error instanceof MockupDependencyError) {
      throw new ImportRefusal('SELECT_MOCKUP_IMPORT_' + error.code, error.message);
    }
    throw error;
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }
}
