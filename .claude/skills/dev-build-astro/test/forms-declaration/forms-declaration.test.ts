// CHECK FORMS DECLARATION — synthetic half of the forms-declaration-scope leaf.
// The product is a prompt document (subroutines/finalize/forms-declaration.md);
// this suite holds an executable model of its Steps 1-3 keyed on a finalize
// log string and a workspace tree, so the declaration contract gets real
// assertions, and a DOC_CONTRACTS pass pins the literals the model and the
// sensors rely on so doc drift fails here.
//   explicit empty form_entries block → forms.yaml written (fresh: forms: []),
//   an existing forms.yaml keeps its entries, offers.yaml untouched;
//   absent form_entries block → HALT: MISSING_INPUT naming form_entries,
//   nothing written;
//   offer_slug bound → the bound offer's form_entries in offers.yaml replaced.

import { expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import yaml from 'js-yaml';

const SKILL_ROOT = path.join(import.meta.dir, '..', '..');
const DECL_DOC = 'subroutines/finalize/forms-declaration.md';
const RESERVE_DOC = 'subroutines/prep/offer-reservation.md';

// The literals the declaration contract and both output sensors rely on.
// forms-declaration.md must NOT declare offers.yaml — a site run without
// offer_slug would otherwise be obligated to write it (criterion 4); the file
// stays declared by prep/offer-reservation (its write obligation).
const DOC_CONTRACTS: Record<string, { required: string[]; forbidden: string[] }> = {
  [DECL_DOC]: {
    required: ['forms: []', 'form_entries', 'MISSING_INPUT', 'offers.yaml', 'form_key', 'key_env'],
    forbidden: [],
  },
  [RESERVE_DOC]: { required: ['offers.yaml'], forbidden: [] },
};

function docText(rel: string): string {
  return fs.readFileSync(path.join(SKILL_ROOT, rel), 'utf8');
}

test('the declaration doc pins the always-write, empty, and missing-block contract', () => {
  for (const [doc, { required, forbidden }] of Object.entries(DOC_CONTRACTS)) {
    const body = docText(doc);
    for (const lit of required) {
      expect(body.includes(lit), `${doc} missing literal ${JSON.stringify(lit)}`).toBe(true);
    }
    for (const lit of forbidden) {
      expect(body.includes(lit), `${doc} still carries ${JSON.stringify(lit)}`).toBe(false);
    }
  }
});

test('only forms.yaml is a declared output of forms-declaration; offers.yaml is not', () => {
  const body = docText(DECL_DOC);
  const fm = /^---\n([\s\S]*?)\n---/.exec(body);
  expect(fm, 'frontmatter unreadable').not.toBeNull();
  const frontmatter = yaml.load(fm![1]) as {
    outputs_written?: Array<{ path?: string }>;
  };
  const declared = (frontmatter.outputs_written ?? [])
    .map((entry) => String(entry.path ?? ''));
  expect(
    declared.some((p) => p.includes('forms/forms.yaml')),
    `forms.yaml not declared: ${JSON.stringify(declared)}`,
  ).toBe(true);
  expect(
    declared.some((p) => p.includes('offers.yaml')),
    `offers.yaml still declared: ${JSON.stringify(declared)}`,
  ).toBe(false);

  const reserve = docText(RESERVE_DOC);
  const reserveFm = yaml.load(/^---\n([\s\S]*?)\n---/.exec(reserve)![1]) as {
    outputs_written?: Array<{ path?: string }>;
  };
  expect(
    (reserveFm.outputs_written ?? []).some((entry) => String(entry.path).includes('offers.yaml')),
    'prep/offer-reservation no longer declares offers.yaml',
  ).toBe(true);
});

// ---------------------------------------------------------------------------
// Executable model of forms-declaration.md Steps 1-3.
// ---------------------------------------------------------------------------

interface FormEntry {
  provider: string;
  form_id: string;
  form_key: string;
  action: string;
  source: string;
  [key: string]: unknown;
}

interface DeclarationResult {
  halt: string | null;
  wroteForms: boolean;
  wroteOffers: boolean;
}

function extractFormEntries(log: string): { kind: 'absent' } | { kind: 'entries'; entries: FormEntry[] } {
  const fence = /```(?:yaml)?\s*\n([\s\S]*?)```/.exec(log);
  if (fence === null || !/^form_entries:/m.test(fence[1])) return { kind: 'absent' };
  const block = yaml.load(fence[1]) as { form_entries?: FormEntry[] | null };
  return { kind: 'entries', entries: block.form_entries ?? [] };
}

function declareForms(
  workspaceRoot: string,
  log: string,
  offerSlug?: string,
): DeclarationResult {
  const found = extractFormEntries(log);
  const formsPath = path.join(workspaceRoot, 'deliverables', 'development', 'forms', 'forms.yaml');
  const offersPath = path.join(workspaceRoot, 'deliverables', 'development', 'offers.yaml');
  if (found.kind === 'absent') {
    return { halt: 'HALT: MISSING_INPUT form_entries', wroteForms: false, wroteOffers: false };
  }
  const existing: FormEntry[] = fs.existsSync(formsPath)
    ? ((yaml.load(fs.readFileSync(formsPath, 'utf8')) as { forms?: FormEntry[] }).forms ?? [])
    : [];
  const merged = [...existing];
  for (const entry of found.entries) {
    const index = merged.findIndex((e) => e.action === entry.action && e.source === entry.source);
    if (index >= 0) merged[index] = entry;
    else merged.push(entry);
  }
  fs.mkdirSync(path.dirname(formsPath), { recursive: true });
  fs.writeFileSync(
    formsPath,
    yaml.dump({ $schema: 'forms-config-v1', generated: '2026-10-18', forms: merged }, { lineWidth: -1 }),
  );
  let wroteOffers = false;
  if (offerSlug !== undefined && found.entries.length > 0) {
    const offersDoc = yaml.load(fs.readFileSync(offersPath, 'utf8')) as {
      offers: Array<{ slug: string; form_entries: string[] }>;
    };
    for (const offer of offersDoc.offers) {
      if (offer.slug === offerSlug) offer.form_entries = found.entries.map((e) => e.form_key);
    }
    fs.writeFileSync(offersPath, yaml.dump({ $schema: 'offers-v1', ...offersDoc }, { lineWidth: -1 }));
    wroteOffers = true;
  }
  return { halt: null, wroteForms: true, wroteOffers };
}

const EMPTY_LOG = 'finalize output\n```yaml\nform_entries:\n```\n';
const ABSENT_LOG = 'finalize output without a collection block\n';

function scratch(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'forms-declaration-'));
}

