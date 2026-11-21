#!/usr/bin/env bun
/**
 * run-fixtures.ts — offer-scoping chain fixtures for dev-build-astro.
 *
 * Each case dir holds fixture.json:
 *   seeds   — map of "<workspace|project>/<rel>" -> file content to plant
 *   offers  — bound legs run in order: a real reserveOffer() call, then the
 *             scoped chain below
 *   unbound — when true, run one unbound chain leg afterwards
 *
 * The scoped chain models the contract the subroutine docs declare:
 * prep/shared-data-prepass -> prep/compute-content-batch-assignments ->
 * phases/{component-build, content-extraction, font-setup}. Those subroutines
 * are agent-executed docs with no runnable implementation; the chain is their
 * minimal executable form so isolation assertions run against real writes.
 * The media lane also models the site-media publisher contract: the managed
 * pool (workspace media/web/photos/) mirrors into the owned media root
 * public/offers/<slug>/media/photos/ (public/media/photos/ unbound), a
 * site-media-map.json lands beside it, and data files carry mapped URLs.
 * Byte delivery is owned by phases/site-media-publish; offer_slug scopes
 * every destination and emitted URL.
 * ponytail: DOC_CONTRACTS greps the scoped docs for the literals the chain and
 * downstream consumers (offer page assembly) rely on, so doc drift fails here.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import yaml from 'js-yaml';
import { reserveOffer, type OfferEntry } from '../../scripts/reserve-offer';

const FIXTURE_ROOT = process.env.OFFER_SCOPING_FIXTURE_ROOT || join(import.meta.dir);
const SKILL_ROOT = join(import.meta.dir, '..', '..');
const OFFERS_REL = join('deliverables', 'development', 'offers.yaml');

const DOC_CONTRACTS: Record<string, string[]> = {
  'subroutines/prep/shared-data-prepass.md': [
    'offer_slug',
    'src/offers/<slug>/data/navigation.json',
    'read-only',
  ],
  'subroutines/prep/compute-content-batch-assignments.md': [
    'offer_slug',
    'output_dir',
    'src/offers/<slug>/data/',
  ],
  'subroutines/phases/component-build.md': [
    'offer_slug',
    'src/offers/<slug>/components/',
  ],
  'subroutines/phases/content-extraction.md': [
    'offer_slug',
    'src/offers/<slug>/data/',
    'public/offers/<slug>/',
  ],
  'subroutines/phases/font-setup.md': [
    'offer_slug',
    '[data-offer="<slug>"]',
    'public/offers/<slug>/fonts/',
  ],
  'subroutines/finalize/page-assembly-finalize.md': [
    'offer_slug',
    'per-offer',
  ],
  'subroutines/finalize/coverage.md': [
    'offer_slug',
    'src/offers/<slug>/data/',
    'public/offers/<slug>/',
  ],
  'subroutines/phases/media-asset-integration.md': [
    'offer_slug',
    'src/offers/<slug>/data/',
    'public/offers/<slug>/media/',
  ],
  'subroutines/phases/site-media-map.md': [
    'offer_slug',
    'site-media-map.json',
  ],
  'subroutines/phases/site-media-publish.md': [
    'offer_slug',
    'public/offers/<slug>/media/',
  ],
  '../_shared/subroutines/media/resolve-assets.md': [
    'offer_slug',
    'site-media-map.json',
    '/offers/<slug>',
  ],
};

interface OfferLeg {
  slug: string;
  variants: string[];
  formsSourceRef: string;
  reservedAt: string;
}

interface Fixture {
  seeds?: Record<string, string>;
  offers?: OfferLeg[];
  unbound?: boolean;
  media?: boolean;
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

function snapshot(root: string): Map<string, string> {
  const files = new Map<string, string>();
  if (!existsSync(root)) return files;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        files.set(full.slice(root.length + 1), createHash('sha1').update(readFileSync(full)).digest('hex'));
      }
    }
  };
  walk(root);
  return files;
}

function changedPaths(before: Map<string, string>, after: Map<string, string>): string[] {
  const changed: string[] = [];
  for (const [rel, hash] of after) {
    if (before.get(rel) !== hash) changed.push(rel);
  }
  for (const rel of before.keys()) {
    if (!after.has(rel)) changed.push(rel);
  }
  return changed.sort();
}

function sameSnapshot(a: Map<string, string>, b: Map<string, string>): boolean {
  if (a.size !== b.size) return false;
  for (const [rel, hash] of a) {
    if (b.get(rel) !== hash) return false;
  }
  return true;
}

/**
 * Minimal executable model of the documented chain for one run.
 * slug === null is the unbound leg; every path then matches the unbound docs.
 */
