#!/usr/bin/env node
/**
 * THIN-STATE VERIFICATION — post-build data-state check
 *
 * For every composition page (custom and template members resolved to data
 * files through the page map), each section whose component declares
 * thin_form ("comp-section-note" or the component's own map key) is counted:
 * the sum of array lengths over the entry's collection props, where a
 * collection prop is one whose spec in the role's component_props vocabulary
 * entry is an object. Absent keys count 0; nested groups[].items never count.
 *
 * When the count is 0 or 1, the member's built HTML must contain an element
 * whose id equals the entry's sectionId AND carries data-section AND
 * data-state="empty" (count 0) or data-state="single" (count 1). Missing
 * element, missing/empty attribute or wrong value emits
 * THIN_STATE_MISMATCH naming page and section. Count 2+ is not judged.
 *
 * No component map or no composition maps: zero sections qualify, exit 0.
 *
 * Usage:
 *   node verify-thin-state.js <project-path> --dist-root <path> --composition-maps-path <path> [--component-library-path <path>]
 */

const fs = require('fs');
const path = require('path');
const babelParser = require('@babel/parser');
const { parse } = require('node-html-parser');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
const { walkFilesCached } = require('./lib/walk-files.js');
const { fileRoute } = require('../../_shared/libraries/file-route/index.js');
const { loadComponentMap } = require('./lib/composition/component-map.js');
const { normalizeContentAuthority, consumerId } = require('./lib/composition/content-authority.js');
const resolver = require('./lib/architecture/composition-page-map-resolver.js');

// Minimal component_props parser over the section-shape vocabulary: object-
// valued specs are collection props. loadSectionShapeContract at this base
// parses fields/field_roles only, so the collection-side vocabulary is read
// here; the walker is the same babel recipe section-contract.js uses.
function loadCollectionPropsByRole() {
  const contractPath = path.resolve(__dirname, '..', '..', '_shared', 'schemas', 'section-shape-contract.ts');
  const ast = babelParser.parse(fs.readFileSync(contractPath, 'utf8'), { sourceType: 'module', plugins: ['typescript'] });
  const unwrap = (node) => {
    let current = node;
    while (current && (current.type === 'TSAsExpression' || current.type === 'TSSatisfiesExpression' || current.type === 'TypeCastExpression')) {
      current = current.expression;
    }
    return current;
  };
  const keyOf = (property) => property.key.type === 'Identifier' ? property.key.name : property.key.type === 'StringLiteral' ? property.key.value : null;
  const prop = (object, name) => object.properties.find((p) => p.type === 'ObjectProperty' && keyOf(p) === name);
  const text = (node) => node && node.type === 'StringLiteral' ? node.value : null;
  const declarations = ast.program.body.flatMap((statement) => {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    return declaration && declaration.type === 'VariableDeclaration' ? declaration.declarations : [];
  });
  const declarator = declarations.find((node) => node.id.type === 'Identifier' && node.id.name === 'SECTION_SHAPE_VOCABULARY');
  const vocabulary = declarator ? unwrap(declarator.init) : null;
  const byRole = new Map();
  if (vocabulary && vocabulary.type === 'ArrayExpression') {
    for (const element of vocabulary.elements) {
      const entry = unwrap(element);
      if (!entry || entry.type !== 'ObjectExpression') continue;
      const roleProperty = prop(entry, 'role');
      const specsProperty = prop(entry, 'component_props');
      const role = roleProperty ? text(roleProperty.value) : null;
      const specs = specsProperty ? unwrap(specsProperty.value) : null;
      if (!role || !specs || specs.type !== 'ObjectExpression') continue;
      const collections = new Set();
      for (const specProperty of specs.properties) {
        if (specProperty.type !== 'ObjectProperty') continue;
        const spec = unwrap(specProperty.value);
        if (spec && spec.type === 'ObjectExpression') collections.add(keyOf(specProperty));
      }
      byRole.set(role, collections);
    }
  }
  if (byRole.size === 0) throw new Error('No section-shape component_props entries found in ' + contractPath);
  return byRole;
}

function declaredRoles(section) {
  if (Array.isArray(section.content_atoms)) {
    return [...new Set(section.content_atoms.map((atom) => atom && typeof atom.role === 'string' ? atom.role : null).filter(Boolean))];
  }
  return typeof section.shape === 'string' ? [section.shape] : [];
}

function thinFormDeclares(component, components) {
  const entry = components[component];
  return !!entry && typeof entry.thin_form === 'string'
    && (entry.thin_form === 'comp-section-note' || entry.thin_form === component);
}

// The entry's data key: binding.consumer_id wins, else the normalized
// consumer derivation. Sections whose authority cannot resolve are judged by
// the composition-coverage gate and skipped here.
function sectionKey(section) {
  try {
    const normalized = normalizeContentAuthority(section);
    const binding = section.binding && typeof section.binding === 'object' ? section.binding : null;
    const bindingCid = binding && typeof binding.consumer_id === 'string' && binding.consumer_id !== '' ? binding.consumer_id : null;
    return bindingCid || consumerId(section, normalized);
  } catch (_) {
    return null;
  }
}

function memberCount(entry, collectionProps) {
  let count = 0;
  for (const prop of collectionProps) {
    const value = entry[prop];
    if (Array.isArray(value)) count += value.length;
  }
  return count;
}

function readJsonFile(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {
    return null;
  }
}

