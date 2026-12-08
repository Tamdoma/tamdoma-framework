import * as path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { commit, inFixture, write } from './scope-proof-fixture';

const runner: string = path.join(process.cwd(), '.claude/hooks/scripts/run-verify-stages.ts');
inFixture((root: string): void => {
  write(root, '.claude/skills/alpha/test/a.test.ts', 'import {test,expect} from "bun:test"; test("alpha fail",()=>expect(1).toBe(2));');
  write(root, '.claude/skills/beta/test/b.test.ts', 'import {test} from "bun:test"; test("beta signal",()=>{process.kill(process.pid,"SIGKILL")});');
  process.env.AKROGON_BASE = commit(root);
  write(root, '.claude/skills/alpha/data.json', '1');
  commit(root);
  for (const jobs of ['2', '']) {
    const result: SpawnSyncReturns<string> = spawnSync('bun', [runner, '--', 'bun', 'run', 'framework:verify:cheap', '--', 'bun', 'run', 'framework:verify:core'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, TAMDOMA_VERIFY_JOBS: jobs },
    });
    console.log(JSON.stringify({ jobs, status: result.status, signal: result.signal }));
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    if (result.error) throw result.error;
    assert.notEqual(result.status, 0);
    assert.match(result.stdout, /would_skip=\[test:lane-beta\]/);
    assert.match(result.stdout, /lane_exits=\[test:lane-beta:[1-9]\d*\]/);
    assert.match(result.stdout, /wrong_skip=true/);
  }
});
