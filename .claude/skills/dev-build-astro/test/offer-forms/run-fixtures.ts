#!/usr/bin/env bun
/**
 * run-fixtures.ts — per-offer forms wiring fixtures for dev-build-astro.
 *
 * Each case dir holds fixture.json:
 *   seeds   — map of "<spec|workspace|project>/<rel>" -> file content to plant.
 *             spec/ mirrors /.spec; the provision receipt lives at
 *             spec/shared/business/integrations/formspark.yaml
 *             (formspark-receipt-v1, one entry per provisioned form_key).
 *   offers  — legs run in order: a real reserveOffer() call, then the
 *             offer-page form wiring model below
 *   missingReceipt — slug whose receipt entry is deleted before wiring; the
 *                    model must halt naming the receipt path
 *
 * The wiring model is the minimal executable form of the contract in
 * subroutines/phases/page-assembly.md (Offer-Scoped Paths) plus
 * _shared/subroutines/forms/formspark.md Steps 3-4 and
 * finalize/forms-declaration.md: resolve the offer's form_key
 * offer/<slug>/lead against the provision receipt, take form_id (and the
 * Botpoison key) from the ready entry, POST to the library-rule endpoint
 * shape, emit _redirect with the encodeURIComponent'd form_key and variant,
 * merge forms-config-v1 entries keyed by (action, source), stamp key_env via
 * formsKeyEnvFor, and rewrite the offer's form_entries in offers.yaml with
 * the entries' form_key values. ponytail: the subroutine docs are
 * agent-executed; DOC_CONTRACTS greps them for the literals the model relies
 * on so doc drift fails here.
 * No env value is read anywhere; key_env is a declared name only.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import yaml from 'js-yaml';
import { formsKeyEnvFor, reserveOffer } from '../../scripts/reserve-offer';

const FIXTURE_ROOT = process.env.OFFER_FORMS_FIXTURE_ROOT || join(import.meta.dir);
const SKILL_ROOT = join(import.meta.dir, '..', '..');
const OFFERS_REL = join('deliverables', 'development', 'offers.yaml');
const FORMS_REL = join('deliverables', 'development', 'forms', 'forms.yaml');

// Hidden source fields every emitted Formspark form must carry, per library
// rule `source-fields`: seven named inputs plus the load-time fill script.
// The wiring model below emits them; assertions and doc contracts keep the
// subroutine and library docs pinned to the same literal surface.
const SOURCE_FIELD_NAMES = [
  'page_url',
  'landing_url',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const;

const DOC_CONTRACTS: Record<string, string[]> = {
  '../_shared/subroutines/forms/formspark.md': ['source-fields', ...SOURCE_FIELD_NAMES],
  '../_shared/libraries/formspark/INDEX.md': ['source-fields', ...SOURCE_FIELD_NAMES],
  '../_shared/subroutines/validation/form-integration.md': ['SOURCE_FIELDS_MISSING', ...SOURCE_FIELD_NAMES],
  'subroutines/phases/page-assembly.md': [
    'offer_slug',
    'src/pages/<slug>/index.astro',
    'src/pages/<slug>/v/<variant>.astro',
    'src/pages/<slug>/disclaimer.astro',
    'src/pages/<slug>/thank-you.astro',
    'src/pages/<slug>/privacy.astro',
    'export const prerender = true',
    '/.spec/shared/business/integrations/formspark.yaml',
    'form_key',
    '/<slug>/thank-you',
    'variant',
  ],
  'subroutines/finalize/forms-declaration.md': [
    'offer_slug',
    'formsKeyEnvFor',
    'form_key',
    'form_entries',
    'offers.yaml',
  ],
};

interface OfferLeg {
  slug: string;
  variants: string[];
  formName: string;
  reservedAt: string;
}

interface Fixture {
  seeds?: Record<string, string>;
  offers?: OfferLeg[];
  missingReceipt?: string;
}

interface FormEntry {
  provider: string;
  form_id: string;
  form_key: string;
  name: string;
  owner: string;
  action: string;
  source: string;
  source_ref: string;
  thank_you_path?: string;
  spam_protection?: string;
  key_env?: string;
}

interface ReceiptEntry {
  key: string;
  owner: string;
  name: string;
  form_id: string | null;
  protection: string;
  botpoison_public_key: string;
}

interface Receipt {
  entries: ReceiptEntry[];
}

class CaseFailure extends Error {}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new CaseFailure(message);
}

function plant(base: string, rel: string, content: string): void {
  const target = join(base, rel);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

const RECEIPT_ABS = '/.spec/shared/business/integrations/formspark.yaml';

/** The offer's provision key: one form per offer leg. */
function formKeyFor(slug: string): string {
  return `offer/${slug}/lead`;
}

