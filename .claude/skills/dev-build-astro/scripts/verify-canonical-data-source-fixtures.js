#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const fixtureRoot = path.join(__dirname, '..', 'test', 'canonical-data-source-fixtures');
const verifier = path.join(__dirname, 'verify-composition-coverage.js');

function copyFixture(name) {
  const source = path.join(fixtureRoot, name);
  const target = fs.mkdtempSync(path.join(os.tmpdir(), `canonical-data-source-${name}-`));
  fs.cpSync(source, target, { recursive: true });
  return target;
}

function runVerifier(fixtureName) {
  const root = copyFixture(fixtureName);
  const result = spawnSync(process.execPath, [
    verifier,
    '--project-path',
    path.join(root, 'project'),
    '--composition-maps-path',
    path.join(root, 'composition-maps')
  ], {
    cwd: repoRoot,
    encoding: 'utf8'
  });
  return {
    status: result.status,
    output: `${result.stdout || ''}${result.stderr || ''}`
  };
}

function assert(condition, message) {
  if (!condition) {
    console.error(`[FAIL] ${message}`);
    process.exit(1);
  }
}

function readFixtureJson(fixtureName, fileName) {
  return JSON.parse(fs.readFileSync(path.join(fixtureRoot, fixtureName, fileName), 'utf8'));
}

function readProjectJson(fixtureName, relPath) {
  return JSON.parse(fs.readFileSync(path.join(fixtureRoot, fixtureName, 'project', relPath), 'utf8'));
}

function projectCountyGroupedCities(navigationSpec) {
  const items = navigationSpec.desktop.items;
  const dropdownGroups = items
    .filter((item) => item.type === 'dropdown' && Array.isArray(item.groups))
    .flatMap((item) => item.groups)
    .filter((group) => /county/i.test(group.header) && Array.isArray(group.items) && group.items.length > 0);

  if (dropdownGroups.length > 0) {
    return dropdownGroups.map((group) => ({
      county: group.header,
      cities: group.items
    }));
  }

  return navigationSpec.footer.columns
    .filter((column) => /county/i.test(column.heading) && Array.isArray(column.links) && column.links.length > 0)
    .map((column) => ({
      county: column.heading,
      cities: column.links
    }));
}

function normalizeRouteHref(href) {
  const noFragment = href.split('#')[0].trim().toLowerCase();
  if (noFragment === '/') return '/';
  return noFragment.endsWith('/') ? noFragment.slice(0, -1) : noFragment;
}

function pageRouteSlug(href) {
  const normalized = normalizeRouteHref(href);
  if (normalized === '/') return 'home';
  return normalized.split('/').filter(Boolean).join('-');
}

// Reference implementation for the related-page-routes Step 2.6 projection:
// resolve the consuming page's navigation container in dropdown groups ->
// mega-menu categories -> footer columns order, then emit the container's
// sibling links with exact normalized-href self-exclusion. Returns null when
// the page is not navigation-resident (CANONICAL_VARIANT_UNKNOWN) and an
// empty array for a family of one (CANONICAL_DATASET_EMPTY).
function projectRelatedPageRoutes(navigationSpec, pageHref) {
  const target = normalizeRouteHref(pageHref);
  const items = navigationSpec.desktop.items;
  const containers = [
    ...items
      .filter((item) => item.type === 'dropdown' && Array.isArray(item.groups))
      .flatMap((item) => item.groups.map((group) => group.items)),
    ...items
      .filter((item) => item.type === 'mega-menu' && Array.isArray(item.categories))
      .flatMap((item) => item.categories.map((category) => category.items)),
    ...navigationSpec.footer.columns.map((column) => column.links)
  ].filter((links) => Array.isArray(links));
  const container = containers.find((links) => links.some((link) => normalizeRouteHref(link.href) === target));
  if (!container) return null;
  return container
    .filter((link) => normalizeRouteHref(link.href) !== target)
    .map((link) => {
      const segments = normalizeRouteHref(link.href).split('/').filter(Boolean);
      return {
        id: pageRouteSlug(link.href),
        slug: segments.length > 0 ? segments[segments.length - 1] : 'home',
        label: link.label,
        href: link.href,
        ...(link.isFeatured === undefined ? {} : { isFeatured: link.isFeatured })
      };
    });
}

function assertNoPropsMismatch(componentSource, projectionName) {
  const expectsFlatItems = /interface\s+Props[\s\S]*\bitems\s*:/.test(componentSource);
  const expectsCountyGroups = /interface\s+Props[\s\S]*\b(counties|countyGroups|groups)\s*:/.test(componentSource);
  if (projectionName === 'county-grouped-cities' && expectsFlatItems && !expectsCountyGroups) {
    throw new Error('Props compatibility failure: county-grouped-cities cannot bind to flat items Props');
  }
}

