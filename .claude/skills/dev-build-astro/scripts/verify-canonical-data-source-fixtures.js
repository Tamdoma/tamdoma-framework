#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  normalizeRouteHref,
  projectRelatedPageRoutes
} = require('./lib/navigation');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const fixtureRoot = process.env.CANONICAL_DATA_SOURCE_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'canonical-data-source-fixtures');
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
  if (!condition) throw new Error(message);
}

const failures = [];
function record(name, check) {
  try {
    check();
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`[FAIL] ${error.message}`);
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
      cities: column.links.filter((link) => typeof link.href === 'string')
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

record('pass-county-grouped', () => {
  const pass = runVerifier('pass-county-grouped');
  assert(pass.status === 0, `pass-county-grouped should pass\n${pass.output}`);
});

record('variant-default-positive', () => {
  const variantDefault = runVerifier('variant-default-positive');
  assert(variantDefault.status === 0, `variant-default-positive should pass\n${variantDefault.output}`);
});

record('variant-service-slug-positive', () => {
  const variantServiceSlug = runVerifier('variant-service-slug-positive');
  assert(variantServiceSlug.status === 0, `variant-service-slug-positive should pass\n${variantServiceSlug.output}`);
});

record('fail-missing-dataset', () => {
  const missingDataset = runVerifier('fail-missing-dataset');
  assert(missingDataset.status !== 0, 'fail-missing-dataset should fail');
  assert(missingDataset.output.includes('missing generated dataset'), 'missing dataset fixture should report missing generated dataset');
});

record('fail-orphan-dataset', () => {
  const orphanDataset = runVerifier('fail-orphan-dataset');
  assert(orphanDataset.status !== 0, 'fail-orphan-dataset should fail');
  assert(orphanDataset.output.includes('Orphan projection dataset'), 'orphan dataset fixture should report orphan projection dataset');
});

record('variant-unknown-negative', () => {
  const variantUnknown = runVerifier('variant-unknown-negative');
  assert(variantUnknown.status !== 0, 'variant-unknown-negative should fail');
  assert(variantUnknown.output.includes('variant "nonexistent" missing generated dataset'), 'variant-unknown-negative should report missing variant dataset');
});

record('fail-empty-dataset', () => {
  const emptyDataset = runVerifier('fail-empty-dataset');
  assert(emptyDataset.status !== 0, `fail-empty-dataset should fail\n${emptyDataset.output}`);
  assert(emptyDataset.output.includes('must parse to a non-empty JSON array'), `fail-empty-dataset should report the non-empty dataset contract\n${emptyDataset.output}`);
});

record('fail-props-owned-links', () => {
  const propsOwnedLinks = runVerifier('fail-props-owned-links');
  assert(propsOwnedLinks.status !== 0, `fail-props-owned-links should fail\n${propsOwnedLinks.output}`);
  assert(propsOwnedLinks.output.includes('dataSource-owned defining prop "links"'), `fail-props-owned-links should report the dataSource-owned defining prop violation\n${propsOwnedLinks.output}`);
});

record('variant-mandatory-negative', () => {
  const variantMandatory = runVerifier('variant-mandatory-negative');
  assert(variantMandatory.status !== 0, `variant-mandatory-negative should fail\n${variantMandatory.output}`);
  assert(variantMandatory.output.includes('requires an explicit per-page variant'), `variant-mandatory-negative should report the mandatory variant violation\n${variantMandatory.output}`);
});

record('fail-empty-source', () => {
  const emptySource = readFixtureJson('fail-empty-source', 'fixture.json');
  assert(projectCountyGroupedCities(emptySource.navigationSpec).length === 0, 'fail-empty-source should resolve an empty county-grouped-cities dataset');
  assert(emptySource.expectedFailure === 'CANONICAL_DATASET_EMPTY', 'fail-empty-source should assert CANONICAL_DATASET_EMPTY');
});

record('fail-props-mismatch', () => {
  const propsMismatch = readFixtureJson('fail-props-mismatch', 'fixture.json');
  let propsMismatchFailed = false;
  try {
    assertNoPropsMismatch(propsMismatch.componentSource, propsMismatch.dataSource.projection);
  } catch (error) {
    propsMismatchFailed = error.message.includes('Props compatibility failure');
  }
  assert(propsMismatchFailed, 'fail-props-mismatch should raise Props compatibility failure');
});

record('fail-writer-enumeration', () => {
  const writerEnumeration = readFixtureJson('fail-writer-enumeration', 'fixture.json');
  const canonicalFields = detectCanonicalEnumeration(writerEnumeration.unitSpec.inputs);
  assert(canonicalFields.includes('citiesInCountyWithOfficeCleaning'), 'fail-writer-enumeration should detect canonical city enumeration');
  assert(writerEnumeration.expectedFailure === 'CANONICAL_SOURCE_VIOLATION', 'fail-writer-enumeration should assert CANONICAL_SOURCE_VIOLATION');
});

record('pass-related-page-routes', () => {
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
});

record('pass-related-page-routes-footer', () => {
  const footerCase = readFixtureJson('pass-related-page-routes-footer', 'fixture.json');
  const footerDataset = projectRelatedPageRoutes(footerCase.navigationSpec, footerCase.pageHref);
  assert(Array.isArray(footerDataset), 'pass-related-page-routes-footer should resolve the footer container');
  assert(
    JSON.stringify(footerDataset) === JSON.stringify(footerCase.expectedDataset),
    `pass-related-page-routes-footer dataset mismatch\n${JSON.stringify(footerDataset, null, 2)}`
  );
  assert(
    footerDataset.every((entry) => typeof entry.href === 'string'),
    'pass-related-page-routes-footer must skip the footer action entry'
  );
  assert(
    footerDataset.every((entry) => normalizeRouteHref(entry.href) !== normalizeRouteHref(footerCase.pageHref)),
    'pass-related-page-routes-footer must exclude the consuming page from its own rail'
  );
});

record('fail-related-page-routes-family-of-one', () => {
  const familyOfOne = readFixtureJson('fail-related-page-routes-family-of-one', 'fixture.json');
  const familyOfOneDataset = projectRelatedPageRoutes(familyOfOne.navigationSpec, familyOfOne.pageHref);
  assert(Array.isArray(familyOfOneDataset) && familyOfOneDataset.length === 0, 'fail-related-page-routes-family-of-one should resolve an empty sibling slice');
  assert(familyOfOne.expectedFailure === 'CANONICAL_DATASET_EMPTY', 'fail-related-page-routes-family-of-one should assert CANONICAL_DATASET_EMPTY');
});

record('fail-related-page-routes-non-resident', () => {
  const nonResident = readFixtureJson('fail-related-page-routes-non-resident', 'fixture.json');
  assert(projectRelatedPageRoutes(nonResident.navigationSpec, nonResident.pageHref) === null, 'fail-related-page-routes-non-resident should resolve no navigation container');
  assert(nonResident.expectedFailure === 'CANONICAL_VARIANT_UNKNOWN', 'fail-related-page-routes-non-resident should assert CANONICAL_VARIANT_UNKNOWN');
});

record('pass-flat-link-list', () => {
  const flatList = readFixtureJson('pass-flat-link-list', 'fixture.json');
  assert(flatList.fixtureOnlyProjection === 'flat-link-list', 'pass-flat-link-list should name the fixture-only projection');
  assert(flatList.localProjectionRegistry.includes('flat-link-list'), 'pass-flat-link-list should exercise a local second-shape registry');
  const canonicalDoc = fs.readFileSync(path.join(repoRoot, '.claude', 'docs', 'canonical-data-sources.md'), 'utf8');
  assert(/`flat-link-list`\s+\|\s+`default`\s+\|/.test(canonicalDoc), 'flat-link-list must document the default variant');
  assert(/`county-grouped-cities`\s+\|[^\n]*`default`, `<service-slug>`/.test(canonicalDoc), 'county-grouped-cities must document default and service-slug variants');
  assert(/cities: Array<\{ label: string; href: string; isFeatured\?: boolean \}>/.test(canonicalDoc), 'county-grouped-cities must document label/href city item shape');
  assert(/`related-page-routes`\s+\|\s+`<page-route-slug>` \(mandatory\)/.test(canonicalDoc), 'related-page-routes must document the mandatory page-route-slug variant');

  const serviceAreaGridTemplate = fs.readFileSync(path.join(repoRoot, '.claude', 'skills', 'design-create-components', 'libraries', 'canonical-sections', 'service-area-grid.md'), 'utf8');
  assert(/label:\s*string;[\s\S]*href:\s*string;/.test(serviceAreaGridTemplate), 'service-area-grid Props must use label/href city items');
  assert(!/name:\s*string;[\s\S]*url:\s*string;/.test(serviceAreaGridTemplate), 'service-area-grid Props must not document stale name/url city items');
});

record('footer-action-contract-docs', () => {
  const contractsDoc = fs.readFileSync(path.join(repoRoot, '.claude', 'skills', 'design-create-compositions', 'kit', 'contracts.md'), 'utf8');
  const navSchemaRegion = contractsDoc.slice(
    contractsDoc.indexOf('## Navigation Spec Schema'),
    contractsDoc.indexOf('\n## Validation Rules')
  );
  assert(/\["consent-open"\]/.test(navSchemaRegion), 'contracts.md must document the closed action list ["consent-open"]');
  assert(/"action": "consent-open"/.test(navSchemaRegion), 'contracts.md example footer must show one action entry');

  const validatorDoc = fs.readFileSync(path.join(repoRoot, '.claude', 'skills', 'design-create-compositions', 'subroutines', 'finalize', 'composition-validator.md'), 'utf8');
  const gate5Region = validatorDoc.slice(validatorDoc.indexOf('### Gate 5'), validatorDoc.indexOf('### Gate 6'));
  assert(/consent-open/.test(gate5Region), 'composition-validator.md Gate 5 must verify the closed action list');

  const navRenderingDoc = fs.readFileSync(path.join(repoRoot, '.claude', 'skills', 'dev-build-astro', 'libraries', 'typed-nav-rendering.md'), 'utf8');
  assert(/[Ff]ooter[^\n]*data-consent-open|data-consent-open[^\n]*footer/s.test(navRenderingDoc), 'typed-nav-rendering.md must document the footer data-consent-open button render');

  const prepassDoc = fs.readFileSync(path.join(repoRoot, '.claude', 'skills', 'dev-build-astro', 'subroutines', 'prep', 'shared-data-prepass.md'), 'utf8');
  assert(/`action` entries \(`\{label, href: null, action\}`\) are carried unchanged/.test(prepassDoc), 'shared-data-prepass.md must state footer action entries are carried unchanged into site-chrome.json');
  assert(/[Ff]ooter `action` entries \(`href: null`\) are skipped by the slice/.test(prepassDoc), 'shared-data-prepass.md must state projections skip footer action entries');

  const canonicalDocForFooter = fs.readFileSync(path.join(repoRoot, '.claude', 'docs', 'canonical-data-sources.md'), 'utf8');
  assert(/`county-grouped-cities`\s*\|[^\n]*footer `action` entries are skipped/.test(canonicalDocForFooter), 'canonical-data-sources.md county-grouped-cities input slice must skip footer action entries');
  assert(/`related-page-routes`\s*\|[^\n]*footer `action` entries are skipped/.test(canonicalDocForFooter), 'canonical-data-sources.md related-page-routes input slice must skip footer action entries');
  assert(/pass-related-page-routes-footer/.test(canonicalDocForFooter), 'canonical-data-sources.md fixture list must name pass-related-page-routes-footer');

  const consentDoc = fs.readFileSync(path.join(repoRoot, '.claude', 'skills', 'dev-build-astro', 'subroutines', 'analytics', 'consent-lifecycle.md'), 'utf8');
  assert(/data-consent-open/.test(consentDoc), 'consent-lifecycle.md must document the data-consent-open reopen control');
});

record('county-grouped-city-item-shape', () => {
  assertCountyGroupedCityItemShape(
    'pass-county-grouped',
    readProjectJson('pass-county-grouped', path.join('src', 'data', 'shared', 'county-grouped-cities.json'))
  );
  assertCountyGroupedCityItemShape(
    'variant-service-slug-positive',
    readProjectJson('variant-service-slug-positive', path.join('src', 'data', 'shared', 'county-grouped-cities--plumbing.json'))
  );
});

if (failures.length > 0) process.exit(1);
console.log('[PASS] canonical dataSource fixtures verified');
