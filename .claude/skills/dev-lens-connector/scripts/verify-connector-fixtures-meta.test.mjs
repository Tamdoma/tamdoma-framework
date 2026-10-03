// Meta-test for verify-connector-fixtures.ts: copies the skill directory to
// an os.tmpdir() scratch with symlinks for out-of-skill imports (.claude/hooks
// and .claude/skills/_shared), corrupts two fixture cases, runs the runner as
// a child process, and asserts exit != 0 with both case failures reported.
// Run: bun verify-connector-fixtures-meta.test.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const skillRel = path.join('.claude', 'skills', 'dev-lens-connector');
const runnerRel = path.join(skillRel, 'scripts', 'verify-connector-fixtures.ts');

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'lens-connector-meta-'));
try {
  fs.cpSync(path.join(repoRoot, skillRel), path.join(scratch, skillRel), { recursive: true });
  fs.mkdirSync(path.join(scratch, '.claude'), { recursive: true });
  fs.mkdirSync(path.join(scratch, '.claude', 'skills'), { recursive: true });
  fs.symlinkSync(path.join(repoRoot, '.claude', 'hooks'), path.join(scratch, '.claude', 'hooks'));
  fs.symlinkSync(path.join(repoRoot, '.claude', 'skills', '_shared'), path.join(scratch, '.claude', 'skills', '_shared'));

  // Corruption 1: valid partner.yaml loses its name -> 'valid-partner-yaml' fails.
  fs.writeFileSync(path.join(scratch, skillRel, 'fixtures', 'partner-yaml', 'valid.yaml'), '_schema_version: "1.0.0"\n');
  // Corruption 2: a second applied annotation id -> 'resolve-enumeration' fails.
  const manifestPath = path.join(scratch, skillRel, 'fixtures', 'manifests', 'applied-annotations.json');
  fs.writeFileSync(manifestPath, fs.readFileSync(manifestPath, 'utf8').replace('ann_applied_2', 'ann_applied_3'));

  const res = spawnSync(process.execPath, [path.join(scratch, runnerRel)], { cwd: scratch, encoding: 'utf8' });
  const output = (res.stdout || '') + (res.stderr || '');
  const missing = [];
  if (res.status === 0) missing.push('exit code is 0, want non-zero');
  for (const name of ['valid-partner-yaml', 'resolve-enumeration']) {
    if (!output.includes('FAIL ' + name)) missing.push('output missing FAIL ' + JSON.stringify(name));
  }
  if (missing.length > 0) {
    console.error('[FAIL] connector-fixtures-meta: ' + missing.join('; '));
    console.error(output.split('\n').slice(-40).join('\n'));
    process.exit(1);
  }
  console.log('[PASS] connector-fixtures-meta: corrupted run reports both case failures');
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