function assertCountyGroupedCityItemShape(fixtureName, dataset) {
  const mismatch = dataset.flatMap((group) =>
    group.cities
      .filter((city) => typeof city.label !== 'string' || typeof city.href !== 'string' || 'name' in city || 'url' in city)
      .map((city) => `${group.county}: ${JSON.stringify(city)}`)
  );
  assert(mismatch.length === 0, `${fixtureName} county-grouped-cities must use label/href city items\n${mismatch.join('\n')}`);
}

function detectCanonicalEnumeration(inputFields) {
  const allowedKeys = new Set([
    'seo',
    'voice',
    'internal_links',
    'target_word_count',
    'usps',
    'location_details',
    'primary_service',
    'primary_location'
  ]);
  return Object.keys(inputFields).filter((key) => {
    if (allowedKeys.has(key)) return false;
    const value = inputFields[key];
    const structured = Array.isArray(value) || (value && typeof value === 'object');
    return structured && /(cities|counties|servicesInCategory|services_in_category|serviceCategories|service_categories)/.test(key);
  });
}

const pass = runVerifier('pass-county-grouped');
assert(pass.status === 0, `pass-county-grouped should pass\n${pass.output}`);

const variantDefault = runVerifier('variant-default-positive');
assert(variantDefault.status === 0, `variant-default-positive should pass\n${variantDefault.output}`);

const variantServiceSlug = runVerifier('variant-service-slug-positive');
assert(variantServiceSlug.status === 0, `variant-service-slug-positive should pass\n${variantServiceSlug.output}`);

const missingDataset = runVerifier('fail-missing-dataset');
assert(missingDataset.status !== 0, 'fail-missing-dataset should fail');
assert(missingDataset.output.includes('missing generated dataset'), 'missing dataset fixture should report missing generated dataset');

const orphanDataset = runVerifier('fail-orphan-dataset');
assert(orphanDataset.status !== 0, 'fail-orphan-dataset should fail');
assert(orphanDataset.output.includes('Orphan projection dataset'), 'orphan dataset fixture should report orphan projection dataset');

const variantUnknown = runVerifier('variant-unknown-negative');
assert(variantUnknown.status !== 0, 'variant-unknown-negative should fail');
assert(variantUnknown.output.includes('variant "nonexistent" missing generated dataset'), 'variant-unknown-negative should report missing variant dataset');

const emptyDataset = runVerifier('fail-empty-dataset');
assert(emptyDataset.status !== 0, `fail-empty-dataset should fail\n${emptyDataset.output}`);
assert(emptyDataset.output.includes('must parse to a non-empty JSON array'), `fail-empty-dataset should report the non-empty dataset contract\n${emptyDataset.output}`);

const propsOwnedLinks = runVerifier('fail-props-owned-links');
assert(propsOwnedLinks.status !== 0, `fail-props-owned-links should fail\n${propsOwnedLinks.output}`);
assert(propsOwnedLinks.output.includes('dataSource-owned defining prop "links"'), `fail-props-owned-links should report the dataSource-owned defining prop violation\n${propsOwnedLinks.output}`);

const variantMandatory = runVerifier('variant-mandatory-negative');
assert(variantMandatory.status !== 0, `variant-mandatory-negative should fail\n${variantMandatory.output}`);
assert(variantMandatory.output.includes('requires an explicit per-page variant'), `variant-mandatory-negative should report the mandatory variant violation\n${variantMandatory.output}`);

const emptySource = readFixtureJson('fail-empty-source', 'fixture.json');
assert(projectCountyGroupedCities(emptySource.navigationSpec).length === 0, 'fail-empty-source should resolve an empty county-grouped-cities dataset');
assert(emptySource.expectedFailure === 'CANONICAL_DATASET_EMPTY', 'fail-empty-source should assert CANONICAL_DATASET_EMPTY');

const propsMismatch = readFixtureJson('fail-props-mismatch', 'fixture.json');
let propsMismatchFailed = false;
try {
  assertNoPropsMismatch(propsMismatch.componentSource, propsMismatch.dataSource.projection);
} catch (error) {
  propsMismatchFailed = error.message.includes('Props compatibility failure');
}
assert(propsMismatchFailed, 'fail-props-mismatch should raise Props compatibility failure');

