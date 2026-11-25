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
    steps: { steps: [Required<SplitStep>, Required<SplitStep>, ...SplitStep[]] };
  };
}

const scripts: string = resolve(import.meta.dir, '../../skills/dev-build-astro/scripts');
const splitStepFixture: string = join(scripts, '../test/check-extracted-entries/joined-step-order');

function checkSteps(root: string, data: string, ...args: string[]): SpawnSyncReturns<string> {
  return spawnSync('bun', [
    join(scripts, 'check-extracted-entries.js'),
    '--data', data,
    '--writer', join(root, 'landing_copy'),
    '--landing-census', join(root, 'landing_copy'), '--offer-slug', 'offer-a',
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
    expect(result.stdout).toContain('EVIDENCE landing-page steps unbound-unit steps#ordered-step-1');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('split step certification follows title then body regardless of JSON key order', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'split-step-fields-'));
  try {
    cpSync(splitStepFixture, root, { recursive: true });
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

test('shared H3 slices reject split steps rendered in reverse order', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'split-step-shared-source-'));
  try {
    cpSync(splitStepFixture, root, { recursive: true });
    const writer: string = join(root, 'landing_copy/landing-page.md');
    writeFileSync(writer, readFileSync(writer, 'utf8')
      .replace('## How It Works', '### How It Works')
      .replace('<!-- /section -->', '### Aftercare\n\nKeep the area clear.\n\n<!-- /section -->'));

    const component: string = 'comp-section-steps';
    const sections = ['steps--how-it-works', 'steps--aftercare'].map((consumer: string, index: number) => ({
      order: index + 1,
      component,
      content_source: 'steps',
      consumer,
      binding: { consumer_id: consumer, sources: ['steps'], component, shown: ['heading', 'steps'] },
    }));
    writeFileSync(join(root, 'composition.json'), JSON.stringify({ $schema: 'composition-v1', sections }));

    const file: string = join(root, 'data/page-ok.json');
    const page: SplitStepPage = JSON.parse(readFileSync(file, 'utf8')) as SplitStepPage;
    const process = { ...page.sections.steps, sectionId: 'steps--how-it-works' };
    const sharedPage = {
      sections: {
        [process.sectionId]: process,
        'steps--aftercare': {
          sectionId: 'steps--aftercare', parseStatus: 'structured', component,
          heading: 'Aftercare', steps: [{ title: 'Keep the area clear.' }],
        },
      },
    };
    writeFileSync(file, JSON.stringify(sharedPage));
    const ordered: SpawnSyncReturns<string> = checkSteps(root, file, '--component-root', root);
    expect(ordered.stderr).toBe('');
    expect({ status: ordered.status, findings: ordered.stdout }).toEqual({ status: 0, findings: '' });

    process.steps.reverse();
    writeFileSync(file, JSON.stringify(sharedPage));
    const reversed: SpawnSyncReturns<string> = checkSteps(root, file, '--component-root', root);
    expect(reversed.stderr).toBe('');
    expect(reversed.status).toBe(1);
    expect(reversed.stdout).toContain('steps--how-it-works broken-relation steps#ordered-step-1');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('crossing both bodies of a split step list is a blocking relation failure', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'split-step-crossed-bodies-'));
  try {
    cpSync(splitStepFixture, root, { recursive: true });
    const writer: string = join(root, 'landing_copy/landing-page.md');
    writeFileSync(writer, readFileSync(writer, 'utf8').replace('3. Pressure-test the line.\n', ''));
    const file: string = join(root, 'data/page-ok.json');
    const page: SplitStepPage = JSON.parse(readFileSync(file, 'utf8')) as SplitStepPage;
    const [first, second] = page.sections.steps.steps;

    page.sections.steps.steps = [first, second];
    writeFileSync(file, JSON.stringify(page));
    const ordered: SpawnSyncReturns<string> = checkSteps(root, file, '--component-root', root);
    expect(ordered.stderr).toBe('');
    expect({ status: ordered.status, findings: ordered.stdout }).toEqual({ status: 0, findings: '' });

    page.sections.steps.steps = [
      { title: first.title, body: second.body },
      { title: second.title, body: first.body },
    ];
    writeFileSync(file, JSON.stringify(page));
    const crossed: SpawnSyncReturns<string> = checkSteps(root, file, '--component-root', root);
    expect(crossed.stderr).toBe('');
    expect(crossed.status).toBe(1);
    expect(crossed.stdout).toContain('steps broken-relation steps#ordered-step-');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
