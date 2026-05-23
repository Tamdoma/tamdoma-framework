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

const flatList = readFixtureJson('pass-flat-link-list', 'fixture.json');
assert(flatList.fixtureOnlyProjection === 'flat-link-list', 'pass-flat-link-list should name the fixture-only projection');
assert(flatList.localProjectionRegistry.includes('flat-link-list'), 'pass-flat-link-list should exercise a local second-shape registry');
const canonicalDoc = fs.readFileSync(path.join(repoRoot, '.claude', 'docs', 'canonical-data-sources.md'), 'utf8');
assert(/`flat-link-list`\s+\|\s+`default`\s+\|\s+Not implemented in production/.test(canonicalDoc), 'flat-link-list must remain out of production vocabulary');
assert(/`county-grouped-cities`\s+\|[^\n]*`default`, `<service-slug>`/.test(canonicalDoc), 'county-grouped-cities must document default and service-slug variants');
assert(/cities: Array<\{ label: string; href: string; isFeatured\?: boolean \}>/.test(canonicalDoc), 'county-grouped-cities must document label/href city item shape');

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
