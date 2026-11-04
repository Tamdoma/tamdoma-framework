import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';

const schemaPath = join(import.meta.dir, '..', 'schemas', 'ledger.schema.json');
const schema = JSON.parse(readFileSync(schemaPath, 'utf8')) as object;
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const validate = ajv.compile(schema);

interface FixtureSite {
  site_id: string;
  [key: string]: unknown;
}

function fixtureSite(siteId: string, networkId: string): FixtureSite {
  return {
    site_id: siteId,
    site_type: 'info_or_blog',
    current_state: 'building',
    artifact_root: 'seo/satellite-network/' + networkId + '/' + siteId,
    domain: null,
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-09T00:00:00.000Z'
  };
}

function fixtureLedger(version: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const networkId = 'ledger-schema-2026-q2';
  return {
    _schema_version: version,
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-09T00:00:00.000Z',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites: [fixtureSite('site-1', networkId)],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    ...extra
  };
}

function updateCycleFixture(): Record<string, unknown> {
  return {
    cycle_id: 'cycle-2026-05-10',
    opened_at: '2026-05-10T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      suggestions_sha256: 'a'.repeat(64),
      baseline_revision: 'b'.repeat(64),
      baseline_dist_tree_hash: 'c'.repeat(64),
      ideas: [{
        idea: { kind: 'new_article', idea_id: 'site-1-new-1', subject: 'Fixture Subject', title: 'Fixture Title', slug: 'fixture-slug', page_kind: 'blog_post', group: null, rationale: 'r' },
        outcome: { status: 'pending' },
        planned_slug: null
      }],
      state: 'open'
    }],
    gate_intent: null
  };
}

test('schema accepts _schema_version 0.3.0 without update_cycles', () => {
  expect(validate(fixtureLedger('0.3.0')), '0.3.0 ledger must validate: ' + JSON.stringify(validate.errors)).toBe(true);
});

test('schema accepts _schema_version 0.4.0 without update_cycles', () => {
  expect(validate(fixtureLedger('0.4.0')), '0.4.0 ledger must validate: ' + JSON.stringify(validate.errors)).toBe(true);
});

test('schema accepts _schema_version 0.4.0 with a valid update_cycles array', () => {
  const ledger = fixtureLedger('0.4.0', { update_cycles: [updateCycleFixture()] });
  expect(validate(ledger), '0.4.0 ledger with update_cycles must validate: ' + JSON.stringify(validate.errors)).toBe(true);
});

test('schema rejects _schema_version 0.3.0 carrying update_cycles', () => {
  const ledger = fixtureLedger('0.3.0', { update_cycles: [updateCycleFixture()] });
  expect(validate(ledger) === false, '0.3.0 ledger with update_cycles must fail validation').toBe(true);
});

test('schema rejects a 0.4.0 ledger with a malformed update_cycles item', () => {
  const broken = updateCycleFixture();
  (broken.sites as Array<Record<string, unknown>>)[0].state = 'invented';
  const ledger = fixtureLedger('0.4.0', { update_cycles: [broken] });
  expect(validate(ledger) === false, 'a cycle site with an unknown state must fail validation').toBe(true);
});

function purchaseApprovalFixture(): Record<string, unknown> {
  return {
    gate_handoff_id: 'network-human-gate',
    approved_at: '2026-05-10T00:00:00.000Z',
    currency: 'USD',
    max_network_spend: 500,
    max_account_spend: 200,
    sites: [
      { site_id: 'site-1', name: 'site-1.example', mode: 'new', account_id: 'acct-a' }
    ]
  };
}

test('schema accepts a 0.4.0 ledger carrying purchase_approval', () => {
  const ledger = fixtureLedger('0.4.0', { purchase_approval: purchaseApprovalFixture() });
  expect(validate(ledger), '0.4.0 purchase_approval must validate: ' + JSON.stringify(validate.errors)).toBe(true);
});

test('schema rejects purchase_approval on a 0.3.0 ledger', () => {
  const ledger = fixtureLedger('0.3.0', { purchase_approval: purchaseApprovalFixture() });
  expect(validate(ledger) === false, '0.3.0 must not carry purchase_approval').toBe(true);
});

test('schema accepts a caps-free purchase_approval and rejects non-positive caps', () => {
  const approval = purchaseApprovalFixture();
  delete approval.max_network_spend;
  delete approval.max_account_spend;
  expect(validate(fixtureLedger('0.4.0', { purchase_approval: approval })) === true, 'existing-only approval carries no caps').toBe(true);
  const bad = purchaseApprovalFixture();
  bad.max_network_spend = 0;
  expect(validate(fixtureLedger('0.4.0', { purchase_approval: bad })) === false, 'present caps must be positive').toBe(true);
});

