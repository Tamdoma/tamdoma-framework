#!/usr/bin/env bun
/**
 * run-fixtures.ts — fixture runner for scripts/reserve-offer.ts.
 *
 * Each case dir holds fixture.json:
 *   input   — slug, variants, intakePath, reservedAt for reserveOffer()
 *   seeds   — map of "<workspace|project>/<rel>" -> file content to plant
 *   expect  — { ok: true, offers: [...] } asserting the full parsed offers.yaml
 *             or { ok: false, kind, value, owner, messageIncludes } for a halt
 */
import { mkdtempSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import yaml from 'js-yaml';
import { formsKeyEnvFor, reserveOffer, type OfferEntry } from '../../scripts/reserve-offer';

const FIXTURE_ROOT = join(import.meta.dir);
const OFFERS_REL = join('deliverables', 'development', 'offers.yaml');

interface ExpectOk { ok: true; offers: OfferEntry[] }
interface ExpectHalt { ok: false; kind: 'slug' | 'folder' | 'route'; value: string; owner: string; messageIncludes: string }
interface Fixture {
  input: { slug: string; variants: string[]; intakePath: string; reservedAt: string };
  seeds?: Record<string, string>;
  expect: ExpectOk | ExpectHalt;
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    console.error(`[FAIL] ${message}`);
    process.exit(1);
  }
}

function canon(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canon).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${canon(v)}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}

function sameJson(a: unknown, b: unknown): boolean {
  return canon(a) === canon(b);
}

assert(
  formsKeyEnvFor('offer-b') === 'FORM_ACCESS_KEY_OFFER_B',
  'formsKeyEnvFor(offer-b) must return FORM_ACCESS_KEY_OFFER_B'
);

for (const name of readdirSync(FIXTURE_ROOT, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort()) {
  const fixture = JSON.parse(readFileSync(join(FIXTURE_ROOT, name, 'fixture.json'), 'utf8')) as Fixture;
  const root = mkdtempSync(join(tmpdir(), `offer-reservation-${name}-`));
  const workspaceRoot = join(root, 'workspace');
  const projectRoot = join(root, 'project');
  const offersYamlPath = join(workspaceRoot, OFFERS_REL);

  for (const [rel, content] of Object.entries(fixture.seeds ?? {})) {
    const target = join(root, rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  const offersBefore = existsSync(offersYamlPath) ? readFileSync(offersYamlPath, 'utf8') : null;

  const result = reserveOffer({
    workspaceRoot,
    projectRoot,
    slug: fixture.input.slug,
    variants: fixture.input.variants,
    intakePath: fixture.input.intakePath,
    reservedAt: fixture.input.reservedAt,
  });

  if (!fixture.expect.ok) {
    assert(result.ok === false, `${name}: expected collision, got reserved`);
    if (result.ok) continue;
    assert(result.kind === fixture.expect.kind, `${name}: kind ${result.kind} !== ${fixture.expect.kind}`);
    assert(result.value === fixture.expect.value, `${name}: value ${result.value} !== ${fixture.expect.value}`);
    assert(result.owner === fixture.expect.owner, `${name}: owner ${result.owner} !== ${fixture.expect.owner}`);
    assert(
      result.message.includes(fixture.expect.messageIncludes),
      `${name}: message "${result.message}" missing "${fixture.expect.messageIncludes}"`
    );
    const offersAfter = existsSync(offersYamlPath) ? readFileSync(offersYamlPath, 'utf8') : null;
    assert(offersAfter === offersBefore, `${name}: collision must leave offers.yaml untouched`);
    console.log(`[PASS] ${name}`);
    rmSync(root, { recursive: true, force: true });
    continue;
  }

  assert(result.ok === true, `${name}: expected reservation, got ${JSON.stringify(result)}`);
  assert(existsSync(offersYamlPath), `${name}: offers.yaml not written`);
  const doc = yaml.load(readFileSync(offersYamlPath, 'utf8')) as { $schema: string; offers: OfferEntry[] };
  assert(doc.$schema === 'offers-v1', `${name}: $schema ${doc.$schema} !== offers-v1`);
  assert(
    sameJson(doc.offers, fixture.expect.offers),
    `${name}: offers mismatch\nactual:   ${JSON.stringify(doc.offers)}\nexpected: ${JSON.stringify(fixture.expect.offers)}`
  );
  assert(
    result.ok && result.offersYamlPath === offersYamlPath,
    `${name}: offersYamlPath ${result.ok ? result.offersYamlPath : ''} !== ${offersYamlPath}`
  );
  console.log(`[PASS] ${name}`);
  rmSync(root, { recursive: true, force: true });
}

console.log('offer-reservation fixtures: all cases passed');
