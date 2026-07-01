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
const babelParser = require('@babel/parser');
const traverseModule = require('@babel/traverse');

const traverse = traverseModule.default || traverseModule;

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');

function unwrapExpression(node) {
  let current = node;
  while (current && (
    current.type === 'TSAsExpression'
    || current.type === 'TSSatisfiesExpression'
    || current.type === 'TypeCastExpression'
  )) {
    current = current.expression;
  }
  return current;
}

function propertyName(property) {
  if (property.type !== 'ObjectProperty') return null;
  if (property.key.type === 'Identifier') return property.key.name;
  if (property.key.type === 'StringLiteral') return property.key.value;
  return null;
}

function objectProperty(objectExpression, name) {
  return objectExpression.properties.find((property) => propertyName(property) === name);
}

function stringValue(node) {
  return node && node.type === 'StringLiteral' ? node.value : null;
}

function stringArrayValue(node) {
  const expression = unwrapExpression(node);
  if (!expression || expression.type !== 'ArrayExpression') return null;
  const values = [];
  for (const element of expression.elements) {
    const value = stringValue(element);
    if (value === null) return null;
    values.push(value);
  }
  return values;
}

function loadSectionRequiredFields(root) {
  const contractPath = path.join(root, '.claude', 'skills', '_shared', 'schemas', 'section-shape-contract.ts');
  const source = fs.readFileSync(contractPath, 'utf8');
  const ast = babelParser.parse(source, { sourceType: 'module', plugins: ['typescript'] });
  const requiredFieldsByRole = new Map();

  traverse(ast, {
    VariableDeclarator(variablePath) {
      const node = variablePath.node;
      if (node.id.type !== 'Identifier' || node.id.name !== 'SECTION_SHAPE_VOCABULARY') return;
      const vocabulary = unwrapExpression(node.init);
      if (!vocabulary || vocabulary.type !== 'ArrayExpression') return;
      for (const element of vocabulary.elements) {
        const entry = unwrapExpression(element);
        if (!entry || entry.type !== 'ObjectExpression') continue;
        const roleProperty = objectProperty(entry, 'role');
        const requiredFieldsProperty = objectProperty(entry, 'required_fields');
        const role = roleProperty ? stringValue(roleProperty.value) : null;
        const requiredFields = requiredFieldsProperty ? stringArrayValue(requiredFieldsProperty.value) : null;
        if (role && requiredFields) requiredFieldsByRole.set(role, requiredFields);
      }
    }
  });

  if (requiredFieldsByRole.size === 0) {
    throw new Error(`No section-shape required_fields entries found in ${contractPath}`);
  }

  return requiredFieldsByRole;
}

function isMetadataSectionId(value) {
  return typeof value === 'string' && /^[a-z0-9-]+$/.test(value);
}

function normalizeN1MatchText(value) {
  return typeof value === 'string' ? value.toLowerCase().trim().replace(/\s+/g, ' ') : '';
}