function formsAt(root: string): { $schema?: string; generated?: string; forms?: FormEntry[] } {
  return yaml.load(
    fs.readFileSync(path.join(root, 'deliverables', 'development', 'forms', 'forms.yaml'), 'utf8'),
  ) as { $schema?: string; generated?: string; forms?: FormEntry[] };
}

test('an explicit empty block on a fresh site writes a valid forms.yaml with forms: []', () => {
  const root = scratch();
  try {
    const result = declareForms(root, EMPTY_LOG);
    expect(result.halt).toBeNull();
    expect(result.wroteForms).toBe(true);
    const doc = formsAt(root);
    expect(doc.$schema).toBe('forms-config-v1');
    expect(typeof doc.generated).toBe('string');
    expect(doc.forms).toEqual([]);
    expect(result.wroteOffers).toBe(false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('an explicit empty block keeps every prior declaration', () => {
  const root = scratch();
  try {
    const formsDir = path.join(root, 'deliverables', 'development', 'forms');
    fs.mkdirSync(formsDir, { recursive: true });
    const prior: FormEntry = {
      provider: 'formspark', form_id: 'AbCdEfGh', form_key: 'site/contact',
      action: 'https://submit-form.com/AbCdEfGh', source: '/contact/',
    };
    fs.writeFileSync(
      path.join(formsDir, 'forms.yaml'),
      yaml.dump({ $schema: 'forms-config-v1', generated: '2026-10-10', forms: [prior] }),
    );
    const result = declareForms(root, EMPTY_LOG);
    expect(result.wroteForms).toBe(true);
    expect(formsAt(root).forms).toEqual([prior]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a log with no form_entries block fails by name and writes nothing', () => {
  const root = scratch();
  try {
    const offersDir = path.join(root, 'deliverables', 'development');
    fs.mkdirSync(offersDir, { recursive: true });
    fs.writeFileSync(
      path.join(offersDir, 'offers.yaml'),
      yaml.dump({ $schema: 'offers-v1', offers: [{ slug: 'offer-z', form_entries: [] }] }),
    );
    const result = declareForms(root, ABSENT_LOG, 'offer-z');
    expect(result.halt).toContain('form_entries');
    expect(result.wroteForms).toBe(false);
    expect(result.wroteOffers).toBe(false);
    expect(fs.existsSync(path.join(offersDir, 'forms', 'forms.yaml'))).toBe(false);
    const offers = yaml.load(fs.readFileSync(path.join(offersDir, 'offers.yaml'), 'utf8')) as {
      offers: Array<{ form_entries: string[] }>;
    };
    expect(offers.offers[0].form_entries).toEqual([]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a bound offer run replaces the bound offer form_entries only', () => {
  const root = scratch();
  try {
    fs.mkdirSync(path.join(root, 'deliverables', 'development'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'deliverables', 'development', 'offers.yaml'),
      yaml.dump({ $schema: 'offers-v1', offers: [
        { slug: 'offer-a', form_entries: [] },
        { slug: 'offer-b', form_entries: [] },
      ] }),
    );
    const entries: FormEntry[] = [{
      provider: 'formspark', form_id: 'ZzYyXx', form_key: 'offer/offer-a/lead',
      action: 'https://submit-form.com/ZzYyXx', source: '/offer-a',
    }];
    const log = 'finalize output\n```yaml\nform_entries:\n' + yaml.dump(entries) + '```\n';
    const result = declareForms(root, log, 'offer-a');
    expect(result.wroteOffers).toBe(true);
    const offers = yaml.load(
      fs.readFileSync(path.join(root, 'deliverables', 'development', 'offers.yaml'), 'utf8'),
    ) as { offers: Array<{ slug: string; form_entries: string[] }> };
    expect(offers.offers[0].form_entries).toEqual(['offer/offer-a/lead']);
    expect(offers.offers[1].form_entries).toEqual([]);
    expect(formsAt(root).forms?.map((e) => e.form_key)).toEqual(['offer/offer-a/lead']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
