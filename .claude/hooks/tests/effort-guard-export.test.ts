import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { copyEffortGuardRoot } from './harness/effort-guard-root';

interface Receipt {
  run: string;
  consumer: string;
}

const repoRoot: string = resolve(import.meta.dir, '../../..');

test('effort runner receipts remain checkable after exporting state and removing scratch consumers', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'effort-guard-export-'));
  try {
    const bin: string = join(scratch, 'bin');
    mkdirSync(bin);
    const stub: string = join(bin, 'claude');
    writeFileSync(stub, `#!/usr/bin/env bun
import * as fs from 'node:fs';
import * as path from 'node:path';
const cwd = process.cwd();
const run = path.basename(cwd);
const session = 'export-' + run;
const transcript = path.join(process.env.HOME, '.claude', 'projects', cwd.replace(/[^A-Za-z0-9]/g, '-'), session + '.jsonl');
fs.mkdirSync(path.dirname(transcript), { recursive: true });
const orchestrator = path.join(cwd, '.spec', 'orchestrator');
const entries = run === 'verified' ? [] : [{ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'blocked-tool', is_error: true, content: run }] } }];
fs.writeFileSync(transcript, entries.map(entry => JSON.stringify(entry)).join('\\n') + '\\n');
if (run === 'verified') {
  fs.writeFileSync(path.join(orchestrator, 'effort-evidence.jsonl'), JSON.stringify({ session_id: session, dispatch_id: session + ':worker', status: 'verified' }) + '\\n');
} else {
  fs.writeFileSync(path.join(orchestrator, 'effort-guard-decisions.jsonl'), JSON.stringify({ session_id: session, tool_use_id: 'blocked-tool', decision: 'block', reason: run, slot_claimed: false }) + '\\n');
}
console.log(JSON.stringify({ session_id: session }));
`);
    chmodSync(stub, 0o755);
    const receiptsPath: string = join(scratch, 'holder', 'runs.json');
    const frameworkRoot: string = join(scratch, 'framework');
    copyEffortGuardRoot(repoRoot, frameworkRoot);
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      HOME: join(scratch, 'home'),
      TMPDIR: scratch,
      PATH: bin + delimiter + process.env.PATH,
    };
    const runner: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      ['./.claude/workflow/scripts/run-effort-guard-live.ts', '--receipts', receiptsPath],
      { cwd: frameworkRoot, env, encoding: 'utf8', timeout: 120000 },
    );
    expect(runner.status, runner.stdout + runner.stderr).toBe(0);
    const rootLine: string = runner.stdout.split('\n').find((line: string): boolean => line.startsWith('scratch consumers under: '))!;
    const ownedRoot: string = rootLine.slice('scratch consumers under: '.length);
    expect(existsSync(ownedRoot)).toBe(false);
    const receipts: Receipt[] = JSON.parse(readFileSync(receiptsPath, 'utf8'));
    expect(receipts).toHaveLength(4);
    for (const receipt of receipts) {
      const selected: string = join(scratch, 'selected.json');
      writeFileSync(selected, JSON.stringify([receipt]));
      const checker: SpawnSyncReturns<string> = spawnSync(
        process.execPath,
        ['./.claude/workflow/scripts/check-effort-guard-live.ts', '--scratch-root', ownedRoot, '--receipts', selected, '--artifact', join(scratch, 'holder', receipt.run + '.json')],
        { cwd: repoRoot, env, encoding: 'utf8', timeout: 40000 },
      );
      expect(checker.status, checker.stdout + checker.stderr).toBe(0);
      expect(existsSync(join(receipt.consumer, '.spec'))).toBe(true);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}, 180000);
