#!/usr/bin/env node
/**
 * COMPOSITION COVERAGE VERIFICATION — SOLE AUTHORITY FOR RENDER COVERAGE
 *
 * Reads composition JSONs from custom/ and templates/, verifies:
 * 1. Matching data files exist for each composition
 * 2. Section component references are valid comp-* format
 * 3. Section order fields are present and sequential
 * 4. CUSTOM pages: content_source resolves to data.sections keys (structured extraction)
 * 5. TEMPLATE pages: content_mapping present on non-conditional sections, flat key structure
 * 6. TypeScript composition binding: _compositions.ts section types resolve to TS data file keys
 * 7. Orphan-key detection: every render-eligible data key must be accounted for by a composition
 *    section (CUSTOM pages: top-level + sections.* sub-keys; TEMPLATE pages: top-level keys)
 * 8. Anti-shadow detection: alias-chain patterns (a || b) where both keys are render-eligible
 * 9. Canonical dataSource coverage: each declared projection has a generated shared dataset,
 *    and declared canonical datasets are consumed by at least one current composition section
 * 10. Image-prop wiring coverage: required image variants receive SectionImage[] data,
 *    singular image aliases are derived correctly, and public image assets exist
 * 11. Section content purity: registered narrative fields on JSON data entries carry no
 *    disclaimer/legal copy (SECTION_DISCLAIMER_IN_NARRATIVE), and hero H1 values are not
 *    label-prefixed duplications of same-entry eyebrow/category labels
 *    (HERO_H1_EYEBROW_DUPLICATION). JSON data paths (custom + template) only — the
 *    TS-heuristic extraction lane cannot present entry strings deterministically and is
 *    not covered by these checks.
 *
 * Emits a machine-readable render-coverage report (.render-coverage-report.json) for
 * downstream consumption by verify-astro-architecture.js.
 *
 * Exit 0 on pass, non-zero on fail.
 *
 * Usage:
 *   node verify-composition-coverage.js --project-path <path> --composition-maps-path <path> [--component-library-path <path>] [--no-strict]
 *
 *   Strict mode is ON by default (fail-closed for blocking gates).
 *   Pass --no-strict to downgrade mapping/orphan issues to warnings.
 *
 *   TS binding strict-mode policy:
 *   - When _vocabulary-manifest.json exists: deterministic key matching (preferred)
 *   - When absent: heuristic extraction from _compositions.ts
 *     - Strict: fail with UNVERIFIABLE_TS_BINDING if heuristic extraction is ambiguous
 *     - Non-strict: emit WARN only for ambiguous heuristic extraction
 */

const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('./lib/walk-files.js');
const {
  META_KEYS,
  DATASOURCE_OWNED_DEFINING_PROPS,
  VARIANT_MANDATORY_PROJECTIONS,
} = require('./lib/composition/constants.js');
const {
  recordMessage,
  declaredSectionRoles,
  validateRequiredSectionFields,
  validatePropsOnlySectionFields,
  validateSectionContentPurity,
} = require('./lib/composition/section-contract.js');
const {
  isMetadataSectionId,
  getCanonicalDataSource,
  hasCanonicalDataSource,
  validateCanonicalDataSource,
  canonicalVariant,
  canonicalDatasetStem,
} = require('./lib/composition/canonical-data-source.js');
const {
  customN1MatchHeadings,
  slugifyN1Heading,
  duplicateContentSignature,
} = require('./lib/composition/n1-source.js');
const {
  normalizeContentAuthority,
  consumerId,
} = require('./lib/composition/content-authority.js');
const { extractTsCompositionSections, extractTsDataKeys } = require('./lib/composition/ts-extraction.js');
const { loadComponentMap } = require('./lib/composition/component-map.js');
const { validateImagePropWiring, runImageSlotRecheck } = require('./lib/composition/image-prop-wiring.js');
const { validateTemplateSectionAtoms } = require('./lib/composition/template-atoms.js');
const { checkAliasShadowPatterns } = require('./lib/composition/alias-shadow.js');
const { loadSanctions, matchSanction } = require('../../_shared/libraries/sanctions-register/index.js');
const { componentFileFor } = require('../../_shared/libraries/component-loader/index.js');

// D4 normalization, mirrored from verify-page-map.js: resolves .page-map.json
// routes to custom composition pages. The shared resolver module
// (lib/architecture/composition-page-map-resolver.js) lands in a follow-up.
function normalizeRoute(route) {
  let normalized = route.trim().toLowerCase();
  if (!normalized.startsWith('/')) normalized = `/${normalized}`;
  if (normalized.endsWith('.html')) normalized = normalized.slice(0, -'.html'.length);
  normalized = normalized.replace(/(^|\/)index$/, '');
  if (normalized.length > 1 && normalized.endsWith('/')) normalized = normalized.slice(0, -1);
  return normalized === '' ? '/' : normalized;
}

