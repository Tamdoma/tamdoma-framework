/**
 * projection-extraction.test.ts — extract-template-family.ts with a
 * projection-bound related-links section (leaf canonical-list-binding),
 * brief criterion 3.
 *
 * Pass: a related-links section binding a writer heading and intro plus
 * the office town projection on items derives page data holding the
 * writer text and the built items.
 * Refusals, each in write and check mode: an unknown projection name and
 * a value carrying projection together with ref or literal fail naming
 * the page, section and prop. A projection-bound page with no page plan
 * input fails in write mode; in check mode it passes, while an unmatched
 * route with a page plan bound fails in check mode too, as in write mode.
 *
 * RED before implementation: the projection binding kind does not exist;
 * projection props bind as literals, nothing is refused and no items
 * build.
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { dump as dumpYaml } from 'js-yaml';

const ROOT: string = resolve(import.meta.dir, '../../..');
const SCRIPT: string = join(ROOT, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts');

interface RunResult { status: number; stdout: string; stderr: string }

const tmpDirs: string[] = [];
afterAll(() => {
  for (const dir of tmpDirs) rmSync(dir, { recursive: true, force: true });
});

const PAGE_PLAN = {
  routes: [
    { route: '/locations/metro/alpha', name: 'Alpha', page_role: 'geo_area', office: 'metro', area: 'Alpha' },
    { route: '/locations/metro/beta', name: 'Beta', page_role: 'geo_area', office: 'metro', area: 'Beta' },
    { route: '/locations/metro/gamma', name: 'Gamma', page_role: 'geo_area', office: 'metro', area: 'Gamma' },
    { route: '/services/alden', name: 'Pest Control in Alden', page_role: 'geo_area', office: 'metro', area: 'Alden' },
  ],
};

const EXPECTED_ITEMS = [
  { title: 'Alpha', href: '/locations/metro/alpha' },
  { title: 'Beta', href: '/locations/metro/beta' },
  { title: 'Gamma', href: '/locations/metro/gamma' },
];

type ItemsBinding = Record<string, unknown>;

interface FixtureOptions {
  itemsBinding: ItemsBinding;
  route: string;
  withPlan: boolean;
  check: boolean;
}

const writerPage = (route: string): string => [
  '---',
  'page_type: service',
  'slug: alden',
  `route: ${route}`,
  '---',
  '',
  '# Pest Control in Alden',
  '',
  '<!-- section: related -->',
  '',
  '## Nearby Towns',
  '',
  'We also serve these nearby towns.',
  '',
  '<!-- METADATA -->',
  '',
  '## Handoff Notes',
  '',
  '- Completed: all sections',
  '',
].join('\n');

const composition = (itemsBinding: ItemsBinding): Record<string, unknown> => ({
  $schema: 'template-composition-v1',
  templateType: 'service',
  pages: ['alden'],
  contentArea: {
    sections: [
      {
        order: 1,
        component: 'comp-section-links',
        shape: 'related-links',
        content_mapping: 'related',
        binding: {
          consumer_id: 'related',
          sources: ['related'],
          component: 'comp-section-links',
          props: {
            heading: { ref: 'related' },
            intro: { ref: 'related' },
            items: itemsBinding,
          },
          shown: ['heading', 'intro', 'items'],
        },
      },
    ],
  },
});

function makeFixture(options: FixtureOptions): { dir: string; args: string[] } {
  const dir: string = mkdtempSync(join(tmpdir(), 'projection-extraction-'));
  tmpDirs.push(dir);
  mkdirSync(join(dir, 'writer'), { recursive: true });
  mkdirSync(join(dir, 'compositions'), { recursive: true });
  writeFileSync(join(dir, 'writer', 'alden.md'), writerPage(options.route));
  writeFileSync(join(dir, 'writer', 'manifest.yaml'), dumpYaml({
    units: [{ unit_id: 'alden', unit_type: 'service-page', path: 'alden.md', route: options.route, status: 'complete' }],
  }));
  writeFileSync(join(dir, 'compositions', 'service.json'), JSON.stringify(composition(options.itemsBinding), null, 2));
  writeFileSync(join(dir, 'members.json'), JSON.stringify(['alden']));
  if (options.withPlan) {
    writeFileSync(join(dir, 'page-plan.yaml'), dumpYaml(PAGE_PLAN));
  }
  const args: string[] = [
    SCRIPT,
    '--family', 'service',
    '--composition', join(dir, 'compositions', 'service.json'),
    '--members', join(dir, 'members.json'),
    '--writer-manifest', join(dir, 'writer', 'manifest.yaml'),
    '--writer', join(dir, 'writer'),
  ];
  if (options.check) {
    args.push('--check');
  } else {
    writeFileSync(join(dir, 'site-media-map.json'), '{"schema":"site-media-map-v1","entries":{},"video_groups":{},"files":{}}');
    writeFileSync(join(dir, 'component-map.json'), '{"$schema":"component-map-v1","components":{}}');
    args.push(
      '--out', join(dir, 'project'),
      '--site-media-map', join(dir, 'site-media-map.json'),
      '--component-map', join(dir, 'component-map.json'),
    );
  }
  if (options.withPlan) {
    args.push('--page-plan', join(dir, 'page-plan.yaml'));
  }
  return { dir, args };
}

const runExtraction = (options: FixtureOptions): { result: RunResult; dir: string } => {
  const { dir, args } = makeFixture(options);
  const proc = spawnSync('bun', args, { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
  return {
    result: { status: proc.status ?? 1, stdout: proc.stdout ?? '', stderr: proc.stderr ?? '' },
    dir,
  };
};

const PROJECTION: ItemsBinding = { projection: 'office-towns' };

describe('criterion 3 pass: writer heading and intro plus built projection items', () => {
  test('write mode derives page data holding the writer text and the built items', () => {
    const { result, dir } = runExtraction({ itemsBinding: PROJECTION, route: '/services/alden', withPlan: true, check: false });
    expect(result.status, result.stderr + result.stdout).toBe(0);
    const dataFile: string = join(dir, 'project', 'src', 'data', 'service', 'alden.json');
    expect(existsSync(dataFile), 'page data file not written').toBe(true);
    const data = JSON.parse(readFileSync(dataFile, 'utf8')) as {
      sections: { related: { heading?: unknown; intro?: unknown; items?: unknown } };
    };
    expect(data.sections.related.heading).toBe('Nearby Towns');
    expect(data.sections.related.intro).toBe('We also serve these nearby towns.');
    expect(data.sections.related.items).toEqual(EXPECTED_ITEMS);
  });

  test('check mode with no page plan passes the projection-bound section', () => {
    const { result } = runExtraction({ itemsBinding: PROJECTION, route: '/services/alden', withPlan: false, check: true });
    expect(result.status, result.stderr + result.stdout).toBe(0);
    expect(result.stderr).not.toContain('PAGE_DATA_MISFIT');
    expect(result.stdout).toContain('DERIVED service/alden');
  });
});

interface RefusalCase {
  name: string;
  itemsBinding: ItemsBinding;
  route: string;
  withPlan: boolean;
  tokens: string[];
}

const REFUSAL_CASES: RefusalCase[] = [
  {
    name: 'unknown projection name',
    itemsBinding: { projection: 'county-cities' },
    route: '/services/alden',
    withPlan: true,
    tokens: ['PAGE_DATA_MISFIT PROJECTION_UNKNOWN alden', 'related', 'items', 'county-cities'],
  },
  {
    name: 'inherited-key projection name',
    itemsBinding: { projection: 'constructor' },
    route: '/services/alden',
    withPlan: true,
    tokens: ['PAGE_DATA_MISFIT PROJECTION_UNKNOWN alden', 'related', 'items', 'constructor'],
  },
  {
    name: 'projection beside ref',
    itemsBinding: { projection: 'office-towns', ref: 'related' },
    route: '/services/alden',
    withPlan: true,
    tokens: ['PAGE_DATA_MISFIT PROJECTION_DUAL_KEY alden', 'related', 'items'],
  },
  {
    name: 'projection beside literal',
    itemsBinding: { projection: 'office-towns', literal: [] },
    route: '/services/alden',
    withPlan: true,
    tokens: ['PAGE_DATA_MISFIT PROJECTION_DUAL_KEY alden', 'related', 'items'],
  },
  {
    name: 'no page plan input',
    itemsBinding: PROJECTION,
    route: '/services/alden',
    withPlan: false,
    tokens: ['PAGE_DATA_MISFIT PROJECTION_PLAN_MISSING alden', 'related', 'items'],
  },
  {
    name: 'route matches no geo plan entry',
    itemsBinding: PROJECTION,
    route: '/services/nowhere',
    withPlan: true,
    tokens: ['PAGE_DATA_MISFIT PROJECTION_ROUTE_UNMATCHED alden', 'related', 'items'],
  },
];

describe('criterion 3 refusals in write mode', () => {
  for (const refusal of REFUSAL_CASES) {
    test(`${refusal.name} fails naming the page, section and prop`, () => {
      const { result, dir } = runExtraction({ ...refusal, check: false });
      expect(result.status, result.stderr + result.stdout).not.toBe(0);
      for (const token of refusal.tokens) {
        expect(result.stderr, `missing token ${JSON.stringify(token)} in:\n${result.stderr}`).toContain(token);
      }
      expect(existsSync(join(dir, 'project', 'src', 'data', 'service', 'alden.json')), 'refused page wrote data').toBe(false);
    });
  }
});

describe('criterion 3 refusals in check mode', () => {
  const checkCases: RefusalCase[] = REFUSAL_CASES.filter((refusal) => ['unknown projection name', 'inherited-key projection name', 'projection beside ref', 'projection beside literal'].includes(refusal.name));
  for (const refusal of checkCases) {
    test(`${refusal.name} fails naming the page, section and prop`, () => {
      const { result } = runExtraction({ ...refusal, check: true });
      expect(result.status, result.stderr + result.stdout).not.toBe(0);
      for (const token of refusal.tokens) {
        expect(result.stderr, `missing token ${JSON.stringify(token)} in:\n${result.stderr}`).toContain(token);
      }
    });
  }

  test('check mode passes with no page plan input and refuses an unmatched route with a page plan', () => {
    const noPlan = REFUSAL_CASES.find((c) => c.name === 'no page plan input')!;
    const noPlanResult = runExtraction({ ...noPlan, check: true });
    expect(noPlanResult.result.status, `${noPlan.name} in check mode:\n${noPlanResult.result.stderr + noPlanResult.result.stdout}`).toBe(0);
    const unmatched = REFUSAL_CASES.find((c) => c.name === 'route matches no geo plan entry')!;
    const unmatchedResult = runExtraction({ ...unmatched, check: true });
    expect(unmatchedResult.result.status, `${unmatched.name} in check mode:\n${unmatchedResult.result.stderr + unmatchedResult.result.stdout}`).not.toBe(0);
    for (const token of unmatched.tokens) {
      expect(unmatchedResult.result.stderr, `missing token ${JSON.stringify(token)} in:\n${unmatchedResult.result.stderr}`).toContain(token);
    }
  });
});
