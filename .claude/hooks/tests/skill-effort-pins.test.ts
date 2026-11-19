import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';
const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

test('make-batch-slots.sh regenerates the committed slots byte-identically', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-effort-pins-regen-'));
  cleanupPaths.push(temp);
  execFileSync('git', ['init'], { cwd: temp, stdio: 'pipe' });

  const scriptRel = '.claude/skills/_shared/scripts/make-batch-slots.sh';
  const poolRel = '.claude/skills/_shared/constants/batch-slot-pool.json';
  for (const rel of [scriptRel, poolRel]) {
    const target = path.join(temp, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, rel), target);
  }
  fs.chmodSync(path.join(temp, scriptRel), 0o755);

  const slotNames = Array.from({ length: 11 }, (_, i) => 'meta-batch-slot-' + (i + 1));
  for (const name of slotNames) {
    const dir = path.join(temp, '.claude', 'skills', name);
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, '.claude', 'skills', name, 'SKILL.md'), path.join(dir, 'SKILL.md'));
  }

  execFileSync(path.join(temp, scriptRel), { cwd: temp, stdio: 'pipe' });

  for (const name of slotNames) {
    const rel = '.claude/skills/' + name + '/SKILL.md';
    const regenerated = fs.readFileSync(path.join(temp, rel));
    const committed = fs.readFileSync(path.join(REPO_ROOT, rel));
    expect(regenerated.equals(committed)).toBe(true);
  }
});