function main() {
  const args = process.argv.slice(2);

  const projIdx = args.indexOf('--project-path');
  const projectPath = projIdx >= 0 ? path.resolve(args[projIdx + 1]) : null;

  const compIdx = args.indexOf('--composition-maps-path');
  const compositionMapsPath = compIdx >= 0 ? path.resolve(args[compIdx + 1]) : null;
  const libIdx = args.indexOf('--component-library-path');
  const componentLibraryPath = libIdx >= 0 ? path.resolve(args[libIdx + 1]) : null;

  // Component root a matched map entry's astroComponent resolves under;
  // defaults to the project's built components dir, overridable for
  // offer-scoped roots (src/offers/<slug>/components).
  const rootIdx = args.indexOf('--component-root');
  const componentRoot = rootIdx >= 0
    ? path.resolve(args[rootIdx + 1])
    : (projectPath ? path.join(projectPath, 'src', 'components') : null);

  const strict = !args.includes('--no-strict');

  if (!projectPath || !compositionMapsPath) {
    console.error('Usage: verify-composition-coverage.js --project-path <path> --composition-maps-path <path> [--component-library-path <path>] [--component-root <dir>] [--no-strict]');
    process.exit(2);
  }

  console.log('================================================================');
  console.log('       COMPOSITION COVERAGE VERIFICATION');
  console.log('================================================================');
  console.log(`Project: ${projectPath}`);
  console.log(`Compositions: ${compositionMapsPath}`);
  if (componentLibraryPath) console.log(`Component Library: ${componentLibraryPath}`);
  console.log(`Mode: ${strict ? 'STRICT' : 'STANDARD'}\n`);

  const violations = [];

  // .page-map.json is the membership/data-file authority for compositions:
  // custom composition.page resolves by route, template pages[] members by
  // unit_id. Absent or unreadable, the map-dependent lanes (custom data-file
  // resolution, template member file checks) skip while independent lanes run.
  const pageMapPath = path.join(projectPath, '.page-map.json');
  let pageMap = null;
  try {
    pageMap = JSON.parse(fs.readFileSync(pageMapPath, 'utf8'));
  } catch (_) {
    violations.push(`PAGE_MAP_MISSING: ${pageMapPath}`);
  }

  const entryForRoute = (route) => !Array.isArray(pageMap) || typeof route !== 'string'
    ? null
    : pageMap.find((entry) => entry && typeof entry.route === 'string' && normalizeRoute(entry.route) === normalizeRoute(route)) || null;
  const entryForUnitId = (unitId) => !Array.isArray(pageMap)
    ? null
    : pageMap.find((entry) => entry && entry.unit_id === unitId) || null;

  // Check custom compositions
  const customDir = path.join(compositionMapsPath, 'custom');
  if (fs.existsSync(customDir)) {
    for (const file of walkFiles(customDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        const slug = path.basename(file, '.json');

        // Verify sections array exists
        if (!composition.sections || !Array.isArray(composition.sections)) {
          violations.push(`custom/${slug}: Missing or invalid 'sections' array`);
          continue;
        }

        // Verify matching data file: the page-map entry for the composition's
        // page route declares the data file (data_file null or a missing file is
        // the same data-file violation).
        if (pageMap !== null) {
          const entry = entryForRoute(composition.page);
          if (!entry) {
            violations.push(`custom/${slug}: no page-map entry for page ${composition.page}`);
          } else {
            const dataFile = typeof entry.data_file === 'string'
              ? path.join(projectPath, entry.data_file)
              : null;
            if (dataFile === null || !fs.existsSync(dataFile)) {
              violations.push(`custom/${slug}: No matching data file at ${dataFile === null ? 'no data_file' : dataFile}`);
            }
          }
        }

        // Verify section components
        for (let i = 0; i < composition.sections.length; i++) {
          const section = composition.sections[i];
          if (!section.component) {
            violations.push(`custom/${slug}: Section ${i} missing 'component' field`);
          } else if (!/^comp-[a-z0-9]+(-[a-z0-9]+)*$/.test(section.component)) {
            violations.push(`custom/${slug}: Section ${i} invalid component ID "${section.component}"`);
          }

          // Verify order field
          if (typeof section.order !== 'number') {
            violations.push(`custom/${slug}: Section ${i} missing numeric 'order' field`);
          }
        }

        // Verify order is sequential
        const orders = composition.sections
          .filter(s => typeof s.order === 'number')
          .map(s => s.order)
          .sort((a, b) => a - b);
        for (let i = 1; i < orders.length; i++) {
          if (orders[i] <= orders[i - 1]) {
            violations.push(`custom/${slug}: Non-sequential order values: ${orders.join(', ')}`);
            break;
          }
        }
      } catch (e) {
        violations.push(`custom/${path.basename(file)}: Parse error — ${e.message}`);
      }
    }
  }

  // Check template compositions
  const templatesDir = path.join(compositionMapsPath, 'templates');
  if (fs.existsSync(templatesDir)) {
    for (const file of walkFiles(templatesDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        const templateType = composition.templateType || path.basename(file, '.json');
        const sections = composition.contentArea?.sections || composition.sections;

        if (!sections || !Array.isArray(sections)) {
          violations.push(`template/${templateType}: Missing sections array`);
          continue;
        }

        if (sections.length === 0) {
          violations.push(`template/${templateType}: Empty sections array`);
        }

        // Verify all component references
        for (let i = 0; i < sections.length; i++) {
          const section = sections[i];
          if (section.component && !/^comp-[a-z0-9]+(-[a-z0-9]+)*$/.test(section.component)) {
            violations.push(`template/${templateType}: Section ${i} invalid component ID "${section.component}"`);
          }
        }

        // Verify dynamic route file exists for this template
        const pagesDir = path.join(projectPath, 'src', 'pages');
        if (fs.existsSync(pagesDir)) {
          const pageFiles = walkFiles(pagesDir, '.astro');
          const hasDynamicRoute = pageFiles.some(p => {
            const name = path.basename(p, '.astro');
            return name.includes('[') || name === templateType || name === `${templateType}s`;
          });
          if (!hasDynamicRoute) {
            // This is a warning, not a hard failure — template may use a different naming convention
            console.log(`  [WARN] template/${templateType}: No dynamic route file found`);
          }
        }
      } catch (e) {
        violations.push(`template/${path.basename(file)}: Parse error — ${e.message}`);
      }
    }
  }

  // =============================================
  // Content Source → Data Key Resolution Checks
  // =============================================
  const warnings = [];
  let totalSections = 0;
  let mappedSections = 0;
  const consumedCanonicalProjections = new Set();

  // Per-page diagnostics for the render-coverage report (telemetry — not used for blocking decisions)
  const perPageDiagnostics = {};
  const conditionalTemplateKeysByFile = new Map();
  const atomValidation = {
    templatesWithAtoms: new Set(),
    invalidAtomRefs: [],
    missingRoles: [],
    componentMapWarnings: new Set()
  };
  const imagePropWiring = {
    perPage: {},
    totalRequiredSlots: 0,
    filledRequiredSlots: 0,
    missingSourceCount: 0,
    missingAssetCount: 0,
    unsafePathCount: 0,
    unverifiableTsCount: 0,
    normalizedImages: 0,
    baseVariantSkipped: 0
  };
  const componentMapResult = loadComponentMap([componentLibraryPath, projectPath]);
  if (componentMapResult.mapPath && componentMapResult.componentIds) {
    console.log(`--- Component Map ---`);
    console.log(`  Loaded _component-map.json from ${componentMapResult.mapPath}`);
    console.log(`  Known components: ${componentMapResult.componentIds.size}`);
  } else if (componentMapResult.error) {
    warnings.push(`_component-map.json at ${componentMapResult.mapPath} failed to parse: ${componentMapResult.error.message}`);
  }

  const imageManifestPath = path.join(projectPath, '06-images', 'image-manifest.json');
  if (fs.existsSync(imageManifestPath)) {
    try {
      const imageManifest = JSON.parse(fs.readFileSync(imageManifestPath, 'utf8'));
      const major = String(imageManifest._schema_version || '').split('.')[0];
      if (major !== '1') {
        const msg = `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH - ${imageManifestPath} has _schema_version "${imageManifest._schema_version}"`;
        if (strict) violations.push(msg);
        else warnings.push(msg);
      }
    } catch (error) {
      const msg = `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH - ${imageManifestPath} could not be parsed: ${error.message}`;
      if (strict) violations.push(msg);
      else warnings.push(msg);
    }
  }

  // Load vocabulary manifest early so it's available for CUSTOM/TEMPLATE JSON key checks
  const manifestPath = path.join(compositionMapsPath, '_vocabulary-manifest.json');
  let vocabularyManifest = null;
  if (fs.existsSync(manifestPath)) {
    try {
      vocabularyManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      console.log(`\n--- Vocabulary Manifest ---`);
      console.log(`  Loaded _vocabulary-manifest.json (version ${vocabularyManifest.version || 'unknown'})`);
      const sectionCount = Object.keys(vocabularyManifest.sections || {}).length;
      console.log(`  Canonical sections: ${sectionCount}`);
    } catch (e) {
      const msg = `_vocabulary-manifest.json exists but failed to parse: ${e.message}`;
      if (strict) violations.push(msg);
      else warnings.push(msg);
    }
  }

  /**
   * Resolve a metadata section ID to a canonical data key.
   * Section IDs are authoritative (kebab-case). Manifest is optional metadata.
   */
  function resolveCanonicalKey(sectionId) {
    if (!isMetadataSectionId(sectionId)) return null;
    if (vocabularyManifest && vocabularyManifest.sections) {
      const entry = vocabularyManifest.sections[sectionId];
      if (entry && typeof entry.canonicalDataKey === 'string') {
        return entry.canonicalDataKey;
      }
    }
    return sectionId;
  }

  function expectedCustomSectionKey(section, keyIndex) {
    const auth = keyIndex.authorityFor(section);
    if (!auth.normalized) return null;
    if (auth.normalized.kind === 'canonical') return null;
    if (auth.consumer === null) return null;
    if (auth.normalized.kind === 'props-only' || auth.normalized.sources.length > 1 || hasExplicitConsumer(section)) {
      return auth.consumer;
    }
    if (keyIndex.expectedKeys.has(section)) return keyIndex.expectedKeys.get(section);
    return resolveCanonicalKey(auth.consumer);
  }

  function manifestConsumerCountForPage(manifestEntry, slug) {
    const counts = manifestEntry && manifestEntry.consumerCountByPage;
    if (!counts || typeof counts !== 'object' || Array.isArray(counts)) return null;
    return Number.isInteger(counts[slug]) ? counts[slug] : null;
  }

  function hasExplicitConsumer(section) {
    return !!section && typeof section === 'object' && !Array.isArray(section)
      && Object.prototype.hasOwnProperty.call(section, 'consumer');
  }

  // Approved component source for hero carrier resolution: resolved through
  // the shared component loader under the bound component root
  // (check-candidate-bindings precedent). Null when the map, entry, or file
  // is missing or unreadable; the purity check skips then.
  function componentSourceFor(section) {
    if (!componentMapResult.mapPath || !componentMapResult.components) return null;
    const mapEntry = typeof section.component === 'string'
      ? componentMapResult.components[section.component]
      : null;
    const resolved = componentFileFor(section.component, mapEntry, componentRoot);
    if (!resolved || resolved.finding) return null;
    try {
      return fs.readFileSync(resolved.path, 'utf8');
    } catch (_) {
      return null;
    }
  }

  // One normalization per composition section per scope, memoized on the section object.
  // Errors carry the normalizer code and are recorded once; conditional sections
  // missing any authority stay a silent skip (existing conditional-absent contract).
  function makeAuthorityResolver(scope) {
    const cache = new Map();
    return function authorityFor(section) {
      if (cache.has(section)) return cache.get(section);
      const resolved = { normalized: null, consumer: null, error: null };
      try {
        resolved.normalized = normalizeContentAuthority(section);
        resolved.consumer = consumerId(section, resolved.normalized);
      } catch (error) {
        resolved.error = error;
        if (!(error.code === 'CONTENT_AUTHORITY_MISSING' && section.conditional)) {
          if (error.code !== 'CONTENT_AUTHORITY_INVALID_DATASOURCE') {
            recordMessage(scope + ': ' + error.code + ' - ' + error.message, strict, violations, warnings);
          }
        }
      }
      cache.set(section, resolved);
      return resolved;
    };
  }

  function selectExpectedCustomKey(source, section, sectionKeys) {
    const candidates = customN1MatchHeadings(section)
      .map((heading) => `${source}--${slugifyN1Heading(heading)}`)
      .filter((key) => key !== `${source}--`);
    return candidates.find((key) => sectionKeys.has(key)) || candidates[0] || null;
  }

  function buildSourceKeyIndex(sections, slug, sectionKeys, authorityFor, scope) {
    const groups = new Map();
    const expectedKeys = new Map();
    for (const section of sections) {
      const auth = authorityFor(section);
      if (auth.error || !auth.normalized || auth.normalized.kind !== 'writer') continue;
      for (const source of auth.normalized.sources) {
        if (!groups.has(source)) groups.set(source, []);
        groups.get(source).push(section);
      }
    }

    for (const [source, groupedSections] of groups) {
      if (groupedSections.length === 1) continue;
      const manifestEntry = vocabularyManifest && vocabularyManifest.sections
        ? vocabularyManifest.sections[source]
        : null;
      if (manifestEntry && typeof manifestEntry.canonicalDataKey === 'string') {
        recordMessage(
          `${scope}: N1_SOURCE_MANIFEST_KEY_OVERRIDE - content_source "${source}" has ${groupedSections.length} consumers but _vocabulary-manifest.json declares canonicalDataKey "${manifestEntry.canonicalDataKey}"`,
          strict,
          violations,
          warnings
        );
      }
      const manifestCount = manifestConsumerCountForPage(manifestEntry, slug);
      if (manifestCount !== null && manifestCount !== groupedSections.length) {
        recordMessage(
          `${scope}: N1_SOURCE_CARDINALITY_MISMATCH - content_source "${source}" manifest consumerCountByPage.${slug}=${manifestCount} but composition has ${groupedSections.length} consumers`,
          strict,
          violations,
          warnings
        );
      }
      if (!isMetadataSectionId(source)) continue;

      const keyOwners = new Map();
      for (const section of groupedSections) {
        const expectedKey = selectExpectedCustomKey(source, section, sectionKeys);
        if (!expectedKey) {
          expectedKeys.set(section, null);
          recordMessage(
            `${scope}: N1_SOURCE_UNRESOLVED - content_source "${source}" section order=${section.order} has no props.eyebrow or props.heading value for derived-key matching`,
            strict,
            violations,
            warnings
          );
          continue;
        }
        const auth = authorityFor(section);
        expectedKeys.set(section, hasExplicitConsumer(section) ? auth.consumer : expectedKey);
        if (!keyOwners.has(expectedKey)) keyOwners.set(expectedKey, []);
        keyOwners.get(expectedKey).push(section.order);
      }

      for (const [expectedKey, orders] of keyOwners) {
        if (orders.length > 1) {
          recordMessage(
            `${scope}: N1_SOURCE_UNRESOLVED - content_source "${source}" derives duplicate key "${expectedKey}" for section orders ${orders.join(', ')}`,
            strict,
            violations,
            warnings
          );
        }
      }
    }

    return { groups, expectedKeys };
  }

  function checkN1DuplicateBodies({ keyIndex, parsedData, slug }) {
    if (!parsedData || !parsedData.sections || typeof parsedData.sections !== 'object') return;
    for (const [source, groupedSections] of keyIndex.groups) {
      if (groupedSections.length === 1) continue;
      const signatures = new Map();
      for (const section of groupedSections) {
        const expectedKey = expectedCustomSectionKey(section, keyIndex);
        if (!expectedKey) continue;
        const entry = parsedData.sections[expectedKey];
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        const signature = duplicateContentSignature(entry);
        if (!signature) continue;
        if (!signatures.has(signature)) {
          signatures.set(signature, expectedKey);
          continue;
        }
        recordMessage(
          `custom/${slug}: N1_SOURCE_DUPLICATE_BODY - content_source "${source}" derived entries "${signatures.get(signature)}" and "${expectedKey}" have identical normalized body/blocks content`,
          strict,
          violations,
          warnings
        );
      }
    }
  }

  function checkCanonicalDataset(scope, section) {
    if (!hasCanonicalDataSource(section)) return false;
    const dataSource = getCanonicalDataSource(section);

    const errors = validateCanonicalDataSource(dataSource, `${scope}: Section order=${section.order}`);
    if (errors.length > 0) {
      for (const msg of errors) {
        if (strict) violations.push(msg);
        else warnings.push(msg);
      }
      return true;
    }

    const variant = canonicalVariant(dataSource);
    if (VARIANT_MANDATORY_PROJECTIONS.has(dataSource.projection) && variant === 'default') {
      const msg = `${scope}: dataSource projection "${dataSource.projection}" requires an explicit per-page variant — variant "default" is not a valid dataset slice`;
      if (strict) violations.push(msg);
      else warnings.push(msg);
    }
    const datasetStem = canonicalDatasetStem(dataSource.projection, variant);
    consumedCanonicalProjections.add(datasetStem);
    const datasetPath = path.join(projectPath, 'src', 'data', 'shared', `${datasetStem}.json`);
    if (!fs.existsSync(datasetPath)) {
      const msg = `${scope}: dataSource projection "${dataSource.projection}" variant "${variant}" missing generated dataset at ${datasetPath}`;
      if (strict) violations.push(msg);
      else warnings.push(msg);
    } else {
      let dataset;
      try {
        dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
      } catch (_) {
        dataset = undefined;
      }
      // Emptiness contract only: consumed datasets must parse to a non-empty
      // top-level array (parse failure counts as a violation). No deep-shape validation.
      if (!Array.isArray(dataset) || dataset.length === 0) {
        const msg = `${scope}: dataSource projection "${dataSource.projection}" variant "${variant}" generated dataset at ${datasetPath} must parse to a non-empty JSON array`;
        if (strict) violations.push(msg);
        else warnings.push(msg);
      }
    }
    return true;
  }

  function checkDataSourceOwnedProps(scope, section) {
    if (!section.props || typeof section.props !== 'object' || Array.isArray(section.props)) return;
    for (const role of declaredSectionRoles(section)) {
      const ownedProps = DATASOURCE_OWNED_DEFINING_PROPS[role] || [];
      for (const prop of ownedProps) {
        if (Object.prototype.hasOwnProperty.call(section.props, prop)) {
          const msg = `${scope}: Section order=${section.order} role "${role}" supplies dataSource-owned defining prop "${prop}" via composition props — "${prop}" values must come from the canonical projection dataset`;
          if (strict) violations.push(msg);
          else warnings.push(msg);
        }
      }
    }
  }

  function customSectionExpectsStructuredEntry(section, sectionKeys, keyIndex) {
    const auth = keyIndex.authorityFor(section);
    if (!auth.normalized) return false;
    if (auth.normalized.kind === 'canonical') return false;
    const expectedKey = expectedCustomSectionKey(section, keyIndex);
    if (!expectedKey) return !section.conditional;
    return !section.conditional || sectionKeys.has(expectedKey);
  }

  if (fs.existsSync(customDir)) {
    for (const file of walkFiles(customDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        const slug = path.basename(file, '.json');
        if (!composition.sections || !Array.isArray(composition.sections)) continue;

        // Find matching data file to check key resolution: the same page-map
        // entry the data-file gate above consumes.
        const dataFileEntry = pageMap === null ? null : entryForRoute(composition.page);
        const resolvedDataFile = dataFileEntry && typeof dataFileEntry.data_file === 'string'
          && fs.existsSync(path.join(projectPath, dataFileEntry.data_file))
          ? path.join(projectPath, dataFileEntry.data_file)
          : null;

        let dataKeys = new Set();
        let sectionKeys = new Set();
        let parsedData = null;
        if (resolvedDataFile) {
          try {
            parsedData = JSON.parse(fs.readFileSync(resolvedDataFile, 'utf8'));
            // CUSTOM pages store structured data under data.sections (composition-aware extraction)
            // sectionKeys: only keys inside data.sections — used for expected-key presence checks
            // topLevelKeys: top-level data file keys — combined with sectionKeys for orphan-key checks
            sectionKeys = new Set(Object.keys(parsedData.sections || {}));
            const topLevelKeys = new Set(Object.keys(parsedData));
            dataKeys = new Set([...sectionKeys, ...topLevelKeys]);
          } catch (e) { /* ignore parse errors in data files */ }
        }
        const customAuthorityFor = makeAuthorityResolver(`custom/${slug}`);
        const customKeyIndex = buildSourceKeyIndex(composition.sections, slug, sectionKeys, customAuthorityFor, `custom/${slug}`);
        customKeyIndex.authorityFor = customAuthorityFor;

        // ---- CUSTOM sections wrapper enforcement ----
        // When a CUSTOM composition exists, the data file MUST have a sections object
        if (resolvedDataFile && parsedData && composition.sections.length > 0) {
          if (!parsedData.sections || typeof parsedData.sections !== 'object' || Array.isArray(parsedData.sections)) {
            const msg = `custom/${slug}: COMPOSITION_CONTRACT — data file missing required "sections" wrapper object. CUSTOM composition-mode pages must store structured entries under data.sections (e.g., data.sections.hero).`;
            violations.push(msg);
          }
        }

        // ---- Per-page structured-entry telemetry ----
        // Marker presence is a finding, not a block: the functional contract
        // (a declared section's entry exists with content) is carried by the
        // expected-key presence check below. structuredCount feeds the
        // render-coverage report consumed by verify-astro-architecture.js.
        if (resolvedDataFile && parsedData && composition.sections.length > 0) {
          const sectionsObj = parsedData.sections;
          const expectedStructuredSections = composition.sections.filter((section) => customSectionExpectsStructuredEntry(section, sectionKeys, customKeyIndex));
          let structuredCount = 0;
          if (sectionsObj && typeof sectionsObj === 'object' && !Array.isArray(sectionsObj)) {
            for (const entry of Object.values(sectionsObj)) {
              if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
                if (entry.parseStatus === 'structured') structuredCount++;
              }
            }
          }
          perPageDiagnostics[`custom/${slug}`] = { structured: structuredCount, total: expectedStructuredSections.length };
        }

        for (const section of composition.sections) {
          totalSections++;
          checkDataSourceOwnedProps(`custom/${slug}`, section);
          const auth = customAuthorityFor(section);
          if (auth.normalized && auth.normalized.kind === 'canonical') {
            checkCanonicalDataset(`custom/${slug}`, section);
            mappedSections++;
            continue;
          }
          if (auth.error) {
            if (auth.error.code === 'CONTENT_AUTHORITY_INVALID_DATASOURCE' && hasCanonicalDataSource(section)) {
              checkCanonicalDataset(`custom/${slug}`, section);
              mappedSections++;
            } else if (auth.error.code === 'CONTENT_AUTHORITY_MISSING' && section.conditional) {
              mappedSections++;
            }
            continue;
          }
          mappedSections++;
          const expectedKey = expectedCustomSectionKey(section, customKeyIndex);
          if (expectedKey) {
            if (resolvedDataFile && dataKeys.size > 0) {
              // Exact key presence check — use sectionKeys (not merged dataKeys) so a top-level
              // key like "hero" cannot satisfy the check when sections.hero is missing
              const hasExact = sectionKeys.has(expectedKey);
              if (!hasExact) {
                const msg = `custom/${slug}: consumer "${auth.consumer}" → expected key "${expectedKey}" not found in data file (keys: ${[...dataKeys].join(', ')})`;
                if (section.conditional) {
                  continue;
                } else if (strict) {
                  violations.push(msg);
                } else {
                  warnings.push(msg);
                }
              } else if (parsedData && parsedData.sections) {
                // Key exists in sectionKeys — validate entry shape and component binding
                const entry = parsedData.sections[expectedKey];
                if (entry == null) {
                  // Fix SEV-1: top-level key satisfied old merged check but sections[key] is missing
                  const msg = `custom/${slug}: sections["${expectedKey}"] is missing or null — composition-data-v1 contract requires an object entry`;
                  violations.push(msg);
                } else if (typeof entry !== 'object' || Array.isArray(entry)) {
                  // Fix SEV-1: non-object entry at sections[key] bypasses contract validation
                  const msg = `custom/${slug}: sections["${expectedKey}"] is not an object — composition-data-v1 contract requires object entries with sectionId/parseStatus/component/blocks fields`;
                  violations.push(msg);
                } else {
                  // Fix SEV-1: verify component equality — entry.component must match composition section.component
                  if (section.component && entry.component && entry.component !== section.component) {
                    const msg = `custom/${slug}: sections["${expectedKey}"].component is "${entry.component}" but composition specifies "${section.component}" — component binding mismatch`;
                    if (strict) violations.push(msg);
                    else warnings.push(msg);
                  }
                  (auth.normalized.kind === 'props-only' ? validatePropsOnlySectionFields : validateRequiredSectionFields)({
                    scope: `custom/${slug}: sections["${expectedKey}"]`,
                    page: slug,
                    sectionId: expectedKey,
                    section,
                    entry,
                    strict,
                    violations,
                    warnings
                  });
                  validateSectionContentPurity({
                    scope: `custom/${slug}: sections["${expectedKey}"]`,
                    page: slug,
                    sectionId: expectedKey,
                    section,
                    entry,
                    strict,
                    violations,
                    warnings,
                    componentSource: componentSourceFor(section)
                  });
                }
              }
            }
          }
        }

        // Verify section entry contract on CUSTOM structured section entries
        if (parsedData && parsedData.sections && typeof parsedData.sections === 'object') {
          const beforeImageStats = { ...imagePropWiring };
          for (const [key, entry] of Object.entries(parsedData.sections)) {
            if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
              // Structured-entry markers (sectionId, parseStatus, sourceRawKey,
              // component, blocks[]) are review findings, not blocking violations.
              if (!entry.sectionId) {
                warnings.push(`custom/${slug}: Structured section "${key}" missing required sectionId field`);
              } else if (entry.sectionId !== key) {
                warnings.push(`custom/${slug}: Structured section "${key}" has sectionId "${entry.sectionId}" — expected "${key}"`);
              }
              if (!entry.parseStatus) {
                warnings.push(`custom/${slug}: Structured section "${key}" missing required parseStatus field`);
              } else if (entry.parseStatus !== 'structured') {
                warnings.push(`custom/${slug}: Structured section "${key}" has invalid parseStatus "${entry.parseStatus}" (expected "structured")`);
              }
              if (Object.prototype.hasOwnProperty.call(entry, 'sourceRawKey')) {
                warnings.push(`custom/${slug}: Structured section "${key}" contains legacy sourceRawKey field (forbidden in composition-mode outputs)`);
              }
              if (!entry.component) {
                warnings.push(`custom/${slug}: Structured section "${key}" missing required component field (comp-* ID from composition)`);
              }
              if (!Array.isArray(entry.blocks)) {
                warnings.push(`custom/${slug}: Structured section "${key}" missing required blocks[] array`);
              }
              validateImagePropWiring({
                scope: `custom/${slug}: sections["${key}"]`,
                entry,
                projectPath,
                strict,
                componentMapResult,
                violations,
                warnings,
                imagePropWiring
              });
            }
          }
          checkN1DuplicateBodies({ keyIndex: customKeyIndex, parsedData, slug });
          imagePropWiring.perPage[`custom/${slug}`] = {
            normalizedImages: imagePropWiring.normalizedImages - beforeImageStats.normalizedImages,
            requiredSlots: imagePropWiring.totalRequiredSlots - beforeImageStats.totalRequiredSlots,
            filledRequiredSlots: imagePropWiring.filledRequiredSlots - beforeImageStats.filledRequiredSlots,
            baseVariantSkipped: imagePropWiring.baseVariantSkipped - beforeImageStats.baseVariantSkipped
          };
        }

        // Orphan-key check: data keys not referenced by any composition section.
        // Uses exact canonical key derivation (no substring matching) to prevent
        // false positives from key-name collisions (e.g., 'service' vs 'services').
        if (resolvedDataFile && dataKeys.size > 0 && composition.sections.length > 0) {
          const referencedKeys = new Set();
          for (const section of composition.sections) {
            // Canonical dataSource sections consume shared datasets, so this is
            // the canonical-source equivalent of the META_KEYS orphan exclusion.
            const auth = customAuthorityFor(section);
            if (auth.normalized && auth.normalized.kind === 'canonical') continue;
            const expectedKey = expectedCustomSectionKey(section, customKeyIndex);
            if (expectedKey) referencedKeys.add(expectedKey);
          }

          // Check top-level keys (skip 'sections' container — recurse into sub-keys instead)
          for (const key of Object.keys(parsedData || {})) {
            if (key === 'sections') continue;
            if (!referencedKeys.has(key) && !META_KEYS.has(key)) {
              const msg = `custom/${slug}: Orphan data key "${key}" not referenced by any composition section`;
              if (strict) violations.push(msg);
              else warnings.push(msg);
            }
          }

          // Recurse into sections sub-keys
          if (parsedData && parsedData.sections && typeof parsedData.sections === 'object') {
            for (const subKey of Object.keys(parsedData.sections)) {
              if (!referencedKeys.has(subKey) && !META_KEYS.has(subKey)) {
                const msg = `custom/${slug}: Orphan sections sub-key "sections.${subKey}" not referenced by any composition section`;
                if (strict) violations.push(msg);
                else warnings.push(msg);
              }
            }
          }
        }
      } catch (e) { /* already caught above */ }
    }
  }

  // Template content mapping checks (template-composition-v1 schema)
  if (fs.existsSync(templatesDir)) {
    for (const file of walkFiles(templatesDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        const templateType = composition.templateType || path.basename(file, '.json');
        const sections = composition.contentArea?.sections || composition.sections;
        if (!sections || !Array.isArray(sections)) continue;

        // Collect expected template data keys from composition sections (Step 3A key derivation)
        // The resolved consumer ID is the data key: bare source ID for 1:1 writer
        // bindings (manifest remap still applies), the explicit `consumer` field for
        // multi-source and props-only sections, and any 1:1 `consumer` override.
        const expectedTemplateKeys = [];
        const templateAuthorityFor = makeAuthorityResolver(`template/${templateType}`);
        const combinedSources = new Set(sections.flatMap((section) => {
          const auth = templateAuthorityFor(section);
          return !auth.error && auth.normalized.kind === 'writer' && auth.normalized.sources.length > 1 ? auth.normalized.sources : [];
        }));
        const sharedSections = sections.filter((section) => {
          const auth = templateAuthorityFor(section);
          return !auth.error && auth.normalized.kind === 'writer' && auth.normalized.sources.some((source) => combinedSources.has(source));
        });
        const templateKeyIndex = buildSourceKeyIndex(sharedSections, templateType, new Set(), templateAuthorityFor, `template/${templateType}`);
        templateKeyIndex.authorityFor = templateAuthorityFor;
        for (const section of sections) {
          totalSections++;
          checkDataSourceOwnedProps(`template/${templateType}`, section);
          const auth = templateAuthorityFor(section);
          if (auth.normalized && auth.normalized.kind === 'canonical') {
            checkCanonicalDataset(`template/${templateType}`, section);
            mappedSections++;
            continue;
          }
          if (auth.error) {
            if (auth.error.code === 'CONTENT_AUTHORITY_INVALID_DATASOURCE' && hasCanonicalDataSource(section)) {
              checkCanonicalDataset(`template/${templateType}`, section);
              mappedSections++;
            } else if (auth.error.code === 'CONTENT_AUTHORITY_MISSING' && section.conditional) {
              // Conditional section without mapping is acceptable
              mappedSections++;
            }
            continue;
          }

          const resolvedKey = expectedCustomSectionKey(section, templateKeyIndex);
          if (resolvedKey) {
            expectedTemplateKeys.push({ key: resolvedKey, order: section.order, conditional: !!section.conditional, component: section.component, section });
            mappedSections++;
          }

          validateTemplateSectionAtoms({
            templateType,
            section,
            strict,
            componentIds: componentMapResult.componentIds,
            vocabularyManifest,
            violations,
            warnings,
            atomValidation
          });
        }

        // Validate data files for template pages use flat keys (no sections wrapper).
        // pages[] membership resolves through the page map: each declared member
        // is a unit_id whose entry's data_file is that member's data file. A
        // page-map entry outside pages[] is not a coverage finding.
        const memberEntries = pageMap === null || !Array.isArray(composition.pages)
          ? []
          : composition.pages.map((p) => {
              const member = String(p);
              return { member, entry: entryForUnitId(member) };
            });

        const jsonFiles = [];
        const tsFiles = [];
        for (const { member, entry } of memberEntries) {
          if (!entry) {
            const msg = `template/${templateType}: Member "${member}" in composition pages[] has no page-map entry`;
            if (strict) violations.push(msg);
            else warnings.push(msg);
            continue;
          }
          const memberFile = typeof entry.data_file === 'string'
            ? path.join(projectPath, entry.data_file)
            : null;
          if (memberFile === null || !fs.existsSync(memberFile)) {
            const msg = `template/${templateType}: Member "${member}" in composition pages[] has no data file at ${memberFile === null ? 'no data_file' : memberFile}`;
            if (strict) violations.push(msg);
            else warnings.push(msg);
            continue;
          }
          if (memberFile.endsWith('.json')) jsonFiles.push(memberFile);
          else if (memberFile.endsWith('.ts')) tsFiles.push(memberFile);
        }

        if (memberEntries.length > 0) {

          // Check JSON data files (full contract verification)
          for (const df of jsonFiles) {
            try {
              const fileData = JSON.parse(fs.readFileSync(df, 'utf8'));
              const fname = path.basename(df);
              const beforeImageStats = { ...imagePropWiring };
              if (fileData.sections && typeof fileData.sections === 'object') {
                const msg = `template/${templateType}: Data file ${fname} uses nested 'sections' wrapper — template pages should use flat keys`;
                if (strict) violations.push(msg);
                else warnings.push(msg);
              }

              // Template key-resolution: verify expected composition keys exist in data file
              const fileDataKeys = new Set(Object.keys(fileData));
              for (const expected of expectedTemplateKeys) {
                if (!fileDataKeys.has(expected.key) && !expected.conditional) {
                  const msg = `template/${templateType}: Data file ${fname} missing expected key "${expected.key}" (from composition section order=${expected.order})`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                }
              }

              // Verify section entry contract on expected section entries
              const expectedByKey = new Map(expectedTemplateKeys.map((x) => [x.key, x]));
              for (const expected of expectedTemplateKeys) {
                if (!fileDataKeys.has(expected.key)) continue;
                const entry = fileData[expected.key];
                if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
                  const msg = `template/${templateType}: Data file ${fname} key "${expected.key}" is not an object entry with section metadata`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                  continue;
                }
                if (!entry.sectionId) {
                  const msg = `template/${templateType}: Data file ${fname} structured entry "${expected.key}" missing required sectionId`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                } else if (entry.sectionId !== expected.key) {
                  const msg = `template/${templateType}: Data file ${fname} structured entry "${expected.key}" has sectionId "${entry.sectionId}"`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                }
                if (!entry.parseStatus) {
                  const msg = `template/${templateType}: Data file ${fname} structured entry "${expected.key}" missing required parseStatus`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                } else if (entry.parseStatus !== 'structured') {
                  const msg = `template/${templateType}: Data file ${fname} structured entry "${expected.key}" has invalid parseStatus "${entry.parseStatus}" (expected "structured")`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                }
                if (Object.prototype.hasOwnProperty.call(entry, 'sourceRawKey')) {
                  const msg = `template/${templateType}: Data file ${fname} structured entry "${expected.key}" contains legacy sourceRawKey field (forbidden in composition-mode outputs)`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                }
                // Verify component field (required by composition-data-v1 contract)
                if (!entry.component) {
                  const msg = `template/${templateType}: Data file ${fname} structured entry "${expected.key}" missing required component field (comp-* ID from composition)`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                }
                // Verify component binding equality — entry.component must match composition section.component
                if (expected.component && entry.component && entry.component !== expected.component) {
                  const msg = `template/${templateType}: Data file ${fname} entry "${expected.key}".component is "${entry.component}" but composition specifies "${expected.component}" — component binding mismatch`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                }
                (templateAuthorityFor(expected.section).normalized.kind === 'props-only' ? validatePropsOnlySectionFields : validateRequiredSectionFields)({
                  scope: `template/${templateType}: Data file ${fname} key "${expected.key}"`,
                  page: `${templateType}/${path.basename(fname, '.json')}`,
                  sectionId: expected.key,
                  section: expected.section,
                  entry,
                  strict,
                  violations,
                  warnings
                });
                validateSectionContentPurity({
                  scope: `template/${templateType}: Data file ${fname} key "${expected.key}"`,
                  page: `${templateType}/${path.basename(fname, '.json')}`,
                  sectionId: expected.key,
                  section: expected.section,
                  entry,
                  strict,
                  violations,
                  warnings,
                  componentSource: componentSourceFor(expected.section)
                });
                if (!Array.isArray(entry.blocks)) {
                  const msg = `template/${templateType}: Data file ${fname} structured entry "${expected.key}" missing required blocks[] array`;
                  if (strict) violations.push(msg);
                  else warnings.push(msg);
                }
                validateImagePropWiring({
                  scope: `template/${templateType}: Data file ${fname} key "${expected.key}"`,
                  entry,
                  projectPath,
                  strict,
                  componentMapResult,
                  violations,
                  warnings,
                  imagePropWiring
                });
              }

              // TEMPLATE orphan-key check: data keys not expected by any composition section.
              // Complements the forward check (composition → data) with the reverse (data → composition).
              for (const key of Object.keys(fileData)) {
                if (META_KEYS.has(key)) continue;
                if (expectedByKey.has(key)) continue;
                const msg = `template/${templateType}: Data file ${fname}: Orphan key "${key}" not expected by any composition section`;
                if (strict) violations.push(msg);
                else warnings.push(msg);
              }
              imagePropWiring.perPage[`template/${templateType}/${fname}`] = {
                normalizedImages: imagePropWiring.normalizedImages - beforeImageStats.normalizedImages,
                requiredSlots: imagePropWiring.totalRequiredSlots - beforeImageStats.totalRequiredSlots,
                filledRequiredSlots: imagePropWiring.filledRequiredSlots - beforeImageStats.filledRequiredSlots,
                baseVariantSkipped: imagePropWiring.baseVariantSkipped - beforeImageStats.baseVariantSkipped
              };
            } catch (e) { /* ignore parse errors */ }
          }

          // Check TS data modules (heuristic text-based scan — cannot JSON.parse)
          // Key-resolution verification for TS modules is handled by the
          // TypeScript Composition Binding section below.
          for (const df of tsFiles) {
            conditionalTemplateKeysByFile.set(df, new Set(expectedTemplateKeys.filter((entry) => entry.conditional).map((entry) => entry.key)));
            try {
              const content = fs.readFileSync(df, 'utf8');
              const fname = path.basename(df);
              imagePropWiring.unverifiableTsCount++;
              const imageMsg = `template/${templateType}: TS module ${fname}: UNVERIFIABLE_IMAGE_PROP_WIRING - deterministic SectionImage[] inspection is not possible for TypeScript data modules`;
              if (strict) violations.push(imageMsg);
              else warnings.push(imageMsg);
              if (/\bsections\s*[:=]\s*\{/.test(content)) {
                const msg = `template/${templateType}: TS module ${fname} may use nested 'sections' wrapper — template pages should use flat keys`;
                if (strict) violations.push(msg);
                else warnings.push(msg);
              }
            } catch (e) { /* ignore read errors */ }
          }
        }
      } catch (e) { /* already caught above */ }
    }
  }

  // =============================================
  // Image-Slot Assignment Recheck (plan D6)
  // =============================================
  // One post-wiring pass over every instantiated slot. Gates on
  // assignment-manifest.json: absent manifest = pre-assignment run, skipped.
  // Covers both validateImagePropWiring call paths (CUSTOM sections + TEMPLATE
  // flat keys) in a single whole-src/data check.
  runImageSlotRecheck({
    compositionMapsPath,
    projectPath,
    strict,
    violations,
    warnings
  });

  // Canonical projection reverse coverage: declared generated datasets must still have
  // at least one current composition section consuming the projection.
  if (vocabularyManifest && vocabularyManifest.sections) {
    const sharedDataDir = path.join(projectPath, 'src', 'data', 'shared');
    for (const entry of Object.values(vocabularyManifest.sections)) {
      if (!entry || entry.source !== 'canonical' || !isMetadataSectionId(entry.projection)) continue;
      const variant = entry.variant || 'default';
      if (!isMetadataSectionId(variant)) continue;
      const datasetStem = canonicalDatasetStem(entry.projection, variant);
      const datasetPath = path.join(sharedDataDir, `${datasetStem}.json`);
      if (!fs.existsSync(datasetPath)) continue;
      if (consumedCanonicalProjections.has(datasetStem)) continue;
      const msg = `canonical dataSource: Orphan projection dataset "${datasetStem}" exists at ${datasetPath} but no current composition section consumes it`;
      if (strict) violations.push(msg);
      else warnings.push(msg);
    }
  }

  // =============================================
  // TypeScript Composition Binding Verification
  // =============================================
  // Discovers _compositions.ts files and validates that declared section types
  // resolve to actual data keys in TS data modules.

  // vocabularyManifest already loaded above (before Content Source checks)

  // Discover _compositions.ts files in the project
  const srcDataDir = path.join(projectPath, 'src', 'data');
  if (fs.existsSync(srcDataDir)) {
    const compositionTsFiles = walkFiles(srcDataDir, '.ts')
      .filter(f => path.basename(f) === '_compositions.ts');

    if (compositionTsFiles.length > 0) {
      console.log(`\n--- TypeScript Composition Binding ---`);
      console.log(`  Found ${compositionTsFiles.length} _compositions.ts file(s)`);

      for (const compTsFile of compositionTsFiles) {
        const familyDir = path.dirname(compTsFile);
        const familyName = path.basename(familyDir);
        let compContent;
        try {
          compContent = fs.readFileSync(compTsFile, 'utf8');
        } catch (e) {
          violations.push(`TS binding/${familyName}: Cannot read ${compTsFile}: ${e.message}`);
          continue;
        }

        // Extract expected sections from compositions
        let expectedSections;
        let usingManifest = false;

        if (vocabularyManifest && vocabularyManifest.sections) {
          // Deterministic path: use vocabulary manifest canonical keys, scoped by slug
          const manifestSections = vocabularyManifest.sections;
          const slugMap = new Map();
          for (const entry of Object.values(manifestSections)) {
            if (!entry.canonicalDataKey) continue;
            const pages = entry.pages || [];
            for (const slug of pages) {
              if (!slugMap.has(slug)) slugMap.set(slug, []);
              slugMap.get(slug).push(entry.canonicalDataKey);
            }
          }
          if (slugMap.size > 0) {
            expectedSections = { slugToSections: slugMap, ambiguous: false };
            usingManifest = true;
            console.log(`  ${familyName}: Using vocabulary manifest (${slugMap.size} slug(s), per-slug scoped)`);
          }
        }

        if (!usingManifest) {
          // Heuristic path: extract from _compositions.ts
          expectedSections = extractTsCompositionSections(compContent);
          console.log(`  ${familyName}: Heuristic extraction — ${expectedSections.slugToSections.size} slug(s), ambiguous=${expectedSections.ambiguous}`);

          if (expectedSections.ambiguous) {
            // Strict mode: any ambiguous heuristic extraction is fail-closed, even if
            // __global__ sections were found. The heuristic cannot determine per-slug
            // scope, so strict mode treats this as unverifiable.
            const detail = expectedSections.slugToSections.size === 0
              ? 'no recognizable patterns'
              : 'heuristic extraction is ambiguous (global sections found but per-slug scope unknown)';
            const msg = `TS binding/${familyName}: UNVERIFIABLE_TS_BINDING — ${detail}`;
            if (strict) {
              violations.push(msg);
            } else {
              warnings.push(msg);
            }
            if (strict) continue;
            // Non-strict: proceed with __global__ sections as best-effort
          }
        }

        // Find TS data files in the same family directory (excluding _-prefixed files)
        const dataFiles = walkFiles(familyDir, '.ts')
          .filter(f => !path.basename(f).startsWith('_'));

        if (dataFiles.length === 0) {
          warnings.push(`TS binding/${familyName}: No data files found in ${familyDir}`);
          continue;
        }

        // For each data file, verify section keys match expected sections
        for (const dataFile of dataFiles) {
          const slug = path.basename(dataFile, '.ts');
          let dataContent;
          try {
            dataContent = fs.readFileSync(dataFile, 'utf8');
          } catch (e) { continue; }

          const actualKeys = extractTsDataKeys(dataContent);

          // UNVERIFIABLE_RENDER_COVERAGE: heuristic extracted no data keys from non-empty module
          if (actualKeys.length === 0 && dataContent.trim().length > 0) {
            const msg = `TS binding/${familyName}/${slug}: UNVERIFIABLE_RENDER_COVERAGE — heuristic extracted no data keys from non-empty module`;
            if (strict) violations.push(msg);
            else warnings.push(msg);
          }

          // Determine which expected sections apply to this slug
          let expectedKeys;
          if (expectedSections.slugToSections.has(slug)) {
            expectedKeys = expectedSections.slugToSections.get(slug);
          } else if (expectedSections.slugToSections.has('__global__')) {
            expectedKeys = expectedSections.slugToSections.get('__global__');
          } else {
            // No expected sections for this slug — ambiguous
            if (expectedSections.ambiguous) {
              const msg = `TS binding/${familyName}/${slug}: UNVERIFIABLE_TS_BINDING — cannot determine expected sections for slug`;
              if (strict) {
                violations.push(msg);
              } else {
                warnings.push(msg);
              }
            }
            continue;
          }

          // Check each expected section key against actual data keys (exact match)
          const actualKeySet = new Set(actualKeys.map(k => k.toLowerCase()));
          for (const expectedKey of expectedKeys) {
            const hasExact = actualKeys.includes(expectedKey);
            const hasCI = actualKeySet.has(expectedKey.toLowerCase());
            if (!hasExact && !hasCI && conditionalTemplateKeysByFile.get(dataFile)?.has(expectedKey)) continue;
            if (!hasExact) {
              totalSections++;
              if (hasCI) {
                const msg = `TS binding/${familyName}/${slug}: Section "${expectedKey}" has case-mismatch in data file (found case-insensitive match)`;
                if (strict) violations.push(msg);
                else warnings.push(msg);
              } else {
                const msg = `TS binding/${familyName}/${slug}: Section "${expectedKey}" not found in data file (available keys: ${actualKeys.slice(0, 10).join(', ')})`;
                if (strict) violations.push(msg);
                else warnings.push(msg);
              }
            } else {
              totalSections++;
              mappedSections++;
            }
          }

          // Reverse orphan check: data keys not expected by any composition section
          const expectedKeySet = new Set(expectedKeys);
          for (const actualKey of actualKeys) {
            if (META_KEYS.has(actualKey)) continue;
            if (expectedKeySet.has(actualKey)) continue;
            const msg = `TS binding/${familyName}/${slug}: Orphan key "${actualKey}" in data file has no matching composition section`;
            if (strict) violations.push(msg);
            else warnings.push(msg);
          }
        }
      }
    }
  }

  // =============================================
  // Anti-Shadow Pattern Detection
  // =============================================
  const shadowResults = checkAliasShadowPatterns(projectPath, strict);
  if (shadowResults.length > 0) {
    console.log(`\n--- Anti-Shadow Pattern Detection ---`);
    console.log(`  Found ${shadowResults.length} alias-chain shadow pattern(s):`);
    for (const msg of shadowResults) {
      console.log(`    - ${msg}`);
      if (strict) violations.push(`Alias-chain shadow: ${msg}`);
      else warnings.push(`Alias-chain shadow: ${msg}`);
    }
  }

  // Coverage threshold check
  const coveragePercent = totalSections > 0 ? Math.round((mappedSections / totalSections) * 100) : 100;
  console.log(`\n--- Content Mapping Coverage ---`);
  console.log(`  Total sections: ${totalSections}`);
  console.log(`  Mapped sections: ${mappedSections} (${coveragePercent}%)`);

  if (coveragePercent < 90 && totalSections > 0) {
    const msg = `Content mapping coverage ${coveragePercent}% is below 90% threshold (${mappedSections}/${totalSections} sections mapped)`;
    if (strict) {
      // Strict mode: orphan-key zero-tolerance is the real enforcer; percentage is telemetry only
      warnings.push(`[TELEMETRY] ${msg}`);
    } else {
      // Non-strict mode: percentage is an advisory warning (orphan checks are also warnings)
      warnings.push(msg);
    }
  }

  // =============================================
  // Sanctions Register Pass
  // =============================================
  // Coded violations with a matching sanctions.yaml entry are downgraded to
  // warnings. Eligibility requires an UPPER_SNAKE_CASE code token and a
  // custom/<slug>, template/<type>, or TS binding/<family> scope prefix.
  // A malformed register fails closed as SANCTIONS_REGISTER_INVALID.
  const sanctionsApplied = [];
  let sanctionsRegister = null;
  try {
    sanctionsRegister = loadSanctions();
  } catch (e) {
    violations.push(e.message);
  }
  if (sanctionsRegister) {
    const scopePattern = /^(custom\/[^\s:]+|template\/[^\s:]+|TS binding\/[^\s:]+):/;
    const codePattern = /[A-Z][A-Z0-9_]{2,}/;
    for (let i = violations.length - 1; i >= 0; i--) {
      const message = violations[i];
      const scopeMatch = message.match(scopePattern);
      const codeMatch = message.match(codePattern);
      if (!scopeMatch || !codeMatch) continue;
      const entry = matchSanction(sanctionsRegister, codeMatch[0], scopeMatch[1]);
      if (!entry) continue;
      violations.splice(i, 1);
      warnings.push(`[SANCTIONED ${entry.rule_id} ${scopeMatch[1]} — ${entry.authority}: ${entry.justification}] ${message}`);
      sanctionsApplied.push({ rule_id: entry.rule_id, scope: scopeMatch[1], authority: entry.authority, message });
    }
  }

  // Collect orphan-key diagnostics from violations/warnings for the render-coverage report
  const orphanKeyPattern = /Orphan (?:data key|sections sub-key|key) "([^"]+)"/;
  const orphanViolations = violations.filter(v => orphanKeyPattern.test(v));
  const orphanWarnings = warnings.filter(w => orphanKeyPattern.test(w));
  const totalOrphanKeys = orphanViolations.length + orphanWarnings.length;

  // Emit machine-readable render-coverage report for downstream consumption
  const reportPath = path.join(projectPath, '.render-coverage-report.json');
  const report = {
    renderCoverage: {
      timestamp: new Date().toISOString(),
      strict,
      totalSections,
      mappedSections,
      coveragePercent,
      orphanKeys: {
        violations: orphanViolations,
        warnings: orphanWarnings,
        total: totalOrphanKeys
      },
      atomValidation: {
        templatesWithAtoms: atomValidation.templatesWithAtoms.size,
        invalidAtomRefs: atomValidation.invalidAtomRefs,
        missingRoles: atomValidation.missingRoles
      },
      canonicalDataSources: {
        consumedProjections: [...consumedCanonicalProjections].sort()
      },
      imagePropWiring: {
        perPage: imagePropWiring.perPage,
        totalRequiredSlots: imagePropWiring.totalRequiredSlots,
        filledRequiredSlots: imagePropWiring.filledRequiredSlots,
        missingSourceCount: imagePropWiring.missingSourceCount,
        missingAssetCount: imagePropWiring.missingAssetCount,
        unsafePathCount: imagePropWiring.unsafePathCount,
        unverifiableTsCount: imagePropWiring.unverifiableTsCount,
        normalizedImages: imagePropWiring.normalizedImages,
        baseVariantSkipped: imagePropWiring.baseVariantSkipped
      },
      perPage: perPageDiagnostics,
      sanctions: {
        applied: sanctionsApplied
      }
    }
  };
  try {
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n--- Render Coverage Report ---`);
    console.log(`  Written to: ${reportPath}`);
    console.log(`  Orphan keys: ${totalOrphanKeys} (${orphanViolations.length} violations, ${orphanWarnings.length} warnings)`);
    console.log(`  Atom validation: ${atomValidation.templatesWithAtoms.size} template(s) with atoms, ${atomValidation.invalidAtomRefs.length} invalid atom ref(s), ${atomValidation.missingRoles.length} missing role registration(s)`);
    console.log(`  Canonical dataSource datasets: ${consumedCanonicalProjections.size}`);
    console.log(`  Image prop wiring: ${imagePropWiring.filledRequiredSlots}/${imagePropWiring.totalRequiredSlots} required slots filled, ${imagePropWiring.normalizedImages} normalized image(s)`);
    if (Object.keys(perPageDiagnostics).length > 0) {
      console.log(`  Per-page composition fidelity:`);
      for (const [page, diag] of Object.entries(perPageDiagnostics)) {
        console.log(`    ${page}: ${diag.structured} structured (${diag.total} composition sections)`);
      }
    }
  } catch (e) {
    console.log(`\n  [WARN] Could not write render-coverage report: ${e.message}`);
  }

  // Print warnings (non-blocking)
  if (warnings.length > 0) {
    console.log(`\n  [WARN] ${warnings.length} content mapping warning(s):`);
    for (const w of warnings) {
      console.log(`    - ${w}`);
    }
  }

  // Report results
  if (violations.length > 0) {
    console.log(`\n[FAIL] Composition coverage: ${violations.length} violation(s)\n`);
    for (const v of violations) {
      console.log(`  - ${v}`);
    }
    process.exit(1);
  }

  console.log('\n[PASS] Composition coverage verified — all compositions have matching data and valid references');
  process.exit(0);
}

main();
