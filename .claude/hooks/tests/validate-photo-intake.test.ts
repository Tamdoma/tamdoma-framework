/**
 * Photo intake approval gate tests (U2: C3-refusal, C4, C5-hold).
 *
 * Drives the real resolveCheckpointGate({action: 'approve'}) path in-process
 * against a temp project root (hook-state.test.ts pattern). Optimizer results
 * are produced by the real runPhotoIntake on generated fixtures.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { beforeAll, beforeEach, expect, test } from 'bun:test';
import sharp from 'sharp';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { blueprintPhaseAfter, blueprintPhaseIndex } from './harness/state-fixtures';
import { runPhotoIntake } from '../../skills/_shared/scripts/photo-intake-optimizer';
import { RECIPE_VERSION as VIDEO_RECIPE_VERSION, VIDEO_MAP_REL } from '../../skills/_shared/scripts/video-intake-optimizer';

const sourceRoot = path.resolve(__dirname, '../../..');
let project: TempProjectRoot;
let tempRoot: string;
let hookState: typeof import('../infrastructure/hook-state');
let triage: typeof import('../infrastructure/residue-triage');

const ENTERED_AT = 1750000000000;
const BLUEPRINTS: [string, string][] = [
  ['website', 'local-business-website'],
  ['website', 'national-brand-website'],
  ['website', 'ecommerce-website'],
  ['landing-pages', 'advertising-landing-page']
];

beforeAll(() => {
  project = createTempProjectRoot('photo-intake-gate-');
  tempRoot = project.root;
  for (const subtree of [['workspaces', 'website'], ['workspaces', 'landing-pages'], ['extensions'], ['schemas']]) {
    fs.cpSync(path.join(sourceRoot, '.claude', ...subtree), path.join(tempRoot, '.claude', ...subtree), { recursive: true });
  }
});

const wsStatePath = (ws: string): string => path.join(tempRoot, '.spec', 'workspaces', ws, 'orchestrator', 'state.md');
const wsHookStatePath = (ws: string): string => path.join(tempRoot, '.spec', 'workspaces', ws, 'orchestrator', '.hook-state.json');
const rootStatePath = (): string => path.join(tempRoot, '.spec', 'orchestrator', 'state.md');

function resetCaches(): void {
  const paths = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  paths.resetWorkspaceCache();
}

function loadModules(): void {
  delete require.cache[require.resolve('../infrastructure/hook-state')];
  delete require.cache[require.resolve('../infrastructure/residue-triage')];
  hookState = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  triage = require('../infrastructure/residue-triage') as typeof import('../infrastructure/residue-triage');
}

function clearFiles(): void {
  for (const ws of ['website', 'landing-pages']) {
    for (const p of [wsStatePath(ws), wsHookStatePath(ws), wsHookStatePath(ws) + '.lock']) {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
  }
  if (fs.existsSync(rootStatePath())) fs.unlinkSync(rootStatePath());
  fs.rmSync(path.join(tempRoot, '.spec', 'shared'), { recursive: true, force: true });
  resetCaches();
}

function activateWorkspace(ws: string, blueprint: string): void {
  fs.mkdirSync(path.dirname(rootStatePath()), { recursive: true });
  fs.writeFileSync(rootStatePath(), `---\nmode: blueprint\nworkspace: ${ws}\n---\n`, 'utf8');
  const wsp = wsStatePath(ws);
  fs.mkdirSync(path.dirname(wsp), { recursive: true });
  fs.writeFileSync(wsp, `---\nmode: blueprint\nblueprint: ${blueprint}\nphase: info-gathering\ncurrent_phase_index: ${blueprintPhaseIndex(blueprint, 'info-gathering')}\nphase_entered_at: ${ENTERED_AT}\nactive_skill: \nblocked: false\n---\n`, 'utf8');
  resetCaches();
}

function armInfoGate(blueprint: string): void {
  hookState.setCheckpointGate({ blueprint, phase: 'info-gathering', phaseIndex: blueprintPhaseIndex(blueprint, 'info-gathering'), skill: 'manual' });
}

const solidPng = (seed: number): Promise<Buffer> =>
  sharp({ create: { width: 20, height: 20, channels: 3, background: { r: seed, g: seed + 1, b: seed + 2 } } }).png().toBuffer();

function seedSource(rel: string, bytes: Buffer): void {
  const abs = path.join(tempRoot, '.spec/shared/business/media/photos', rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
}

/** The video intake step runs in the same info-gathering phase beside the
 * photo step (video-intake-optimizer leaf), so an approve-path fixture needs
 * its empty result on disk or the video gate refuses first. The refusal tests
 * still refuse on the missing photo result. */