const writerEnumeration = readFixtureJson('fail-writer-enumeration', 'fixture.json');
const canonicalFields = detectCanonicalEnumeration(writerEnumeration.unitSpec.inputs);
assert(canonicalFields.includes('citiesInCountyWithOfficeCleaning'), 'fail-writer-enumeration should detect canonical city enumeration');
assert(writerEnumeration.expectedFailure === 'CANONICAL_SOURCE_VIOLATION', 'fail-writer-enumeration should assert CANONICAL_SOURCE_VIOLATION');

const relatedRoutes = readFixtureJson('pass-related-page-routes', 'fixture.json');
const relatedDataset = projectRelatedPageRoutes(relatedRoutes.navigationSpec, relatedRoutes.pageHref);
assert(Array.isArray(relatedDataset), 'pass-related-page-routes should resolve a navigation container');
assert(
  JSON.stringify(relatedDataset) === JSON.stringify(relatedRoutes.expectedDataset),
  `pass-related-page-routes dataset mismatch\n${JSON.stringify(relatedDataset, null, 2)}`
);
assert(
  relatedDataset.every((entry) => normalizeRouteHref(entry.href) !== normalizeRouteHref(relatedRoutes.pageHref)),
  'pass-related-page-routes must exclude the consuming page from its own rail'
);

const familyOfOne = readFixtureJson('fail-related-page-routes-family-of-one', 'fixture.json');
const familyOfOneDataset = projectRelatedPageRoutes(familyOfOne.navigationSpec, familyOfOne.pageHref);
assert(Array.isArray(familyOfOneDataset) && familyOfOneDataset.length === 0, 'fail-related-page-routes-family-of-one should resolve an empty sibling slice');
assert(familyOfOne.expectedFailure === 'CANONICAL_DATASET_EMPTY', 'fail-related-page-routes-family-of-one should assert CANONICAL_DATASET_EMPTY');

const nonResident = readFixtureJson('fail-related-page-routes-non-resident', 'fixture.json');
assert(projectRelatedPageRoutes(nonResident.navigationSpec, nonResident.pageHref) === null, 'fail-related-page-routes-non-resident should resolve no navigation container');
assert(nonResident.expectedFailure === 'CANONICAL_VARIANT_UNKNOWN', 'fail-related-page-routes-non-resident should assert CANONICAL_VARIANT_UNKNOWN');

const flatList = readFixtureJson('pass-flat-link-list', 'fixture.json');
assert(flatList.fixtureOnlyProjection === 'flat-link-list', 'pass-flat-link-list should name the fixture-only projection');
assert(flatList.localProjectionRegistry.includes('flat-link-list'), 'pass-flat-link-list should exercise a local second-shape registry');
const canonicalDoc = fs.readFileSync(path.join(repoRoot, '.claude', 'docs', 'canonical-data-sources.md'), 'utf8');
assert(/`flat-link-list`\s+\|\s+`default`\s+\|\s+Not implemented in production/.test(canonicalDoc), 'flat-link-list must remain out of production vocabulary');
assert(/`county-grouped-cities`\s+\|[^\n]*`default`, `<service-slug>`/.test(canonicalDoc), 'county-grouped-cities must document default and service-slug variants');
assert(/cities: Array<\{ label: string; href: string; isFeatured\?: boolean \}>/.test(canonicalDoc), 'county-grouped-cities must document label/href city item shape');
assert(/`related-page-routes`\s+\|\s+`<page-route-slug>` \(mandatory\)/.test(canonicalDoc), 'related-page-routes must document the mandatory page-route-slug variant');
assert(/navigation-residency obligation/.test(canonicalDoc), 'related-page-routes must document the navigation-residency obligation');

const serviceAreaGridTemplate = fs.readFileSync(path.join(repoRoot, '.claude', 'skills', 'design-create-components', 'libraries', 'canonical-sections', 'service-area-grid.md'), 'utf8');
assert(/label:\s*string;[\s\S]*href:\s*string;/.test(serviceAreaGridTemplate), 'service-area-grid Props must use label/href city items');
assert(!/name:\s*string;[\s\S]*url:\s*string;/.test(serviceAreaGridTemplate), 'service-area-grid Props must not document stale name/url city items');

assertCountyGroupedCityItemShape(
  'pass-county-grouped',
  readProjectJson('pass-county-grouped', path.join('src', 'data', 'shared', 'county-grouped-cities.json'))
);
assertCountyGroupedCityItemShape(
  'variant-service-slug-positive',
  readProjectJson('variant-service-slug-positive', path.join('src', 'data', 'shared', 'county-grouped-cities--plumbing.json'))
);

console.log('[PASS] canonical dataSource fixtures verified');
