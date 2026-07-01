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
    console.error(`[FAIL] ${message}`);
    process.exit(1);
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

function validatePathSafety(fixture) {
  const unsafe = fixture.composition.sections
    .flatMap((section) => [section.mediaSource && section.mediaSource.manifest_path].filter(Boolean))
    .find((manifestPath) => {
      const normalized = manifestPath.toLowerCase();
      return (
        normalized.includes('../') ||
        normalized.includes('%2e%2e%2f') ||
        /^(https?:|data:|javascript:)/i.test(manifestPath) ||
        !manifestPath.startsWith('/.spec/')
      );
    });

  return unsafe ? `PATH_SAFETY: ${unsafe}` : null;
}

function validateCanonicalCoherence(fixture) {
  const pathSafetyHalt = validatePathSafety(fixture);
  if (pathSafetyHalt) return pathSafetyHalt;

  for (const section of fixture.composition.sections) {
    if (section.dataSource && section.dataSource.kind === 'canonical') {
      const variantHalt = validateVariant(fixture, section);
      if (variantHalt) return variantHalt;
    }

    if (section.component === 'comp-section-client-gallery' && section.mediaSource) {
      const manifest = fixture.mediaManifests[section.mediaSource.manifest_path];
      if (manifest.length === 0) {
        return `CANONICAL_MEDIA_MANIFEST_EMPTY: ${section.component}`;
      }
    }

    if (section.component === 'comp-section-service-area-grid' && section.dataSource) {
      const links = fixture.canonicalLinks[datasetKey(section.dataSource)];
      if (links.length === 0) {
        return `CANONICAL_LINKS_EMPTY: ${section.component}`;
      }

      const props = section.props || {};
      const missing = ['eyebrow', 'headline', 'subhead'].filter(
        (field) => typeof props[field] !== 'string' || props[field].trim() === '',
      );
      if (missing.length > 0) {
        return `CANONICAL_FRAMING_MISSING: ${section.component}, ${missing.join(',')}`;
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

const validatorMarkdown = fs.readFileSync(validatorPath, 'utf8');
assert(
  validatorMarkdown.includes('HALT: CANONICAL_VARIANT_UNKNOWN'),
  'composition-validator must document CANONICAL_VARIANT_UNKNOWN',
);

assert(
  /`county-grouped-cities`\s+\|[^\n]*`default`, `<service-slug>`/.test(canonicalDataSourcesMarkdown),
  'canonical-data-sources must document default and service-slug variants',
);

assert(
  validatorMarkdown.includes('related-page-routes'),
  'composition-validator must document the related-page-routes production projection',
);

assertFixture('positive-local-business');
assertFixture('positive-related-page-routes');
assertFixture('related-page-routes-default-variant-negative');
assertFixture('links-empty-negative');
assertFixture('media-empty-negative');
assertFixture('framing-missing-negative');
assertFixture('unsafe-manifest-path-negative');
assertFixture('unsafe-manifest-external-url-negative');
assertFixture('unsafe-manifest-public-path-negative');
assertFixture('variant-unknown-negative');

console.log('[PASS] canonical section coherence fixtures verified');
