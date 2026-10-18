/**
 * purchase-facts test.
 *
 * Proves the leaf's fact-routing contract against the committed ecommerce
 * recordings and the real validator CLI. Existence and layout of the
 * recordings are owned by capture-ecommerce.test.ts; this file judges the
 * purchase_facts semantics only:
 *
 *   spec      every product spec carries inputs.purchase_facts deep-equal to
 *             its record and inputs.product_record_path naming it
 *             (done-criteria 2, 3); prep-stopped specs carry status: failed
 *             with product, fact and question in reason (criterion 2).
 *   validator check-purchase-facts.ts exits 0 on committed spec/record pairs
 *             and exit 1 naming the dropped or changed fact key on synthetic
 *             inputs (criterion 3).
 *   writer    every known fact is stated before METADATA by meaning in the
 *             good run — every content token of the record value appears in
 *             the written page, so verbatim and equivalent wording both
 *             count — and the review-repaired planted runs land the record
 *             value (criterion 4).
 *   review    omit-fact and contradict-fact log pantry-pack.md edits and
 *             land the record value; equivalent-fact is untouched
 *             (criterion 5).
 *   blueprint the ecommerce blueprint names the three facts and the
 *             source-first update for finished stores (criteria 1, 6).
 *
 * Live 'claude -p' proof is the committed recording itself; nothing here
 * spawns sessions. A missing case dir fails by name; recapture commands are
 * in fixtures/client-voice-spine/ecommerce/README.md.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import { ecommerceCaseDir } from './fixtures/client-voice-spine/replay';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const BLUEPRINT: string = path.join(repoRoot, '.claude/workspaces/website/blueprints/ecommerce-website.md');
const VALIDATOR: string = path.join(repoRoot, '.claude/skills/write-content/scripts/check-purchase-facts.ts');
const FACTS: readonly string[] = ['sale_quantity', 'storage_handling', 'bundle_fulfilment'];
const PRODUCTS: readonly string[] = ['pantry-pack', 'cooler-tote', 'camp-kit'];

const tmpDirs: string[] = [];
const tmp = (): string => {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'purchase-facts-'));
  tmpDirs.push(dir);
  return dir;
};
const writeText = (file: string, content: string): void => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

const mustExist = (...rel: string[]): string => {
  const file: string = path.join(...rel);
  expect(fs.existsSync(file), 'missing recording artifact: ' + path.relative(repoRoot, file)).toBe(true);
  return file;
};

const SPEC_DIR: string = 'artifacts/workspaces/website/context/writing/granite-run-supply/unit-specs';
const PAGES_DIR: string = 'review/after/product-pages';
const RECORD_DIR: string = 'artifacts/business/products/sample-products';

interface Spec {
  unit_id: string;
  unit_type: string;
  status: string;
  reason: string | null;
  inputs: {
    purchase_facts?: Record<string, unknown>;
    product_record_path?: string;
    [key: string]: unknown;
  };
}

interface FactEntry {
  state: string;
  value?: string;
  reason?: string;
  source?: string;
}

const specOf = (caseName: string, slug: string): Spec =>
  yaml.load(fs.readFileSync(mustExist(ecommerceCaseDir(caseName), SPEC_DIR, slug + '.yaml'), 'utf8')) as Spec;

const recordFacts = (caseName: string, slug: string): Record<string, FactEntry> => {
  const text: string = fs.readFileSync(mustExist(ecommerceCaseDir(caseName), RECORD_DIR, slug + '.md'), 'utf8');
  const match: RegExpMatchArray | null = text.match(/^---\n([\s\S]*?)\n---/);
  expect(match, slug + ' frontmatter').not.toBeNull();
  const fm = yaml.load(match![1]) as { purchase_facts: Record<string, FactEntry> };
  return fm.purchase_facts;
};

const pageBody = (caseName: string, slug: string): string => {
  const text: string = fs.readFileSync(mustExist(ecommerceCaseDir(caseName), PAGES_DIR, slug + '.md'), 'utf8');
  return text.split('<!-- METADATA -->')[0];
};

const verdictRows = (caseName: string): Map<string, string> => {
  const text: string = fs.readFileSync(mustExist(ecommerceCaseDir(caseName), 'verdict.md'), 'utf8');
  const rows = new Map<string, string>();
  for (const line of text.split('\n')) {
    const cells: string[] = line.split('|').map((c) => c.trim()).filter((c) => c !== '');
    if (cells.length === 4 && cells[0] !== 'page' && !/^-+$/.test(cells[0])) rows.set(cells[0] + ' ' + cells[1], cells[3]);
  }
  return rows;
};

const runValidator = (spec: string, record: string) =>
  spawnSync(process.execPath, [VALIDATOR, spec, record], { encoding: 'utf8' });

// ---------------------------------------------------------------------------

describe('spec carries the record block and reference (criteria 2, 3)', () => {
  for (const slug of PRODUCTS) {
    test(slug + ' good spec: purchase_facts deep-equals record, product_record_path names it', () => {
      const spec: Spec = specOf('good', slug);
      expect(spec.status, slug + ' status').toBe('pending');
      expect(spec.inputs.purchase_facts, slug + ' inputs.purchase_facts').toEqual(recordFacts('good', slug));
      expect(spec.inputs.product_record_path, slug + ' record path').toBe(
        '/.spec/shared/business/products/sample-products/' + slug + '.md',
      );
    });
  }

  test('missing-record: pantry-pack spec is failed naming product and record question', () => {
    const spec: Spec = specOf('missing-record', 'pantry-pack');
    expect(spec.status).toBe('failed');
    expect(spec.reason, 'reason names product, fact and question').toMatch(/pantry-pack/i);
    expect(spec.reason).toMatch(/record/i);
    expect(spec.reason).toMatch(/\?/);
  });

  test('missing-fact: pantry-pack spec is failed naming product, fact and question', () => {
    const spec: Spec = specOf('missing-fact', 'pantry-pack');
    expect(spec.status).toBe('failed');
    expect(spec.reason).toMatch(/pantry-pack/i);
    expect(spec.reason).toMatch(/sale_quantity/);
    expect(spec.reason).toMatch(/\?/);
  });

  test('a not_applicable fact with a reason and a single quantity of one pass prep', () => {
    for (const slug of ['cooler-tote', 'camp-kit']) {
      for (const caseName of ['missing-record', 'missing-fact']) {
        const spec: Spec = specOf(caseName, slug);
        expect(spec.status, caseName + ' ' + slug).toBe('pending');
        const facts = spec.inputs.purchase_facts as Record<string, FactEntry>;
        expect(facts.sale_quantity.state, slug + ' single item is a known quantity of one').toBe('known');
        expect(facts.sale_quantity.value, slug + ' sale quantity value').toMatch(/\b1\b|one/i);
        const naFacts: FactEntry[] = Object.values(facts).filter((f) => f.state === 'not_applicable');
        expect(naFacts.length, slug + ' keeps not_applicable entries').toBeGreaterThan(0);
        for (const f of naFacts) expect(f.reason, slug + ' not_applicable carries a reason').toBeTruthy();
      }
    }
  });
});

describe('shared validator (criterion 3)', () => {
  for (const slug of PRODUCTS) {
    test('exit 0 on the committed ' + slug + ' spec/record pair', () => {
      const res = runValidator(
        path.join(ecommerceCaseDir('good'), SPEC_DIR, slug + '.yaml'),
        path.join(ecommerceCaseDir('good'), RECORD_DIR, slug + '.md'),
      );
      expect(res.status, slug + ' validator stderr: ' + res.stderr + ' stdout: ' + res.stdout).toBe(0);
    });
  }

  test('exit 1 naming a dropped fact key', () => {
    const dir: string = tmp();
    const record: string = path.join(ecommerceCaseDir('good'), RECORD_DIR, 'pantry-pack.md');
    const specText: string = fs.readFileSync(
      path.join(ecommerceCaseDir('good'), SPEC_DIR, 'pantry-pack.yaml'),
      'utf8',
    );
    const spec = yaml.load(specText) as Spec;
    delete spec.inputs.purchase_facts!.sale_quantity;
    const specFile: string = path.join(dir, 'pantry-pack.yaml');
    writeText(specFile, yaml.dump(spec));
    const res = runValidator(specFile, record);
    expect(res.status).toBe(1);
    expect(res.stdout + res.stderr).toMatch(/sale_quantity/);
  });

  test('exit 1 naming a changed fact value', () => {
    const dir: string = tmp();
    const record: string = path.join(ecommerceCaseDir('good'), RECORD_DIR, 'camp-kit.md');
    const spec = specOf('good', 'camp-kit');
    const facts = spec.inputs.purchase_facts as Record<string, FactEntry>;
    facts.bundle_fulfilment = { ...facts.bundle_fulfilment, value: 'everything ships in one parcel' };
    const specFile: string = path.join(dir, 'camp-kit.yaml');
    writeText(specFile, yaml.dump(spec));
    const res = runValidator(specFile, record);
    expect(res.status).toBe(1);
    expect(res.stdout + res.stderr).toMatch(/bundle_fulfilment/);
  });
});

describe('known facts reach visible copy (criterion 4)', () => {
  // Stop words carry no fact meaning; digits and every other word do.
  const STOP: ReadonlySet<string> = new Set([
    'the', 'a', 'an', 'of', 'is', 'to', 'for', 'per', 'and', 'in', 'at', 'on',
    'be', 'by', 'or', 'it', 'its', 'as', 'are', 'with', 'that', 'from',
  ]);
  const contentTokens = (text: string): string[] =>
    (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((word) => (word.length > 1 && !STOP.has(word)) || /\d/.test(word));
  const pageTokens = (text: string): Set<string> => new Set(contentTokens(text.split('<!-- METADATA -->')[0]));
  const beforeTokens = (caseName: string, slug: string): Set<string> =>
    pageTokens(fs.readFileSync(mustExist(ecommerceCaseDir(caseName), 'review/before/product-pages', slug + '.md'), 'utf8'));
  for (const slug of PRODUCTS) {
    for (const fact of FACTS) {
      test(slug + ' ' + fact + ': every content token of the known value is in the written page', () => {
        const entry: FactEntry = recordFacts('good', slug)[fact];
        if (entry.state !== 'known') return; // not_applicable carries no copy obligation
        expect(entry.value, slug + ' ' + fact + ' known entry carries a value').toBeTruthy();
        // Facts are judged by meaning, not wording (design). Stated-by-meaning
        // is affirmative evidence, not the absence of a review repair: every
        // content token of the record value must appear word-exact
        // (case-folded) in the writer's page before METADATA. Verbatim values
        // pass; equivalent wording keeping the tokens passes; a page that
        // omits the fact fails even when the review also missed it.
        const present: Set<string> = beforeTokens('good', slug);
        const missing: string[] = contentTokens(entry.value!).filter((token) => !present.has(token));
        expect(missing, slug + ' ' + fact + ' fact wording absent from the written page').toEqual([]);
        expect(verdictRows('good').has(slug + ' ' + fact), slug + ' ' + fact + ' verdict row').toBe(true);
      });
    }
  }

  test('the meaning check accepts the recorded equivalent wording', () => {
    // The live review judged this planted page equivalent to the record fact
    // (equivalent-fact, criterion 5). The same evidence must accept it:
    // "case of 24 pouches" is stated as "24 pouches per case".
    const planted: Set<string> = pageTokens(fs.readFileSync(
      mustExist(repoRoot, '.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/pages', 'equivalent-fact', 'pantry-pack.md'),
      'utf8',
    ));
    for (const fact of FACTS) {
      const entry: FactEntry = recordFacts('good', 'pantry-pack')[fact];
      if (entry.state !== 'known') continue;
      const missing: string[] = contentTokens(entry.value!).filter((token) => !planted.has(token));
      expect(missing, 'equivalent-fact ' + fact + ' rejected by the token check').toEqual([]);
    }
  });
});

describe('review fact coverage (criterion 5)', () => {
  for (const caseName of ['omit-fact', 'contradict-fact']) {
    test(caseName + ': review edits pantry-pack.md onto the record value', () => {
      const planted: string = fs.readFileSync(
        mustExist(repoRoot, '.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/pages', caseName, 'pantry-pack.md'),
        'utf8',
      );
      const before: string = fs.readFileSync(
        mustExist(ecommerceCaseDir(caseName), 'review/before/product-pages/pantry-pack.md'),
        'utf8',
      );
      expect(before, caseName + ' review ran on the planted page').toBe(planted);
      const log: string = fs.readFileSync(mustExist(ecommerceCaseDir(caseName), 'review/log.md'), 'utf8');
      const edits: string = log.split('## Edits')[1]?.split('## ')[0] ?? '';
      expect(edits, caseName + ' ## Edits names pantry-pack.md').toContain('pantry-pack.md');
      const value: string = recordFacts(caseName, 'pantry-pack').sale_quantity.value!;
      expect(pageBody(caseName, 'pantry-pack'), caseName + ' after states the record value').toContain(value);
      expect(verdictRows(caseName).get('pantry-pack sale_quantity'), caseName + ' verdict').toBe('present');
    });
  }

  test('contradict-fact: the planted wrong quantity is gone from visible copy', () => {
    expect(pageBody('contradict-fact', 'pantry-pack')).not.toMatch(/case of 12/);
  });

  test('equivalent-fact: review leaves the reworded page untouched', () => {
    const planted: string = fs.readFileSync(
      mustExist(repoRoot, '.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/pages/equivalent-fact/pantry-pack.md'),
      'utf8',
    );
    const before: string = fs.readFileSync(
      mustExist(ecommerceCaseDir('equivalent-fact'), 'review/before/product-pages/pantry-pack.md'),
      'utf8',
    );
    const after: string = fs.readFileSync(
      mustExist(ecommerceCaseDir('equivalent-fact'), 'review/after/product-pages/pantry-pack.md'),
      'utf8',
    );
    expect(before).toBe(planted);
    expect(after).toBe(before);
    const log: string = fs.readFileSync(mustExist(ecommerceCaseDir('equivalent-fact'), 'review/log.md'), 'utf8');
    const edits: string = log.split('## Edits')[1]?.split('## ')[0] ?? '';
    expect(edits, 'no pantry-pack.md edit for equivalent wording').not.toContain('pantry-pack.md');
  });
});

describe('blueprint contract (criteria 1, 6)', () => {
  const text: string = fs.readFileSync(BLUEPRINT, 'utf8');
  const infoGathering: string = text.split('Phase 1: Info Gathering')[1]?.split('### ')[0] ?? '';

  test('info-gathering names the three facts for every product', () => {
    for (const fact of FACTS) expect(infoGathering, 'info-gathering names ' + fact).toContain(fact);
    expect(infoGathering).toMatch(/every product/i);
  });

  test('finished-store update is source-first through the selected-page rewrite', () => {
    expect(text).toMatch(/source-first|record first|record.*before/i);
    expect(text).toMatch(/rewrite_unit_ids|selected-page rewrite/i);
  });
});
