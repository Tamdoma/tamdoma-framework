// Declared-file accounting (site-design-contract criterion 5): an unreadable
// declared unit output is reported missing by name in the stored outcome, a
// read error that is not ENOENT raises instead of reading as missing (#413),
// and the homepage-chain recorder's advanceOrdinary fallback for the design
// phase no longer exists.

import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dump as dumpYaml } from 'js-yaml';
import { evaluateAttempt } from '../../../../skills/_shared/scripts/unit-outcomes';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..');

interface Seeded {
  root: string;
  handoffPath: string;
  logPath: string;
  declaredAbs: string;
}

// One unit whose manifest path declares relPath; writes the file only when
// `createFile` holds, or a directory when `asDir` holds (the EISDIR case).
const seed = (opts: { createFile: boolean; asDir?: boolean }): Seeded => {
  const root = mkdtempSync(join(tmpdir(), 'unit-outcomes-'));
  const manifestDir = join(root, 'manifest');
  mkdirSync(manifestDir, { recursive: true });
  const declaredAbs = join(manifestDir, 'unit-1', 'site-package.json');
  if (opts.asDir === true) {
    mkdirSync(declaredAbs, { recursive: true });
  } else if (opts.createFile) {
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

const withSeed = (opts: { createFile: boolean; asDir?: boolean }, fn: (seeded: Seeded) => void): void => {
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

  test('a declared path that is a directory raises instead of reading as missing', () => {
    withSeed({ createFile: false, asDir: true }, ({ handoffPath, logPath }) => {
      expect(() => evaluateAttempt(handoffPath, logPath)).toThrow();
    });
  });

});

describe('design phase close in record-homepage-chain', () => {
  test('the advanceOrdinary fallback for the design phase no longer exists', () => {
    const source = readFileSync(join(REPO, '.claude', 'workflow', 'scripts', 'record-homepage-chain.ts'), 'utf8');
    expect(source).not.toContain('closeDesignPhase');
    expect(source).not.toContain('advanceOrdinary(consumer.root, DESIGN_PHASE');
  });
});
