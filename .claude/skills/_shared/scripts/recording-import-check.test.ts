import { test, expect } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { scanRecordingImports, type ProductionFileSource } from './recording-replay';

// Production-import check for the recording-replay leaf: a production script
// that references a data/recordings path fails the scan; the live tree is
// clean, and a fixture carrying the banned form is shown red.

const REPO = path.resolve(import.meta.dir, '..', '..', '..', '..');

const fileSource = (dir: string): ProductionFileSource => ({
  productionFiles: (): string[] =>
    (fs.readdirSync(dir, { recursive: true }) as string[])
      .filter((f) => f.endsWith('.ts') || f.endsWith('.js'))
      .map((f) => path.join(dir, f)),
  read: (p: string): string => fs.readFileSync(p, 'utf-8'),
});

test('criterion 3: a production script importing a data/recordings path fails the check', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'recording-import-bad-'));
  fs.writeFileSync(
    path.join(tmp, 'runner.ts'),
    'const rec = ".claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard";\n',
  );
  const violations = scanRecordingImports(fileSource(tmp));
  expect(violations.length).toBe(1);
  expect(violations[0]).toContain('runner.ts');
});

test('criterion 3: test/fixtures recordings references are not violations', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'recording-import-ok-'));
  fs.writeFileSync(
    path.join(tmp, 'capture.ts'),
    'const rec = path.join(SKILL_DIR, "kit", "fixtures", "recordings", "case");\n',
  );
  expect(scanRecordingImports(fileSource(tmp))).toEqual([]);
});

test('criterion 3: the live tree has no production script importing a data/recordings path', () => {
  const skillsDir = path.join(REPO, '.claude', 'skills');
  const productionFiles: string[] = [];
  for (const skill of fs.readdirSync(skillsDir)) {
    const scriptsDir = path.join(skillsDir, skill, 'scripts');
    if (!fs.existsSync(scriptsDir)) continue;
    for (const entry of fs.readdirSync(scriptsDir, { recursive: true }) as string[]) {
      const rel = path.join(scriptsDir, entry);
      if (rel.endsWith('.ts') && !rel.endsWith('.test.ts') && fs.statSync(rel).isFile()) productionFiles.push(rel);
    }
  }
  const violations = scanRecordingImports({
    productionFiles: () => productionFiles,
    read: (p: string) => fs.readFileSync(p, 'utf-8'),
  });
  expect(violations).toEqual([]);
});
