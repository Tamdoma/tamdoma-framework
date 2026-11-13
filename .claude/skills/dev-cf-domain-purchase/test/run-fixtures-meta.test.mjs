// Meta-test for run-fixtures.ts: scaffolds a scratch skill tree under
// os.tmpdir() (symlinks keep imports working), seeds two failing fixture
// cases, runs the runner as a child process, and asserts exit != 0 with
// both case names reported. Run: bun run-fixtures-meta.test.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const skillRel = path.join('.claude', 'skills', 'dev-cf-domain-purchase');
const runnerRel = path.join(skillRel, 'test', 'run-fixtures.ts');

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'domain-purchase-meta-'));
try {
  const skillDir = path.join(scratch, skillRel);
  fs.mkdirSync(path.join(skillDir, 'test'), { recursive: true });
  for (const entry of fs.readdirSync(path.join(repoRoot, skillRel, 'test'))) {
    if (entry !== 'fixtures') fs.copyFileSync(path.join(repoRoot, skillRel, 'test', entry), path.join(skillDir, 'test', entry));
  }
  fs.cpSync(path.join(repoRoot, skillRel, 'test', 'fixtures'), path.join(skillDir, 'test', 'fixtures'), { recursive: true });
  for (const dir of ['libraries', 'src']) {
    fs.symlinkSync(path.join(repoRoot, skillRel, dir), path.join(skillDir, dir));
  }

  // Corruption 1: the atomic-index case's expected site row count.
  // Corruption 2: the spend-caps case's failing account-cap assertion.
  const runnerPath = path.join(scratch, runnerRel);
  const runner = fs.readFileSync(runnerPath, 'utf8')
    .replace("assert(parsed.sites.length === 1, 'site row should persist');",
             "assert(parsed.sites.length === 999, 'site row should persist');")
    .replace("assert(!enforceSpendCaps(matrix, 30, 20).ok, 'account cap should fail');",
             "assert(enforceSpendCaps(matrix, 30, 20).ok, 'account cap should fail');");
  fs.writeFileSync(runnerPath, runner);

  const res = spawnSync(process.execPath, [runnerPath], { cwd: scratch, encoding: 'utf8' });
  const output = (res.stdout || '') + (res.stderr || '');
  const missing = [];
  if (res.status === 0) missing.push('exit code is 0, want non-zero');
  for (const name of ['atomic purchase index writes parseable JSON', 'spend caps enforce network and per-account limits']) {
    if (!output.includes('FAIL ' + name)) missing.push('output missing FAIL ' + JSON.stringify(name));
  }
  if (missing.length > 0) {
    console.error('[FAIL] run-fixtures-meta: ' + missing.join('; '));
    console.error(output.split('\n').slice(-40).join('\n'));
    process.exit(1);
  }
  console.log('[PASS] run-fixtures-meta: corrupted run-fixtures reports both case failures');
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
