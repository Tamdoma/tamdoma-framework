import * as fs from 'node:fs';
import * as path from 'node:path';
import { copyTree, mkdirp, run, walkFiles } from './util';

// Framework evidence files and framework-only build helpers dropped from the
// package (plan D4). Basenames apply anywhere in the tree.
export const DROP_BASENAMES: ReadonlySet<string> = new Set([
  'manifest.yaml',
  'font-delivery.json',
  'csp-policy.json',
  '.indexability-intent.json',
  '.page-bindings.json',
  '.page-map.json',
  '.render-coverage-report.json',
  'build-origin.cjs',
  'page-map-writer.cjs',
  'lens-review-worker.mjs',
  'review-csp-contract.ts',
]);

// Evidence basenames the site build itself re-emits into dist/; they are
// skipped by the dist compare (plan D12) and are not scan terms, since a
// legitimate build script names them.
export const EVIDENCE_BASENAMES: ReadonlySet<string> = new Set([
  '.build-origin.json',
  '.page-map.json',
]);

const KEEP_DIRS = ['src', 'public', 'scripts', 'vendor'];
const KEEP_ROOT_FILES = new Set(['package.json', 'bun.lock', 'astro.config.mjs', 'wrangler.jsonc', '.gitignore']);

export const isEnvName = (basename: string): boolean => basename.startsWith('.env');
const isDropName = (basename: string): boolean => isEnvName(basename) || DROP_BASENAMES.has(basename);

// Keep-allowlist (plan D3): named dirs, named root files, tsconfig*, and
// non-dropped root script helpers the config/worker may require.
export const isKept = (rel: string): boolean => {
  const base = path.posix.basename(rel);
  if (isDropName(base)) return false;
  const top = rel.split('/')[0];
  if (rel.includes('/')) return KEEP_DIRS.includes(top);
  if (KEEP_ROOT_FILES.has(rel)) return true;
  if (/^tsconfig.*\.json$/.test(rel)) return true;
  return /\.(cjs|mjs|js)$/.test(rel);
};

export interface ExtractedArchive {
  files: string[];
  symlinks: { rel: string; target: string }[];
}

export const extractArchive = (repo: string, commit: string, project: string, dest: string): ExtractedArchive | { error: string } => {
  const probe = run('git', ['cat-file', '-e', commit + ':' + project], { cwd: repo });
  if (probe.status !== 0) {
    return { error: 'project path ' + project + ' absent at commit ' + commit };
  }
  mkdirp(dest);
  const tarFile = path.join(dest, '.archive.tar');
  const arch = run('git', ['archive', '-o', tarFile, commit + ':' + project], { cwd: repo });
  if (arch.status !== 0) return { error: 'git archive failed: ' + arch.stderr.trim() };
  const untar = run('tar', ['-xf', tarFile, '-C', dest]);
  fs.rmSync(tarFile, { force: true });
  if (untar.status !== 0) return { error: 'tar extract failed: ' + untar.stderr.trim() };
  const files: string[] = [];
  const symlinks: { rel: string; target: string }[] = [];
  for (const rel of walkFiles(dest)) {
    const full = path.join(dest, rel);
    if (fs.lstatSync(full).isSymbolicLink()) {
      symlinks.push({ rel, target: fs.readlinkSync(full) });
    } else {
      files.push(rel);
    }
  }
  return { files, symlinks };
};

export interface KeptTree {
  kept: string[];
  droppedFiles: string[];
  envFiles: string[];
}

// Allowlist+drop split of archive contents. Symlinks are always dropped.
export const splitKept = (archive: ExtractedArchive): KeptTree => {
  const kept: string[] = [];
  const droppedFiles: string[] = [];
  const envFiles: string[] = [];
  for (const rel of archive.files) {
    const base = path.posix.basename(rel);
    if (isEnvName(base)) envFiles.push(rel);
    if (isKept(rel)) kept.push(rel);
    else droppedFiles.push(rel);
  }
  for (const link of archive.symlinks) droppedFiles.push(link.rel);
  return {
    kept: kept.sort(),
    droppedFiles: droppedFiles.sort(),
    envFiles: envFiles.sort(),
  };
};

// Copy archive -> dest keeping only allowlisted regular files (drops env,
// symlinks, evidence, non-allowlisted).
export const materializeWork = (archiveDir: string, dest: string): void => {
  copyTree(archiveDir, dest, (rel, isDir) => {
    if (isDir) return true;
    return isKept(rel);
  });
};

// Copy archive -> dest keeping everything except .env* files and symlinks.
export const materializeOriginal = (archiveDir: string, dest: string): void => {
  copyTree(archiveDir, dest, (rel, isDir) => {
    if (isDir) return true;
    return !isEnvName(path.posix.basename(rel));
  });
};
