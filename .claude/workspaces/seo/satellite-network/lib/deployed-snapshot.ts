import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { rootSpecDir } from '../../../../hooks/infrastructure/paths';
import { networkControlRootIn } from './network-paths';

export interface SnapshotMeta {
  revision: string;
  dist_tree_hash: string;
  tree_hash: string;
  version_id: string | null;
  deployed_at: string;
}

function halt(code: string, detail: string): never {
  throw new Error(`HALT: ${code}: ${detail}`);
}

export function deployedSnapshotRootIn(specRoot: string, networkId: string, siteId: string): string {
  return join(networkControlRootIn(specRoot, networkId), 'deployed', siteId);
}

export function deployedSnapshotRoot(networkId: string, siteId: string): string {
  return deployedSnapshotRootIn(rootSpecDir(), networkId, siteId);
}
// layout under it: revisions/<revision>/tree/ (the site artifact root except 09-maintenance/ and 09-deploy/deploy_pending.json),
// revisions/<revision>/snapshot.json (SnapshotMeta), current.json { revision }

function sha256(input: string | Buffer): string {
  return createHash('sha256').update(input).digest('hex');
}

function walkFiles(rootPath: string): string[] {
  if (!existsSync(rootPath)) return [];
  return readdirSync(rootPath, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(rootPath, entry.name);
    if (entry.isDirectory()) return walkFiles(fullPath);
    return statSync(fullPath).isFile() ? [fullPath] : [];
  });
}

// D1: the snapshot byte format ('relpath:digest' lines) is distinct from the
// shared tree-hash format ('relpath NUL digest'); staged-tree verification must
// use this one.
export function snapshotTreeHash(rootPath: string, exclusions: readonly string[] = []): string {
  if (!existsSync(rootPath)) return sha256('');
  const excluded = (relPath: string): boolean =>
    exclusions.some((exclusion) => relPath === exclusion || relPath.startsWith(exclusion + '/'));
  const entries = walkFiles(rootPath)
    .map((filePath) => relative(rootPath, filePath).split(sep).join('/'))
    .filter((relPath) => !excluded(relPath))
    .map((relPath) => `${relPath}:${sha256(readFileSync(join(rootPath, relPath)))}`);
  return sha256(entries.sort().join('\n'));
}

function hashTree(rootPath: string): string {
  return snapshotTreeHash(rootPath);
}

interface SnapshotPointer {
  revision: string;
}

async function readMeta(revisionDir: string): Promise<SnapshotMeta> {
  const metaPath = join(revisionDir, 'snapshot.json');
  try {
    return JSON.parse(await readFile(metaPath, 'utf8')) as SnapshotMeta;
  } catch (error) {
    halt('SNAPSHOT_INVALID', `unreadable ${metaPath}: ${(error as Error).message}`);
  }
}

async function writeJsonAtomic(filePath: string, value: object): Promise<void> {
  await mkdir(join(filePath, '..'), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(value, null, 2)}\n`);
  const waits = [100, 500, 2000];
  for (let attempt = 0; attempt <= waits.length; attempt += 1) {
    try {
      await rename(tempPath, filePath);
      return;
    } catch (error) {
      if (attempt === waits.length) throw error;
      await Bun.sleep(waits[attempt]);
    }
  }
}

export async function currentSnapshot(networkId: string, siteId: string): Promise<{ meta: SnapshotMeta; tree_root: string } | null> {
  const root = deployedSnapshotRoot(networkId, siteId);
  const pointerPath = join(root, 'current.json');
  if (!existsSync(pointerPath)) return null;
  let pointer: SnapshotPointer;
  try {
    pointer = JSON.parse(await readFile(pointerPath, 'utf8')) as SnapshotPointer;
  } catch (error) {
    halt('SNAPSHOT_INVALID', `unreadable ${pointerPath}: ${(error as Error).message}`);
  }
  const revisionDir = join(root, 'revisions', pointer.revision);
  const meta = await readMeta(revisionDir);
  const treeRoot = join(revisionDir, 'tree');
  const actual = hashTree(treeRoot);
  if (actual !== meta.tree_hash) {
    halt('SNAPSHOT_INVALID', `${treeRoot}: hash ${actual} differs from snapshot.json tree_hash ${meta.tree_hash}`);
  }
  return { meta, tree_root: treeRoot };
}

export async function publishSnapshot(
  networkId: string,
  siteId: string,
  siteRoot: string,
  meta: Omit<SnapshotMeta, 'tree_hash'>
): Promise<SnapshotMeta> {
  return publishSnapshotIn(rootSpecDir(), networkId, siteId, siteRoot, meta);
}

export async function publishSnapshotIn(
  specRoot: string,
  networkId: string,
  siteId: string,
  siteRoot: string,
  meta: Omit<SnapshotMeta, 'tree_hash'>
): Promise<SnapshotMeta> {
  const root = deployedSnapshotRootIn(specRoot, networkId, siteId);
  const revisionsDir = join(root, 'revisions');
  const revisionDir = join(revisionsDir, meta.revision);
  const tempDir = join(revisionsDir, `${meta.revision}.tmp-${process.pid}`);
  await rm(tempDir, { recursive: true, force: true });
  await cp(siteRoot, join(tempDir, 'tree'), {
    recursive: true,
    filter: (source: string): boolean => {
      const relPath = relative(siteRoot, source).split(sep).join('/');
      return relPath !== '09-maintenance' && relPath !== '09-deploy/deploy_pending.json';
    }
  });
  const full: SnapshotMeta = { ...meta, tree_hash: hashTree(join(tempDir, 'tree')) };
  await writeFile(join(tempDir, 'snapshot.json'), `${JSON.stringify(full, null, 2)}\n`);
  if (existsSync(revisionDir)) {
    await readMeta(revisionDir);
    await rm(tempDir, { recursive: true, force: true });
  } else {
    await rename(tempDir, revisionDir);
  }
  await writeJsonAtomic(join(root, 'current.json'), { revision: meta.revision } satisfies SnapshotPointer);
  for (const entry of await readdir(revisionsDir)) {
    if (entry !== meta.revision) {
      await rm(join(revisionsDir, entry), { recursive: true, force: true });
    }
  }
  return full;
}
