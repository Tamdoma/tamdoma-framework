/**
 * link-style finding proofs — #841 / website-at-source link-style.
 *
 * measure-text-contrast.ts must fail a body-copy `a[href]` that has no
 * underline and under 3:1 contrast against its block text (WCAG 1.4.1), and
 * must not fail underlined, sufficiently contrasted, button-styled,
 * heading, whole-block, role-button, list-item, or non-`main` links.
 * Runs the real CLI once over the committed fixture dist in tmp.
 */
import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(__dirname, '..', '..', '..', '..');
const SCRIPT = join(ROOT, '.claude/skills/test-verify/scripts/measure-text-contrast.ts');
const FIXTURE = join(ROOT, '.claude/skills/test-verify/scripts/fixtures/text-contrast/link-style/dist');
const BUILD_ID = 'link-style-test';

interface Finding {
  route: string;
  viewport: number;
  scheme: string;
  selector: string;
  ratio?: number;
  threshold?: number;
  state: 'fail' | 'unresolved';
  reason?: string;
  excerpt: string;
}

test('link finding: only non-underlined low-contrast body links fail', () => {
  const root = mkdtempSync(join(tmpdir(), 'link-style-'));
  try {
    const project = join(root, 'project');
    const dist = join(root, 'dist');
    const maps = join(root, 'maps');
    cpSync(FIXTURE, dist, { recursive: true });
    mkdirSync(project, { recursive: true });
    writeFileSync(join(project, '.build-published.json'), JSON.stringify({ build_id: BUILD_ID }));
    writeFileSync(
      join(dist, '.build-origin.json'),
      JSON.stringify({ build_id: BUILD_ID, built_at: '2026-01-01T00:00:00.000Z', routes: ['/'] }),
    );
    mkdirSync(maps, { recursive: true });

    const res = spawnSync(
      'bun',
      [SCRIPT, project, '--dist-root', dist, '--composition-maps-path', maps],
      { encoding: 'utf8', timeout: 240_000 },
    );
    const report = JSON.parse(
      readFileSync(join(project, '.text-contrast-report.json'), 'utf8'),
    ) as { verdict: string; findings: Finding[] };

    expect(res.status).toBe(1);
    expect(report.verdict).toBe('fail');

    const fails = report.findings.filter((finding) => finding.state === 'fail');
    const excerpts = [...new Set(fails.map((finding) => finding.excerpt))].sort();
    expect(excerpts).toEqual(['a low-contrast link', 'a near-cutoff link', 'an undetectable link']);
    // Two viewports, light scheme only: each violating link reports once per viewport.
    const nearFailing = fails.filter(
      (f) => f.selector.startsWith('a') && f.excerpt === 'a near-cutoff link',
    );
    expect(nearFailing.length).toBe(2);
    for (const f of nearFailing) {
      expect(f.state).toBe('fail');
      expect(f.threshold).toBe(3);
      expect(f.ratio).toBeLessThan(3);
      expect(f.reason).toContain('underline');
      expect(f.producer).toBe('emit-section-components');
    }
    expect(fails.length).toBe(6);
    for (const finding of fails) {
      expect(finding.route).toBe('/');
      expect(finding.selector).toContain('a');
    }
    const absent = [
      'Header link out of scope',
      'an underlined link',
      'a contrasting link',
      'a button-styled link',
      'a heading link',
      'a whole-block link card',
      'a list-item link',
      'a role-button link',
    ];
    for (const text of absent) {
      expect(
        fails.filter((finding) => finding.excerpt === text).length,
        `${text} must not be a fail finding`,
      ).toBe(0);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 300_000);
