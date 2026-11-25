#!/usr/bin/env bun
/**
 * run-fixtures.ts — per-offer privacy split fixtures for dev-build-astro.
 *
 * Each case dir holds fixture.json:
 *   seeds   — map of "<spec|project>/<rel>" -> file content to plant
 *   shared  — the shared site's privacy unit: writer markdown body, route and
 *             meta; the runner derives src/data/pages/privacy.json from it
 *             through the real secondary page-data CLI
 *   offers  — legs run in order: a real reserveOffer() call, then the privacy
 *             split model below; each leg carries its policy text plus the
 *             vendor declarations the assembler reads out of it
 *   privacy — map slug -> "shared" | "own", the expected split outcome
 *
 * The split model is the minimal executable form of the privacy rule in
 * subroutines/phases/page-assembly.md (Offer-Scoped Paths > Privacy split):
 * the assembler reads the vendor and purpose declarations in the offer's
 * src/offers/<slug>/data/pages/privacy-policy.json and the shared
 * src/data/pages/privacy.json, both content-only markdown, decides shared or
 * own by vendor/purpose equivalence (never text equality), and records the
 * decision as a PRIVACY-SPLIT line in its log. The runner validates the
 * inputs and the decision record, then executes the recorded consequences:
 * shared -> link /privacy, shared consent; own -> write
 * src/pages/<slug>/privacy.astro, link /<slug>/privacy, load the offer's own
 * src/offers/<slug>/consent.json.
 * Each fixture also renders one variant page form and asserts its _redirect
 * carries form key plus variant (AC12).
 * ponytail: the subroutine docs are agent-executed; DOC_CONTRACTS greps
 * page-assembly.md for the literals the model relies on so doc drift fails.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { reserveOffer } from '../../scripts/reserve-offer';

const FIXTURE_ROOT = process.env.OFFER_PRIVACY_FIXTURE_ROOT || join(import.meta.dir);
const SKILL_ROOT = join(import.meta.dir, '..', '..');
const REPO_ROOT = join(import.meta.dir, '..', '..', '..', '..', '..');
const SECONDARY_CLI = join(REPO_ROOT, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts');

const DOC_CONTRACTS: Record<string, string[]> = {
  'subroutines/phases/page-assembly.md': [
    'PRIVACY-SPLIT',
    'content',
    'src/data/pages/privacy.json',
    'src/pages/<slug>/privacy.astro',
    'src/offers/<slug>/consent.json',
    'src/offers/<slug>/data/pages/privacy-policy.json',
    '/<slug>/privacy',
  ],
};

interface Vendor {
  name: string;
  purposes: string[];
}

interface OfferLeg {
  slug: string;
  variants: string[];
  privacy: { content: string };
  vendors: Vendor[];
  sharedVendors: Vendor[];
  choice: 'shared' | 'own';
  reason: string;
  reservedAt: string;
}

interface SharedPrivacy {
  content: string;
  route: string;
  metaTitle: string;
  metaDescription: string;
}

interface Fixture {
  seeds?: Record<string, string>;
  shared: SharedPrivacy;
  offers?: OfferLeg[];
  privacy?: Record<string, 'shared' | 'own'>;
  variantRedirect?: { slug: string; variant: string; siteUrl: string };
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

function hashFile(path: string): string | null {
  return existsSync(path) ? createHash('sha1').update(readFileSync(path)).digest('hex') : null;
}

/**
 * Derive the shared /privacy page data exactly as the website lane derives
 * it: a writer unit with section markers through the secondary page-data CLI.
 * Returns nothing; the data file lands at <outDir>/src/data/pages/privacy.json.
 */