function slugifyN1Heading(value) {
  return normalizeN1MatchText(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
}

function customN1MatchHeadings(section) {
  const props = section.props;
  if (!props || typeof props !== 'object' || Array.isArray(props)) return [];
  const values = [];
  const eyebrow = normalizeN1MatchText(props.eyebrow);
  if (eyebrow.length > 0) values.push(props.eyebrow);
  const heading = normalizeN1MatchText(props.heading);
  if (heading.length > 0) values.push(props.heading);
  return values;
}

function normalizeDuplicateText(value) {
  return typeof value === 'string' ? value.toLowerCase().trim().replace(/\s+/g, ' ') : '';
}

function duplicateContentSignature(entry) {
  const body = normalizeDuplicateText(entry.body);
  const blocks = Array.isArray(entry.blocks)
    ? entry.blocks.map((block) => {
      if (!block || typeof block !== 'object' || Array.isArray(block)) {
        return { heading: '', content: '', shape: '' };
      }
      return {
        heading: normalizeDuplicateText(block.heading),
        content: normalizeDuplicateText(block.content),
        shape: normalizeDuplicateText(block.shape)
      };
    })
    : [];
  const hasContent = body.length > 0 || blocks.some((block) => block.heading.length > 0 || block.content.length > 0);
  return hasContent ? JSON.stringify({ body, blocks }) : '';
}

/**
 * Extract section type names from a _compositions.ts file using heuristic regex.
 * Returns { slugToSections: Map<string, string[]>, ambiguous: boolean }
 *
 * Looks for patterns like:
 *   sections: [ { type: "hero", ... }, { type: "services", ... } ]
 * or:
 *   "slug": { sections: ["hero", "services", "faq"] }
 */
function extractTsCompositionSections(content) {
  const slugToSections = new Map();
  let ambiguous = false;

  // Pattern 1: object literal with slug keys containing sections arrays of type strings
  // e.g., "plumbing": { sections: ["hero", "services", "faq"] }
  const slugBlockRegex = /['"]([a-z0-9-]+)['"]\s*:\s*\{[^}]*sections\s*:\s*\[([^\]]+)\]/g;
  let match;
  while ((match = slugBlockRegex.exec(content)) !== null) {
    const slug = match[1];
    const sectionsStr = match[2];
    const sectionNames = [];
    const strRegex = /['"]([a-z0-9-]+)['"]/g;
    let sm;
    while ((sm = strRegex.exec(sectionsStr)) !== null) {
      sectionNames.push(sm[1]);
    }
    if (sectionNames.length > 0) {
      slugToSections.set(slug, sectionNames);
    }
  }

  // Pattern 2: sections array with type fields
  // e.g., sections: [ { type: "hero" }, { type: "services" } ]
  if (slugToSections.size === 0) {
    const typeRegex = /type\s*:\s*['"]([a-z0-9-]+)['"]/g;
    const globalSections = [];
    while ((match = typeRegex.exec(content)) !== null) {
      globalSections.push(match[1]);
    }
    if (globalSections.length > 0) {
      // Can't determine per-slug assignment — mark as ambiguous if multiple slugs possible
      slugToSections.set('__global__', globalSections);
      ambiguous = true;
    }
  }

  // If we found nothing, it's ambiguous
  if (slugToSections.size === 0) {
    ambiguous = true;
  }

  return { slugToSections, ambiguous };
}

/**
 * Extract section keys from a TS data file by looking for object property patterns.
 * Returns array of key names found.
 */
function extractTsDataKeys(content) {
  const keys = new Set();

  // Pattern 1: unquoted identifier keys (e.g., hero: { ... }, faq: { ... })
  const propRegex = /^\s*([a-zA-Z_$][a-zA-Z0-9_$]*)\s*[:=]\s*[{\['"0-9tfn]/gm;
  let match;
  while ((match = propRegex.exec(content)) !== null) {
    const key = match[1];
    // Skip common non-section keys
    if (!['import', 'export', 'const', 'let', 'var', 'function', 'return', 'default', 'type', 'interface', 'class', 'if', 'else', 'for', 'while', 'switch', 'case'].includes(key)) {
      keys.add(key);
    }
  }

  // Pattern 2: quoted kebab-case keys (e.g., "service-intro": { ... })
  const quotedKebabRegex = /^\s*['"]([a-z0-9-]+)['"]\s*[:=]\s*[{\['"0-9tfn]/gm;
  while ((match = quotedKebabRegex.exec(content)) !== null) {
    keys.add(match[1]);
  }

  return [...keys];
}

// Shared metadata key exclusion set — keys not considered render-eligible.
// Used by orphan-key checks for both CUSTOM and TEMPLATE pages.
// NOTE: 'sections' is intentionally excluded — its sub-keys are checked individually.
const META_KEYS = new Set([
  'meta', 'seo', 'slug', 'title', 'route', 'pageType', 'type',
  'rawSections', 'relatedServices'
]);

const COMPONENT_ID_REGEX = /^comp-[a-z0-9]+(-[a-z0-9]+)*$/;
const ATOM_CONDITIONS = new Set(['always', 'when_present']);
const CANONICAL_ATOM_ROLES = new Set([
  'section-intro',
  'body-prose',
  'callout',
  'list-items',
  'faq',
  'cta',
  'related-links',
  'child-listing',
  'stats',
  'process-steps',
  'hero'
]);
const CANONICAL_DATA_SOURCE_KIND = 'canonical';
const CANONICAL_DATA_SOURCE_SOURCE = 'navigation-spec-v1';
const SECTION_REQUIRED_FIELDS_BY_ROLE = loadSectionRequiredFields(repoRoot);
// Defining props owned by the canonical dataSource pipeline per declared role.
// Composition props must never supply these — writer-bound and dataSource-bound alike.
const DATASOURCE_OWNED_DEFINING_PROPS = {
  'related-links': ['links']
};
// Projections that are per-consuming-page by contract: an explicit variant is mandatory.
const VARIANT_MANDATORY_PROJECTIONS = new Set(['related-page-routes']);

function recordMessage(message, strict, violations, warnings) {
  if (strict) violations.push(message);
  else warnings.push(message);
}

function declaredSectionRoles(section) {
  if (Array.isArray(section.content_atoms)) {
    return [...new Set(section.content_atoms
      .map((atom) => atom && typeof atom.role === 'string' ? atom.role : null)
      .filter(Boolean))];
  }
  return typeof section.shape === 'string' ? [section.shape] : [];
}

function normalizeRequiredFieldValue(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(normalizeRequiredFieldValue).join('').trim();
  return String(value).trim();
}

function validateRequiredSectionFields({ scope, page, sectionId, section, entry, strict, violations, warnings }) {
  for (const role of declaredSectionRoles(section)) {
    const requiredFields = SECTION_REQUIRED_FIELDS_BY_ROLE.get(role) || [];
    for (const field of requiredFields) {
      if (normalizeRequiredFieldValue(entry[field]).length === 0) {
        recordMessage(`${scope}: SECTION_FIELD_EMPTY:${page}/${sectionId}:${role}:${field}`, strict, violations, warnings);
      }
    }
  }
}

function getCanonicalDataSource(section) {
  if (!section || typeof section !== 'object' || Array.isArray(section)) return null;
  if (!Object.prototype.hasOwnProperty.call(section, 'dataSource')) return null;
  return section.dataSource;
}

function hasCanonicalDataSource(section) {
  return !!section
    && typeof section === 'object'
    && !Array.isArray(section)
    && Object.prototype.hasOwnProperty.call(section, 'dataSource');
}

function validateCanonicalDataSource(dataSource, label) {
  const errors = [];
  if (!dataSource || typeof dataSource !== 'object' || Array.isArray(dataSource)) {
    return [`${label}: dataSource must be an object`];
  }
  if (dataSource.kind !== CANONICAL_DATA_SOURCE_KIND) {
    errors.push(`${label}: dataSource.kind must be "${CANONICAL_DATA_SOURCE_KIND}"`);
  }
  if (dataSource.source !== CANONICAL_DATA_SOURCE_SOURCE) {
    errors.push(`${label}: dataSource.source must be "${CANONICAL_DATA_SOURCE_SOURCE}"`);
  }
  if (!isMetadataSectionId(dataSource.projection)) {
    errors.push(`${label}: dataSource.projection must be a kebab-case projection name`);
  }
  if (dataSource.variant !== undefined && !isMetadataSectionId(dataSource.variant)) {
    errors.push(`${label}: dataSource.variant must be a kebab-case variant name`);
  }
  return errors;
}

function canonicalVariant(dataSource) {
  return dataSource.variant || 'default';
}

function canonicalDatasetStem(projection, variant) {
  return variant === 'default' ? projection : `${projection}--${variant}`;
}

function loadComponentMap(candidatePaths) {
  const normalizedPaths = candidatePaths.filter(Boolean).map((candidate) => {
    try {
      return fs.statSync(candidate).isFile() ? path.dirname(candidate) : candidate;
    } catch (_) {
      return candidate;
    }
  });

  for (const base of normalizedPaths) {
    const mapPath = path.join(base, '_component-map.json');
    if (!fs.existsSync(mapPath)) continue;

    try {
      const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
      const source = mapData && typeof mapData === 'object' && mapData.components && typeof mapData.components === 'object'
        ? mapData.components
        : mapData;
      const componentIds = new Set(
        Object.keys(source || {}).filter((key) => COMPONENT_ID_REGEX.test(key))
      );
      return { mapPath, componentIds, components: source || {}, error: null };
    } catch (error) {
      return { mapPath, componentIds: null, components: null, error };
    }
  }

  return { mapPath: null, componentIds: null, components: null, error: null };
}

// IMAGE-PROP WIRING PREDICATE:
// For every CUSTOM data.sections[key] entry and every TEMPLATE data[key] entry where
// the resolved component carries requiresImage: true (looked up in component_map):
//   1. entry.images MUST be a non-empty SectionImage[] array
//   2. when entry.images.length === 1, entry.image MUST equal entry.images[0]
//   3. every entry.images[i].src MUST exist at <projectPath>/public<src>
//   4. every entry.images[i].src MUST NOT contain "../", "\\", "//", "data:", "javascript:"
//      (post-translation safety; manifest paths are validated upstream by
//       phases/media-asset-integration Step 3)
//   5. entry.images[i].source MUST be one of "composition", "media-manifest-v1",
//      "image-manifest-v1"
// For TS data files where deterministic inspection is not possible, the predicate
// applies the existing UNVERIFIABLE_TS_BINDING heuristic-extraction pattern and
// emits UNVERIFIABLE_IMAGE_PROP_WIRING. Strict mode treats this as a violation;
// non-strict mode downgrades to a warning. Counts append to
// .render-coverage-report.json under report.renderCoverage.imagePropWiring.
const IMAGE_SOURCES = new Set(['composition', 'media-manifest-v1', 'image-manifest-v1']);

function hasUnsafeImagePath(src) {
  return typeof src !== 'string'
    || src.length === 0
    || src.includes('\\')
    || /^https?:/i.test(src)
    || src.includes('//')
    || /^data:/i.test(src)
    || /^javascript:/i.test(src)
    || src.includes('../')
    || !src.startsWith('/');
}

function publicAssetExists(projectPath, src) {
  const publicRoot = path.resolve(projectPath, 'public');
  const assetPath = path.resolve(publicRoot, src.replace(/^\/+/, ''));
  return assetPath.startsWith(`${publicRoot}${path.sep}`) && fs.existsSync(assetPath);
}

function imageAliasMatches(entry) {
  return JSON.stringify(entry.image) === JSON.stringify(entry.images[0]);
}

function recordImageMessage(message, strict, violations, warnings) {
  if (strict) violations.push(message);
  else warnings.push(message);
}

function validateImagePropWiring({
  scope,
  entry,
  projectPath,
  strict,
  componentMapResult,
  violations,
  warnings,
  imagePropWiring
}) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry) || !entry.component) return;

  const components = componentMapResult.components;
  const componentMeta = components ? components[entry.component] : null;
  if (components && !componentMeta) {
    recordImageMessage(`${scope}: IMAGE_PROP_COMPONENT_NOT_FOUND - ${entry.component}`, strict, violations, warnings);
    return;
  }

  const requiresImage = !!(componentMeta && componentMeta.requiresImage === true);
  const hasImages = Array.isArray(entry.images);
  if (!requiresImage && !hasImages) {
    imagePropWiring.baseVariantSkipped++;
    return;
  }

  if (requiresImage) imagePropWiring.totalRequiredSlots++;
  if (requiresImage && (!hasImages || entry.images.length === 0)) {
    imagePropWiring.missingSourceCount++;
    recordImageMessage(`${scope}: IMAGE_PROP_SOURCE_MISSING - required image variant has no images[] source`, strict, violations, warnings);
    return;
  }

  if (!hasImages) return;

  let entryHasViolation = false;
  if (entry.images.length === 1 && !imageAliasMatches(entry)) {
    entryHasViolation = true;
    recordImageMessage(`${scope}: image alias must equal images[0] when exactly one image is present`, strict, violations, warnings);
  }
  if (entry.images.length > 1 && Object.prototype.hasOwnProperty.call(entry, 'image')) {
    entryHasViolation = true;
    recordImageMessage(`${scope}: image alias must be omitted when images[] has multiple entries`, strict, violations, warnings);
  }

  for (let index = 0; index < entry.images.length; index++) {
    const image = entry.images[index];
    const label = `${scope}: images[${index}]`;
    if (!image || typeof image !== 'object' || Array.isArray(image)) {
      entryHasViolation = true;
      recordImageMessage(`${label} must be a SectionImage object`, strict, violations, warnings);
      continue;
    }
    if (typeof image.slot !== 'string' || image.slot.length === 0) {
      entryHasViolation = true;
      recordImageMessage(`${label}.slot must be a non-empty string`, strict, violations, warnings);
    }
    if (typeof image.alt !== 'string' || image.alt.length === 0) {
      entryHasViolation = true;
      recordImageMessage(`${label}.alt must be a non-empty string`, strict, violations, warnings);
    }
    if (!IMAGE_SOURCES.has(image.source)) {
      entryHasViolation = true;
      recordImageMessage(`${label}.source must be one of composition, media-manifest-v1, image-manifest-v1`, strict, violations, warnings);
    }
    if (hasUnsafeImagePath(image.src)) {
      entryHasViolation = true;
      imagePropWiring.unsafePathCount++;
      recordImageMessage(`${label}: IMAGE_PROP_UNSAFE_PATH - ${image.src}`, strict, violations, warnings);
      continue;
    }
    if (!publicAssetExists(projectPath, image.src)) {
      entryHasViolation = true;
      imagePropWiring.missingAssetCount++;
      recordImageMessage(`${label}: IMAGE_PROP_ASSET_MISSING - ${image.src}`, strict, violations, warnings);
    }
  }

  imagePropWiring.normalizedImages += entry.images.length;
  if (requiresImage && !entryHasViolation) imagePropWiring.filledRequiredSlots++;
}

function validateTemplateSectionAtoms({
  templateType,
  section,
  strict,
  componentIds,
  vocabularyManifest,
  violations,
  warnings,
  atomValidation
}) {
  if (!Object.prototype.hasOwnProperty.call(section, 'content_atoms')) {
    return;
  }

  if (!Array.isArray(section.content_atoms)) {
    violations.push(`template/${templateType}: Section order=${section.order} content_atoms must be an array`);
    return;
  }

  if (section.content_atoms.length > 0) {
    atomValidation.templatesWithAtoms.add(templateType);
  }

  const sectionKey = section.content_mapping;
  const manifestEntry = sectionKey && vocabularyManifest && vocabularyManifest.sections
    ? vocabularyManifest.sections[sectionKey]
    : null;
  const manifestRoles = Array.isArray(manifestEntry && manifestEntry.roles) ? new Set(manifestEntry.roles) : new Set();

  for (let atomIndex = 0; atomIndex < section.content_atoms.length; atomIndex++) {
    const atom = section.content_atoms[atomIndex];
    const atomLabel = `template/${templateType}: Section order=${section.order} content_atoms[${atomIndex}]`;

    if (!atom || typeof atom !== 'object' || Array.isArray(atom)) {
      violations.push(`${atomLabel} must be an object`);
      continue;
    }

    if (typeof atom.role !== 'string' || atom.role.length === 0) {
      violations.push(`${atomLabel} missing valid role`);
    }

    if (!COMPONENT_ID_REGEX.test(atom.atom || '')) {
      const msg = `${atomLabel} has invalid atom ID "${atom.atom}"`;
      violations.push(msg);
      atomValidation.invalidAtomRefs.push(msg);
    } else if (componentIds && !componentIds.has(atom.atom)) {
      const msg = `${atomLabel} atom "${atom.atom}" was not found in _component-map.json`;
      violations.push(msg);
      atomValidation.invalidAtomRefs.push(msg);
    } else if (!componentIds && !atomValidation.componentMapWarnings.has(templateType)) {
      warnings.push(`template/${templateType}: _component-map.json was not available, so atom component existence could not be verified beyond comp-* format`);
      atomValidation.componentMapWarnings.add(templateType);
    }

    if (!ATOM_CONDITIONS.has(atom.condition)) {
      violations.push(`${atomLabel} has invalid condition "${atom.condition}"`);
    }

    if (typeof atom.role === 'string' && atom.role.length > 0) {
      const roleIsCanonical = CANONICAL_ATOM_ROLES.has(atom.role);
      const roleIsRegistered = manifestRoles.has(atom.role);
      if (!roleIsCanonical && vocabularyManifest && !roleIsRegistered) {
        const msg = `${atomLabel} role "${atom.role}" is not canonical and not registered in _vocabulary-manifest.json for section "${sectionKey}"`;
        atomValidation.missingRoles.push(msg);
        if (strict) violations.push(msg);
        else warnings.push(msg);
      } else if (!roleIsCanonical && !vocabularyManifest) {
        const msg = `${atomLabel} role "${atom.role}" is non-canonical and _vocabulary-manifest.json is absent, so registration could not be verified`;
        atomValidation.missingRoles.push(msg);
        warnings.push(msg);
      }
    }
  }
}

function walkFiles(dir, ext) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full, ext));
    else if (ent.isFile() && (!ext || full.endsWith(ext))) out.push(full);
  }
  return out;
}

