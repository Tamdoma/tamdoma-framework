import { expect, test } from 'bun:test';
import { createRequire } from 'node:module';

type PlanResult =
  | { plan: SchemaPlan; error?: never }
  | { plan?: never; error: { code: string; message: string } };

interface SchemaPlan {
  plan_format: string;
  scope: string;
  producer_revision: string;
  tokens: string[];
  templates: Record<string, unknown>;
  routes: Record<string, { template: string; tokens: Record<string, string> }>;
}

const { parseSchemaPlan, PLAN_FORMAT, PLAN_SCOPES } = createRequire(import.meta.url)('./index.js') as {
  parseSchemaPlan(markdown: string): PlanResult;
  PLAN_FORMAT: string;
  PLAN_SCOPES: readonly string[];
};

const VALID_PLAN = {
  plan_format: 'schema-plan/v1',
  scope: 'local',
  producer_revision: 'r1',
  tokens: ['site-url', 'business-name'],
  templates: {
    'local-page': {
      graph: [
        { '@type': 'LocalBusiness', '@id': '{site-url}#business', name: '{business-name}', url: '{site-url}' },
        { '@type': 'WebPage', '@id': '{site-url}#page', about: { '@id': '{site-url}#business' } },
      ],
    },
  },
  routes: {
    '/': { template: 'local-page', tokens: { 'business-name': 'Acme' } },
    '/contact/': { template: 'local-page' },
  },
};

const markedDoc = (plan: unknown): string =>
  [
    '# Schema recommendations',
    '',
    'Prose for humans.',
    '',
    'Example (not machine-read):',
    String.fromCharCode(96,96,96) + 'json',
    '{"decoy": true}',
    String.fromCharCode(96,96,96),
    '',
    '<!-- schema-plan:v1 -->',
    String.fromCharCode(96,96,96) + 'json',
    typeof plan === 'string' ? plan : JSON.stringify(plan, null, 2),
    String.fromCharCode(96,96,96),
    '',
    'More prose.',
  ].join('\n');

test('acceptance 1: returns the plan from the marked json block', () => {
  const result = parseSchemaPlan(markedDoc(VALID_PLAN));
  expect(result.error).toBeUndefined();
  expect(result.plan).toBeDefined();
  expect(result.plan?.plan_format).toBe(PLAN_FORMAT);
  expect(result.plan?.scope).toBe('local');
  expect(PLAN_SCOPES).toContain('local');
  expect(result.plan?.producer_revision).toBe('r1');
  expect(result.plan?.tokens).toEqual(['site-url', 'business-name']);
  expect(Object.keys(result.plan?.templates ?? {})).toEqual(['local-page']);
  const template = result.plan?.templates['local-page'] as {
    graph: unknown[];
    ids: Record<string, string>;
    required_entities: string[];
    required_properties: Record<string, string[]>;
    required_relationships: { from: string; via: string; to: string }[];
  };
  // Descriptors derive from the graph entity array: id fragments -> @id
  // patterns, unique entity @types, own keys minus @type/@id, and @id links.
  expect(template.graph).toHaveLength(2);
  expect(template.ids).toEqual({ business: '{site-url}#business', page: '{site-url}#page' });
  expect(template.required_entities).toEqual(['LocalBusiness', 'WebPage']);
  expect(template.required_properties).toEqual({
    LocalBusiness: ['name', 'url'],
    WebPage: ['about'],
  });
  expect(template.required_relationships).toEqual([
    { from: '{site-url}#page', via: 'about', to: '{site-url}#business' },
  ]);
  expect(result.plan?.routes['/']?.template).toBe('local-page');
  expect(result.plan?.routes['/']?.tokens['business-name']).toBe('Acme');
  expect(result.plan?.routes['/contact/']?.tokens).toEqual({});
});

test('acceptance 2: no marker returns SCHEMA_PLAN_MISSING naming migration or producer revision', () => {
  const doc = [
    '# Schema recommendations',
    '',
    String.fromCharCode(96,96,96) + 'json',
    JSON.stringify(VALID_PLAN),
    String.fromCharCode(96,96,96),
  ].join('\n');
  const result = parseSchemaPlan(doc);
  expect(result.error?.code).toBe('SCHEMA_PLAN_MISSING');
  expect(result.error?.message).toMatch(/migrat|producer revision/i);
});