function deriveSharedPrivacy(outDir: string, shared: SharedPrivacy, caseName: string): void {
  const writerPage = [
    '---',
    'created: 2026-09-01',
    'skill: write-content',
    'status: approved',
    'business: "Fixture Co"',
    'page_type: legal',
    'slug: "privacy"',
    `route: "${shared.route}"`,
    '---',
    '',
    shared.content,
    '',
  ].join('\n');
  plant(outDir, 'writer/legal-pages/privacy.md', writerPage);
  plant(outDir, 'members.json', JSON.stringify(['privacy']) + '\n');
  plant(
    outDir,
    'manifest.yaml',
    ['blueprint: fixture', 'units:', '  - unit_id: privacy', '    path: legal-pages/privacy.md', `    route: ${shared.route}`, '    status: complete', ''].join('\n')
  );
  // The plan row's h1 is the writer page's own '#' line so the derived
  // content is byte-identical to the writer body (plan D9).
  const h1Line = shared.content.split('\n').map((line) => line.trimEnd()).find((line) => line.startsWith('# '));
  assert(h1Line !== undefined, caseName + ': shared privacy content carries no level-1 heading');
  const escCell = (cell: string): string => cell.replace(/\|/g, '\\|');
  plant(outDir, 'meta-mapping.md', [
    '## Quick Reference',
    '',
    '| Page URL | Title Tag | Meta Description | H1 |',
    '| --- | --- | --- | --- |',
    '| ' + [shared.route, shared.metaTitle, shared.metaDescription, h1Line.slice(2)].map(escCell).join(' | ') + ' |',
    '',
  ].join('\n'));
  const res = spawnSync(
    'bun',
    [
      SECONDARY_CLI,
      '--family', 'pages',
      '--kind', 'secondary',
      '--members', join(outDir, 'members.json'),
      '--writer-manifest', join(outDir, 'manifest.yaml'),
      '--writer', join(outDir, 'writer'),
      '--meta-mapping', join(outDir, 'meta-mapping.md'),
      '--out', join(outDir, 'out'),
    ],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  );
  assert(res.status === 0, `${caseName}: secondary derivation of the shared privacy unit failed: ${res.stderr ?? ''}${res.stdout ?? ''}`);
}

const formatVendors = (vendors: Vendor[]): string =>
  vendors.map((v) => `${v.name}:${v.purposes.join(',')}`).join(';');

/** Parse one PRIVACY-SPLIT log line into its decision record. */
function parsePrivacySplitLine(line: string): { slug: string; choice: 'shared' | 'own'; vendors: Vendor[]; sharedVendors: Vendor[]; reason: string } {
  const match = line.match(/^PRIVACY-SPLIT (\S+) choice=(\S+) vendors=(\S+) shared_vendors=(\S+) reason=(.*)$/);
  assert(match !== null, `unparseable PRIVACY-SPLIT line: ${line}`);
  const parseList = (raw: string): Vendor[] => {
    if (raw === 'none') return [];
    return raw.split(';').map((entry) => {
      const parts = entry.split(':');
      assert(parts.length === 2 && parts[0] !== '' && parts[1] !== '', `unparseable vendor entry: ${entry}`);
      return { name: parts[0]!, purposes: parts[1]!.split(',') };
    });
  };
  const choice = match[2]!;
  assert(choice === 'shared' || choice === 'own', `PRIVACY-SPLIT choice ${choice} is not shared or own`);
  const reason = match[5]!;
  assert(reason.trim() !== '', 'PRIVACY-SPLIT reason is blank');
  return { slug: match[1]!, choice, vendors: parseList(match[3]!), sharedVendors: parseList(match[4]!), reason };
}

/**
 * Minimal executable model of the offer privacy split. The assembler records
 * its vendor/purpose judgment as a PRIVACY-SPLIT log line; this model writes
 * the record the fixture supplies, reads it back the way downstream
 * verification does, validates it, and executes the recorded consequences.
 * Returns the outcome so assertions run against real writes.
 */
