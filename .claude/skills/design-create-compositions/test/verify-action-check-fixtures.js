#!/usr/bin/env node
// Verifies action-check fixtures: each case dir under cases/ carries
// composition.json, component-map.json, writer/*.md and case.json with
// { name, ia, flags, expectFindings, expectUnverified, expectEvidence?, expectExit, expectHalt? }.
// flags values are case-relative paths for
// business/forms-config/intake-root/mockup/component-library and literal strings for
// phone/email. expectHalt is an optional stderr substring (INVALID_INPUT
// halts print their reason there). The verifier runs the real
// check-candidate-bindings.js CLI per case (the Gate 12/13 boundary) and
// compares sorted stdout lines and exit code exactly.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const fixtureRoot = process.env.ACTION_CHECK_FIXTURE_ROOT || path.join(__dirname, 'action-check-fixtures', 'cases');
const cli = path.join(__dirname, '..', 'scripts', 'check-candidate-bindings.js');

let failures = 0;

for (const name of fs.readdirSync(fixtureRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()) {
  try {
    const dir = path.join(fixtureRoot, name);
    const spec = JSON.parse(fs.readFileSync(path.join(dir, 'case.json'), 'utf8'));
    const args = [
      cli,
      path.join(dir, 'composition.json'),
      path.join(dir, 'writer'),
      path.join(dir, 'component-map.json'),
      dir,
      spec.ia === null ? '-' : spec.ia,
      '--component-root', dir,
    ];
    for (const flag of ['phone', 'email', 'business', 'forms-config', 'intake-root', 'mockup', 'component-library']) {
      const value = spec.flags && spec.flags[flag];
      if (value === undefined) continue;
      const resolved = flag === 'business' || flag === 'forms-config' || flag === 'intake-root' || flag === 'mockup' || flag === 'component-library'
        ? path.join(dir, value)
        : value;
      args.push('--' + flag, resolved);
    }
    const run = spawnSync('bun', args, { encoding: 'utf8' });
    const lines = run.stdout.split('\n').map((line) => line.trim()).filter((line) => line.length > 0).sort();
    const findings = lines.filter((line) => !line.startsWith('UNVERIFIED ') && !line.startsWith('EVIDENCE '));
    const unverified = lines.filter((line) => line.startsWith('UNVERIFIED '));
    const evidence = lines.filter((line) => line.startsWith('EVIDENCE '));
    const problems = [];
    if (run.status !== spec.expectExit) {
      problems.push(`exit=${run.status} want ${spec.expectExit} stderr=${run.stderr.trim().slice(0, 200)}`);
    }
    if (spec.expectHalt !== undefined && !run.stderr.includes(spec.expectHalt)) {
      problems.push(`stderr missing halt '${spec.expectHalt}': ${run.stderr.trim().slice(0, 200)}`);
    }
    if (JSON.stringify(findings) !== JSON.stringify([...spec.expectFindings].sort())) {
      problems.push(`findings=${JSON.stringify(findings)} want ${JSON.stringify(spec.expectFindings)}`);
    }
    if (JSON.stringify(unverified) !== JSON.stringify([...spec.expectUnverified].sort())) {
      problems.push(`unverified=${JSON.stringify(unverified)} want ${JSON.stringify(spec.expectUnverified)}`);
    }
    if (spec.expectEvidence !== undefined &&
        JSON.stringify(evidence) !== JSON.stringify([...spec.expectEvidence].sort())) {
      problems.push(`evidence=${JSON.stringify(evidence)} want ${JSON.stringify([...spec.expectEvidence].sort())}`);
    }
    if (problems.length > 0) throw new Error(`${name} ${problems.join(' | ')}`);
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`[FAIL] ${error.message}`);
  }
}

if (failures > 0) process.exit(1);
console.log('[PASS] action-check fixtures verified');
