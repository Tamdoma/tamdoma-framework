import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';
import { CONSUMER_ROOT } from '../../workflow/scripts/lib/context-acceptance-consumer';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'extract-reads-proof-'));
const driver: string = '.claude/workflow/scripts/run-extract-worker-reads-proof.ts';
const sources: readonly string[] = [
  driver,
  '.claude/workflow/scripts/lib/session-trace.ts',
  '.claude/workflow/scripts/lib/context-acceptance-consumer.ts',
  '.claude/workflow/scripts/lib/satellite-replay-consumer.ts',
  '.claude/workflow/scripts/lib/consumer-exclusions.ts',
];

afterAll((): void => fs.rmSync(scratch, { recursive: true, force: true }));

for (const dirty of [false, true]) {
  test('proof CLI preserves operator trust for a ' + (dirty ? 'dirty' : 'clean untrusted') + ' source', (): void => {
    const directory: string = path.join(scratch, dirty ? 'dirty' : 'clean');
    const source: string = path.join(directory, 'source');
    const home: string = path.join(directory, 'home');
    const bin: string = path.join(directory, 'bin');
    fs.mkdirSync(source, { recursive: true });
    fs.mkdirSync(home);
    fs.mkdirSync(bin);
    for (const file of sources) {
      fs.mkdirSync(path.dirname(path.join(source, file)), { recursive: true });
      fs.copyFileSync(path.join(repoRoot, file), path.join(source, file));
    }
    fs.writeFileSync(path.join(source, '.gitignore'), 'node_modules\n');
    fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(source, 'node_modules'));
    execFileSync('git', ['init', '-q'], { cwd: source });
    execFileSync('git', ['add', '.'], { cwd: source });
    execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'fixture'], { cwd: source });
    if (dirty) fs.writeFileSync(path.join(source, 'uncommitted'), 'dirty\n');

    const trust: string = path.join(home, '.claude.json');
    const original: string = '{"projects":{},"fixture":"preserve"}\n';
    fs.writeFileSync(trust, original);
    fs.writeFileSync(path.join(bin, 'claude'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    const result = Bun.spawnSync([process.execPath, driver], {
      cwd: source,
      env: { ...process.env, HOME: home, PATH: bin + path.delimiter + process.env.PATH },
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const stderr: string = result.stderr.toString();
    expect(result.exitCode).toBe(1);
    expect(fs.readFileSync(trust, 'utf8')).toBe(original);
    expect(stderr).toContain(dirty ? 'dirty-worktree' : 'consumer-trust');
    if (!dirty) expect(stderr).toContain(CONSUMER_ROOT);
    expect(fs.existsSync(path.join(source, '.temp/extract-worker-reads-proof/consumer'))).toBe(false);
  });
}