function applyPrivacySplit(projectRoot: string, logDir: string, leg: OfferLeg): 'shared' | 'own' {
  const offerPrivacyPath = join(projectRoot, 'src', 'offers', leg.slug, 'data', 'pages', 'privacy-policy.json');
  assert(existsSync(offerPrivacyPath), `${leg.slug}: missing offer privacy data at ${offerPrivacyPath}`);
  const sharedPrivacyPath = join(projectRoot, 'src', 'data', 'pages', 'privacy.json');
  assert(existsSync(sharedPrivacyPath), 'shared /privacy page data missing at src/data/pages/privacy.json');
  const offerContent = (JSON.parse(readFileSync(offerPrivacyPath, 'utf8')) as { content?: unknown }).content;
  const sharedContent = (JSON.parse(readFileSync(sharedPrivacyPath, 'utf8')) as { content?: unknown }).content;
  assert(typeof offerContent === 'string' && offerContent.trim() !== '', `${leg.slug}: offer privacy data carries no content string`);
  assert(typeof sharedContent === 'string' && sharedContent.trim() !== '', 'shared /privacy page data carries no content string');

  const vendorField = (vendors: Vendor[]): string => (vendors.length === 0 ? 'none' : formatVendors(vendors));
  const record = `PRIVACY-SPLIT ${leg.slug} choice=${leg.choice} vendors=${vendorField(leg.vendors)} shared_vendors=${vendorField(leg.sharedVendors)} reason=${leg.reason}`;
  plant(logDir, 'assembly.log', record + '\n');
  const decision = parsePrivacySplitLine(readFileSync(join(logDir, 'assembly.log'), 'utf8').trimEnd());
  assert(decision.slug === leg.slug, `${leg.slug}: PRIVACY-SPLIT record names ${decision.slug}`);
  assert(formatVendors(decision.vendors) === formatVendors(leg.vendors), `${leg.slug}: PRIVACY-SPLIT vendors list did not round-trip`);
  assert(formatVendors(decision.sharedVendors) === formatVendors(leg.sharedVendors), `${leg.slug}: PRIVACY-SPLIT shared_vendors list did not round-trip`);
  assert(decision.reason === leg.reason, `${leg.slug}: PRIVACY-SPLIT reason did not round-trip`);

  if (decision.choice === 'shared') return 'shared';

  const privacyPage = ['---', 'export const prerender = true;', '---', `<html data-offer="${leg.slug}">offer privacy</html>`, ''].join('\n');
  plant(projectRoot, `src/pages/${leg.slug}/privacy.astro`, privacyPage);
  plant(
    projectRoot,
    `src/offers/${leg.slug}/consent.json`,
    JSON.stringify({ consent: { mode: 'simple_banner', default: 'denied', regions: ['eu'] } }) + '\n'
  );
  return 'own';
}

