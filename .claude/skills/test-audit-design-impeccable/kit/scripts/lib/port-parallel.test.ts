import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../..');
const MOTION_RUN = '.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js';
const FORMSPARK = '.claude/skills/_shared/subroutines/validation/fixtures/formspark';

// Playwright refuses to run inside a test runner when it sees runner worker
// envs; spawned product commands must not inherit them.
function spawnEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.JEST_WORKER_ID;
  delete env.BUN_TEST_WORKER_ID;
  return env;
}

interface RunResult { code: number; output: string }

async function spawnCapture(cmd: string[], cwd: string, env: NodeJS.ProcessEnv): Promise<RunResult> {
  const p = Bun.spawn(cmd, { cwd, env, stdout: 'pipe', stderr: 'pipe' });
  const [stdout, stderr] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
  const code = await p.exited;
  return { code, output: stdout + stderr };
}

function boundPorts(output: string): Set<string> {
  const ports = new Set<string>();
  for (const m of output.matchAll(/listening on http:\/\/127\.0\.0\.1:(\d+)/g)) ports.add(m[1]);
  return ports;
}

describe('two concurrent runs serve on distinct ports', () => {
  test('two motion-probe runs pass concurrently on different ports', async () => {
    const [r1, r2] = await Promise.all([
      spawnCapture(['bun', MOTION_RUN], ROOT, spawnEnv()),
      spawnCapture(['bun', MOTION_RUN], ROOT, spawnEnv()),
    ]);
    for (const r of [r1, r2]) {
      expect(r.code, r.output.slice(-4000)).toBe(0);
    }
    const [p1, p2] = [boundPorts(r1.output), boundPorts(r2.output)];
    expect(p1.size, 'run 1 logged no bound port').toBeGreaterThan(0);
    expect(p2.size, 'run 2 logged no bound port').toBeGreaterThan(0);
    for (const p of p1) expect(p2.has(p), 'runs shared port ' + p).toBe(false);
  }, 600000);

  test('two formspark playwright runs pass concurrently on different ports', async () => {
    // Ad-hoc fixture with no runner: exercise it the way consumers do, in two
    // copied dirs so each run is its own fixture (node_modules symlinked —
    // @playwright/test resolves from the repo install).
    const copies: string[] = [];
    try {
      for (let i = 0; i < 2; i++) {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), `formspark-par-${i}-`));
        fs.cpSync(path.join(ROOT, FORMSPARK), dir, { recursive: true });
        fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
        copies.push(dir);
      }
      // The copied formspark config resolves the browser-owner helper relative
      // to itself and finds none in the copy; point it at the repo install so
      // the lane's browsers are owned and die with their runner.
      const helperEnv = {
        ...spawnEnv(),
        TAMDOMA_BROWSER_HELPER: path.join(ROOT, '.claude/skills/_shared/libraries/browser-owner/index.mjs'),
      };
      const [r1, r2] = await Promise.all([
        spawnCapture(['bunx', 'playwright', 'test', '--output=test-results/run1'], copies[0], helperEnv),
        spawnCapture(['bunx', 'playwright', 'test', '--output=test-results/run2'], copies[1], helperEnv),
      ]);
      for (const r of [r1, r2]) {
        expect(r.code, r.output.slice(-4000)).toBe(0);
      }
      const [p1, p2] = [boundPorts(r1.output), boundPorts(r2.output)];
      expect(p1.size, 'run 1 logged no bound port').toBeGreaterThan(0);
      expect(p2.size, 'run 2 logged no bound port').toBeGreaterThan(0);
      for (const p of p1) expect(p2.has(p), 'runs shared port ' + p).toBe(false);
    } finally {
      for (const dir of copies) {
        fs.rmSync(path.join(dir, 'node_modules'), { force: true });
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  }, 300000);
});