/** Resolve a /.spec absolute path against the fixture's spec/ tree. */
function specPath(root: string, specAbs: string): string {
  return join(root, specAbs.replace(/^\/\.spec\//, 'spec/'));
}

function readReceipt(root: string): Receipt {
  const file = specPath(root, RECEIPT_ABS);
  if (!existsSync(file)) return { entries: [] };
  return yaml.load(readFileSync(file, 'utf8')) as Receipt;
}

function writeReceipt(root: string, receipt: Receipt): void {
  plant(root, RECEIPT_ABS.replace(/^\/\.spec\//, 'spec/'), yaml.dump({ $schema: 'formspark-receipt-v1', ...receipt }));
}

function dropReceiptEntry(root: string, key: string): void {
  const receipt = readReceipt(root);
  receipt.entries = receipt.entries.filter((entry) => entry.key !== key);
  writeReceipt(root, receipt);
}

/**
 * Minimal executable model of one offer's page-assembly form wiring plus the
 * forms-declaration merge for that offer. Returns the emitted page files and
 * the collected entry, or halts when the receipt lacks a ready entry for the
 * offer's form_key.
 */
function wireOfferForms(
  root: string,
  workspaceRoot: string,
  projectRoot: string,
  leg: OfferLeg
): { ok: true; pages: Record<string, string>; entry: FormEntry } | { ok: false; halt: string } {
  const formKey = formKeyFor(leg.slug);
  const receipt = readReceipt(root);
  const provisioned = receipt.entries.find((entry) => entry.key === formKey);
  if (provisioned === undefined || provisioned.protection !== 'ready' || provisioned.form_id === null) {
    return { ok: false, halt: `HALT: MISSING_INPUT ${RECEIPT_ABS} entry ${formKey}` };
  }
  const formId = provisioned.form_id;
  const siteUrl = 'https://hub.example.com';
  const thankYouPath = `/${leg.slug}/thank-you`;
  const encodedKey = encodeURIComponent(formKey);
  const action = `https://submit-form.com/${formId}`;

  const pageRoutes = [`/${leg.slug}`, ...leg.variants.map((v) => `/${leg.slug}/v/${v}`)];
  const pages: Record<string, string> = {};
  const entries: FormEntry[] = [];
  for (const route of pageRoutes) {
    const variant = route === `/${leg.slug}` ? 'main' : route.split('/').pop()!;
    const redirect = `${siteUrl}${thankYouPath}?form=${encodedKey}&variant=${variant}`;
    const rel = route === `/${leg.slug}` ? `src/pages/${leg.slug}/index.astro` : `src/pages/${leg.slug}/v/${variant}.astro`;
    // Library rule `source-fields`: the canonical snippet file is the only
    // definition; the model reads it and substitutes the build-time page_url
    // placeholder per route.
    const snippet = readFileSync(
      join(SKILL_ROOT, '../_shared/libraries/formspark/source-fields.html'),
      'utf8'
    ).replaceAll('%%PAGE_URL%%', `${siteUrl}${route}`);
    pages[rel] = [
      '---',
      'export const prerender = true;',
      '---',
      `<form method="post" action="${action}" data-botpoison-public-key="${provisioned.botpoison_public_key}" data-offer="${leg.slug}" data-source-fields>`,
      `  <input type="hidden" name="_redirect" value="${redirect}">`,
      `  <input type="hidden" name="_error" value="${siteUrl}/form-error/">`,
      `  <input type="hidden" name="_append" value="false">`,
      ...snippet.split('\n').filter((line) => line.trim() !== ''),
      `  <input name="email">`,
      '</form>',
      '',
    ].join('\n');
    entries.push({
      provider: 'formspark',
      form_id: formId,
      form_key: formKey,
      name: leg.formName,
      owner: provisioned.owner,
      action,
      source: route,
      source_ref: RECEIPT_ABS,
      thank_you_path: thankYouPath,
      spam_protection: 'botpoison',
    });
  }
  // Archetype pages the offer namespace owns.
  for (const [rel] of [
    [`src/pages/${leg.slug}/disclaimer.astro`],
    [`src/pages/${leg.slug}/thank-you.astro`],
  ] as Array<[string]>) {
    pages[rel] = ['---', 'export const prerender = true;', '---', '<html></html>', ''].join('\n');
  }

  // finalize/forms-declaration merge: keyed by (action, source), other offers kept.
  const formsPath = join(workspaceRoot, FORMS_REL);
  const existing = existsSync(formsPath)
    ? (yaml.load(readFileSync(formsPath, 'utf8')) as { forms: FormEntry[] }).forms
    : [];
  const keyEnv = formsKeyEnvFor(leg.slug);
  const stamped = entries.map((e) => ({ ...e, key_env: keyEnv }));
  const merged = [...existing];
  for (const entry of stamped) {
    const i = merged.findIndex((e) => e.action === entry.action && e.source === entry.source);
    if (i >= 0) merged[i] = entry;
    else merged.push(entry);
  }
  mkdirSync(dirname(formsPath), { recursive: true });
  writeFileSync(
    formsPath,
    yaml.dump({ $schema: 'forms-config-v1', generated: '2026-10-15', forms: merged }, { lineWidth: -1 })
  );

  // finalize/forms-declaration Step 3: replace the offer's form_entries with
  // the written entries' form_key values; every other offer's entry is untouched.
  const offersPath = join(workspaceRoot, OFFERS_REL);
  const offersDoc = yaml.load(readFileSync(offersPath, 'utf8')) as {
    offers: Array<{ slug: string; form_entries: string[] }>;
  };
  for (const offer of offersDoc.offers) {
    if (offer.slug === leg.slug) {
      offer.form_entries = [...new Set(stamped.map((e) => e.form_key))];
    }
  }
  writeFileSync(offersPath, yaml.dump({ $schema: 'offers-v1', ...offersDoc }, { lineWidth: -1 }));

  for (const [rel, content] of Object.entries(pages)) {
    plant(projectRoot, rel, content);
  }
  return { ok: true, pages, entry: stamped[0] };
}

let docFailures = 0;
for (const [doc, literals] of Object.entries(DOC_CONTRACTS)) {
  const body = readFileSync(join(SKILL_ROOT, doc), 'utf8');
  const missing = literals.filter((lit) => !body.includes(lit));
  if (missing.length > 0) {
    docFailures += 1;
    console.error(`[FAIL] doc-contract ${doc} missing: ${missing.map((m) => JSON.stringify(m)).join(', ')}`);
  } else {
    console.log(`[PASS] doc-contract ${doc}`);
  }
}
if (docFailures > 0) process.exit(1);

function receiptEntryFor(root: string, slug: string): ReceiptEntry {
  const entry = readReceipt(root).entries.find((e) => e.key === formKeyFor(slug));
  assert(entry !== undefined, `${slug} receipt entry ${formKeyFor(slug)} missing`);
  return entry;
}

function runCase(name: string, fixture: Fixture, root: string): void {
  const workspaceRoot = join(root, 'workspace');
  const projectRoot = join(root, 'project');
  mkdirSync(projectRoot, { recursive: true });

  for (const [rel, content] of Object.entries(fixture.seeds ?? {})) {
    plant(root, rel, content);
  }

  for (const leg of fixture.offers ?? []) {
    if (fixture.missingReceipt === leg.slug) {
      dropReceiptEntry(root, formKeyFor(leg.slug));
    }
    const reserve = reserveOffer({
      workspaceRoot,
      projectRoot,
      slug: leg.slug,
      variants: leg.variants,
      formsSourceRef: RECEIPT_ABS,
      reservedAt: leg.reservedAt,
    });
    assert(reserve.ok === true, `${name}: reserveOffer(${leg.slug}) failed: ${JSON.stringify(reserve)}`);

    const result = wireOfferForms(root, workspaceRoot, projectRoot, leg);
    if (fixture.missingReceipt === leg.slug) {
      assert(result.ok === false, `${name}: ${leg.slug} wiring should halt without its receipt entry`);
      assert(
        result.halt.includes(RECEIPT_ABS),
        `${name}: halt must name the receipt path, got ${result.halt}`
      );
      assert(
        !existsSync(join(projectRoot, 'src', 'pages', leg.slug)),
        `${name}: ${leg.slug} wrote pages despite the missing receipt entry`
      );
      continue;
    }
    assert(result.ok === true, `${name}: ${leg.slug} wiring failed`);

    const formId = receiptEntryFor(root, leg.slug).form_id;
    const formKey = formKeyFor(leg.slug);
    for (const [rel, content] of Object.entries(result.pages)) {
      assert(content.includes('export const prerender = true'), `${name}: ${rel} missing prerender`);
      if (!rel.endsWith('disclaimer.astro') && !rel.endsWith('thank-you.astro')) {
        assert(
          content.includes(`action="https://submit-form.com/${formId}"`),
          `${name}: ${rel} action does not carry ${leg.slug}'s own form id`
        );
        const variant = rel.endsWith('index.astro') ? 'main' : rel.split('/').pop()!.replace('.astro', '');
        assert(
          content.includes(`/${leg.slug}/thank-you?form=${encodeURIComponent(formKey)}&variant=${variant}`),
          `${name}: ${rel} _redirect missing encoded form key or variant`
        );
        for (const fieldName of SOURCE_FIELD_NAMES) {
          assert(
            content.includes(`name="${fieldName}"`),
            `${name}: ${rel} missing hidden source field ${fieldName}`
          );
        }
        assert(
          content.includes('data-source-fields'),
          `${name}: ${rel} missing source-fields form marker`
        );
        assert(
          content.includes('sessionStorage'),
          `${name}: ${rel} missing source-fields fill script`
        );
      }
    }
  }

  if ((fixture.offers ?? []).length > 0 && !fixture.missingReceipt) {
    const formsPath = join(workspaceRoot, FORMS_REL);
    const formsDoc = yaml.load(readFileSync(formsPath, 'utf8')) as { forms: FormEntry[] };
    for (const leg of fixture.offers ?? []) {
      const formId = receiptEntryFor(root, leg.slug).form_id;
      const formKey = formKeyFor(leg.slug);
      const own = formsDoc.forms.filter((e) => e.source.startsWith(`/${leg.slug}`));
      assert(own.length === 1 + leg.variants.length, `${name}: ${leg.slug} expected ${1 + leg.variants.length} entries, got ${own.length}`);
      for (const e of own) {
        assert(e.action === `https://submit-form.com/${formId}`, `${name}: ${leg.slug} entry action ${e.action} wrong`);
        assert(e.form_key === formKey, `${name}: ${leg.slug} entry form_key ${e.form_key} !== ${formKey}`);
        assert(e.key_env === formsKeyEnvFor(leg.slug), `${name}: ${leg.slug} entry key_env ${e.key_env} wrong`);
        assert(e.thank_you_path === `/${leg.slug}/thank-you`, `${name}: ${leg.slug} entry thank_you_path wrong`);
        assert(
          existsSync(specPath(root, e.source_ref)),
          `${name}: ${leg.slug} source_ref ${e.source_ref} does not resolve`
        );
      }
    }
    const offersDoc = yaml.load(readFileSync(join(workspaceRoot, OFFERS_REL), 'utf8')) as {
      offers: Array<{ slug: string; form_entries: string[]; forms_source_ref: string }>;
    };
    for (const leg of fixture.offers ?? []) {
      const formKey = formKeyFor(leg.slug);
      const entry = offersDoc.offers.find((o) => o.slug === leg.slug)!;
      assert(
        JSON.stringify(entry.form_entries) === JSON.stringify([formKey]),
        `${name}: ${leg.slug} form_entries ${entry.form_entries.join(',')} !== [${formKey}]`
      );
      assert(
        entry.forms_source_ref === RECEIPT_ABS,
        `${name}: ${leg.slug} forms_source_ref drifted`
      );
    }
  }

  console.log(`[PASS] ${name}`);
}

let caseFailures = 0;
for (const name of readdirSync(FIXTURE_ROOT, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort()) {
  const fixture = JSON.parse(readFileSync(join(FIXTURE_ROOT, name, 'fixture.json'), 'utf8')) as Fixture;
  const root = mkdtempSync(join(tmpdir(), `offer-forms-${name}-`));
  try {
    runCase(name, fixture, root);
  } catch (err) {
    if (!(err instanceof CaseFailure)) throw err;
    const msg = err.message.startsWith(`${name}: `) ? err.message.slice(name.length + 2) : err.message;
    console.error(`[FAIL] ${name}: ${msg}`);
    caseFailures += 1;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
if (caseFailures > 0) process.exit(1);

console.log('offer-forms fixtures: all cases passed');
