/**
 * section-shape-membership-gate: the finalize membership refusal at its real
 * entry point — check-section-shape-membership.js over a composition directory
 * plus a _component-map.json, driven by the committed composition-rules
 * fixtures (B F1/F2/F3).
 */
import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const ROOT = path.resolve(import.meta.dir, '../../..');
const CHECKER = path.join(ROOT, '.claude/skills/design-create-compositions/scripts/check-section-shape-membership.js');
const FIXTURES = path.join(ROOT, '.claude/skills/design-create-compositions/kit/fixtures/composition-rules');

function runFixture(name: string): { status: number; output: string } {
  const fixture = JSON.parse(fs.readFileSync(path.join(FIXTURES, `${name}.json`), 'utf8'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shape-membership-gate-'));
  try {
    // Real finalize layout: compositions under custom/ and templates/, with
    // companion artifacts (_vocabulary-manifest.json, _navigation-spec.json)
    // sitting beside them at the compositions root.
    const outputDir = path.join(tmp, 'output');
    for (const [rel, composition] of Object.entries(fixture.compositions)) {
      const target = path.join(outputDir, rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, JSON.stringify(composition));
    }
    fs.writeFileSync(path.join(outputDir, '_vocabulary-manifest.json'), JSON.stringify({ version: 2, sections: {} }));
    fs.writeFileSync(path.join(outputDir, '_navigation-spec.json'), JSON.stringify({ version: 1, entries: [] }));
    const mapPath = path.join(tmp, '_component-map.json');
    fs.writeFileSync(mapPath, JSON.stringify(fixture.componentMap));
    const result = spawnSync('bun', [CHECKER, outputDir, mapPath], {
      cwd: path.dirname(ROOT),
      encoding: 'utf8',
    });
    return { status: result.status ?? -1, output: `${result.stdout}${result.stderr}` };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

describe('finalize membership checker at the CLI boundary', () => {
  test('a comp-hero bound to a hero section with no consumes_shape refuses naming section, shape and component', () => {
    const r = runFixture('shape-membership-undeclared-negative');
    expect(r.status).toBe(1);
    expect(r.output).toContain('COMPONENT_SHAPE_UNDECLARED');
    expect(r.output).toContain('hero');
    expect(r.output).toContain('comp-hero');
  });

  test('a bound section whose shape the component does not declare refuses with the missing role', () => {
    const r = runFixture('shape-membership-negative');
    expect(r.status).toBe(1);
    expect(r.output).toContain('COMPONENT_SHAPE_MISMATCH');
    expect(r.output).toContain('comp-hero');
  });

  test('atom-mode membership checks the consuming child component, not the wrapper', () => {
    const r = runFixture('shape-membership-atom-negative');
    expect(r.status).toBe(1);
    expect(r.output).toContain('COMPONENT_SHAPE_MISMATCH');
    expect(r.output).toContain('comp-block-callout-box');
  });

  test('declared Buffalo-shaped and atom-shaped inputs pass', () => {
    for (const name of ['shape-membership-positive', 'shape-membership-atom-positive']) {
      const r = runFixture(name);
      expect(r.status, `${name}: ${r.output}`).toBe(0);
    }
  });

  test('one passing case per member-item role (criterion 3)', () => {
    for (const role of ['testimonials', 'office-directory', 'tv-appearances']) {
      const r = runFixture(`shape-membership-role-${role}`);
      expect(r.status, `${role}: ${r.output}`).toBe(0);
    }
  });

  test('the recorded composer output dir with companion artifacts refuses the undeclared hero', () => {
    // Recreate the undeclared hero on a copy of the map. The current composer
    // recording declares its shape so it can pass finalize.
    const recordedRoot = path.join(
      ROOT,
      '.claude/hooks/tests/fixtures/declared-surfaces/recordings/composer/output',
    );
    const recordedMap = path.join(recordedRoot, 'component-library/_component-map.json');
    const map = JSON.parse(fs.readFileSync(recordedMap, 'utf8')) as {
      components: Record<string, { consumes_shape?: string[] }>;
    };
    delete map.components['comp-hero-home'].consumes_shape;

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shape-membership-hero-'));
    try {
      const mapPath = path.join(tmp, '_component-map.json');
      fs.writeFileSync(mapPath, JSON.stringify(map));
      for (const target of [recordedRoot, path.join(recordedRoot, 'custom/home.json')]) {
        const result = spawnSync('bun', [CHECKER, target, mapPath], {
          cwd: path.dirname(ROOT),
          encoding: 'utf8',
        });
        expect(result.status, result.stderr).toBe(1);
        const output = `${result.stdout}${result.stderr}`;
        expect(output).toContain('COMPONENT_SHAPE_UNDECLARED');
        expect(output).toContain('comp-hero-home');
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