test('acceptance 3a: invalid JSON in the marked block returns SCHEMA_PLAN_PARSE', () => {
  const result = parseSchemaPlan(markedDoc('{not json'));
  expect(result.error?.code).toBe('SCHEMA_PLAN_PARSE');
});

test('acceptance 3b: wrong plan_format returns SCHEMA_PLAN_VERSION_UNKNOWN', () => {
  const result = parseSchemaPlan(markedDoc({ ...VALID_PLAN, plan_format: 'schema-plan/v2' }));
  expect(result.error?.code).toBe('SCHEMA_PLAN_VERSION_UNKNOWN');
});

test('acceptance 3c: missing plan_format returns SCHEMA_PLAN_VERSION_UNKNOWN', () => {
  const { plan_format: _drop, ...rest } = VALID_PLAN;
  const result = parseSchemaPlan(markedDoc(rest));
  expect(result.error?.code).toBe('SCHEMA_PLAN_VERSION_UNKNOWN');
});

test('acceptance 3d: unknown scope returns SCHEMA_PLAN_SCOPE_UNKNOWN', () => {
  const result = parseSchemaPlan(markedDoc({ ...VALID_PLAN, scope: 'regional' }));
  expect(result.error?.code).toBe('SCHEMA_PLAN_SCOPE_UNKNOWN');
});

test.each(['local', 'national', 'ecommerce'])('scope %s parses', (scope) => {
  const result = parseSchemaPlan(markedDoc({ ...VALID_PLAN, scope }));
  expect(result.error).toBeUndefined();
});

test('acceptance 3e: missing required keys return SCHEMA_PLAN_INVALID:<field>', () => {
  const cases: Array<[Record<string, unknown>, string]> = [
    [{ ...VALID_PLAN, producer_revision: undefined }, 'SCHEMA_PLAN_INVALID:producer_revision'],
    [{ ...VALID_PLAN, producer_revision: 7 }, 'SCHEMA_PLAN_INVALID:producer_revision'],
    [{ ...VALID_PLAN, tokens: 'site-url' }, 'SCHEMA_PLAN_INVALID:tokens'],
    [{ ...VALID_PLAN, tokens: ['ok', 3] }, 'SCHEMA_PLAN_INVALID:tokens'],
    [{ ...VALID_PLAN, templates: undefined }, 'SCHEMA_PLAN_INVALID:templates'],
    [{ ...VALID_PLAN, templates: [] }, 'SCHEMA_PLAN_INVALID:templates'],
    [{ ...VALID_PLAN, routes: undefined }, 'SCHEMA_PLAN_INVALID:routes'],
    [{ ...VALID_PLAN, routes: [] }, 'SCHEMA_PLAN_INVALID:routes'],
  ];
  for (const [plan, code] of cases) {
    const cleaned = JSON.parse(JSON.stringify(plan)) as Record<string, unknown>;
    const result = parseSchemaPlan(markedDoc(cleaned));
    expect(result.error?.code).toBe(code);
  }
});

test('malformed template graph fields return SCHEMA_PLAN_INVALID naming the field', () => {
  const base = VALID_PLAN.templates['local-page'];
  const bad = [
    { graph: 'x' },
    { graph: [{}] },
    { graph: [{ '@id': 'x' }] },
    { graph: [{ '@type': 'WebPage' }] },
    { graph: [{ '@type': 3, '@id': 'x' }] },
    { graph: [{ '@type': [], '@id': 'x' }] },
    { ...base, '@type': ['LocalBusiness'] },
    { ...base, ids: {} },
    { ...base, required_entities: [] },
    { ...base, required_properties: {} },
    { ...base, required_relationships: [] },
  ];
  for (const template of bad) {
    const plan = { ...VALID_PLAN, templates: { 'local-page': template } };
    const result = parseSchemaPlan(markedDoc(plan));
    expect(result.error?.code).toMatch(/^SCHEMA_PLAN_INVALID:/);
  }
});

