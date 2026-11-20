// Criterion-1 proof for first-paint-parallel-pairs: a generated 195-route
// dist in a fresh temp project, spawned exactly the way
// executeVerificationGates spawns the first-paint gate (registry script,
// args and timeout_ms from the live verification-gates.json). Exits 0 only
// when the child exits 0 with the ok line and all 390 pass-A traces exist —
// a pool that skips pairs or outlives the timeout fails here.
// Slow run, not a suite member: run it via akrogon run-check.

import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const skillDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const GATE = path.join(skillDir, 'scripts', 'verify-first-paint.js');
const REGISTRY = path.join(skillDir, 'verification-gates.json');

const registry = JSON.parse(fs.readFileSync(REGISTRY, 'utf8'));
const gate = (registry.gates || []).find((g) => g.id === 'first-paint');
if (gate === undefined) {
  console.error('scale-run: no first-paint gate in ' + REGISTRY);
  process.exit(1);
}
const timeout = gate.timeout_ms;

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'first-paint-195-'));
const project = path.join(root, 'project');
const dist = path.join(project, 'dist');
fs.mkdirSync(dist, { recursive: true });

const ROUTES = 195;
const buildId = 'scale-' + Date.now();
fs.writeFileSync(
  path.join(project, '.build-published.json'),
  JSON.stringify({ site: 'https://example.com', base: '/', built_root: dist, build_id: buildId, built_at: new Date().toISOString(), routes: [] })
);
fs.writeFileSync(
  path.join(dist, '.build-origin.json'),
  JSON.stringify({ site: 'https://example.com', base: '/', format: 'file', trailing_slash: 'never', built_root: dist, build_id: buildId, built_at: new Date().toISOString(), routes: [] })
);
for (let i = 1; i <= ROUTES; i += 1) {
  fs.writeFileSync(
    path.join(dist, 'route-' + String(i).padStart(3, '0') + '.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>route ' + i + '</title></head>' +
    '<body><h1>Route ' + i + '</h1><p>Content for route ' + i + '.</p></body></html>'
  );
}

const traceDir = path.join(root, 'traces');
fs.mkdirSync(traceDir, { recursive: true });
const started = Date.now();
const result = spawnSync(
  process.execPath,
  [GATE, project, '--dist-root', dist],
  { timeout, stdio: 'pipe', cwd: root, shell: false, env: { ...process.env, FIRST_PAINT_TRACE_DIR: traceDir } }
);
const elapsedMs = Date.now() - started;
const output = (result.stderr?.toString() || '') + (result.stdout?.toString() || '');
const traces = fs.readdirSync(traceDir).filter((f) => f.endsWith('-passA.zip')).length;

console.log('scale-run: routes=' + ROUTES + ' elapsed=' + (elapsedMs / 1000).toFixed(1) + 's timeout_ms=' + timeout
  + ' status=' + String(result.status) + ' signal=' + String(result.signal)
  + ' error=' + String(result.error && result.error.code) + ' passA-traces=' + traces);
console.log('scale-run: traces at ' + traceDir);
process.stdout.write(output.slice(-400));

const ok = result.status === 0
  && output.includes('first-paint: ok (' + ROUTES + ' routes x 2 viewports)')
  && traces === ROUTES * 2;
console.log(ok ? 'scale-run: PASS' : 'scale-run: FAIL');
fs.rmSync(root, { recursive: true, force: true });
process.exit(ok ? 0 : 1);
