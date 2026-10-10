/**
 * inject-schema-facts Test
 *
 * Covers the schema-facts injector CLI: reads schema-recommendations.md through
 * the shared plan reader, resolves declared tokens from a facts file, and
 * prints { "<route>": schema_facts }. Reader error codes (SCHEMA_PLAN_*) and
 * SCHEMA_FACTS_MISSING:<route> are the stderr contract.
 */

import { afterAll, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const injector = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-schema-facts.ts');
const scratch = createScratchRepo('inject-schema-facts-');
const fixtureRoot = path.join(scratch.root, '.temp/inject-schema-facts-test');

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[]): RunResult {
  const proc = Bun.spawnSync(['bun', injector, ...args], { cwd: scratch.root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeFixture(rel: string, content: string): string {
  const file = path.join(fixtureRoot, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const FENCE = String.fromCharCode(96, 96, 96);
const markedDoc = (plan: unknown): string =>
  ['# Schema recommendations', '', 'Prose for humans.', '', '<!-- schema-plan:v1 -->', FENCE + 'json',
    JSON.stringify(plan, null, 2), FENCE, ''].join('\n');

const PLAN = {
  plan_format: 'schema-plan/v1',
  scope: 'local',
  producer_revision: 'schema-recommendation@1.0.1',
  tokens: ['site-url', 'business-name', 'promo-text'],
  templates: {
    'local-page': {
      graph: [
        {
          '@type': 'LocalBusiness',
          '@id': '[site-url]#organization',
          name: '[business-name]',
          url: '[site-url]',
        },
        {
          '@type': 'WebPage',
          '@id': '{site-url}#webpage',
          about: { '@id': '[site-url]#organization' },
          description: '[promo-text]',
        },
      ],
    },
  },
  routes: {
    '/': { template: 'local-page', tokens: { 'business-name': 'Acme Inc' } },
    '/about/': { template: 'local-page' },
  },
};

fs.rmSync(fixtureRoot, { recursive: true, force: true });
fs.mkdirSync(fixtureRoot, { recursive: true });
writeFixture('plan.md', markedDoc(PLAN));

test('resolves declared tokens from facts into every bound route graph', () => {
  writeFixture('facts.json', JSON.stringify({
    tokens: { 'site-url': 'https://acme.test', 'business-name': 'Wrong Global' },
    routes: { '/': {}, '/about/': {} },
  }));
  const r = run(['.temp/inject-schema-facts-test/plan.md', '.temp/inject-schema-facts-test/facts.json']);
  expect(r.code === 0, 'injector exited ' + r.code + ': ' + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as Record<string, Record<string, unknown>>;
  expect(Object.keys(out).sort()).toEqual(['/', '/about/']);
  const home = out['/'];
  expect(home.route).toBe('/');
  expect(home.template).toBe('local-page');
  const graph = home.graph as Record<string, unknown>[];
  // graph is the template's entity array with token substitution applied
  expect(graph[0]['@id']).toBe('https://acme.test#organization');
  expect(graph[0].name).toBe('Acme Inc');
  // curly-brace spellings of the same declared token resolve too
  expect(graph[1]['@id']).toBe('https://acme.test#webpage');
  expect((graph[1].about as Record<string, unknown>)['@id']).toBe('https://acme.test#organization');
  // plan route tokens outrank global facts
  const tv = home.token_values as Record<string, string>;
  expect(tv['site-url']).toBe('https://acme.test');
  expect(tv['business-name']).toBe('Acme Inc');
  const rels = home.required_relationships as { from: string; via: string; to: string }[];
  expect(rels[0]).toEqual({ from: 'https://acme.test#webpage', via: 'about', to: 'https://acme.test#organization' });
});

test('route facts merge over globals and plan tokens still win', () => {
  writeFixture('facts-route.json', JSON.stringify({
    tokens: { 'site-url': 'https://acme.test' },
    routes: { '/': {}, '/about/': { 'promo-text': 'About us!' } },
  }));
  const r = run(['.temp/inject-schema-facts-test/plan.md', '.temp/inject-schema-facts-test/facts-route.json']);
  expect(r.code === 0, 'injector exited ' + r.code + ': ' + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as Record<string, Record<string, unknown>>;
  const about = out['/about/'];
  expect((about.token_values as Record<string, string>)['promo-text']).toBe('About us!');
});

test('a declared token with no value stays unresolved in the graph and out of token_values', () => {
  writeFixture('facts-partial.json', JSON.stringify({
    tokens: { 'site-url': 'https://acme.test' },
    routes: { '/': {}, '/about/': {} },
  }));
  const r = run(['.temp/inject-schema-facts-test/plan.md', '.temp/inject-schema-facts-test/facts-partial.json']);
  expect(r.code === 0, 'unresolvable token must not fail dispatch: ' + r.stderr).toBe(true);
  const out = JSON.parse(r.stdout) as Record<string, Record<string, unknown>>;
  const graphJson = JSON.stringify(out['/'].graph);
  expect(graphJson.includes('[promo-text]')).toBe(true);
  const tv = out['/'].token_values as Record<string, string>;
  expect('promo-text' in tv).toBe(false);
});

test('reader error propagates with its SCHEMA_PLAN_* code', () => {
  writeFixture('no-marker.md', '# Schema recommendations\nno plan block\n');
  const r = run(['.temp/inject-schema-facts-test/no-marker.md', '.temp/inject-schema-facts-test/facts.json']);
  expect(r.code !== 0).toBe(true);
  expect(r.stderr.includes('SCHEMA_PLAN_MISSING')).toBe(true);
});

test('a planned route with no facts entry is named SCHEMA_FACTS_MISSING:<route>', () => {
  writeFixture('facts-missing-route.json', JSON.stringify({
    tokens: { 'site-url': 'https://acme.test' },
    routes: { '/': {} },
  }));
  const r = run(['.temp/inject-schema-facts-test/plan.md', '.temp/inject-schema-facts-test/facts-missing-route.json']);
  expect(r.code !== 0).toBe(true);
  expect(r.stderr.includes('SCHEMA_FACTS_MISSING:/about/')).toBe(true);
});

test('an unreadable facts file fails as SCHEMA_FACTS_MISSING:<path>', () => {
  const r = run(['.temp/inject-schema-facts-test/plan.md', '.temp/inject-schema-facts-test/absent.json']);
  expect(r.code !== 0).toBe(true);
  expect(r.stderr.includes('SCHEMA_FACTS_MISSING')).toBe(true);
});
afterAll(() => scratch.cleanup());