test('template graph supports @type arrays and array-valued @id links', () => {
  const plan = {
    ...VALID_PLAN,
    templates: {
      'local-page': {
        graph: [
          { '@type': ['Organization', 'LocalBusiness'], '@id': '[site-url]#org', name: 'x' },
          {
            '@type': 'WebPage',
            '@id': '[site-url]#page',
            mainEntity: { '@id': '[site-url]#org' },
            publisher: [{ '@id': '[site-url]#org' }, 'skip'],
          },
        ],
      },
    },
  };
  const result = parseSchemaPlan(markedDoc(plan));
  expect(result.error).toBeUndefined();
  const template = result.plan?.templates['local-page'] as {
    required_entities: string[];
    required_properties: Record<string, string[]>;
    required_relationships: { from: string; via: string; to: string }[];
  };
  expect(template.required_entities).toEqual(['Organization', 'LocalBusiness', 'WebPage']);
  expect(template.required_properties).toEqual({
    Organization: ['name'],
    LocalBusiness: ['name'],
    WebPage: ['mainEntity', 'publisher'],
  });
  expect(template.required_relationships).toEqual([
    { from: '[site-url]#page', via: 'mainEntity', to: '[site-url]#org' },
    { from: '[site-url]#page', via: 'publisher', to: '[site-url]#org' },
  ]);
});

test('two graph entities whose @id fragments collide return SCHEMA_PLAN_INVALID', () => {
  const plan = {
    ...VALID_PLAN,
    templates: {
      page: {
        graph: [
          { '@type': 'A', '@id': '[site-url]#thing' },
          { '@type': 'B', '@id': 'https://other.example/#thing' },
        ],
      },
    },
  };
  const result = parseSchemaPlan(markedDoc(plan));
  expect(result.error?.code).toBe('SCHEMA_PLAN_INVALID:templates.page');
});

test('acceptance 4a: route template not declared in templates returns SCHEMA_PLAN_INVALID', () => {
  const plan = {
    ...VALID_PLAN,
    routes: { '/': { template: 'ghost-template' } },
  };
  const result = parseSchemaPlan(markedDoc(plan));
  expect(result.error?.code).toMatch(/^SCHEMA_PLAN_INVALID/);
  expect(result.error?.message).toContain('ghost-template');
});

test('acceptance 4b: route keys must start with /', () => {
  const plan = {
    ...VALID_PLAN,
    routes: { 'about/': { template: 'local-page' } },
  };
  const result = parseSchemaPlan(markedDoc(plan));
  expect(result.error?.code).toMatch(/^SCHEMA_PLAN_INVALID/);
});

test('acceptance 4c: a second marker returns SCHEMA_PLAN_INVALID:marker', () => {
  const F = String.fromCharCode(96,96,96);
  const doc = markedDoc(VALID_PLAN) + '\n<!-- schema-plan:v1 -->\n' + F + 'json\n{}\n' + F + '\n';
  const result = parseSchemaPlan(doc);
  expect(result.error?.code).toBe('SCHEMA_PLAN_INVALID:marker');
});

test('acceptance 5: unmarked json blocks before and after the marker are never read', () => {
  const F = String.fromCharCode(96,96,96);
  const result = parseSchemaPlan(markedDoc(VALID_PLAN));
  expect(result.plan?.producer_revision).toBe('r1');

  const after = markedDoc(VALID_PLAN) + '\n' + F + 'json\n{"decoy": "after"}\n' + F + '\n';
  const resultAfter = parseSchemaPlan(after);
  expect(resultAfter.plan?.producer_revision).toBe('r1');
});

test('marker with no following fenced json block returns SCHEMA_PLAN_PARSE', () => {
  const result = parseSchemaPlan('prose\n<!-- schema-plan:v1 -->\nno block here\n');
  expect(result.error?.code).toBe('SCHEMA_PLAN_PARSE');
});

test('non-string input throws (programmer misuse)', () => {
  expect(() => parseSchemaPlan(null as unknown as string)).toThrow();
});
