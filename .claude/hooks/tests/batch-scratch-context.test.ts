/**
 * batch-scratch-context Test (per-batch-scratch leaf, criterion 3)
 *
 * The rendered worker context of a batch skill names the handoff's
 * outputs.scratch_dir as the only place for temporary files and forbids
 * deleting anything outside it. The boundary is the real buildSlotRender,
 * the same render the slot page lines inject.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { buildSlotRender } from '../../skills/_shared/scripts/context-build';

const filesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'batch-scratch-context-'));

afterAll(() => {
  fs.rmSync(filesDir, { recursive: true, force: true });
});

const SCRATCH_DIR = '.temp/batch-scratch/pbs-ctx-r1-b1/';

function writeBatchHandoff(): string {
  const file = path.join(filesDir, 'handoff.json');
  fs.writeFileSync(
    file,
    JSON.stringify(
      {
        $schema: 'handoff-v1',
        id: 'pbs-ctx-r1-b1',
        skill: 'write-batch',
        mode: 'direct',
        inputs: {},
        outputs: { log_path: '/.spec/x/log.md', scratch_dir: SCRATCH_DIR },
        work: { items: [{ unit_id: 'u1', unit_type: 'service-page', spec_path: 'spec.yaml', source_paths: [] }] },
      },
      null,
      2,
    ) + '\n',
  );
  return file;
}

test('the rendered batch worker context names the scratch folder as the only temp place and forbids outside deletion', () => {
  const r = buildSlotRender('meta-batch-slot-1', writeBatchHandoff());
  if (r.status !== 'ok') throw new Error('slot render failed: ' + r.reason);
  expect(r.text, 'render names the verbatim scratch folder').toContain(SCRATCH_DIR);
  const scratchSection = r.text.split('\n').filter((line) => line.includes(SCRATCH_DIR) || /only place|never delete/i.test(line));
  expect(
    scratchSection.some((line) => /only/i.test(line) && line.includes(SCRATCH_DIR)),
    'render says temp files go only in the scratch folder: ' + scratchSection.join(' | '),
  ).toBe(true);
  expect(
    scratchSection.some((line) => /never delete/i.test(line) || /delet\w+ anything outside/i.test(line)),
    'render forbids deleting outside the scratch folder: ' + scratchSection.join(' | '),
  ).toBe(true);
});
