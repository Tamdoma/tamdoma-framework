const fs = require('fs');
const path = require('path');

// D4 normalization, mirrored from _shared/libraries/page-map: consumer projects
// cannot import framework code.
function normalizeRoute(route) {
  let normalized = route.trim().toLowerCase();
  if (!normalized.startsWith('/')) normalized = `/${normalized}`;
  if (normalized.endsWith('.html')) normalized = normalized.slice(0, -'.html'.length);
  normalized = normalized.replace(/(^|\/)index$/, '');
  if (normalized.length > 1 && normalized.endsWith('/')) normalized = normalized.slice(0, -1);
  return normalized === '' ? '/' : normalized;
}

function pageMapPath(projectPath) {
  return path.join(projectPath, '.page-map.json');
}

// Returns { entries } or { missing: true } when .page-map.json is absent or unreadable.
function readPageMap(projectPath) {
  try {
    const map = JSON.parse(fs.readFileSync(pageMapPath(projectPath), 'utf8'));
    return { entries: Array.isArray(map) ? map : [] };
  } catch (_) {
    return { missing: true };
  }
}

function entryForRoute(entries, route) {
  const wanted = normalizeRoute(route);
  return entries.find((entry) => normalizeRoute(entry.route) === wanted) || null;
}

function validateEntries(map) {
  if (!Array.isArray(map)) {
    return ['PAGE_MAP_SHAPE_MISMATCH:root: expected an array of entries'];
  }

  const findings = [];
  map.forEach((entry, index) => {
    const where = `entry[${index}]`;
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}: expected an object`);
      return;
    }
    if (typeof entry.route !== 'string' || entry.route.length === 0) {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}.route: expected a non-empty string`);
    }
    if (entry.unit_id !== null && typeof entry.unit_id !== 'string') {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}.unit_id: expected a string or null`);
    }
    if (entry.data_file !== null && typeof entry.data_file !== 'string') {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}.data_file: expected a string or null`);
    }
    if (entry.template !== null && typeof entry.template !== 'string') {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}.template: expected a string or null`);
    }
    if (!Array.isArray(entry.sources) || entry.sources.some((source) => typeof source !== 'string')) {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}.sources: expected a string array`);
    }
  });
  return findings;
}

// The entry's single src/pages/ source. Zero or several is a named finding.
function routeFileFor(entry) {
  const pageSources = (entry.sources || []).filter((source) => source.startsWith('src/pages/'));
  if (pageSources.length !== 1) {
    return { finding: `page-map entry has ${pageSources.length} src/pages sources` };
  }
  return { file: pageSources[0] };
}

// Entries whose unit_id is a declared member of the template composition.
function templateEntries(entries, composition) {
  const members = new Set(composition.pages || []);
  return entries.filter((entry) => entry.unit_id != null && members.has(entry.unit_id));
}

// Route file path -> template compositions that have member entries on it.
function routeFamilies(entries, templateCompositions) {
  const families = new Map();
  for (const composition of templateCompositions) {
    for (const entry of templateEntries(entries, composition)) {
      const routeFile = routeFileFor(entry);
      if (routeFile.finding) continue;
      if (!families.has(routeFile.file)) families.set(routeFile.file, []);
      const family = families.get(routeFile.file);
      if (!family.includes(composition)) family.push(composition);
    }
  }
  return families;
}

