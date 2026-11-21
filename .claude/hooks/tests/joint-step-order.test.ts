import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

interface StepPage {
  sections: {
    steps: { steps: string[] };
  };
}

interface SplitStep {
  title: string;
  body?: string;
}

interface SplitStepPage {
  sections: {
    steps: { steps: [Required<SplitStep>, ...SplitStep[]] };
  };
}

const scripts: string = resolve(import.meta.dir, '../../skills/dev-build-astro/scripts');

function checkSteps(root: string, data: string, ...args: string[]): SpawnSyncReturns<string> {
  return spawnSync('bun', [
    join(scripts, 'check-extracted-entries.js'),
    '--data', data,
    '--writer', join(root, 'writer'),
    '--writer-manifest', join(root, 'writer-manifest.yaml'),
    '--composition', join(root, 'composition.json'),
    '--component-map', join(root, 'component-map.json'),
    '--manifest', join(root, 'manifest.yaml'),
    '--log', join(root, 'log.md'),
    '--asset-root', root,
    '--ia', join(root, 'ia.md'),
    ...args,
  ], { encoding: 'utf8' });
}

test('joint coverage cannot certify reversed steps from partial values', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'joint-step-order-'));
  try {
    cpSync(join(scripts, '../test/check-extracted-entries/fail-reordered-steps'), root, { recursive: true });
    const file: string = join(root, 'data/page.json');
    const page: StepPage = JSON.parse(readFileSync(file, 'utf8')) as StepPage;
    writeFileSync(file, JSON.stringify({
      ...page,
      sections: {
        ...page.sections,
        steps: {
          ...page.sections.steps,
          steps: ['Pressure-test', 'the line', 'Replace the', 'failed section', 'Isolate the', 'water supply'],
        },
      },
    }));
    const result: SpawnSyncReturns<string> = checkSteps(root, file);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('EVIDENCE plumbing steps unbound-unit steps#ordered-step-1');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('split step certification follows title then body regardless of JSON key order', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'split-step-fields-'));
  try {
    cpSync(join(scripts, '../test/check-extracted-entries/joined-step-order'), root, { recursive: true });
    const file: string = join(root, 'data/page-ok.json');
    const page: SplitStepPage = JSON.parse(readFileSync(file, 'utf8')) as SplitStepPage;
    const [first, ...remaining] = page.sections.steps.steps;

    page.sections.steps.steps = [{ body: first.body, title: first.title }, ...remaining];
    writeFileSync(file, JSON.stringify(page));
    const reordered: SpawnSyncReturns<string> = checkSteps(root, file, '--component-root', root);
    expect(reordered.stderr).toBe('');
    expect({ status: reordered.status, findings: reordered.stdout }).toEqual({ status: 0, findings: '' });

    page.sections.steps.steps = [{ body: first.title, title: first.body }, ...remaining];
    writeFileSync(file, JSON.stringify(page));
    const swapped: SpawnSyncReturns<string> = checkSteps(root, file, '--component-root', root);
    expect(swapped.stderr).toBe('');
    expect(swapped.status).toBe(1);
    expect(swapped.stdout).toContain('broken-relation steps#ordered-step-1');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
