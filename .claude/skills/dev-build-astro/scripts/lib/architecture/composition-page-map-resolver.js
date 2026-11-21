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

// Each default .astro import, its specifier, and the specifier resolved against
// the page file's directory to a real file. Non-relative or unresolvable
// specifiers are the named finding 'import-source-unresolvable'.
function pageImports(pageFileAbs) {
  let content;
  try {
    content = fs.readFileSync(pageFileAbs, 'utf8');
  } catch (_) {
    return [];
  }
  const imports = [];
  const re = /import\s+(\w+)\s+from\s+['"]([^'"]+\.astro)['"]/g;
  let match;
  while ((match = re.exec(content)) !== null) {
    const specifier = match[2];
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
      imports.push({ local: match[1], specifier, resolved: { finding: 'import-source-unresolvable' } });
      continue;
    }
    const resolvedPath = path.resolve(path.dirname(pageFileAbs), specifier);
    imports.push({
      local: match[1],
      specifier,
      resolved: fs.existsSync(resolvedPath) ? resolvedPath : { finding: 'import-source-unresolvable' },
    });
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
  sectionComponent,
  componentIdOf,
  pageImports,
  matchComponent,
};
