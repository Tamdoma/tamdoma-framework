
import { test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { evaluatePhaseInputs, hashPhaseInputs, shouldRunPhase } from '../infrastructure/phase-precondition';

test('phase preconditions skip unchanged inputs and rerun on change', async () => {
  const root = mkdtempSync(join(tmpdir(), 'phase-precondition-'));
  try {
    const first = join(root, 'first.json');
    const second = join(root, 'second.md');

    writeFileSync(first, '{"a":1}', 'utf8');
    writeFileSync(second, 'ready\n', 'utf8');

    const firstRun = await shouldRunPhase([first, second], []);
    if (!firstRun) throw new Error('Expected phase with no recorded inputs to run');

    const inputHash = await hashPhaseInputs([first, second]);

    const unchanged = await shouldRunPhase([first, second], [inputHash]);
    if (unchanged) throw new Error('Expected unchanged inputs to skip phase');

    writeFileSync(second, 'changed\n', 'utf8');
    const changed = await shouldRunPhase([first, second], [inputHash]);
    if (!changed) throw new Error('Expected changed inputs to run phase');

    writeFileSync(second, 'ready\n', 'utf8');
    const evaluation = await evaluatePhaseInputs([first, second], inputHash);
    if (evaluation.shouldRun) throw new Error('Expected aggregate hash evaluation to skip unchanged multi-input phase');
    if (evaluation.inputHash !== inputHash) throw new Error('Expected stable aggregate hash for unchanged multi-input phase');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
