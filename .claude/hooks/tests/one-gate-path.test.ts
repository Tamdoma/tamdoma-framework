/**
 * one-gate-path criterion tests (brief 3, 4, 5, 6)
 *
 * The runner is the only path that runs dev-build-astro's registry gates:
 * post-build-gate.md, whole-skill-default.md and build-verify.md hold no
 * command that runs a registry gate script and no manual grep block;
 * pre-page-gate.md keeps its automated check; verify-metadata-boundary.js
 * enters the registry on the routes its prose ran; the content-specimen
 * check is deleted repo-wide outside recorded transcripts.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { describe, expect, test } from 'bun:test';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const SKILLS_DIR = path.join(ROOT, 'skills', 'dev-build-astro');
const POST_BUILD = path.join(SKILLS_DIR, 'subroutines', 'phases', 'post-build-gate.md');
const WHOLE_DEFAULT = path.join(SKILLS_DIR, 'subroutines', 'phases', 'whole-skill-default.md');
const BUILD_VERIFY = path.join(SKILLS_DIR, 'subroutines', 'phases', 'build-verify.md');
const PRE_PAGE = path.join(SKILLS_DIR, 'subroutines', 'phases', 'pre-page-gate.md');
const FIDELITY = path.join(SKILLS_DIR, 'subroutines', 'phases', 'fidelity-gate.md');
const GATES_FILE = path.join(SKILLS_DIR, 'verification-gates.json');

const POST_BUILD_FILES = [POST_BUILD, WHOLE_DEFAULT, BUILD_VERIFY];
// Built by join so this file's own scan does not self-match.
const SPECIMEN = ['verify', 'content', 'specimen'].join('-');
const SPECIMEN_SCRIPT = SPECIMEN + '.js';

interface GateEntry {
  id?: string;
  routes?: string[];
  blocking?: boolean;
  script?: string;
  args?: string[];
}

function registryScripts(): Set<string> {
  const gates = JSON.parse(fs.readFileSync(GATES_FILE, 'utf8')) as { gates?: GateEntry[] };
  return new Set((gates.gates ?? [])
    .map((gate) => gate.script ?? '')
    .filter((script) => script !== '')
    .map((script) => path.posix.basename(script)));
}

describe('criterion 3: the three prose files hold no hand-run gate path', () => {
  test('no line names a registry gate script under scripts/', () => {
    const basenames = registryScripts();
    for (const file of POST_BUILD_FILES) {
      const offenders = fs.readFileSync(file, 'utf8')
        .split('\n')
        .filter((line) => line.includes('scripts/') && [...basenames].some((base) => line.includes(base)));
      expect(offenders, path.basename(file) + ' still carries a gate-script command line').toEqual([]);
    }
  });

  test('no manual grep block remains in the three files', () => {
    for (const file of POST_BUILD_FILES) {
      const offenders = fs.readFileSync(file, 'utf8')
        .split('\n')
        .filter((line) => /^\s*grep\b/.test(line));
      expect(offenders, path.basename(file) + ' still carries a manual grep command').toEqual([]);
    }
  });

  test('pre-page-gate.md keeps its automated architecture check', () => {
    const text = fs.readFileSync(PRE_PAGE, 'utf8');
    expect(text).toContain('verify-astro-architecture.js');
  });
});

describe('criterion 4: metadata-boundary joins the registry on the prose routes', () => {
  test('verification-gates.json carries a blocking metadata-boundary entry', () => {
    const gates = JSON.parse(fs.readFileSync(GATES_FILE, 'utf8')) as { gates?: GateEntry[] };
    const gate = (gates.gates ?? []).find((entry) => entry.id === 'metadata-boundary');
    expect(gate, 'metadata-boundary gate missing from the registry').toBeDefined();
    expect(gate?.blocking).toBe(true);
    expect(gate?.routes).toEqual(['default', 'build-verify', 'page-assembly-finalize']);
    expect(gate?.script).toBe('scripts/verify-metadata-boundary.js');
    expect(gate?.args).toEqual(['${project_path}']);
  });

  test('the script passes with its truthful no-subject line on a project without src/data', () => {
    const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'meta-boundary-empty-'));
    try {
      const run = spawnSync(process.execPath, [path.join(SKILLS_DIR, 'scripts', 'verify-metadata-boundary.js'), dir], { encoding: 'utf8' });
      expect(run.status, (run.stdout ?? '') + (run.stderr ?? '')).toBe(0);
      expect(run.stdout).toContain('Nothing to check');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('criterion 5: the content-specimen check is gone outside recordings', () => {
  test('rg finds ' + SPECIMEN + ' nowhere outside test fixtures recordings', () => {
    const result = spawnSync('rg', ['--hidden', '-l', SPECIMEN], { cwd: ROOT, encoding: 'utf8' });
    const live = (result.stdout ?? '').split('\n')
      .filter((line) => line !== '')
      .filter((line) => !line.startsWith('hooks/tests/fixtures/'));
    expect(live, 'live references to ' + SPECIMEN + ' remain').toEqual([]);
    const script = path.join(SKILLS_DIR, 'scripts', SPECIMEN_SCRIPT);
    expect(fs.existsSync(script), SPECIMEN_SCRIPT + ' still exists').toBe(false);
  });

  test('no specimen prose remains in post-build-gate, whole-skill-default or fidelity-gate', () => {
    for (const file of [POST_BUILD, WHOLE_DEFAULT, FIDELITY]) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text, path.basename(file) + ' still carries a Specimen line').not.toContain('Specimen');
      expect(text, path.basename(file) + ' still carries comp-rich-text').not.toContain('comp-rich-text');
      expect(text, path.basename(file) + ' still carries ' + SPECIMEN).not.toContain(SPECIMEN);
    }
  });
});

describe('criterion 6: the deferred prose steps stay', () => {
  // csp-embed-notes removes the CSP freshness assertion: the freshness
  // pre-check leaves post-build-gate.md when verify-csp-freshness.ts enters
  // the gate registry. parity-mockup-scope owns the remaining assertion and
  // the second gate leaf to land deletes this test.
  test('post-build-gate.md keeps the variant parity step', () => {
    const text = fs.readFileSync(POST_BUILD, 'utf8');
    expect(text).toContain('verify-variant-parity.ts');
  });
});
