import { expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// playback-to-core: the real-browser playback proof moves out of the
// hooks:selftest glob into framework:verify:core as test:playback-probe.
// These guards fail if a browser-launching import returns to the selftest
// lane, or if the core membership or file placement drifts.
// The only live launch vector is page-measure.mjs launchIsolatedBrowser
// (motion-probe-reasons.test.ts calls runMotionProbe with browser null and
// launches nothing); playwright is a second real-browser door.

const TESTS_DIR: string = import.meta.dir;
const REPO_ROOT: string = join(TESTS_DIR, '..', '..', '..');
const MOVED_PATH: string =
  '.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts';
const BROWSER_IMPORTS: readonly RegExp[] = [
  /page-measure\.mjs/,
  /launchIsolatedBrowser/,
  /@playwright\/test/,
];

function scriptMembers(name: string, scripts: Record<string, string>): string[] {
  return (scripts[name] ?? '').split(/\s+/);
}

test('no hooks selftest file imports the browser launcher', (): void => {
  const offenders: string[] = readdirSync(TESTS_DIR)
    .filter((f) => f.endsWith('.test.ts') && f !== 'playback-lane.test.ts')
    .filter((f) => {
      const src: string = readFileSync(join(TESTS_DIR, f), 'utf8');
      return BROWSER_IMPORTS.some((re) => re.test(src));
    });
  expect(offenders).toEqual([]);
});

test('the playback proof is its own framework:verify:core member, once', (): void => {
  const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };
  const proof: string = pkg.scripts['test:playback-probe'] ?? '';
  expect(proof, 'test:playback-probe script missing').not.toBe('');
  expect(proof).toContain('kit/scripts/lib/playback-probe.test.ts');
  const core: string[] = scriptMembers('framework:verify:core', pkg.scripts);
  expect(core.filter((m) => m === 'test:playback-probe').length).toBe(1);
  const lanes: string[] = [
    'framework:verify:cheap',
    ...core.filter((m) => m.startsWith('framework:verify:')),
  ];
  for (const lane of lanes) {
    expect(scriptMembers(lane, pkg.scripts), lane).not.toContain('test:playback-probe');
  }
});

test('the playback test lives beside the probe library, not in the selftest glob', (): void => {
  expect(existsSync(join(REPO_ROOT, MOVED_PATH))).toBe(true);
  expect(existsSync(join(TESTS_DIR, 'playback-probe.test.ts'))).toBe(false);
});