/**
 * Scan .astro page files for alias-chain shadow patterns (a || b).
 * When both branches of an || chain reference render-eligible data keys,
 * the second key is silently shadowed if the first is truthy.
 * Returns array of warning/violation messages.
 */
function checkAliasShadowPatterns(projectPath, strict) {
  const pagesDir = path.join(projectPath, 'src', 'pages');
  if (!fs.existsSync(pagesDir)) return [];

  const results = [];
  const astroFiles = walkFiles(pagesDir, '.astro');
  const patterns = [
    // Parenthesized TypeScript cast: (data as any).key || (data as any).key
    /\((?:data|s)(?:\s+as\s+any)?\)\.(\w+)\s*\|\|\s*\((?:data|s)(?:\s+as\s+any)?\)\.(\w+)/g,
    // Plain property access: data.key || data.key (same object on both sides)
    /\b(data|s|service|entry|page(?:Data)?)\.([\w]+)\s*\|\|\s*\1\.([\w]+)/g
  ];

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf-8');

    // Pattern 1: parenthesized cast — capture groups [1]=keyA, [2]=keyB
    let match;
    while ((match = patterns[0].exec(content)) !== null) {
      const [, keyA, keyB] = match;
      if (!META_KEYS.has(keyA) && !META_KEYS.has(keyB)) {
        const relPath = path.relative(projectPath, file);
        const before = content.slice(0, match.index);
        const line = before.split(/\r?\n/).length;
        results.push(`${relPath}:${line}: Alias-chain shadow pattern "${keyA} || ${keyB}" — both keys are render-eligible but only first renders when truthy`);
      }
    }
    patterns[0].lastIndex = 0;

    // Pattern 2: plain property access — capture groups [1]=object, [2]=keyA, [3]=keyB
    while ((match = patterns[1].exec(content)) !== null) {
      const [, , keyA, keyB] = match;
      if (!META_KEYS.has(keyA) && !META_KEYS.has(keyB)) {
        const relPath = path.relative(projectPath, file);
        const before = content.slice(0, match.index);
        const line = before.split(/\r?\n/).length;
        results.push(`${relPath}:${line}: Alias-chain shadow pattern "${keyA} || ${keyB}" — both keys are render-eligible but only first renders when truthy`);
      }
    }
    patterns[1].lastIndex = 0;
  }
  return results;
}

