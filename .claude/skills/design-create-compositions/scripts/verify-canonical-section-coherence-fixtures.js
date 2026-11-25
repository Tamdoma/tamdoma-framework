#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const skillRoot = path.resolve(__dirname, '..');
const fixtureRoot = path.join(skillRoot, 'kit', 'fixtures', 'canonical-section-coherence');
const validatorPath = path.join(skillRoot, 'subroutines', 'finalize', 'composition-validator.md');
const canonicalDataSourcesPath = path.join(repoRoot, '.claude', 'docs', 'canonical-data-sources.md');
const canonicalDataSourcesMarkdown = fs.readFileSync(canonicalDataSourcesPath, 'utf8');

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function collectCase(name, action) {
  try {
    action();
    console.log(`PASS ${name}`);
    return false;
  } catch (error) {
    console.log(`FAIL ${name} ${error instanceof Error ? error.message : String(error)}`);
    return true;
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function datasetKey(dataSource) {
  const variant = dataSource.variant || 'default';
  return variant === 'default' ? dataSource.projection : `${dataSource.projection}--${variant}`;
}

function productionVariants(projection) {
  const rowPattern = new RegExp('\\| `' + projection + '` \\| ([^|]+) \\|');
  const match = canonicalDataSourcesMarkdown.match(rowPattern);
  assert(match, `canonical-data-sources must document ${projection} variants`);
  return new Set(match[1].match(/`([^`]+)`/g).map((token) => token.replace(/`/g, '')));
}

function validateVariant(fixture, section) {
  const variant = section.dataSource.variant || 'default';
  const knownVariants = productionVariants(section.dataSource.projection);
  const fixtureVariants = new Set(fixture.productionVariants);
  const hasSlugPlaceholder = [...knownVariants].some((token) => token.startsWith('<') && token.endsWith('>'));
  return knownVariants.has(variant) || (hasSlugPlaceholder && fixtureVariants.has(variant))
    ? null
    : `CANONICAL_VARIANT_UNKNOWN: ${section.component}, ${variant}`;
}

function unsafeMediaPath(mediaPath) {
  const normalized = mediaPath.toLowerCase();
  if (
    normalized.includes('../') ||
    normalized.includes('%2e%2e%2f') ||
    /^(https?:|data:|javascript:)/i.test(mediaPath) ||
    !(mediaPath.startsWith('/.spec/') || mediaPath.startsWith('/public/'))
  ) {
    return mediaPath;
  }
  return null;
}

function validateImagesStructure(fixture) {
  for (const section of fixture.composition.sections) {
    if (section.images === undefined) continue;
    if (!Array.isArray(section.images)) {
      return `IMAGES_STRUCTURE: ${section.component}, images must be an array`;
    }
    const malformed = section.images.find(
      (entry) => typeof entry.slot !== 'string' || typeof entry.media_path !== 'string',
    );
    if (malformed) {
      return `IMAGES_STRUCTURE: ${section.component}, images entries must be {slot, media_path} strings`;
    }
    const slots = section.images.map((entry) => entry.slot);
    const duplicate = slots.find((slot, index) => slots.indexOf(slot) !== index);
    if (duplicate) {
      return `IMAGES_DUPLICATE_SLOT: ${section.component}, ${duplicate}`;
    }
    const unsafe = section.images
      .map((entry) => unsafeMediaPath(entry.media_path))
      .find((bad) => bad !== null);
    if (unsafe) {
      return `PATH_SAFETY: ${section.component}, ${unsafe}`;
    }
  }
  return null;
}

function validateVideosStructure(fixture) {
  for (const section of fixture.composition.sections) {
    if (section.videos === undefined) continue;
    if (!Array.isArray(section.videos)) {
      return `VIDEOS_STRUCTURE: ${section.component}, videos must be an array`;
    }
    const malformed = section.videos.find(
      (entry) => typeof entry.slot !== 'string' || typeof entry.use_id !== 'string',
    );
    if (malformed) {
      return `VIDEOS_STRUCTURE: ${section.component}, videos entries must be {slot, use_id} strings`;
    }
    const slots = section.videos.map((entry) => entry.slot);
    const duplicate = slots.find((slot, index) => slots.indexOf(slot) !== index);
    if (duplicate) {
      return `VIDEOS_DUPLICATE_SLOT: ${section.component}, ${duplicate}`;
    }
  }
  return null;
}

function validateCanonicalCoherence(fixture) {
  const videosHalt = validateVideosStructure(fixture);
  if (videosHalt) return videosHalt;

  const imagesHalt = validateImagesStructure(fixture);
  if (imagesHalt) return imagesHalt;




  for (const section of fixture.composition.sections) {
    if (section.dataSource && section.dataSource.kind === 'canonical') {
      const variantHalt = validateVariant(fixture, section);
      if (variantHalt) return variantHalt;
    }

    if (section.component === 'comp-section-service-area-grid') {
      if (section.dataSource) {
        const links = fixture.canonicalLinks[datasetKey(section.dataSource)];
        if (links.length === 0) {
          return `CANONICAL_LINKS_EMPTY: ${section.component}`;
        }
      }
    }
  }

  return null;
}

function assertFixture(name) {
  const fixture = readJson(path.join(fixtureRoot, `${name}.json`));
  const halt = validateCanonicalCoherence(fixture);

  if (fixture.expectedHalt === null) {
    assert(halt === null, `${name} should pass without halt, got ${halt}`);
    return;
  }

  assert(halt !== null, `${name} should halt with ${fixture.expectedHalt}`);
  assert(halt.startsWith(fixture.expectedHalt), `${name} should assert ${fixture.expectedHalt}, got ${halt}`);
}

let failures = 0;

const validatorMarkdown = fs.readFileSync(validatorPath, 'utf8');
if (collectCase('docs: CANONICAL_VARIANT_UNKNOWN documented', () =>
  assert(
    validatorMarkdown.includes('HALT: CANONICAL_VARIANT_UNKNOWN'),
    'composition-validator must document CANONICAL_VARIANT_UNKNOWN',
  ))) failures += 1;

if (collectCase('docs: canonical-data-sources variant list', () =>
  assert(
    /`county-grouped-cities`\s+\|[^\n]*`default`, `<service-slug>`/.test(canonicalDataSourcesMarkdown),
    'canonical-data-sources must document default and service-slug variants',
  ))) failures += 1;

if (collectCase('docs: related-page-routes documented', () =>
  assert(
    validatorMarkdown.includes('related-page-routes'),
    'composition-validator must document the related-page-routes production projection',
  ))) failures += 1;

for (const code of [
  'GEO_SURFACE_MULTIPLE',
  'ORPHAN_SECTION',
]) {
  if (collectCase(`docs: ${code} documented`, () =>
    assert(
      validatorMarkdown.includes(`HALT: ${code}`),
      `composition-validator must document ${code}`,
    ))) failures += 1;
}

for (const name of [
  'positive-local-business',
  'positive-related-page-routes',
  'positive-videos',
  'related-page-routes-default-variant-negative',
  'links-empty-negative',
  'images-malformed-negative',
  'images-unsafe-path-negative',
  'images-duplicate-slot-negative',
  'variant-unknown-negative',
  'videos-duplicate-slot-negative',
]) {
  if (collectCase(name, () => assertFixture(name))) failures += 1;
}

if (failures > 0) {
  process.exit(1);
}

console.log('[PASS] canonical section coherence fixtures verified');
