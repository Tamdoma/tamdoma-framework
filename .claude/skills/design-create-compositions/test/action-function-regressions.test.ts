import { expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

interface ActionBinding {
  consumer_id: string;
  sources: string[];
  props: Record<string, { literal?: string; ref?: string }>;
  shown: string[];
}

interface ActionComposition {
  sections: Array<{ binding: ActionBinding }>;
}

const cases: string = path.join(import.meta.dir, 'action-check-fixtures', 'cases');
const cli: string = path.join(import.meta.dir, '..', 'scripts', 'check-candidate-bindings.js');

function runComposition(fixture: string, change: (composition: ActionComposition) => void, flags: string[] = []): SpawnSyncReturns<string> {
  const dir: string = path.join(cases, fixture);
  const temporary: string = fs.mkdtempSync(path.join(os.tmpdir(), 'action-regression-'));
  const composition: ActionComposition = JSON.parse(fs.readFileSync(path.join(dir, 'composition.json'), 'utf8'));
  change(composition);
  try {
    const file: string = path.join(temporary, 'composition.json');
    fs.writeFileSync(file, JSON.stringify(composition));
    return spawnSync('bun', [cli, file, path.join(dir, 'writer'), path.join(dir, 'component-map.json'), dir, '-', ...flags], { encoding: 'utf8' });
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

const placeholders: string[] = ['todo', 'tbd', 'xxx', 'placeholder', 'lorem', 'lorem-ipsum', 'changeme', 'change-me', 'your-link-here', 'link-here', 'insert-link-here', 'coming-soon', 'null', 'undefined', 'test', 'example'];

for (const placeholder of placeholders) {
  test(`form action rejects placeholder ${placeholder}`, () => {
    const result: SpawnSyncReturns<string> = runComposition('provenance-unverified', (composition: ActionComposition): void => {
      composition.sections[0].binding.props.action = { literal: placeholder };
    });
    expect(result.status, result.stderr + result.stdout).toBe(1);
    expect(result.stdout).toContain(`page1 form placeholder-target action=${placeholder} design-create-compositions`);
  });
}
