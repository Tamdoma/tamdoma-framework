import { afterAll, test, expect } from 'bun:test';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { networkControlRoot } from '../lib/network-paths';
import {
  currentSnapshot,
  deployedSnapshotRoot,
  publishSnapshot,
  type SnapshotMeta
} from '../lib/deployed-snapshot';

const project = createTempProjectRoot('deployed-snapshot-');
const networkId = 'deployed-snapshot-2026-q2';
const siteId = 'site-1';
const snapshotRoot = deployedSnapshotRoot(networkId, siteId);
const siteRoot = join(project.root, 'artifact', networkId, siteId);
afterAll(() => project.cleanup());

const hex = (ch: string): string => ch.repeat(64);

function put(relPath: string, content: string): void {
  const target = join(siteRoot, relPath);
  mkdirSync(join(target, '..'), { recursive: true });
  writeFileSync(target, content);
}

function resetSite(): void {
  rmSync(siteRoot, { recursive: true, force: true });
  rmSync(snapshotRoot, { recursive: true, force: true });
  put('01-persona/persona.json', '{"a":1}');
  put('07-build/build-record.json', '{"built":true}');
  put('09-deploy/deploy_pending.json', '{"pending":true}');
  put('09-maintenance/notes.json', '{"old":true}');
}

function metaFor(revision: string, deployedAt: string): Omit<SnapshotMeta, 'tree_hash'> {
  return {
    revision,
    dist_tree_hash: hex('d'),
    version_id: 'v-' + revision.slice(0, 4),
    deployed_at: deployedAt
  };
}

function revisionTreeFiles(revisionDir: string): string[] {
  const treeRoot = join(revisionDir, 'tree');
  if (!existsSync(treeRoot)) return [];
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) out.push(relative(treeRoot, full).split(sep).join('/'));
    }
  };
  walk(treeRoot);
  return out;
}

function hashTreeRel(treeRoot: string): string {
  const entries = revisionTreeFiles(join(treeRoot, '..'))
    .map((relPath) => relPath + ':' + createHash('sha256').update(readFileSync(join(treeRoot, relPath), 'utf8')).digest('hex'))
    .sort();
  return createHash('sha256').update(entries.join('\n')).digest('hex');
}

function handPlantRevision(revision: string, files: Record<string, string>, meta: Omit<SnapshotMeta, 'tree_hash'>): string {
  const revisionDir = join(snapshotRoot, 'revisions', revision);
  for (const [rel, content] of Object.entries(files)) {
    const target = join(revisionDir, 'tree', rel);
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, content);
  }
  const metaFull: SnapshotMeta = { ...meta, tree_hash: hashTreeRel(join(revisionDir, 'tree')) };
  writeFileSync(join(revisionDir, 'snapshot.json'), JSON.stringify(metaFull));
  return metaFull.tree_hash;
}

async function captureHalt(action: () => Promise<unknown>): Promise<string> {
  try {
    await action();
    return '';
  } catch (error) {
    return (error as Error).message;
  }
}

test('deployedSnapshotRoot resolves under the network control root and currentSnapshot is null when absent', async () => {
  rmSync(snapshotRoot, { recursive: true, force: true });
  expect(snapshotRoot).toBe(join(networkControlRoot(networkId), 'deployed', siteId));
  expect(await currentSnapshot(networkId, siteId)).toBeNull();
});

test('publishSnapshot writes revision layout, moves current.json to the new revision, and removes old revisions', async () => {
  resetSite();
  const first = await publishSnapshot(networkId, siteId, siteRoot, metaFor(hex('1'), '2026-05-10T00:00:00.000Z'));
  expect(existsSync(join(snapshotRoot, 'revisions', first.revision, 'tree'))).toBe(true);
  expect(existsSync(join(snapshotRoot, 'revisions', first.revision, 'snapshot.json'))).toBe(true);
  expect(JSON.parse(readFileSync(join(snapshotRoot, 'current.json'), 'utf8')).revision).toBe(first.revision);
  const current = await currentSnapshot(networkId, siteId);
  expect(current?.meta.revision).toBe(first.revision);
  expect(current?.tree_root).toBe(join(snapshotRoot, 'revisions', first.revision, 'tree'));

  put('04-content/new.json', 'added');
  const second = await publishSnapshot(networkId, siteId, siteRoot, metaFor(hex('2'), '2026-05-11T00:00:00.000Z'));
  expect(second.revision).toBe(hex('2'));
  expect(JSON.parse(readFileSync(join(snapshotRoot, 'current.json'), 'utf8')).revision).toBe(second.revision);
  expect(readdirSync(join(snapshotRoot, 'revisions'))).toEqual([second.revision]);
});

test('a crash after the directory rename and before the pointer swap leaves currentSnapshot on the first revision', async () => {
  resetSite();
  const first = await publishSnapshot(networkId, siteId, siteRoot, metaFor(hex('a'), '2026-05-10T00:00:00.000Z'));
  // simulate a crash: revisions/<rev2> is fully in place but current.json still names rev1
  const rev2 = hex('f');
  handPlantRevision(rev2, { '02-schema/schema.json': '{"v":2}' }, metaFor(rev2, '2026-05-11T00:00:00.000Z'));
  const current = await currentSnapshot(networkId, siteId);
  expect(current?.meta.revision).toBe(first.revision);
  expect(JSON.parse(readFileSync(join(snapshotRoot, 'current.json'), 'utf8')).revision).toBe(first.revision);
});

test('currentSnapshot halts SNAPSHOT_INVALID when a tree file is corrupted', async () => {
  resetSite();
  const first = await publishSnapshot(networkId, siteId, siteRoot, metaFor(hex('3'), '2026-05-10T00:00:00.000Z'));
  writeFileSync(join(snapshotRoot, 'revisions', first.revision, 'tree', '07-build', 'build-record.json'), '{"tampered":true}');
  const message = await captureHalt(() => currentSnapshot(networkId, siteId));
  expect(message).toContain('HALT: SNAPSHOT_INVALID');
});

test('snapshot.json never appears inside tree/', async () => {
  resetSite();
  const published = await publishSnapshot(networkId, siteId, siteRoot, metaFor(hex('4'), '2026-05-10T00:00:00.000Z'));
  const revisionDir = join(snapshotRoot, 'revisions', published.revision);
  expect(revisionTreeFiles(revisionDir)).not.toContain('snapshot.json');
  expect(existsSync(join(revisionDir, 'snapshot.json'))).toBe(true);
  expect(existsSync(join(revisionDir, 'tree', 'snapshot.json'))).toBe(false);
});

test('publishSnapshot leaves 09-deploy/deploy_pending.json and 09-maintenance out of tree/', async () => {
  resetSite();
  const published = await publishSnapshot(networkId, siteId, siteRoot, metaFor(hex('5'), '2026-05-10T00:00:00.000Z'));
  const files = revisionTreeFiles(join(snapshotRoot, 'revisions', published.revision));
  expect(files).toContain('07-build/build-record.json');
  expect(files).toContain('01-persona/persona.json');
  expect(files).not.toContain('09-deploy/deploy_pending.json');
  expect(files.some((f) => f.startsWith('09-maintenance/'))).toBe(false);
  expect(existsSync(join(siteRoot, '09-deploy', 'deploy_pending.json'))).toBe(true);
});