function writeEmptyVideoMap(): void {
  const p = path.join(tempRoot, VIDEO_MAP_REL);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify({ revision: 'empty', recipe_version: VIDEO_RECIPE_VERSION, uses: [], holds: [] }), 'utf8');
}

beforeEach(() => {
  clearFiles();
  writeEmptyVideoMap();
  loadModules();
});

test('C4: approval refuses without a result in each of the four blueprints', () => {
  for (const [ws, blueprint] of BLUEPRINTS) {
    clearFiles();
    loadModules();
    activateWorkspace(ws, blueprint);
    armInfoGate(blueprint);
    const result = hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string; message?: string };
    expect(result.status, `${blueprint} refuses`).toBe('invalid-gate');
    expect(result.message ?? '', `${blueprint} names missing`).toMatch(/missing/);
  }
});

test('C4: package-qualified blueprint approvals require a photo result', () => {
  for (const [ws, blueprint] of BLUEPRINTS) {
    clearFiles();
    loadModules();
    const qualified: string = `${ws}/${blueprint}`;
    activateWorkspace(ws, qualified);
    armInfoGate(qualified);
    const result: ReturnType<typeof hookState.resolveCheckpointGate> = hookState.resolveCheckpointGate({ action: 'approve' });
    expect(result.status, qualified).toBe('invalid-gate');
    expect(hookState.getCheckpointGate()).not.toBeNull();
  }
});

test('C4: stale results refuse, naming membership, source hash, recipe version and output hash', async () => {
  activateWorkspace('website', 'local-business-website');
  seedSource('a.png', await solidPng(1));
  await runPhotoIntake(tempRoot);
  const staleCase = async (mutate: () => void, pattern: RegExp, label: string): Promise<void> => {
    mutate();
    armInfoGate('local-business-website');
    const result = hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string; message?: string };
    expect(result.status, `${label} refuses`).toBe('invalid-gate');
    expect(result.message ?? '', `${label} names cause`).toMatch(pattern);
    await runPhotoIntake(tempRoot);
  };
  await staleCase(() => seedSource('new.png', Buffer.from('x')), /membership/, 'new file');
  fs.rmSync(path.join(tempRoot, '.spec/shared/business/media/photos/new.png'));
  await runPhotoIntake(tempRoot);
  await staleCase(() => seedSource('a.png', Buffer.from('changed-bytes')), /source hash/, 'changed source');
  seedSource('a.png', await solidPng(1));
  await runPhotoIntake(tempRoot);
  await staleCase(() => {
    const mapPath = path.join(tempRoot, '.spec/shared/business/media/web/photo-map.json');
    const map = JSON.parse(fs.readFileSync(mapPath, 'utf8')) as { recipe_version: string };
    map.recipe_version = '999';
    fs.writeFileSync(mapPath, JSON.stringify(map), 'utf8');
  }, /recipe version/, 'recipe version');
  await staleCase(() => {
    const treeDir = path.join(tempRoot, '.spec/shared/business/media/web/photos');
    const out = path.join(treeDir, fs.readdirSync(treeDir)[0]);
    const bytes = fs.readFileSync(out);
    bytes[0] = bytes[0] ^ 0xff;
    fs.writeFileSync(out, bytes);
  }, /output hash/, 'tampered output');
}, { timeout: 120000 });