// Entries are the sections envelope when the file declares one, flat keys
// otherwise (template files), or always data.sections on custom pages.
function entryMapFor(data, isCustom) {
  if (isCustom) {
    return data.sections !== null && typeof data.sections === 'object' && !Array.isArray(data.sections) ? data.sections : {};
  }
  const templateEnvelope = data.pageType === 'TEMPLATE'
    && data.sections !== null && typeof data.sections === 'object' && !Array.isArray(data.sections);
  return templateEnvelope ? data.sections : data;
}

function main() {
  const args = process.argv.slice(2);

  const projIdx = args.indexOf('--project-path');
  const positional = args[0] && !args[0].startsWith('--') ? args[0] : null;
  const projectPath = projIdx >= 0 ? path.resolve(args[projIdx + 1]) : positional ? path.resolve(positional) : null;

  const compIdx = args.indexOf('--composition-maps-path');
  const compositionMapsPath = compIdx >= 0 ? path.resolve(args[compIdx + 1]) : null;
  const libIdx = args.indexOf('--component-library-path');
  const componentLibraryPath = libIdx >= 0 ? path.resolve(args[libIdx + 1]) : null;

  const parsed = parseDistRoot(args);
  if (parsed.error) {
    console.error(parsed.error.code + ': ' + parsed.error.message);
    process.exit(1);
  }

  if (!projectPath || !compositionMapsPath) {
    console.error('Usage: verify-thin-state.js <project-path> --dist-root <path> --composition-maps-path <path> [--component-library-path <path>]');
    process.exit(2);
  }

  const dist = assertDistRoot(projectPath, parsed.distRoot);
  if (dist.error) {
    console.error(dist.error.code + ': ' + dist.error.message);
    process.exit(1);
  }

  const findings = [];

  const pageMap = resolver.readPageMap(projectPath);
  if (pageMap.missing) {
    findings.push('PAGE_MAP_MISSING: ' + path.join(projectPath, '.page-map.json'));
  }

  const componentMapResult = loadComponentMap([componentLibraryPath, projectPath]);
  const components = componentMapResult.components || {};

  // Route -> dist HTML file, projected exactly as the page-map gate reads it.
  const htmlByRoute = new Map();
  for (const file of walkFilesCached(dist.distRoot, '.html')) {
    const route = resolver.normalizeRoute(fileRoute(path.relative(dist.distRoot, file)));
    if (!htmlByRoute.has(route)) htmlByRoute.set(route, file);
  }

  const collectionPropsByRole = loadCollectionPropsByRole();

  const judgePage = (entry, sections, isCustom) => {
    const dataFile = entry && typeof entry.data_file === 'string'
      ? path.join(projectPath, entry.data_file)
      : null;
    if (dataFile === null || !fs.existsSync(dataFile)) return;
    const data = readJsonFile(dataFile);
    if (!data) return;
    const entries = entryMapFor(data, isCustom);
    for (const section of sections) {
      const component = section.component;
      if (typeof component !== 'string' || !thinFormDeclares(component, components)) continue;
      const roles = declaredRoles(section).filter((role) => collectionPropsByRole.has(role));
      if (roles.length === 0) continue;
      const collectionProps = collectionPropsByRole.get(roles[0]);
      if (collectionProps.size === 0) continue;
      const key = sectionKey(section);
      if (key === null) continue;
      const entryData = entries[key];
      if (!entryData || typeof entryData !== 'object' || Array.isArray(entryData)) continue;
      const count = memberCount(entryData, collectionProps);
      if (count >= 2) continue;
      const expected = count === 0 ? 'empty' : 'single';
      const sectionId = typeof entryData.sectionId === 'string' && entryData.sectionId !== '' ? entryData.sectionId : key;
      const page = entry.route;
      const htmlFile = htmlByRoute.get(resolver.normalizeRoute(page));
      let state = null;
      if (htmlFile) {
        const root = parse(fs.readFileSync(htmlFile, 'utf8'));
        const element = root.querySelectorAll('[data-section]').find((node) => node.getAttribute('id') === sectionId);
        state = element ? element.getAttribute('data-state') : null;
      }
      if (state !== expected) {
        findings.push('THIN_STATE_MISMATCH: ' + page + ': ' + sectionId + ' expected data-state="' + expected + '"');
      }
    }
  };

  if (!pageMap.missing) {
    const customDir = path.join(compositionMapsPath, 'custom');
    for (const file of walkFilesCached(customDir, '.json')) {
      const composition = readJsonFile(file);
      if (!composition || !Array.isArray(composition.sections)) continue;
      judgePage(resolver.entryForRoute(pageMap.entries, composition.page), composition.sections, true);
    }

    const templatesDir = path.join(compositionMapsPath, 'templates');
    for (const file of walkFilesCached(templatesDir, '.json')) {
      const composition = readJsonFile(file);
      if (!composition) continue;
      const sections = composition.contentArea && Array.isArray(composition.contentArea.sections) ? composition.contentArea.sections : composition.sections;
      if (!Array.isArray(sections)) continue;
      for (const entry of resolver.templateEntries(pageMap.entries, composition)) {
        judgePage(entry, sections, false);
      }
    }
  }

  for (const finding of findings) {
    console.error(finding);
  }
  if (findings.length > 0) {
    console.log('verify-thin-state: ' + findings.length + ' findings');
    return 1;
  }
  console.log('verify-thin-state: ok');
  return 0;
}

process.exit(main());
