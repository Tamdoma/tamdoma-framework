import { test, expect } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

type LandingComposition = {
  sections: Array<{ binding: { props: Record<string, { ref?: string | string[] }> } }>;
};
type LandingData = { sections: { hero: { heading: string } } };

test('landing labels do not hide omitted display heading, bridge or note bodies', () => {
  const root: string = path.resolve(import.meta.dir, '../../..');
  const candidate: string = path.join(root,
    '.claude/skills/design-create-compositions/test/action-check-fixtures/cases/landing-anchors-labels');
  const extracted: string = path.join(root,
    '.claude/skills/dev-build-astro/test/check-extracted-entries/landing-labels');
  const temporary: string = fs.mkdtempSync(path.join(os.tmpdir(), 'landing-label-coverage-'));
  const detected: boolean[] = [];
  try {
    const omissions: string[][] = [
      ['hero#headline', 'hero#paragraph-2'],
      ['hero#primary-cta', 'hero#paragraph-4'],
      ['social-proof#founder-note', 'social-proof#paragraph-6', 'social-proof#paragraph-7'],
    ];
    for (const refs of omissions) {
      const composition: LandingComposition = JSON.parse(
        fs.readFileSync(path.join(candidate, 'composition.json'), 'utf8'));
      for (const section of composition.sections) {
        for (const prop of Object.values(section.binding.props)) {
          if (Array.isArray(prop.ref)) prop.ref = prop.ref.filter((ref: string): boolean => !refs.includes(ref));
        }
      }
      const compositionPath: string = path.join(temporary, 'composition.json');
      fs.writeFileSync(compositionPath, JSON.stringify(composition));
      const result: SpawnSyncReturns<string> = spawnSync('node', [
        path.join(root, '.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js'),
        compositionPath, path.join(candidate, 'writer'), path.join(candidate, 'component-map.json'),
        candidate, '-', '--mockup', path.join(candidate, 'mockup/landing-page.html'),
      ], { cwd: root, encoding: 'utf8' });
      expect(result.stderr.toString()).toBe('');
      detected.push(result.status === 0 && result.stdout.toString().includes('EVIDENCE') &&
        result.stdout.toString().includes('unbound-unit ' + refs[1]));
    }

    const data: LandingData = JSON.parse(fs.readFileSync(path.join(extracted, 'data/page.json'), 'utf8'));
    data.sections.hero.heading = 'Replacement heading';
    const dataPath: string = path.join(temporary, 'page.json');
    fs.writeFileSync(dataPath, JSON.stringify(data));
    const result: SpawnSyncReturns<string> = spawnSync('bun', [
      path.join(root, '.claude/skills/dev-build-astro/scripts/check-extracted-entries.js'),
      '--data', dataPath, '--writer', path.join(extracted, 'landing_copy'),
      '--landing-census', path.join(extracted, 'landing_copy'), '--offer-slug', 'offer-a',
      '--composition', path.join(extracted, 'composition.json'),
      '--component-map', path.join(extracted, 'component-map.json'),
      '--manifest', path.join(extracted, 'manifest.yaml'), '--log', path.join(extracted, 'log.md'),
      '--asset-root', extracted, '--ia', path.join(extracted, 'ia.md'),
    ], { cwd: root, encoding: 'utf8' });
    expect(result.stderr.toString()).toBe('');
    detected.push(result.status === 0 && result.stdout.toString().includes('EVIDENCE') &&
      result.stdout.toString().includes('unbound-unit hero#paragraph-2'));
    expect(detected).toEqual([true, true, true, true]);
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
});
