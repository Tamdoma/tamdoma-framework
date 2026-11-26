/**
 * purchase-capture ecommerce case test.
 *
 * Proves the ecommerce capture case's two pure boundaries in-process plus the
 * committed recording layouts the live runs write:
 *
 *   gate     checkEcommerceFixture refuses the broken fixture by naming
 *            products/catalog-overview.md, before any session launch
 *            (done-criterion 5).
 *   records  copyEcommerceRecords replaces the consumer products tree with a
 *            record variant (done-criterion 3's seed).
 *   variant  applyEcommercePageVariant overwrites a written page from a
 *            fixture variant before the review record (done-criterion 4).
 *   layout   the committed ecommerce/* case dirs keep every artifact the
 *            brief names (criteria 1, 2, 3, 4, 6).
 *
 * Live 'claude -p' proof is the committed recording itself; nothing here
 * spawns sessions. Recording assertions fail while a case dir is absent —
 * recapture commands are in fixtures/client-voice-spine/ecommerce/README.md.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, test } from 'bun:test';
import { ecommerceCaseDir } from './fixtures/client-voice-spine/replay';
import {
  applyEcommercePageVariant,
  checkEcommerceFixture,
  copyEcommerceRecords,
  ECOMMERCE_ROOT,
  ECOM_CONTENT_REL,
  ECOM_PRODUCTS_REL,
} from './fixtures/client-voice-spine/scripts/capture-website';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');

const tmpDirs: string[] = [];
const tmp = (): string => {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-ecommerce-'));
  tmpDirs.push(dir);
  return dir;
};

const writeText = (file: string, content: string): void => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

// A minimal legal fixture: the real required paths under a synthetic root.
const fakeFixture = (root: string): void => {
  writeText(path.join(root, 'business', 'products', 'catalog-overview.md'), '# Catalog\n');
  writeText(path.join(root, 'business', 'products', 'sample-products', 'a.md'), '---\nname: A\n---\n');
  writeText(path.join(root, 'business', 'business', 'info.md'), '# Info\n');
  writeText(path.join(root, 'business', 'brand', 'voice.md'), '# Voice\n');
  writeText(path.join(root, 'inputs', 'ia', 'ia.md'), '---\nskill: arch-create-ia\n---\n# IA\n');
  writeText(path.join(root, 'inputs', 'page-plan.yaml'), 'routes: []\n');
  writeText(path.join(root, 'inputs', 'meta-mapping.md'), '# Meta\n');
  writeText(path.join(root, 'inputs', 'writer-objective.md'), '# Objective\n');
  writeText(path.join(root, 'inputs', 'wireframes', 'product.md'), '---\ntemplate-type: PRODUCT\n---\n');
};

describe('fixture gate (done-criterion 5)', () => {
  test('the committed ecommerce fixture passes the gate', () => {
    expect(() => checkEcommerceFixture(ECOMMERCE_ROOT)).not.toThrow();
  });

  test('the committed broken fixture fails naming products/catalog-overview.md', () => {
    expect(() => checkEcommerceFixture(path.join(ECOMMERCE_ROOT, 'broken'))).toThrow(/catalog-overview\.md/);
  });

  test('a synthetic fixture missing the inventory file fails naming it, before launch', () => {
    const root: string = tmp();
    fakeFixture(root);
    fs.rmSync(path.join(root, 'business', 'products', 'catalog-overview.md'));
    expect(() => checkEcommerceFixture(root)).toThrow(/catalog-overview\.md/);
  });
});

describe('record variants (done-criterion 3)', () => {
  test('copyEcommerceRecords replaces the consumer products tree with the variant', () => {
    const consumer: string = tmp();
    const variant: string = path.join(tmp(), 'missing-record');
    writeText(path.join(consumer, ECOM_PRODUCTS_REL, 'catalog-overview.md'), '# Catalog\n');
    writeText(path.join(consumer, ECOM_PRODUCTS_REL, 'sample-products', 'a.md'), 'keep?\n');
    writeText(path.join(consumer, ECOM_PRODUCTS_REL, 'sample-products', 'b.md'), 'b\n');
    writeText(path.join(variant, 'catalog-overview.md'), '# Catalog (two products)\n');
    writeText(path.join(variant, 'sample-products', 'b.md'), 'b\n');
    copyEcommerceRecords(consumer, variant);
    expect(fs.readFileSync(path.join(consumer, ECOM_PRODUCTS_REL, 'catalog-overview.md'), 'utf8')).toContain('two products');
    expect(fs.existsSync(path.join(consumer, ECOM_PRODUCTS_REL, 'sample-products', 'a.md'))).toBe(false);
    expect(fs.existsSync(path.join(consumer, ECOM_PRODUCTS_REL, 'sample-products', 'b.md'))).toBe(true);
  });

  test('a missing record-variant dir fails naming it', () => {
    expect(() => copyEcommerceRecords(tmp(), path.join(ECOMMERCE_ROOT, 'records', 'no-such-variant'))).toThrow();
  });
});

describe('page variants (done-criterion 4)', () => {
  test('applyEcommercePageVariant overwrites the written page by basename and returns it', () => {
    const consumer: string = tmp();
    const variant: string = path.join(tmp(), 'omit-fact');
    writeText(path.join(consumer, ECOM_CONTENT_REL, 'product-pages', 'pantry-pack.md'), 'written page\n');
    writeText(path.join(variant, 'pantry-pack.md'), 'planted page\n');
    expect(applyEcommercePageVariant(consumer, variant)).toEqual([
      ECOM_CONTENT_REL + '/product-pages/pantry-pack.md',
    ]);
    expect(fs.readFileSync(path.join(consumer, ECOM_CONTENT_REL, 'product-pages', 'pantry-pack.md'), 'utf8')).toBe('planted page\n');
  });

  test('a variant naming no written page fails', () => {
    const consumer: string = tmp();
    const variant: string = path.join(tmp(), 'omit-fact');
    writeText(path.join(consumer, ECOM_CONTENT_REL, 'product-pages', 'pantry-pack.md'), 'written\n');
    writeText(path.join(variant, 'no-such-page.md'), 'planted\n');
    expect(() => applyEcommercePageVariant(consumer, variant)).toThrow(/no-such-page/);
  });
});

// ---------------------------------------------------------------------------
// Committed recording layouts (criteria 1-4, 6). A missing case dir fails by
// name: the recording is the proof of the live run.
// ---------------------------------------------------------------------------

const mustExist = (...rel: string[]): string => {
  const file: string = path.join(...rel);
  expect(fs.existsSync(file), 'missing recording artifact: ' + path.relative(repoRoot, file)).toBe(true);
  return file;
};

const sessionDirs = (caseDir: string): string[] => fs.readdirSync(caseDir).filter((n) => /^\d{2}-/.test(n)).sort();
const hasDir = (caseDir: string, prefix: string): boolean => sessionDirs(caseDir).some((n) => n.startsWith(prefix));

const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;

interface EcomMeta {
  source_revision: string;
  capture_command: string;
  sessions: {
    label: string;
    session_id: string;
    wall_ms: number;
    total_cost_usd: number | null;
    model_usage: Record<string, unknown> | null;
    expected_child: { model: string; effort: string };
    tier_check: { pass: boolean; failure: string | null } | null;
  }[];
}

describe('committed ecommerce recordings (criteria 1, 2, 6)', () => {
  const GOOD: string = ecommerceCaseDir('good');

  test('good keeps records, specs, handoffs, sessions with argv and transcripts, tier and cost', () => {
    mustExist(GOOD, 'artifacts', 'business', 'products', 'catalog-overview.md');
    for (const slug of ['pantry-pack', 'cooler-tote', 'camp-kit']) {
      mustExist(GOOD, 'artifacts', 'business', 'products', 'sample-products', slug + '.md');
    }
    mustExist(GOOD, 'artifacts', 'workspaces', 'website', 'context', 'writing', 'granite-run-supply', 'unit-specs');
    mustExist(GOOD, 'artifacts', 'workspaces', 'website', 'orchestrator', 'handoffs');
    const dirs: string[] = sessionDirs(GOOD);
    expect(dirs.length, 'prep + at least one write + review').toBeGreaterThanOrEqual(3);
    for (const dir of dirs) {
      const session = readJson<{ argv: string[]; dispatches: unknown[] }>(mustExist(GOOD, dir, 'session.json'));
      expect(session.argv.length, dir + ' argv').toBeGreaterThan(0);
      mustExist(GOOD, dir, 'transcript-child.jsonl');
      mustExist(GOOD, dir, 'handoff.json');
    }
    const meta = readJson<EcomMeta>(mustExist(GOOD, 'meta.json'));
    expect(meta.sessions.length).toBe(dirs.length);
    for (const session of meta.sessions) {
      expect(session.wall_ms, session.label).toBeGreaterThan(0);
      expect(session.total_cost_usd, session.label + ' cost').toBeGreaterThan(0);
      expect(session.expected_child.model, session.label + ' tier').toMatch(/^claude-/);
      expect(session.tier_check?.pass, session.label + ' tier_check').toBe(true);
    }
  });

  test('good keeps pages before and after review, the review log and the check', () => {
    mustExist(GOOD, 'review', 'before', 'product-pages');
    mustExist(GOOD, 'review', 'after', 'product-pages');
    mustExist(GOOD, 'review', 'before.json');
    mustExist(GOOD, 'review', 'log.md');
    mustExist(GOOD, 'review', 'check.json');
    mustExist(GOOD, 'review', 'diff.txt');
  });

  test('verdict.md records revision, date, command and the three facts per product page', () => {
    const verdict: string = fs.readFileSync(mustExist(GOOD, 'verdict.md'), 'utf8');
    const meta = readJson<EcomMeta>(mustExist(GOOD, 'meta.json'));
    expect(verdict).toContain(meta.source_revision);
    expect(verdict).toContain(meta.capture_command);
    expect(verdict).toMatch(/20\d\d-\d\d-\d\d/);
    for (const fact of ['sale_quantity', 'storage_handling', 'bundle_fulfilment']) expect(verdict).toContain(fact);
    for (const slug of ['pantry-pack', 'cooler-tote', 'camp-kit']) expect(verdict).toContain(slug);
  });
});

describe('prep-only variant recordings (criterion 3)', () => {
  for (const name of ['missing-record', 'missing-fact']) {
    test(name + ' ends after prep with its response and artifacts kept and no writer', () => {
      const dir: string = ecommerceCaseDir(name);
      const dirs: string[] = sessionDirs(dir);
      expect(dirs, 'only the prep session').toEqual(['01-prep']);
      mustExist(dir, '01-prep', 'return.txt');
      mustExist(dir, '01-prep', 'transcript-child.jsonl');
      mustExist(dir, 'artifacts', 'business', 'products');
      expect(hasDir(dir, '02-'), 'no writer session').toBe(false);
    });
  }
});

test('variant recording commands reproduce their original capture options', () => {
  const command: string = 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce';
  const variants: readonly { name: string; options: string }[] = [
    { name: 'missing-record', options: '--records missing-record --prep-only' },
    { name: 'missing-fact', options: '--records missing-fact --prep-only' },
    { name: 'omit-fact', options: '--page-variant omit-fact' },
  ];
  for (const variant of variants) {
    const dir: string = ecommerceCaseDir(variant.name);
    const meta: EcomMeta = readJson<EcomMeta>(path.join(dir, 'meta.json'));
    expect(meta.capture_command).toBe(command + ' ' + variant.options);
  }
  expect(fs.readFileSync(path.join(ecommerceCaseDir('omit-fact'), 'verdict.md'), 'utf8'))
    .toContain('- command: ' + command + ' --page-variant omit-fact');
});

test('prep-only keeps a completed prep response without writer artifacts', () => {
  const consumer: string = tmp();
  const scripts: string = path.join(import.meta.dir, 'fixtures/client-voice-spine/scripts');
  const script: string = `
    import { mock } from 'bun:test';
    import { existsSync } from 'node:fs';
    import { strict as assert } from 'node:assert';
    const shared = await import(${JSON.stringify(path.join(scripts, 'capture-shared.ts'))});
    const calls: string[] = [];
    const response = { label: 'prep', response: 'STOP: pantry-pack needs a product record' };
    mock.module(${JSON.stringify(path.join(scripts, 'capture-shared.ts'))}, () => ({
      ...shared,
      runSession: async () => { calls.push('prep'); return response; },
      runBun: () => { throw new Error('prep-only launched a writer command'); },
    }));
    const { runEcommerce, ECOM_CONTENT_REL } = await import(${JSON.stringify(path.join(scripts, 'capture-website.ts'))});
    const run = {
      consumer: { root: ${JSON.stringify(consumer)} },
      command: 'capture --case ecommerce --records missing-record --prep-only',
      outcomes: [], scripts: [], snapshots: {},
    };
    await runEcommerce(run, { records: 'missing-record', prepOnly: true, pageVariant: null, fixture: null });
    assert.deepEqual(calls, ['prep']);
    assert.deepEqual(run.outcomes, [response]);
    assert.deepEqual(run.ecommerce, { command: run.command });
    assert.equal(existsSync(run.consumer.root + '/' + ECOM_CONTENT_REL + '/manifest.yaml'), false);
  `;
  const result = spawnSync(process.execPath, ['--eval', script], { cwd: repoRoot, encoding: 'utf8' });
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
});

describe('planted page variant recording (criterion 4)', () => {
  test('omit-fact review ran on the planted page in place of the written page', () => {
    const dir: string = ecommerceCaseDir('omit-fact');
    const planted = readJson<{ files: string[] }>(mustExist(dir, 'review', 'planted-page.json'));
    expect(planted.files).toContain(ECOM_CONTENT_REL + '/product-pages/pantry-pack.md');
    const reviewed: string = fs.readFileSync(mustExist(dir, 'review', 'before', 'product-pages', 'pantry-pack.md'), 'utf8');
    const source: string = fs.readFileSync(path.join(ECOMMERCE_ROOT, 'pages', 'omit-fact', 'pantry-pack.md'), 'utf8');
    expect(reviewed).toBe(source);
    expect(sessionDirs(dir).some((n) => n.endsWith('-review')), 'a review session ran').toBe(true);
    mustExist(dir, 'review', 'log.md');
  });
});
