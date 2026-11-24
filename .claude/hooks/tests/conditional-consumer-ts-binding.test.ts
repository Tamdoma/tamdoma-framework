import { test, expect } from 'bun:test';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
type PageData = Record<string, JsonValue>;

const repo: string = resolve(import.meta.dir, '../../..');
const recordings: string = join(import.meta.dir, 'fixtures/composition-spine/recordings');
// Derived page data carries its consumer-keyed entries under `sections`.
const drain: PageData = (JSON.parse(readFileSync(join(recordings, 'stage-10/inputs/page-data/services/drain-cleaning.json'), 'utf8')) as { sections: PageData }).sections;
const plumbing: PageData = (JSON.parse(readFileSync(join(recordings, 'stage-10/inputs/page-data/services/plumbing.json'), 'utf8')) as { sections: PageData }).sections;
const cases: Array<{ name: string; data: PageData; expectedErrors: number }> = [
  { name: 'recorded conditional absence', data: drain, expectedErrors: 0 },
  { name: 'missing required consumer', data: Object.fromEntries(Object.entries(drain).filter(([key]) => key !== 'service-body')), expectedErrors: 1 },
  { name: 'conditional consumer present', data: { ...drain, 'service-extras': plumbing['service-extras'] }, expectedErrors: 0 },
];

for (const scenario of cases) {
  test(`manifest-backed TS binding preserves ${scenario.name}`, () => {
    const root: string = mkdtempSync(join(tmpdir(), 'conditional-consumer-ts-'));
    try {
      const maps: string = join(root, 'maps');
      const project: string = join(root, 'project');
      const family: string = join(project, 'src/data/services');
      mkdirSync(join(maps, 'templates'), { recursive: true });
      mkdirSync(family, { recursive: true });
      copyFileSync(join(recordings, 'stage-2/output/templates/service.json'), join(maps, 'templates/service.json'));
      copyFileSync(join(recordings, 'stage-2/output/_vocabulary-manifest.json'), join(maps, '_vocabulary-manifest.json'));
      writeFileSync(join(family, '_compositions.ts'), 'export default {};\n');
      const entries: string[] = Object.entries(scenario.data).map(([key, entry]) => `${JSON.stringify(key)}: ${JSON.stringify(entry)},`);
      writeFileSync(join(family, 'drain-cleaning.ts'), ['export default {', ...entries, '};'].join('\n'));
      // Membership is declared through .page-map.json (composition-page-map):
      // drain-cleaning binds its TS module; plumbing is declared but unbound.
      writeFileSync(join(project, '.page-map.json'), JSON.stringify([
        { route: '/services/drain-cleaning/', unit_id: 'drain-cleaning', data_file: 'src/data/services/drain-cleaning.ts', template: 'service', sources: [] },
        { route: '/services/plumbing/', unit_id: 'plumbing', data_file: null, template: 'service', sources: [] },
      ]));
      const result: SpawnSyncReturns<string> = spawnSync('node', [join(repo, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js'), '--project-path', project, '--composition-maps-path', maps], { encoding: 'utf8' });
      const output: string = result.stdout + result.stderr;
      expect(output).toContain('UNVERIFIABLE_IMAGE_PROP_WIRING');
      const bindingErrors: string[] = output.split('\n').filter((line: string) => line.includes('TS binding/services/drain-cleaning:'));
      expect(bindingErrors.length, output).toBe(scenario.expectedErrors);
      if (scenario.expectedErrors > 0) expect(bindingErrors[0]).toContain('"service-body"');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