function main() {
  const args = process.argv.slice(2);

  const projIdx = args.indexOf('--project-path');
  const projectPath = projIdx >= 0 ? path.resolve(args[projIdx + 1]) : null;

  const compIdx = args.indexOf('--composition-maps-path');
  const compositionMapsPath = compIdx >= 0 ? path.resolve(args[compIdx + 1]) : null;
  const libIdx = args.indexOf('--component-library-path');
  const componentLibraryPath = libIdx >= 0 ? path.resolve(args[libIdx + 1]) : null;

  const strict = !args.includes('--no-strict');

  if (!projectPath || !compositionMapsPath) {
    console.error('Usage: verify-composition-coverage.js --project-path <path> --composition-maps-path <path> [--component-library-path <path>] [--no-strict]');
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

        // Verify matching data file
        const dataDir = path.join(projectPath, 'src', 'data', 'pages');
        const dataFile = path.join(dataDir, `${slug}.json`);
        const homeDataFile = path.join(dataDir, 'home.json');
        const hasData = fs.existsSync(dataFile) || (slug === 'homepage' && fs.existsSync(homeDataFile));
        if (!hasData) {
          violations.push(`custom/${slug}: No matching data file at ${dataFile}`);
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
    const source = section.content_source || section.content_mapping;
    if (!source) return null;
    if (keyIndex.expectedKeys.has(section)) return keyIndex.expectedKeys.get(section);
    return resolveCanonicalKey(source);
  }

  function manifestConsumerCountForPage(manifestEntry, slug) {
    const counts = manifestEntry && manifestEntry.consumerCountByPage;
    if (!counts || typeof counts !== 'object' || Array.isArray(counts)) return null;
    return Number.isInteger(counts[slug]) ? counts[slug] : null;
  }

  function selectExpectedCustomKey(source, section, sectionKeys) {
    const candidates = customN1MatchHeadings(section)
      .map((heading) => `${source}--${slugifyN1Heading(heading)}`)
      .filter((key) => key !== `${source}--`);
    return candidates.find((key) => sectionKeys.has(key)) || candidates[0] || null;
  }

  function buildCustomSourceKeyIndex(sections, slug, sectionKeys) {
    const groups = new Map();
    const expectedKeys = new Map();
    for (const section of sections) {
      if (hasCanonicalDataSource(section)) continue;
      const source = section.content_source || section.content_mapping;
      if (!source) continue;
      if (!groups.has(source)) groups.set(source, []);
      groups.get(source).push(section);
    }

    for (const [source, groupedSections] of groups) {
      if (groupedSections.length === 1) continue;
      const manifestEntry = vocabularyManifest && vocabularyManifest.sections
        ? vocabularyManifest.sections[source]
        : null;
      if (manifestEntry && typeof manifestEntry.canonicalDataKey === 'string') {
        recordMessage(
          `custom/${slug}: N1_SOURCE_MANIFEST_KEY_OVERRIDE - content_source "${source}" has ${groupedSections.length} consumers but _vocabulary-manifest.json declares canonicalDataKey "${manifestEntry.canonicalDataKey}"`,
          strict,
          violations,
          warnings
        );
      }
      const manifestCount = manifestConsumerCountForPage(manifestEntry, slug);
      if (manifestCount !== null && manifestCount !== groupedSections.length) {
        recordMessage(
          `custom/${slug}: N1_SOURCE_CARDINALITY_MISMATCH - content_source "${source}" manifest consumerCountByPage.${slug}=${manifestCount} but composition has ${groupedSections.length} consumers`,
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
            `custom/${slug}: N1_SOURCE_UNRESOLVED - content_source "${source}" section order=${section.order} has no props.eyebrow or props.heading value for derived-key matching`,
            strict,
            violations,
            warnings
          );
          continue;
        }
        expectedKeys.set(section, expectedKey);
        if (!keyOwners.has(expectedKey)) keyOwners.set(expectedKey, []);
        keyOwners.get(expectedKey).push(section.order);
      }

      for (const [expectedKey, orders] of keyOwners) {
        if (orders.length > 1) {
          recordMessage(
            `custom/${slug}: N1_SOURCE_UNRESOLVED - content_source "${source}" derives duplicate key "${expectedKey}" for section orders ${orders.join(', ')}`,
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

    const source = section.content_source || section.content_mapping;
    if (source) {
      const msg = `${scope}: Section order=${section.order} declares dataSource and writer content authority "${source}"`;
      if (strict) violations.push(msg);
      else warnings.push(msg);
    }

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
    if (hasCanonicalDataSource(section)) return false;
    const source = section.content_source || section.content_mapping;
    if (!source) return !section.conditional;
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

        // Find matching data file to check key resolution
        const dataDir = path.join(projectPath, 'src', 'data', 'pages');
        const dataFile = path.join(dataDir, `${slug}.json`);
        const altDataFile = path.join(dataDir, 'home.json');
        const resolvedDataFile = fs.existsSync(dataFile) ? dataFile
          : (slug === 'homepage' && fs.existsSync(altDataFile)) ? altDataFile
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
        const customKeyIndex = buildCustomSourceKeyIndex(composition.sections, slug, sectionKeys);

        // ---- CUSTOM sections wrapper enforcement ----
        // When a CUSTOM composition exists, the data file MUST have a sections object
        if (resolvedDataFile && parsedData && composition.sections.length > 0) {
          if (!parsedData.sections || typeof parsedData.sections !== 'object' || Array.isArray(parsedData.sections)) {
            const msg = `custom/${slug}: COMPOSITION_CONTRACT — data file missing required "sections" wrapper object. CUSTOM composition-mode pages must store structured entries under data.sections (e.g., data.sections.hero).`;
            violations.push(msg);
          }
        }

        // ---- Zero-structured-sections HALT ----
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
          if (expectedStructuredSections.length > 0 && structuredCount === 0) {
            violations.push(`custom/${slug}: COMPOSITION_IGNORED — page has ${expectedStructuredSections.length} composition sections but zero structured entries in data file. The composition-driven extraction path (Mode A) was not executed.`);
          }
        }

        for (const section of composition.sections) {
          totalSections++;
          checkDataSourceOwnedProps(`custom/${slug}`, section);
          if (checkCanonicalDataset(`custom/${slug}`, section)) {
            mappedSections++;
            continue;
          }
          const source = section.content_source || section.content_mapping;
          if (source) {
            mappedSections++;
            const expectedKey = expectedCustomSectionKey(section, customKeyIndex);
            if (!expectedKey && !isMetadataSectionId(source)) {
              const msg = `custom/${slug}: content_source "${source}" is not a valid metadata section identifier (expected kebab-case ID matching ^[a-z0-9-]+$)`;
              if (strict) { violations.push(msg); } else { warnings.push(msg); }
            }
            if (expectedKey && resolvedDataFile && dataKeys.size > 0) {
              // Exact key presence check — use sectionKeys (not merged dataKeys) so a top-level
              // key like "hero" cannot satisfy the check when sections.hero is missing
              const hasExact = sectionKeys.has(expectedKey);
              if (!hasExact) {
                const msg = `custom/${slug}: content_source "${source}" → expected key "${expectedKey}" not found in data file (keys: ${[...dataKeys].join(', ')})`;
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
                  validateRequiredSectionFields({
                    scope: `custom/${slug}: sections["${expectedKey}"]`,
                    page: slug,
                    sectionId: expectedKey,
                    section,
                    entry,
                    strict,
                    violations,
                    warnings
                  });
                }
              }
            }
          } else {
            const msg = `custom/${slug}: Section order=${section.order} missing content_source/content_mapping/dataSource`;
            if (strict) {
              violations.push(msg);
            } else {
              warnings.push(msg);
            }
          }
        }

        // Verify section entry contract on CUSTOM structured section entries
        if (parsedData && parsedData.sections && typeof parsedData.sections === 'object') {
          const beforeImageStats = { ...imagePropWiring };
          for (const [key, entry] of Object.entries(parsedData.sections)) {
            if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
              if (!entry.sectionId) {
                const msg = `custom/${slug}: Structured section "${key}" missing required sectionId field`;
                if (strict) {
                  violations.push(msg);
                } else {
                  warnings.push(msg);
                }
              } else if (entry.sectionId !== key) {
                const msg = `custom/${slug}: Structured section "${key}" has sectionId "${entry.sectionId}" — expected "${key}"`;
                if (strict) {
                  violations.push(msg);
                } else {
                  warnings.push(msg);
                }
              }
              if (!entry.parseStatus) {
                const msg = `custom/${slug}: Structured section "${key}" missing required parseStatus field`;
                if (strict) {
                  violations.push(msg);
                } else {
                  warnings.push(msg);
                }
              } else if (entry.parseStatus !== 'structured') {
                const msg = `custom/${slug}: Structured section "${key}" has invalid parseStatus "${entry.parseStatus}" (expected "structured")`;
                if (strict) {
                  violations.push(msg);
                } else {
                  warnings.push(msg);
                }
              }
              if (Object.prototype.hasOwnProperty.call(entry, 'sourceRawKey')) {
                const msg = `custom/${slug}: Structured section "${key}" contains legacy sourceRawKey field (forbidden in composition-mode outputs)`;
                if (strict) {
                  violations.push(msg);
                } else {
                  warnings.push(msg);
                }
              }
              // Verify component field (required by composition-data-v1 contract)
              if (!entry.component) {
                const msg = `custom/${slug}: Structured section "${key}" missing required component field (comp-* ID from composition)`;
                if (strict) {
                  violations.push(msg);
                } else {
                  warnings.push(msg);
                }
              }
              if (!Array.isArray(entry.blocks)) {
                const msg = `custom/${slug}: Structured section "${key}" missing required blocks[] array`;
                if (strict) {
                  violations.push(msg);
                } else {
                  warnings.push(msg);
                }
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
            if (hasCanonicalDataSource(section)) continue;
            const source = section.content_source || section.content_mapping || '';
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
        const expectedTemplateKeys = [];
        for (const section of sections) {
          totalSections++;
          checkDataSourceOwnedProps(`template/${templateType}`, section);
          if (checkCanonicalDataset(`template/${templateType}`, section)) {
            mappedSections++;
            continue;
          }
          const source = section.content_mapping;
          if (source) {
            const resolvedKey = resolveCanonicalKey(source);
            if (!resolvedKey) {
              const msg = `template/${templateType}: content_mapping "${source}" is not a valid metadata section identifier (expected kebab-case ID matching ^[a-z0-9-]+$)`;
              if (strict) { violations.push(msg); } else { warnings.push(msg); }
            }
            if (resolvedKey) {
              expectedTemplateKeys.push({ key: resolvedKey, order: section.order, conditional: !!section.conditional, component: section.component, section });
              mappedSections++;
            } else {
              const msg = `template/${templateType}: Section order=${section.order} has unparseable content_mapping "${source}"`;
              if (strict && !section.conditional) {
                violations.push(msg);
              } else {
                warnings.push(msg);
              }
            }
          } else if (!section.conditional) {
            // Non-conditional sections without content_mapping are a problem
            const msg = `template/${templateType}: Section order=${section.order} missing content_mapping/dataSource (non-conditional)`;
            if (strict) {
              violations.push(msg);
            } else {
              warnings.push(msg);
            }
          } else {
            // Conditional section without mapping is acceptable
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

        // Validate data files for template pages use flat keys (no sections wrapper)
        const familyDir = path.join(projectPath, 'src', 'data', templateType.toLowerCase() + 's');
        const altFamilyDir = path.join(projectPath, 'src', 'data', templateType.toLowerCase());
        const resolvedFamilyDir = fs.existsSync(familyDir) ? familyDir
          : fs.existsSync(altFamilyDir) ? altFamilyDir
          : null;

        if (resolvedFamilyDir) {
          // Validate ALL template data files for flat key structure and section-entry contract
          const jsonFiles = walkFiles(resolvedFamilyDir, '.json')
            .filter(f => !path.basename(f).startsWith('_'));
          const tsFiles = walkFiles(resolvedFamilyDir, '.ts')
            .filter(f => !path.basename(f).startsWith('_'));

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
                validateRequiredSectionFields({
                  scope: `template/${templateType}: Data file ${fname} key "${expected.key}"`,
                  page: `${templateType}/${path.basename(fname, '.json')}`,
                  sectionId: expected.key,
                  section: expected.section,
                  entry,
                  strict,
                  violations,
                  warnings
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
      perPage: perPageDiagnostics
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
