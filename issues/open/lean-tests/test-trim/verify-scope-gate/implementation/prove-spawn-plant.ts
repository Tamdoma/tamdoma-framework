import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

const repo: string = process.cwd();
const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-spawn-plant-'));
try {
  for (const relative of [
    '.claude/hooks/scripts/run-verify-stages.ts',
    '.claude/hooks/scripts/verify-lanes.ts',
    '.claude/hooks/scripts/verify-scope-gate.ts',
    '.claude/hooks/tests/verify-aliases.test.ts',
    'package.json',
  ]) {
    const destination: string = path.join(scratch, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(repo, relative), destination);
  }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(scratch, 'node_modules'));
  fs.symlinkSync(path.join(repo, '.claude/hooks/k1-stubs'), path.join(scratch, '.claude/hooks/k1-stubs'));
  const gate: string = path.join(scratch, '.claude/hooks/scripts/verify-scope-gate.ts');
  const source: string = fs.readFileSync(gate, 'utf8');
  if (!source.includes('const cleaned = tail')) throw new Error('Literal-path mutation site missing');
  fs.writeFileSync(gate, source.replace('const cleaned = tail', 'return;\n    const cleaned = tail'));
  const result: SpawnSyncReturns<string> = spawnSync('bun', [
    'test', '--timeout=10000', './.claude/hooks/tests/verify-aliases.test.ts',
  ], { cwd: scratch, encoding: 'utf8' });
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.signal) throw new Error(`Proof terminated by ${result.signal}`);
  process.exitCode = result.status as number;
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