test('C4: current result approves and advances', async () => {
  activateWorkspace('website', 'local-business-website');
  seedSource('a.png', await solidPng(2));
  await runPhotoIntake(tempRoot);
  armInfoGate('local-business-website');
  const result = hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string };
  expect(result.status).toBe('resolved');
  expect(hookState.getCheckpointGate()).toBeNull();
  const fm = fs.readFileSync(wsStatePath('website'), 'utf8');
  expect(fm).toContain(`phase: ${blueprintPhaseAfter('local-business-website', 'info-gathering')}`);
}, { timeout: 120000 });

test('C4: explicit no-photo result approves an empty intake', async () => {
  activateWorkspace('website', 'local-business-website');
  fs.mkdirSync(path.join(tempRoot, '.spec/shared/business/media/photos'), { recursive: true });
  await runPhotoIntake(tempRoot);
  armInfoGate('local-business-website');
  const result = hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string };
  expect(result.status).toBe('resolved');
}, { timeout: 120000 });

test('C3: unfinished run refuses approval and keeps the previous revision', async () => {
  activateWorkspace('website', 'local-business-website');
  seedSource('a.png', await solidPng(3));
  seedSource('b.png', await solidPng(4));
  await runPhotoIntake(tempRoot);
  const treeDir = path.join(tempRoot, '.spec/shared/business/media/web/photos');
  const beforeOutputs = fs.readdirSync(treeDir).sort();
  expect(beforeOutputs).toHaveLength(2);
  // Operator deletes a source without rerunning; a killed run left temp litter behind.
  fs.rmSync(path.join(tempRoot, '.spec/shared/business/media/photos/a.png'));
  fs.writeFileSync(path.join(treeDir, '.partial-junk.webp'), Buffer.from('junk'));
  fs.writeFileSync(path.join(tempRoot, '.spec/shared/business/media/web/.photo-map.json.new'), Buffer.from('junk'));
  armInfoGate('local-business-website');
  const result = hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string; message?: string };
  expect(result.status).toBe('invalid-gate');
  expect(result.message ?? '').toMatch(/stale|missing/);
  expect(fs.readdirSync(treeDir).filter((f) => !f.startsWith('.partial-')).sort()).toEqual(beforeOutputs);
}, { timeout: 120000 });

test('F4: post-switch interruption refuses approval until retired outputs are removed', async () => {
  activateWorkspace('website', 'local-business-website');
  seedSource('a.png', await solidPng(3));
  const previous: Awaited<ReturnType<typeof runPhotoIntake>> = await runPhotoIntake(tempRoot);
  const sourceDir: string = path.join(tempRoot, '.spec/shared/business/media/photos');
  fs.renameSync(path.join(sourceDir, 'a.png'), path.join(sourceDir, 'b.png'));
  const marker: string = 'fs.renameSync(newMapPath, mapPath);';
  const original: string = fs.readFileSync(path.join(sourceRoot, '.claude/skills/_shared/scripts/photo-intake-optimizer.ts'), 'utf8');
  expect(original.includes(marker)).toBe(true);
  const killerPath: string = path.join(tempRoot, 'photo-intake-kill.ts');
  fs.writeFileSync(killerPath, original
    .replace("from 'sharp'", `from ${JSON.stringify(require.resolve('sharp'))}`)
    .replace(marker, marker + '\nprocess.exit(77);'));
  try {
    const proc: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync(['bun', killerPath, '--spec-root', tempRoot], { stdout: 'pipe', stderr: 'pipe' });
    expect(proc.exitCode).toBe(77);
    expect(fs.existsSync(path.join(tempRoot, previous.map.entries[0].output_path))).toBe(true);
    armInfoGate('local-business-website');
    const held: ReturnType<typeof hookState.resolveCheckpointGate> = hookState.resolveCheckpointGate({ action: 'approve' });
    expect(held.status).toBe('invalid-gate');
    expect(hookState.getCheckpointGate()).not.toBeNull();
    await runPhotoIntake(tempRoot);
    expect(fs.existsSync(path.join(tempRoot, previous.map.entries[0].output_path))).toBe(false);
    const released: ReturnType<typeof hookState.resolveCheckpointGate> = hookState.resolveCheckpointGate({ action: 'approve' });
    expect(released.status).toBe('resolved');
  } finally {
    fs.rmSync(killerPath);
  }
}, { timeout: 120000 });