function cycleWithIdea(idea: Record<string, unknown>): Record<string, unknown> {
  const cycle = updateCycleFixture();
  (cycle.sites as Array<Record<string, unknown>>)[0].ideas = [{
    idea,
    outcome: { status: 'pending' },
    planned_slug: null
  }];
  return cycle;
}

function newArticleIdea(pageKind: string, group: unknown): Record<string, unknown> {
  return {
    kind: 'new_article',
    idea_id: 'site-1-new-1',
    subject: 'Fixture Subject',
    title: 'Fixture Title',
    slug: 'fixture-slug',
    page_kind: pageKind,
    group,
    rationale: 'r'
  };
}

test('schema accepts an article idea with a string group and a blog_post idea with null group', () => {
  const article = fixtureLedger('0.4.0', { update_cycles: [cycleWithIdea(newArticleIdea('article', 'heat-pumps'))] });
  expect(validate(article), 'article idea with string group must validate: ' + JSON.stringify(validate.errors)).toBe(true);
  const blog = fixtureLedger('0.4.0', { update_cycles: [cycleWithIdea(newArticleIdea('blog_post', null))] });
  expect(validate(blog), 'blog_post idea with null group must validate: ' + JSON.stringify(validate.errors)).toBe(true);
});

test('schema rejects an article idea with null group', () => {
  const ledger = fixtureLedger('0.4.0', { update_cycles: [cycleWithIdea(newArticleIdea('article', null))] });
  expect(validate(ledger) === false, 'article with null group must fail validation').toBe(true);
});

test('schema rejects a blog_post idea with a string group', () => {
  const ledger = fixtureLedger('0.4.0', { update_cycles: [cycleWithIdea(newArticleIdea('blog_post', 'heat-pumps'))] });
  expect(validate(ledger) === false, 'blog_post with string group must fail validation').toBe(true);
});

test('schema rejects a new_article idea missing subject', () => {
  const idea = newArticleIdea('article', 'heat-pumps');
  delete idea.subject;
  const ledger = fixtureLedger('0.4.0', { update_cycles: [cycleWithIdea(idea)] });
  expect(validate(ledger) === false, 'new_article without subject must fail validation').toBe(true);
});

test('schema rejects a _schema_version outside the accepted set', () => {
  expect(validate(fixtureLedger('0.2.0')) === false, '0.2.0 must fail validation').toBe(true);
});

test('schema accepts a 0.4.0 cycle site in the never-deployed baseline form', () => {
  const cycle = updateCycleFixture();
  const site = (cycle.sites as Array<Record<string, unknown>>)[0];
  delete site.baseline_revision;
  delete site.baseline_dist_tree_hash;
  site.baseline = 'none';
  site.ideas = [];
  const ledger = fixtureLedger('0.4.0', { update_cycles: [cycle] });
  expect(validate(ledger), 'never-deployed cycle site must validate: ' + JSON.stringify(validate.errors)).toBe(true);
});

test('schema rejects a cycle site mixing the never-deployed marker with flat baseline fields', () => {
  const cycle = updateCycleFixture();
  const site = (cycle.sites as Array<Record<string, unknown>>)[0];
  site.baseline = 'none';
  const ledger = fixtureLedger('0.4.0', { update_cycles: [cycle] });
  expect(validate(ledger) === false, 'baseline none plus flat fields must fail validation').toBe(true);
});

// dilutor-page-groups: the ledger accepts a grouped dilutor_refresh idea's
// `slugs` and still accepts legacy ideas without it.
function dilutorIdea(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    kind: 'dilutor_refresh',
    idea_id: 'site-1-dilutor-1',
    replace_url: 'https://old.example/res',
    candidate_urls: ['https://new.example/a'],
    ...extra
  };
}

test('schema accepts a dilutor_refresh idea with unique non-empty slugs', () => {
  const ledger = fixtureLedger('0.4.0', { update_cycles: [cycleWithIdea(dilutorIdea({ slugs: ['page-a', 'page-b'] }))] });
  expect(validate(ledger), 'grouped dilutor idea must validate: ' + JSON.stringify(validate.errors)).toBe(true);
});

test('schema accepts a legacy dilutor_refresh idea without slugs', () => {
  const ledger = fixtureLedger('0.4.0', { update_cycles: [cycleWithIdea(dilutorIdea())] });
  expect(validate(ledger), 'slugs-less dilutor idea must validate: ' + JSON.stringify(validate.errors)).toBe(true);
});

test('schema rejects a dilutor_refresh idea with empty, empty-member or duplicate slugs', () => {
  for (const slugs of [[], [''], ['page-a', 'page-a']]) {
    const ledger = fixtureLedger('0.4.0', { update_cycles: [cycleWithIdea(dilutorIdea({ slugs }))] });
    expect(validate(ledger) === false, 'slugs ' + JSON.stringify(slugs) + ' must fail validation').toBe(true);
  }
});
