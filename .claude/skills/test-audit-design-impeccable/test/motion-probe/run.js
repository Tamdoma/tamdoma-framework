// motion-probe acceptance runner (leaf criterion 9): Playwright asserts the
// mapped states on the fixture pages, then the real blepsis probe runs over
// the same bytes, then each mapped item's probe record is compared against
// the Playwright observations the spec wrote to the run scratch dir.
// Exit non-zero on spec failure, probe failure, or any state mismatch.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createFixtureRoot } from '../../../_shared/libraries/fixture-install/index.mjs';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
// The fresh root is the whole test/ dir, not just motion-probe/: the spec
// imports ../../kit and serve.mjs reads ../variant-review-fixtures, so both
// must resolve inside the copied tree. kit/ stays in the repo (it imports
// _shared libraries) and is linked into the root.
const fx = createFixtureRoot(path.resolve(sourceDir, '..'), { installs: ['motion-probe'] });
process.on('exit', () => fx.dispose());
fs.symlinkSync(path.resolve(sourceDir, '..', '..', 'kit'), path.join(fx.root, 'kit'));
const here = path.join(fx.fixtureDir, 'motion-probe');
const fixtureDir = path.resolve(here, '..', 'variant-review-fixtures', 'probe');
const probeScript = path.resolve(sourceDir, '..', '..', 'kit', 'scripts', 'lib', 'motion-probe.mjs');
// Scratch lives outside the repo tree in a run-scoped temp dir: the parallel
// framework gate walks .claude/skills while this runner (re)creates its temp
// files, and in-tree scratch races that walk with ENOENT (merge F5).
const SCRATCH = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-probe-'));
const statesFile = path.join(SCRATCH, 'motion-probe-playwright-states.json');
const probeDir = path.join(SCRATCH, 'probe-records');
const PAGES = ['reveal', 'accordion', 'drawer', 'disconnected', 'fade'];

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
    child.on('error', (e) => resolve({ code: 1, stdout, stderr: stderr + String(e) }));
  });
}

function expectStatus(actual, expected, label, problems) {
  if (actual !== expected) problems.push(label + ': expected ' + expected + ', got ' + actual);
}

function fail(msg) {
  console.error(msg);
  console.error('motion-probe: scratch kept at ' + SCRATCH);
  process.exit(1);
}

async function main() {
  let failed = false;
  const problems = [];

  fs.mkdirSync(probeDir, { recursive: true });

  console.log('motion-probe: playwright spec...');
  const spec = await run('bunx', ['playwright', 'test', '--project=chromium'],
    { cwd: here, env: { ...process.env, MOTION_PROBE_TEMP: SCRATCH, TAMDOMA_BROWSER_HELPER: path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), } });
  process.stdout.write(spec.stdout);
  process.stderr.write(spec.stderr);
  if (spec.code !== 0 || !fs.existsSync(statesFile)) {
    fail('motion-probe: playwright spec failed or wrote no states file');
  }
  const observed = JSON.parse(fs.readFileSync(statesFile, 'utf8'));

  console.log('motion-probe: blepsis probe stage...');
  const records = {};
  for (const page of PAGES) {
    const out = path.join(probeDir, page + '-probe.json');
    const r = await run(process.execPath, [probeScript,
      '--serve', fixtureDir,
      '--map', path.join(fixtureDir, 'probe-map-' + page + '.json'),
      '--url-path', page + '.html',
      '--out', out], { cwd: here });
    process.stdout.write(r.stdout);
    process.stderr.write(r.stderr);
    if (r.code !== 0) fail('motion-probe: probe failed for ' + page);
    records[page] = JSON.parse(fs.readFileSync(out, 'utf8'));
  }

  console.log('motion-probe: comparing probe records to playwright observations...');
  for (const page of PAGES) {
    const record = records[page];
    if (record.schema !== 'motion-probe-v1') problems.push(page + ': bad schema ' + record.schema);
    for (const item of record.items) {
      const label = page + '/' + item.id;
      if (item.status === 'unknown') {
        // Unmapped map entries are coverage gaps, not states: assert the
        // unknown + next_action contract, never compare measured fields.
        if (typeof item.next_action !== 'string' || item.next_action.length === 0) {
          problems.push(label + ': unknown item missing next_action');
        }
        continue;
      }
      const exp = observed[page]?.[item.id];
      if (!exp) { problems.push(label + ': no playwright observation'); continue; }
      expectStatus(item.checks?.before?.visible, exp.before, label + ' before.visible', problems);
      expectStatus(item.checks?.after?.visible, exp.after, label + ' after.visible', problems);
      expectStatus(item.loads?.reduced_motion, exp.reduced_motion ? 'visible' : 'not_visible', label + ' loads.reduced_motion', problems);
      expectStatus(item.loads?.js_off, exp.js_off ? 'visible' : 'not_visible', label + ' loads.js_off', problems);
    }
    // For every observed item there must be a mapped probe item.
    for (const id of Object.keys(observed[page] ?? {})) {
      if (!record.items.some((i) => i.id === id)) problems.push(page + '/' + id + ': observed but missing from probe record');
    }
  }

  if (problems.length > 0) {
    for (const p of problems) console.error('MISMATCH ' + p);
    failed = true;
  }
  if (failed) fail('motion-probe: FAILED');
  fs.rmSync(SCRATCH, { recursive: true, force: true });
  console.log('motion-probe: ok — probe records match playwright observations on ' + PAGES.length + ' pages');
}

main().catch((e) => { console.error(e); process.exit(1); });