test('C5: unsupported upload holds approval until the operator answers', async () => {
  activateWorkspace('website', 'local-business-website');
  seedSource('ok.png', await solidPng(5));
  seedSource('old.heic', Buffer.from('not-a-real-heic-file'));
  await runPhotoIntake(tempRoot);
  armInfoGate('local-business-website');
  const held = hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string; message?: string };
  expect(held.status).toBe('invalid-gate');
  expect(held.message ?? '').toMatch(/old\.heic/);
  const problems = triage.readTriageProblems();
  expect(problems).toHaveLength(1);
  expect(problems[0].location).toBe('.spec/shared/business/media/photos/old.heic');
  expect(problems[0].evidence).toMatch(/export as JPEG/);
  const answer = triage.recordAnswer(problems[0].problem_id, 'good enough', 'proceed without it', 'operator', { phase: 'info-gathering', enteredAt: ENTERED_AT });
  expect((answer as { refused?: boolean }).refused).toBeUndefined();
  armInfoGate('local-business-website');
  const released = hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string };
  expect(released.status).toBe('resolved');
}, { timeout: 120000 });

test('C5: a fix answer holds until the pool is repaired and rerun', async () => {
  activateWorkspace('website', 'local-business-website');
  seedSource('ok.png', await solidPng(6));
  seedSource('old.heic', Buffer.from('not-a-real-heic-file'));
  await runPhotoIntake(tempRoot);
  armInfoGate('local-business-website');
  expect((hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string }).status).toBe('invalid-gate');
  const problems = triage.readTriageProblems();
  triage.recordAnswer(problems[0].problem_id, 'fix', 'export it', 'operator', { phase: 'info-gathering', enteredAt: ENTERED_AT });
  armInfoGate('local-business-website');
  expect((hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string }).status).toBe('invalid-gate');
  fs.rmSync(path.join(tempRoot, '.spec/shared/business/media/photos/old.heic'));
  seedSource('old.jpg', await sharp({ create: { width: 20, height: 20, channels: 3, background: { r: 1, g: 1, b: 1 } } }).jpeg().toBuffer());
  await runPhotoIntake(tempRoot);
  armInfoGate('local-business-website');
  expect((hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string }).status).toBe('resolved');
}, { timeout: 120000 });

test('C5: an unsupported-only pool never passes as an empty-intake success', async () => {
  activateWorkspace('website', 'local-business-website');
  seedSource('old.heic', Buffer.from('not-a-real-heic-file'));
  await runPhotoIntake(tempRoot);
  armInfoGate('local-business-website');
  const held = hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string; message?: string };
  expect(held.status).toBe('invalid-gate');
  expect(held.message ?? '').toMatch(/old\.heic/);
  const problems = triage.readTriageProblems();
  expect(problems).toHaveLength(1);
  triage.recordAnswer(problems[0].problem_id, 'good enough', 'proceed without it', 'operator', { phase: 'info-gathering', enteredAt: ENTERED_AT });
  armInfoGate('local-business-website');
  expect((hookState.resolveCheckpointGate({ action: 'approve' }) as { status: string }).status).toBe('resolved');
}, { timeout: 120000 });
