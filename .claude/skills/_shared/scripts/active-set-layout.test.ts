import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { readActiveSet, type ActiveSetResult } from './active-set';

// One mockups layout: deliverables/design/mockups/<project>/. A plan-less
// flat mockups dir halts naming the project path; every other dir keeps its
// active set.

const EXPECTED_PROJECT_PATH = 'deliverables/design/mockups/<project>/';
const CLI = join(process.cwd(), '.claude/skills/_shared/scripts/active-set.ts');

interface Fixture { root: string; flat: string; project: string; state: string }

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function withFixture(run: (fixture: Fixture) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'active-set-layout-'));
  const workspace: string = join(root, '.spec', 'workspaces', 'website');
  const flat: string = join(workspace, 'deliverables', 'design', 'mockups');
  const fixture: Fixture = { root, flat, project: join(flat, 'proj'), state: join(root, 'missing-state.md') };
  try {
    write(join(flat, 'variant-01.html'), '<html><body>flat</body></html>');
    write(join(fixture.project, 'variant-01.html'), '<html><body>project</body></html>');
    run(fixture);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// Typed halt: an Error carrying code MOCKUPS_FLAT_DIR. Returns its message.
function haltMessage(run: () => ActiveSetResult): string {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof Error && (error as Error & { code?: string }).code === 'MOCKUPS_FLAT_DIR') return error.message;
    throw error;
  }
  throw new Error('expected the flat mockups dir to halt; it returned an active set');
}

test('a plan-less flat mockups dir halts naming deliverables/design/mockups/<project>/', (): void => {
  withFixture(({ flat, state }: Fixture): void => {
    expect(haltMessage(() => readActiveSet({ variantsDir: flat, statePath: state }))).toContain(EXPECTED_PROJECT_PATH);
  });
});

test('the active-set CLI on a plan-less flat dir exits non-zero naming the project path', (): void => {
  withFixture(({ flat, state }: Fixture): void => {
    const result = spawnSync('bun', [CLI, '--variants-dir', flat, '--state', state], { encoding: 'utf8' });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(EXPECTED_PROJECT_PATH);
  });
});

test('an explicit assignments path on the flat dir is honoured, no halt', (): void => {
  withFixture(({ root, flat, state }: Fixture): void => {
    const plan: string = join(root, 'elsewhere', '_variant-assignments.yaml');
    write(plan, 'variants:\n  - {id: variant-01, path: variant-01.html}\n');
    const result: ActiveSetResult = readActiveSet({ variantsDir: flat, assignmentsPath: plan, statePath: state });
    expect(result.artifacts.map((artifact) => artifact.path)).toEqual(['variant-01.html']);
  });
});

test('a flat dir holding its own plan keeps today\'s active set, no halt', (): void => {
  withFixture(({ flat, state }: Fixture): void => {
    write(join(flat, '_variant-assignments.yaml'), 'variants:\n  - {id: variant-01, path: variant-01.html}\n');
    const result: ActiveSetResult = readActiveSet({ variantsDir: flat, statePath: state });
    expect(result.artifacts.map((artifact) => artifact.path)).toEqual(['variant-01.html']);
  });
});

test('a plan-less project dir (page mode) keeps today\'s empty set, no halt', (): void => {
  withFixture(({ project, state }: Fixture): void => {
    expect(readActiveSet({ variantsDir: project, statePath: state })).toEqual({ selection: null, artifacts: [] });
  });
});

test('a project dir finds its workspace-derived plan', (): void => {
  withFixture(({ root, project, state }: Fixture): void => {
    write(join(root, '.spec', 'workspaces', 'website', 'context', 'design', 'proj', 'unit-specs', '_variant-assignments.yaml'), 'variants:\n  - {id: variant-01, path: variant-01.html}\n');
    const result: ActiveSetResult = readActiveSet({ variantsDir: project, statePath: state });
    expect(result.artifacts.map((artifact) => artifact.path)).toEqual(['variant-01.html']);
  });
});