function readComposition(file) {
  try {
    return { composition: JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch (e) {
    return { finding: `${path.basename(file)}: Parse error — ${e.message}` };
  }
}

function compositionFiles(dir) {
  const { walkFilesCached } = require('../walk-files.js');
  return walkFilesCached(dir, '.json');
}

// Custom compositions: { name, composition, finding? } where name is the
// slug path under custom/. Moved verbatim from composition-checks.js
// (review-capture-by-unit): one loader shared by the parity checks and the
// finished-site capture's selection engine.
function loadCustomCompositions(compositionMapsPath) {
  const customDir = path.join(compositionMapsPath, 'custom');
  return compositionFiles(customDir).map((file) => ({
    name: path.relative(customDir, file).replace(/\.json$/, '').replace(/\\/g, '/'),
    ...readComposition(file),
  }));
}

// Template compositions: { name, composition, finding? } where name is
// templateType (file base name). Moved verbatim from composition-checks.js.
function loadTemplateCompositions(compositionMapsPath) {
  const templatesDir = path.join(compositionMapsPath, 'templates');
  return compositionFiles(templatesDir).map((file) => {
    const read = readComposition(file);
    return {
      name: (read.composition && (read.composition.templateType || path.basename(file, '.json'))) || path.basename(file, '.json'),
      ...read,
    };
  });
}

// Both sets in one pass over the maps directory.
function loadCompositions(compositionMapsPath) {
  return {
    custom: loadCustomCompositions(compositionMapsPath),
    templates: loadTemplateCompositions(compositionMapsPath),
  };
}

// Resolve a composition section's component id to its component-map entry.
// variant 'image' follows the base entry's imageVariant id. An inline entry is
// marked; needs-creation or missing is a named finding.
function sectionComponent(component, section, components) {
  const entry = components[component];
  if (!entry || entry.status === 'needs-creation') {
    return { finding: 'needs-creation-or-absent', component };
  }
  const resolved = section && section.variant === 'image' && entry.imageVariant
    ? components[entry.imageVariant]
    : entry;
  const resolvedId = resolved === entry ? component : entry.imageVariant;
  if (!resolved || resolved.status === 'needs-creation') {
    return { finding: 'needs-creation-or-absent', component: resolvedId };
  }
  if (resolved.status === 'inline') return { ...resolved, marker: 'inline' };
  if (!resolved.astroComponent) {
    return { finding: 'needs-creation-or-absent', component: resolvedId };
  }
  return resolved;
}

// Component-map key for an entry object.
function componentIdOf(entry, components) {
  return Object.keys(components).find((id) => components[id] === entry) || null;
}

// Each .astro import local, its specifier, and the specifier resolved against
// the page file's directory to a real file. The frontmatter is parsed with the
// TypeScript parser: a default import and `{ default as X }` bind local X,
// `import * as X` binds local X.default, and `import type` declarations or
// `type` specifiers bind nothing. Non-relative or unresolvable specifiers are
// the named finding 'import-source-unresolvable'.
function pageImports(pageFileAbs, projectPath) {
  let content;
  try {
    content = fs.readFileSync(pageFileAbs, 'utf8');
  } catch (_) {
    return [];
  }
  const { splitFrontmatter } = require('./scan-helpers.js');
  const frontmatter = splitFrontmatter(content).frontmatter;
  if (!frontmatter) return [];
  const { loadTypeScript } = require('./typescript-resolve.js');
  const ts = loadTypeScript(projectPath);
  const source = ts.createSourceFile(pageFileAbs, frontmatter, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

  // Render-able local names bound by one import clause.
  const localsOf = (clause) => {
    if (!clause || clause.isTypeOnly) return [];
    const locals = clause.name ? [clause.name.text] : [];
    const bindings = clause.namedBindings;
    if (bindings) {
      if (ts.isNamespaceImport(bindings)) {
        locals.push(`${bindings.name.text}.default`);
      } else {
        for (const specifier of bindings.elements) {
          if (!specifier.isTypeOnly) locals.push(specifier.name.text);
        }
      }
    }
    return locals;
  };

  const imports = [];
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const specifier = ts.isStringLiteral(statement.moduleSpecifier) ? statement.moduleSpecifier.text : null;
    if (!specifier || !specifier.endsWith('.astro')) continue;
    const locals = localsOf(statement.importClause);
    if (locals.length === 0) continue;
    let resolved;
    if (specifier.startsWith('./') || specifier.startsWith('../')) {
      const resolvedPath = path.resolve(path.dirname(pageFileAbs), specifier);
      resolved = fs.existsSync(resolvedPath) ? resolvedPath : { finding: 'import-source-unresolvable' };
    } else {
      resolved = { finding: 'import-source-unresolvable' };
    }
    for (const local of locals) imports.push({ local, specifier, resolved });
  }
  return imports;
}

// A resolved import path matches a component-map astroComponent path, folder
// included ('sections/X.astro' must end the path). A flat file-name-only
// astroComponent matches by file name (stated limit).
function matchComponent(resolvedPath, astroComponent) {
  if (typeof resolvedPath !== 'string' || !astroComponent) return false;
  const target = astroComponent.replace(/\\/g, '/');
  const normalized = resolvedPath.replace(/\\/g, '/');
  if (!target.includes('/')) return path.basename(normalized) === target;
  return normalized.endsWith('/' + target);
}

module.exports = {
  normalizeRoute,
  readPageMap,
  validateEntries,
  entryForRoute,
  routeFileFor,
  templateEntries,
  routeFamilies,
  loadCustomCompositions,
  loadTemplateCompositions,
  loadCompositions,
  sectionComponent,
  componentIdOf,
  pageImports,
  matchComponent,
};