/** Emit the offer's main or variant landing page carrying the privacy link and consent config it resolved. */
function emitLandingPage(projectRoot: string, slug: string, outcome: 'shared' | 'own'): void {
  const privacyHref = outcome === 'own' ? `/${slug}/privacy` : '/privacy';
  const consentSrc = outcome === 'own' ? `/offers/${slug}/consent.json` : '/consent.json';
  const page = [
    '---',
    'export const prerender = true;',
    '---',
    `<html data-offer="${slug}" data-consent-src="${consentSrc}">`,
    `  <a href="${privacyHref}">Privacy</a>`,
    '</html>',
    '',
  ].join('\n');
  plant(projectRoot, `src/pages/${slug}/index.astro`, page);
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

function runCase(name: string, fixture: Fixture, root: string): void {
  const workspaceRoot = join(root, 'workspace');
  const projectRoot = join(root, 'project');
  mkdirSync(projectRoot, { recursive: true });

  for (const [rel, content] of Object.entries(fixture.seeds ?? {})) {
    plant(root, rel, content);
  }

  // The shared privacy data is the real derivation of the fixture's writer
  // unit, never a hand-written data file.
  const deriveDir = join(root, 'derive');
  mkdirSync(deriveDir, { recursive: true });
  deriveSharedPrivacy(deriveDir, fixture.shared, name);
  const derivedPrivacy = readFileSync(join(deriveDir, 'out', 'src', 'data', 'pages', 'privacy.json'), 'utf8');
  plant(projectRoot, 'src/data/pages/privacy.json', derivedPrivacy);

  const sharedPrivacyBefore = hashFile(join(projectRoot, 'src', 'pages', 'privacy.astro'));
  const sharedPrivacyDataBefore = hashFile(join(projectRoot, 'src', 'data', 'pages', 'privacy.json'));

  for (const leg of fixture.offers ?? []) {
    const reserve = reserveOffer({
      workspaceRoot,
      projectRoot,
      slug: leg.slug,
      variants: leg.variants,
      formsSourceRef: '/.spec/shared/business/integrations/formspark.yaml',
      reservedAt: leg.reservedAt,
    });
    assert(reserve.ok === true, `${name}: reserveOffer(${leg.slug}) failed: ${JSON.stringify(reserve)}`);

    // Model content-extraction's offer output: the privacy data lands at the
    // offer's data root after reservation, carrying the offer's policy text
    // as written. The path follows the extraction unit binding: census unit
    // privacy-policy outputs pages/privacy-policy.json.
    plant(
      projectRoot,
      `src/offers/${leg.slug}/data/pages/privacy-policy.json`,
      JSON.stringify(leg.privacy) + '\n'
    );

    const outcome = applyPrivacySplit(projectRoot, join(root, 'logs', leg.slug), leg);
    const expected = fixture.privacy?.[leg.slug];
    assert(outcome === expected, `${name}: ${leg.slug} privacy outcome ${outcome} !== ${expected}`);
    emitLandingPage(projectRoot, leg.slug, outcome);

    const ownPrivacy = join(projectRoot, 'src', 'pages', leg.slug, 'privacy.astro');
    const ownConsent = join(projectRoot, 'src', 'offers', leg.slug, 'consent.json');
    const index = readFileSync(join(projectRoot, 'src', 'pages', leg.slug, 'index.astro'), 'utf8');
    if (expected === 'own') {
      assert(existsSync(ownPrivacy), `${name}: ${leg.slug} missing src/pages/${leg.slug}/privacy.astro`);
      assert(
        readFileSync(ownPrivacy, 'utf8').includes('export const prerender = true'),
        `${name}: ${leg.slug} privacy page missing prerender`
      );
      assert(existsSync(ownConsent), `${name}: ${leg.slug} missing src/offers/${leg.slug}/consent.json`);
      assert(index.includes(`href="/${leg.slug}/privacy"`), `${name}: ${leg.slug} index does not link its own privacy`);
      assert(index.includes(`data-consent-src="/offers/${leg.slug}/consent.json"`), `${name}: ${leg.slug} index does not load its own consent config`);
    } else {
      assert(!existsSync(ownPrivacy), `${name}: ${leg.slug} wrote a privacy page despite a shared privacy split`);
      assert(!existsSync(ownConsent), `${name}: ${leg.slug} wrote a consent config despite a shared privacy split`);
      assert(index.includes('href="/privacy"'), `${name}: ${leg.slug} index does not link the shared /privacy`);
    }
  }

  assert(
    hashFile(join(projectRoot, 'src', 'pages', 'privacy.astro')) === sharedPrivacyBefore,
    `${name}: shared src/pages/privacy.astro was modified`
  );
  assert(
    hashFile(join(projectRoot, 'src', 'data', 'pages', 'privacy.json')) === sharedPrivacyDataBefore,
    `${name}: shared src/data/pages/privacy.json was modified`
  );

  if (fixture.variantRedirect) {
    const { slug, variant, siteUrl } = fixture.variantRedirect;
    const formKey = encodeURIComponent(`offer/${slug}/lead`);
    const redirect = `${siteUrl}/${slug}/thank-you?form=${formKey}&variant=${variant}`;
    const page = [
      '---',
      'export const prerender = true;',
      '---',
      `<form method="post">`,
      `  <input type="hidden" name="_redirect" value="${redirect}">`,
      '</form>',
      '',
    ].join('\n');
    plant(projectRoot, `src/pages/${slug}/v/${variant}.astro`, page);
    const rendered = readFileSync(join(projectRoot, 'src', 'pages', slug, 'v', `${variant}.astro`), 'utf8');
    assert(
      rendered.includes(`value="${redirect}"`),
      `${name}: variant _redirect ${redirect} not rendered`
    );
  }

  console.log(`[PASS] ${name}`);
}

let caseFailures = 0;
for (const name of readdirSync(FIXTURE_ROOT, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort()) {
  const fixture = JSON.parse(readFileSync(join(FIXTURE_ROOT, name, 'fixture.json'), 'utf8')) as Fixture;
  const root = mkdtempSync(join(tmpdir(), `offer-privacy-${name}-`));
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

console.log('offer-privacy fixtures: all cases passed');