function runChain(projectRoot: string, workspaceRoot: string, slug: string | null, media: boolean): void {
  const scoped = slug !== null;
  const project = slug ?? 'site';
  const ctxDir = join(workspaceRoot, 'context', 'development', project);
  // prep/shared-data-prepass outputs (single-writer)
  const dataDir = scoped ? `src/offers/${slug}/data` : 'src/data/shared';
  plant(projectRoot, `${dataDir}/navigation.json`, JSON.stringify({ desktop: { items: [] } }));
  plant(projectRoot, `${dataDir}/site-chrome.json`, JSON.stringify({ header: {}, footer: {}, logo: {}, contact: {} }));
  plant(projectRoot, `${dataDir}/service-family-routes.json`, JSON.stringify([]));
  plant(projectRoot, `${dataDir}/meta-lookup.json`, JSON.stringify({}));
  // phases/content-extraction page data
  const pagesDir = scoped ? dataDir : 'src/data';
  const pageFile = scoped ? 'landing' : 'home';
  plant(projectRoot, `${pagesDir}/pages/${pageFile}.json`, JSON.stringify({ sections: {} }));
  if (media && scoped) {
    // The offer's own home.json written by extraction; the hub file of the same
    // name under src/data/ must stay untouched by the media step below.
    plant(projectRoot, `${dataDir}/pages/home.json`, JSON.stringify({ sections: {} }));
  }
  // phases/component-build output
  const componentPath = scoped
    ? `src/offers/${slug}/components/sections/SectionHero.astro`
    : 'src/components/sections/SectionHero.astro';
  plant(projectRoot, componentPath, '---\n---\n<section data-section="hero"></section>\n');
  // phases/font-setup outputs
  if (scoped) {
    plant(projectRoot, `public/offers/${slug}/fonts/heading.woff2`, 'woff2-bytes');
    plant(projectRoot, `src/offers/${slug}/font-delivery.json`, JSON.stringify({ assets_root: `/offers/${slug}/fonts`, fonts: [] }));
    plant(
      projectRoot,
      `src/offers/${slug}/styles/offer.css`,
      [
        '@font-face {',
        "  font-family: 'Offer Heading';",
        `  src: url('/offers/${slug}/fonts/heading.woff2') format('woff2');`,
        '  font-display: swap;',
        '}',
        '',
        `[data-offer="${slug}"] {`,
        "  --font-heading: 'Offer Heading', sans-serif;",
        '}',
        '',
      ].join('\n')
    );
  } else {
    plant(projectRoot, 'public/fonts/heading.woff2', 'woff2-bytes');
    plant(projectRoot, 'font-delivery.json', JSON.stringify({ assets_root: 'public/fonts', fonts: [] }));
    plant(
      projectRoot,
      'src/styles/app.css',
      [
        '@import "tailwindcss";',
        '',
        '@font-face {',
        "  font-family: 'Site Heading';",
        "  src: url('/fonts/heading.woff2') format('woff2');",
        '  font-display: swap;',
        '}',
        '',
      ].join('\n')
    );
  }
  // phases/site-media-publish. The publisher reads the managed pool
  // (workspace media/web/photos/, keyed by photo-map.json identities), writes
  // each owned destination under public/offers/<slug>/media/ (public/media/
  // unbound), and emits URLs that carry the /offers/<slug> prefix. src/data/
  // and the shared public/media/ root stay read-only inputs for bound legs.
  const mediaSourceRoot = join(workspaceRoot, 'media', 'web', 'photos');
  if (media && existsSync(mediaSourceRoot)) {
    const publicRoot = scoped ? `public/offers/${slug}` : 'public';
    const urlPrefix = scoped ? `/offers/${slug}` : '';
    // publisher destination layout: mirror the managed pool rel paths into
    // the owned media/photos/ root, preserving subdirectory names.
    const copied: string[] = [];
    const mirror = (dir: string, rel: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (entry.isDirectory()) {
          mirror(join(dir, entry.name), childRel);
        } else if (entry.isFile()) {
          plant(projectRoot, `${publicRoot}/media/photos/${childRel}`, readFileSync(join(dir, entry.name), 'utf8'));
          copied.push(childRel);
        }
      }
    };
    mirror(mediaSourceRoot, '');
    // phases/site-media-map: the committed map lands beside the owned media
    // root; each managed file is one entry keyed on its pool output_path.
    const mapEntries: Record<string, { url: string }> = {};
    const mapFiles: { url_path: string }[] = [];
    for (const rel of copied) {
      const urlPath = scoped ? `offers/${slug}/media/photos/${rel}` : `media/photos/${rel}`;
      mapEntries[`.spec/shared/business/media/web/photos/${rel}`] = { url: `/${urlPath}` };
      mapFiles.push({ url_path: urlPath });
    }
    plant(projectRoot, `${publicRoot}/site-media-map.json`, JSON.stringify({
      $schema: 'site-media-map-v1', entries: mapEntries, files: mapFiles,
    }));
    // media/resolve-assets Phases B+C: directory-to-template matching (team/,
    // shared/, logos/ excluded; unlisted dirs fall back to the pages family),
    // then the manifest lands beside the batch assignments in the leg context.
    const pages: Record<string, { hero?: string; gallery?: string[] }> = {};
    for (const rel of copied.sort()) {
      const topDir = rel.split('/')[0];
      if (topDir === 'team' || topDir === 'shared' || topDir === 'logos') continue;
      const stem = rel.slice(rel.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '');
      const isHero = stem === 'hero' || stem.endsWith('-hero');
      const entrySlug = stem.replace(/-(hero|gallery)$/, '');
      const url = `${urlPrefix}/media/photos/${rel}`;
      const key = `pages/${entrySlug}`;
      const entry = pages[key] ?? {};
      pages[key] = entry;
      if (isHero) entry.hero = url;
      else entry.gallery = [...(entry.gallery ?? []), url];
    }
    const mediaManifest = { $schema: 'media-manifest-v1', services: {}, locations: {}, shared: {}, pages };
    plant(ctxDir, 'media-manifest.json', JSON.stringify(mediaManifest));
    // Steps 4B + 6: record manifest values under the offer data root (values
    // already carry the /offers/<slug> prefix when bound) and verify bytes
    // exist under public/.
    for (const [key, entry] of Object.entries(mediaManifest.pages)) {
      const [family, entrySlug] = key.split('/');
      const rel = `${scoped ? `src/offers/${slug}/data` : 'src/data'}/${family}/${entrySlug}.json`;
      if (!existsSync(join(projectRoot, rel))) continue;
      const data = JSON.parse(readFileSync(join(projectRoot, rel), 'utf8')) as Record<string, unknown>;
      const heroField = family === 'pages' ? 'backgroundImage' : 'heroImage';
      if (entry.hero) data[heroField] = entry.hero;
      data.galleryImages = entry.gallery ?? [];
      plant(projectRoot, rel, JSON.stringify(data));
      for (const p of [entry.hero, ...(entry.gallery ?? [])].filter((v): v is string => Boolean(v))) {
        assert(existsSync(join(projectRoot, 'public', p.replace(/^\//, ''))), `media: ${p} missing under public/`);
      }
    }
    // Brand lane: bound runs write only under the offer media root; shared
    // brand bytes under public/media/brand/ are read-only.
    plant(projectRoot, `${publicRoot}/media/brand/logo.svg`, 'brand-bytes');
  }
  // prep/compute-content-batch-assignments outputs
  const batch: Record<string, unknown> = {
    batch_id: 1,
    unit_ids: [pageFile],
    page_ids: [pageFile],
    page_count: 1,
  };
  if (scoped) batch.output_dir = `src/offers/${slug}/data`;
  const assignments = {
    config: { parallel_max: 5, units_per_agent_per_round: 8, total_pages: 1, total_agent_units: 1, total_batches: 1, phase: 'content-extraction' },
    script_families: {},
    batches: [batch],
    rounds: [{ round_number: 1, batch_ids: [1], units_in_round: 1 }],
  };
  plant(ctxDir, '_content-batch-assignments.yaml', yaml.dump(assignments));
  const manifest = {
    blueprint: 'advertising-landing-page',
    skill: 'dev-build-astro',
    status: 'in_progress',
    output_dir: '/project',
    units: [{ unit_id: pageFile, unit_type: 'page', path: `${pagesDir}/pages/${pageFile}.json`, spec_path: 'spec.md', status: 'pending' }],
  };
  // manifest.yaml lands beside the assignments file under .spec in both
  // modes, with output_dir pointing batch-lane resolveOutdir at the project;
  // <output_path>/manifest.yaml is the page-assembly manifest.
  plant(ctxDir, 'manifest.yaml', yaml.dump(manifest));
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

  const sharedDir = join(projectRoot, 'src', 'data', 'shared');
  const sharedBaseline = snapshot(sharedDir);

  for (const leg of fixture.offers ?? []) {
    const projectBefore = snapshot(projectRoot);
    const workspaceBefore = snapshot(workspaceRoot);
    const srcOffers = join(projectRoot, 'src', 'offers');
    const pubOffers = join(projectRoot, 'public', 'offers');
    const otherOfferRoots: Array<{ slug: string; base: string; snap: Map<string, string> }> = [];
    for (const parent of [srcOffers, pubOffers]) {
      if (!existsSync(parent)) continue;
      for (const e of readdirSync(parent, { withFileTypes: true })) {
        if (e.isDirectory() && e.name !== leg.slug) {
          const base = join(parent, e.name);
          otherOfferRoots.push({ slug: e.name, base, snap: snapshot(base) });
        }
      }
    }

    const result = reserveOffer({
      workspaceRoot,
      projectRoot,
      slug: leg.slug,
      variants: leg.variants,
      formsSourceRef: leg.formsSourceRef,
      reservedAt: leg.reservedAt,
    });
    assert(result.ok === true, `${name}: reserveOffer(${leg.slug}) failed: ${JSON.stringify(result)}`);

    runChain(projectRoot, workspaceRoot, leg.slug, fixture.media === true);

    const projectChanged = changedPaths(projectBefore, snapshot(projectRoot));
    const outside = projectChanged.filter(
      (rel) => !rel.startsWith(`src/offers/${leg.slug}/`) && !rel.startsWith(`public/offers/${leg.slug}/`)
    );
    assert(
      outside.length === 0,
      `${name}: ${leg.slug} chain wrote outside its folders: ${outside.join(', ')}`
    );
    const workspaceChanged = changedPaths(workspaceBefore, snapshot(workspaceRoot));
    const wsOutside = workspaceChanged.filter(
      (rel) => rel !== OFFERS_REL && !rel.startsWith(`context/development/${leg.slug}/`)
    );
    assert(
      wsOutside.length === 0,
      `${name}: ${leg.slug} chain wrote outside allowed workspace paths: ${wsOutside.join(', ')}`
    );
    for (const other of otherOfferRoots) {
      assert(
        sameSnapshot(other.snap, snapshot(other.base)),
        `${name}: ${leg.slug} chain modified ${other.slug}'s folder ${other.base}`
      );
    }
    assert(
      sameSnapshot(sharedBaseline, snapshot(sharedDir)),
      `${name}: ${leg.slug} chain modified src/data/shared/`
    );

    for (const rel of [
      `src/offers/${leg.slug}/data/navigation.json`,
      `src/offers/${leg.slug}/data/site-chrome.json`,
      `src/offers/${leg.slug}/data/meta-lookup.json`,
      `src/offers/${leg.slug}/data/pages/landing.json`,
      `src/offers/${leg.slug}/components/sections/SectionHero.astro`,
      `src/offers/${leg.slug}/styles/offer.css`,
      `src/offers/${leg.slug}/font-delivery.json`,
      `public/offers/${leg.slug}/fonts/heading.woff2`,
    ]) {
      assert(existsSync(join(projectRoot, rel)), `${name}: ${leg.slug} missing ${rel}`);
    }
    const css = readFileSync(join(projectRoot, 'src', 'offers', leg.slug, 'styles', 'offer.css'), 'utf8');
    assert(css.includes(`[data-offer="${leg.slug}"]`), `${name}: ${leg.slug} offer.css missing scoped token block`);
    assert(css.includes(`/offers/${leg.slug}/fonts/`), `${name}: ${leg.slug} offer.css font src not under offer public root`);

    const assignmentsPath = join(workspaceRoot, 'context', 'development', leg.slug, '_content-batch-assignments.yaml');
    assert(existsSync(assignmentsPath), `${name}: ${leg.slug} missing _content-batch-assignments.yaml`);
    const assignments = yaml.load(readFileSync(assignmentsPath, 'utf8')) as { batches: Array<{ output_dir?: string }> };
    for (const batch of assignments.batches) {
      assert(
        batch.output_dir === `src/offers/${leg.slug}/data`,
        `${name}: ${leg.slug} batch output_dir ${batch.output_dir} !== src/offers/${leg.slug}/data`
      );
    }

    const manifestPath = join(workspaceRoot, 'context', 'development', leg.slug, 'manifest.yaml');
    assert(existsSync(manifestPath), `${name}: ${leg.slug} manifest.yaml must land beside the context assignments`);
    const manifest = yaml.load(readFileSync(manifestPath, 'utf8')) as { output_dir?: string; units: Array<{ path: string }> };
    assert(
      manifest.output_dir === '/project',
      `${name}: ${leg.slug} manifest output_dir ${manifest.output_dir} !== /project`
    );
    for (const unit of manifest.units) {
      assert(
        unit.path.startsWith(`src/offers/${leg.slug}/data/`),
        `${name}: ${leg.slug} manifest unit path ${unit.path} outside offer data root`
      );
    }
    assert(!existsSync(join(projectRoot, 'manifest.yaml')), `${name}: ${leg.slug} manifest.yaml must not land at project root`);

    if (fixture.media) {
      // Colliding key: manifest "pages/home" must update the offer file only.
      const offerPage = JSON.parse(
        readFileSync(join(projectRoot, 'src', 'offers', leg.slug, 'data', 'pages', 'home.json'), 'utf8')
      ) as Record<string, unknown>;
      assert(
        offerPage.backgroundImage === `/offers/${leg.slug}/media/photos/hub/home-hero.webp`,
        `${name}: ${leg.slug} offer home.json missing offer-scoped backgroundImage`
      );
      assert(
        JSON.stringify(offerPage.galleryImages) === JSON.stringify([`/offers/${leg.slug}/media/photos/hub/home-gallery.webp`]),
        `${name}: ${leg.slug} offer home.json missing offer-scoped galleryImages`
      );
      for (const rel of [
        `public/offers/${leg.slug}/media/photos/hub/home-hero.webp`,
        `public/offers/${leg.slug}/media/photos/hub/home-gallery.webp`,
        `public/offers/${leg.slug}/media/brand/logo.svg`,
        `public/offers/${leg.slug}/site-media-map.json`,
      ]) {
        assert(existsSync(join(projectRoot, rel)), `${name}: ${leg.slug} missing ${rel}`);
      }
      // Named byte-identical asserts for criterion 3 (the outside-filter above
      // covers every other path): hub data file and shared brand asset.
      const seed = fixture.seeds ?? {};
      for (const rel of ['src/data/pages/home.json', 'public/media/brand/logo.svg']) {
        const seeded = seed[`project/${rel}`];
        if (seeded !== undefined) {
          assert(
            readFileSync(join(projectRoot, rel), 'utf8') === seeded,
            `${name}: ${leg.slug} modified shared file ${rel}`
          );
        }
      }
      // Published bytes equal the seeded managed pool: the publish is real.
      for (const [seedRel, content] of Object.entries(seed)) {
        if (!seedRel.startsWith('workspace/media/web/photos/')) continue;
        const rel = seedRel.slice('workspace/media/web/photos/'.length);
        assert(
          readFileSync(join(projectRoot, 'public', 'offers', leg.slug, 'media', 'photos', rel), 'utf8') === content,
          `${name}: ${leg.slug} published bytes at ${rel} differ from pool`
        );
      }
    }
  }

  if ((fixture.offers ?? []).length > 1) {
    const doc = yaml.load(readFileSync(join(workspaceRoot, OFFERS_REL), 'utf8')) as { offers: OfferEntry[] };
    const slugs = doc.offers.map((o) => o.slug).sort();
    const expected = (fixture.offers ?? []).map((o) => o.slug).sort();
    assert(
      JSON.stringify(slugs) === JSON.stringify(expected),
      `${name}: offers.yaml slugs ${slugs.join(',')} !== ${expected.join(',')}`
    );
  }

  if (fixture.unbound) {
    runChain(projectRoot, workspaceRoot, null, fixture.media === true);
    for (const rel of [
      'src/data/shared/navigation.json',
      'src/data/shared/site-chrome.json',
      'src/data/pages/home.json',
      'src/components/sections/SectionHero.astro',
      'public/fonts/heading.woff2',
      'font-delivery.json',
      'src/styles/app.css',
    ]) {
      assert(existsSync(join(projectRoot, rel)), `${name}: unbound run missing ${rel}`);
    }
    assert(
      !existsSync(join(projectRoot, 'src', 'offers')) && !existsSync(join(projectRoot, 'public', 'offers')),
      `${name}: unbound run created offer folders`
    );
    const css = readFileSync(join(projectRoot, 'src', 'styles', 'app.css'), 'utf8');
    assert(!css.includes('data-offer'), `${name}: unbound app.css carries offer scoping`);
    const unboundManifestPath = join(workspaceRoot, 'context', 'development', 'site', 'manifest.yaml');
    assert(existsSync(unboundManifestPath), `${name}: unbound manifest.yaml must land beside the context assignments`);
    const unboundManifest = yaml.load(readFileSync(unboundManifestPath, 'utf8')) as { output_dir?: string };
    assert(
      unboundManifest.output_dir === '/project',
      `${name}: unbound manifest output_dir ${unboundManifest.output_dir} !== /project`
    );
    assert(!existsSync(join(projectRoot, 'manifest.yaml')), `${name}: unbound manifest.yaml must not land at project root`);
    const assignments = yaml.load(
      readFileSync(join(workspaceRoot, 'context', 'development', 'site', '_content-batch-assignments.yaml'), 'utf8')
    ) as { batches: Array<Record<string, unknown>> };
    for (const batch of assignments.batches) {
      assert(!('output_dir' in batch), `${name}: unbound batch carries output_dir (unbound diff)`);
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
  const root = mkdtempSync(join(tmpdir(), `offer-scoping-${name}-`));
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

console.log('offer-scoping fixtures: all cases passed');
