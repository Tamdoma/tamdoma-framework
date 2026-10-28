import { afterAll, test, expect } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { tmpdir } from 'os';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const receiptPath = path.join(
  repoRoot,
  '.claude',
  'workflow',
  'scripts',
  'fixtures',
  'gate-run-receipts',
  'receipt.json'
);
const checker = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'check-gate-run-receipts.ts');

const committedReceipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8')) as { source_revision: string; epilogue_sha256: string };
// The historical-hash pin below reads one object: the SKILL.md blob recorded
// at the receipt's source_revision. Probe that exact object once at load so
// consumers whose checkout lacks it report the pin as skipped, never failed.
const epilogueSourceObjectPresent =
  spawnSync(
    'git',
    ['cat-file', '-e', committedReceipt.source_revision + ':.claude/skills/test-verify/SKILL.md'],
    { cwd: repoRoot, encoding: 'utf8' }
  ).status === 0;

test('gate-run-receipts live replay: committed receipt replays clean', () => {
  expect(
    fs.existsSync(receiptPath),
    'missing live receipt — run run-gate-receipts-live.ts'
  ).toBe(true);
  const run = spawnSync('bun', [checker, '--receipt', receiptPath], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 60000,
  });
  expect(run.status, 'checker stdout: ' + run.stdout + ' stderr: ' + run.stderr).toBe(0);
  const result = JSON.parse(run.stdout.trim()) as { pass: boolean; failure?: string };
  expect(result.pass).toBe(true);
});

// One gitless repo per file: the provenance case replays twice against it.
const provenance = (() => {
  let built: { temporary: string; environment: NodeJS.ProcessEnv; receipt: { source_revision: string; epilogue_sha256: string } } | undefined;
  return () => {
    if (built === undefined) {
      const temporary: string = fs.mkdtempSync(path.join(tmpdir(), 'gate-receipt-provenance-'));
      const initialized: ReturnType<typeof spawnSync> = spawnSync('git', ['init', '-q', temporary], { encoding: 'utf8' });
      expect(initialized.status, initialized.stderr.toString()).toBe(0);
      built = {
        temporary,
        environment: { ...process.env, GIT_DIR: path.join(temporary, '.git') },
        receipt: committedReceipt,
      };
    }
    return built;
  };
})();

let provenancedDir: string | undefined;
afterAll(() => {
  if (provenancedDir !== undefined) fs.rmSync(provenancedDir, { recursive: true, force: true });
});

test('recorded provenance replays without its original Git object and still rejects epilogue drift', () => {
  const { temporary, environment, receipt } = provenance();
  provenancedDir = temporary;
  const original: ReturnType<typeof spawnSync> = spawnSync('git', ['cat-file', '-e', receipt.source_revision + '^{commit}'], {
    env: environment, encoding: 'utf8',
  });
  expect(original.status).not.toBe(0);
  const replay: ReturnType<typeof spawnSync> = spawnSync('bun', [checker, '--receipt', receiptPath], {
    cwd: repoRoot, env: environment, encoding: 'utf8', timeout: 60000,
  });
  expect(replay.status, replay.stdout.toString() + replay.stderr.toString()).toBe(0);

  const altered: string = path.join(temporary, 'receipt.json');
  fs.writeFileSync(altered, JSON.stringify({ ...receipt, epilogue_sha256: 'changed' }));
  const drift: ReturnType<typeof spawnSync> = spawnSync('bun', [checker, '--receipt', altered], {
    cwd: repoRoot, env: environment, encoding: 'utf8', timeout: 60000,
  });
  expect(drift.status).toBe(1);
  expect(JSON.parse(drift.stdout.toString())).toEqual({ pass: false, failure: 'epilogue-changed' });
});

// Same '#### Repairs epilogue' extraction rule as check-gate-run-receipts.ts
// and run-gate-receipts-live.ts (the live script calls main() at module
// scope, so the function is not importable).
function epilogueShaOf(skillMdText: string): string {
  const start = skillMdText.indexOf('#### Repairs epilogue');
  if (start < 0) throw new Error('epilogue section start not found');
  const rest = skillMdText.slice(start);
  const next = rest.indexOf('\n### ');
  const section = next < 0 ? rest : rest.slice(0, next + 1);
  return require('crypto').createHash('sha256').update(section).digest('hex');
}

test.skipIf(!epilogueSourceObjectPresent)(
  'receipt epilogue_sha256 matches the epilogue recorded at source_revision',
  () => {
    const show = spawnSync('git', ['show', committedReceipt.source_revision + ':.claude/skills/test-verify/SKILL.md'], {
      cwd: repoRoot, encoding: 'utf8',
    });
    expect(show.status, 'source_revision SKILL.md must be readable: ' + show.stderr).toBe(0);
    const recorded = epilogueShaOf(show.stdout);
    expect(committedReceipt.epilogue_sha256, 'the recorded hash must be the epilogue the run actually consumed').toBe(recorded);
  }
);
