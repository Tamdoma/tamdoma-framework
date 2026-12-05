// Declared-file accounting (site-design-contract criterion 5): an unreadable
// declared unit output is reported missing by name in the stored outcome.

import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { dump as dumpYaml } from 'js-yaml';
import { evaluateAttempt } from '../../../../skills/_shared/scripts/unit-outcomes';


interface Seeded {
  root: string;
  handoffPath: string;
  logPath: string;
  declaredAbs: string;
}

// One unit whose manifest path declares relPath; writes the file only when
// `createFile` holds.
const seed = (opts: { createFile: boolean }): Seeded => {
  const root = mkdtempSync(join(tmpdir(), 'unit-outcomes-'));
  const manifestDir = join(root, 'manifest');
  mkdirSync(manifestDir, { recursive: true });
  const declaredAbs = join(manifestDir, 'unit-1', 'site-package.json');
  if (opts.createFile) {
    mkdirSync(dirname(declaredAbs), { recursive: true });
    writeFileSync(declaredAbs, '{"ok":true}\n');
  }
  const manifestPath = join(manifestDir, 'manifest.yaml');
  writeFileSync(
    manifestPath,
    dumpYaml({ blueprint: 'declared-test', output_dir: '', units: [{ unit_id: 'unit-1', path: 'unit-1/site-package.json' }] })
  );
  const handoffPath = join(root, 'handoff.json');
  const logPath = join(root, 'log.md');
  writeFileSync(
    handoffPath,
    JSON.stringify({
      id: 'declared-1',
      skill: 'declared-test',
      phase: 'declared-phase',
      inputs: { manifest_path: manifestPath },
      work: { items: [{ unit_id: 'unit-1' }] }
    })
  );
  writeFileSync(
    logPath,
    '---\n' + dumpYaml({
      skill: 'declared-test',
      result: 'DONE',
      coverage: 'complete',
      units: [{ unit_id: 'unit-1', result: 'done', outputs: [], findings: [] }]
    }) + '---\n# unit log\n'
  );
  return { root, handoffPath, logPath, declaredAbs };
};

const withSeed = (opts: { createFile: boolean }, fn: (seeded: Seeded) => void): void => {
  const seeded = seed(opts);
  try {
    fn(seeded);
  } finally {
    rmSync(seeded.root, { recursive: true, force: true });
  }
};

describe('declared unit output accounting', () => {
  test('a missing declared file is reported by name on the unresolved outcome', () => {
    withSeed({ createFile: false }, ({ handoffPath, logPath, declaredAbs }) => {
      const outcomes = evaluateAttempt(handoffPath, logPath);
      expect(outcomes).toHaveLength(1);
      const outcome = outcomes[0];
      expect(outcome.disposition).toBe('unresolved');
      expect(outcome.evidence.missing ?? []).toContain(declaredAbs);
    });
  });

});
