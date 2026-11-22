const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { loadComponentMap } = require('../component-map.js');
const { scanElements } = require('../comp-section-scan.js');
const resolver = require('./composition-page-map-resolver.js');
const { splitFrontmatter, stripNonMarkupText } = require('./scan-helpers.js');

const WRAPPER_NAMES = new Set(['Header', 'Footer', 'Navigation', 'Nav', 'Breadcrumb', 'Breadcrumbs']);

function readComposition(file) {
  try {
    return { composition: JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch (e) {
    return { finding: `${path.basename(file)}: Parse error — ${e.message}` };
  }
}

// Custom compositions: { name } where name is the slug path under custom/.
function loadCustomCompositions(compositionMapsPath) {
  const customDir = path.join(compositionMapsPath, 'custom');
  return walkFiles(customDir, '.json').map((file) => ({
    name: path.relative(customDir, file).replace(/\.json$/, '').replace(/\\/g, '/'),
    ...readComposition(file),
  }));
}

// Template compositions: { name } where name is templateType (file base name).
function loadTemplateCompositions(compositionMapsPath) {
  const templatesDir = path.join(compositionMapsPath, 'templates');
  return walkFiles(templatesDir, '.json').map((file) => {
    const read = readComposition(file);
    return {
      name: (read.composition && (read.composition.templateType || path.basename(file, '.json'))) || path.basename(file, '.json'),
      ...read,
    };
  });
}

// Route file path -> { name, sections } units checked against it. Custom
// pages contribute one unit each; template families contribute one unit per
// composition with member entries on the file.
function check16Units(entries, customs, templates, violations) {
  const units = new Map();
  for (const custom of customs) {
    const composition = custom.composition;
    if (!composition || !composition.sections || !Array.isArray(composition.sections)) continue;
    if (!composition.page) {
      violations.push(`${custom.name}: custom composition has no page route to resolve through the page map`);
      continue;
    }
    const entry = resolver.entryForRoute(entries, composition.page);
    if (!entry) {
      violations.push(`${custom.name}: no page-map entry for ${composition.page}`);
      continue;
    }
    const routeFile = resolver.routeFileFor(entry);
    if (routeFile.finding) {
      violations.push(`${custom.name}: ${routeFile.finding}`);
      continue;
    }
    if (!units.has(routeFile.file)) units.set(routeFile.file, []);
    units.get(routeFile.file).push({ name: custom.name, sections: composition.sections });
  }

  const familyByComposition = new Map(templates.map((t) => [t.composition, t.name]));
  for (const template of templates) {
    if (template.finding) {
      violations.push(template.finding);
      continue;
    }
    for (const memberId of template.composition.pages || []) {
      if (!entries.some((entry) => entry.unit_id === memberId)) {
        violations.push(`${template.name}: member ${memberId} has no page-map entry`);
      }
    }
  }
  const families = resolver.routeFamilies(entries, templates.map((t) => t.composition).filter(Boolean));
  for (const [file, compositions] of families) {
    if (!units.has(file)) units.set(file, []);
    const list = units.get(file);
    for (const composition of compositions) {
      const sections = composition.contentArea && composition.contentArea.sections;
      if (!sections || !Array.isArray(sections)) continue;
      list.push({ name: familyByComposition.get(composition), sections });
    }
  }
  return units;
}

// Check 16: Composition Map Parity (BLOCKING when composition_maps_path provided)
//
// Resolves every composition through .page-map.json: a custom composition's
// page route -> its entry -> its single src/pages source; a template
// composition's pages[] member unit ids -> their route files. A route file
// serving one template family is checked for presence and render order; a
// route file serving several families is checked for presence only, with a
// [WARN] naming the file and families.
function checkCompositionParity(projectPath, compositionMapsPath, strict, componentLibraryPath, mockupPath) {
  if (!compositionMapsPath) {
    return { ok: true, message: 'Composition maps not provided — skipped', files: [] };
  }
  if (!fs.existsSync(compositionMapsPath)) {
    return { ok: false, message: 'Composition parity violations found: 1', files: [`COMPOSITION_MAPS_MISSING: ${compositionMapsPath}`] };
  }

  const pageMap = resolver.readPageMap(projectPath);
  if (pageMap.missing) {
    return { ok: false, message: 'Composition parity violations found: 1', files: [`PAGE_MAP_MISSING: ${path.join(projectPath, '.page-map.json')}`] };
  }

  const map = loadComponentMap(componentLibraryPath, mockupPath);
  const components = map ? map.components : {};
  const violations = [];

  const customs = loadCustomCompositions(compositionMapsPath);
  const templates = loadTemplateCompositions(compositionMapsPath);
  for (const custom of customs) {
    if (custom.finding) violations.push(custom.finding);
  }

  const units = check16Units(pageMap.entries, customs, templates, violations);

  for (const [file, unitList] of units) {
    const fileAbs = path.join(projectPath, file);
    if (!fs.existsSync(fileAbs)) {
      violations.push(`${file}: page-map route file does not exist`);
      continue;
    }
    const scopes = renderScopes(projectPath, file, components);
    const usedIds = new Set();

    // Order is defined on a file serving one composition. A route file
    // serving several template families gets presence checks only.
    if (unitList.length > 1) {
      console.log(`  [WARN] ${file}: route file serves multiple template families (${unitList.map((u) => u.name).join(', ')}) — section order unchecked, presence verified only`);
    }

    const renderOrder = unitList.length === 1 ? routeRenderOrder(scopes) : [];
    for (const unit of unitList) {
      const sorted = [...unit.sections].sort((a, b) => (a.order || 0) - (b.order || 0));
      const expected = [];

      for (const section of sorted) {
        // A declared wrapper that names a map component (wrapper "sheet" ->
        // comp-sheet) is that component in use.
        if (typeof section.wrapper === 'string' && components['comp-' + section.wrapper]) usedIds.add('comp-' + section.wrapper);
        if (!section.component) continue;
        const resolved = resolver.sectionComponent(section.component, section, components);
        if (resolved.finding) {
          violations.push(`${unit.name}: ${resolved.finding} — ${resolved.component}`);
          continue;
        }
        if (resolved.marker === 'inline') {
          console.log(`  [WARN] ${unit.name}: section ${section.component} is inline — excluded from import and order checks`);
          continue;
        }
        const id = resolver.componentIdOf(resolved, components);
        if (id) usedIds.add(id);
        // A section renders in the first scope whose imports match it — the
        // page, then each rendered layout in body order (#758).
        const scope = scopes.find((candidate) =>
          candidate.imports.some((i) => resolver.matchComponent(i.resolved, resolved.astroComponent)));
        if (!scope) {
          violations.push(`${unit.name}: missing import for ${section.component} (resolved component ${resolved.astroComponent})`);
          continue;
        }
        const imp = scope.imports.find((i) => resolver.matchComponent(i.resolved, resolved.astroComponent));
        expected.push({ scope, component: section.component, local: imp.local });
      }

      if (unitList.length > 1) continue;
      const relevant = renderOrder.filter((tag) => expected.some(({ scope, local }) => tag.scope === scope && tag.local === local));
      if (relevant.length !== expected.length) {
        violations.push(`${unit.name}: Render count mismatch — composition has ${expected.length} sections, ${file} renders ${relevant.length} matching components`);
        continue;
      }
      for (let i = 0; i < expected.length; i++) {
        const actual = relevant[i];
        const target = expected[i];
        if (actual.scope !== target.scope || actual.local !== target.local) {
          violations.push(`${unit.name}: Order mismatch at position ${i + 1} — composition expects ${target.component} but ${actual.scope.name} renders ${actual.local}`);
        }
      }
    }

    for (const scope of scopes) {
      const reportedSpecifiers = new Set();
      for (const imp of scope.imports) {
        if (imp.resolved && imp.resolved.finding) {
          // One declaration can bind several locals; its specifier reports once.
          if (!reportedSpecifiers.has(imp.specifier)) {
            reportedSpecifiers.add(imp.specifier);
            violations.push(`${scope.name}: import source not resolvable — ${imp.specifier}`);
          }
          continue;
        }
        // One file can back several map entries (a base entry and its
        // imageVariant), so the import is in use when any of them is.
        const hits = Object.entries(components).filter(([, entry]) =>
          entry.astroComponent && entry.status !== 'inline' && resolver.matchComponent(imp.resolved, entry.astroComponent));
        if (hits.length > 0 && !hits.some(([id]) => usedIds.has(id)) && !WRAPPER_NAMES.has(imp.local)) {
          violations.push(`${scope.name}: extra imported component ${imp.local} (${hits[0][0]}) not in composition sections`);
        }
      }
    }
  }

  if (violations.length > 0) {
    return { ok: false, message: `Composition parity violations found: ${violations.length}`, files: violations };
  }
  return { ok: true, message: 'Composition map parity verified', files: [] };
}

function renderElements(content) {
  // The range scan needs only component and slot tags. Mask angle brackets
  // from other markup and expressions without shifting source positions.
  const body = stripNonMarkupText(splitFrontmatter(content).body)
    .replace(/<(?!\/?(?:[A-Z]|slot\b))/g, ' ');
  return scanElements(body).flatMap(({ tag, openTag, start, end }) => {
    const component = /^<([A-Z][A-Za-z0-9]*(?:\.[A-Za-z0-9_]+)*)[\s/>]/.exec(openTag);
    if (component) return [{ local: component[1], start, end }];
    if (tag === 'slot' && !/\bname\s*=/.test(openTag)) return [{ local: tag, start, end }];
    return [];
  });
}

function routeRenderOrder([page, ...layouts]) {
  const layoutByLocal = new Map(layouts.map((layout) => [layout.local, layout]));
  return page.elements.flatMap((call) => {
    const layout = layoutByLocal.get(call.local);
    if (!layout) return [{ scope: page, local: call.local, position: call.start }];
    const slot = layout.elements.find((element) => element.local === 'slot');
    // Layout sections surround the page children placed in the default slot.
    return layout.elements.map((element) => ({
      scope: layout,
      local: element.local,
      position: slot && element.start > slot.start ? call.end : call.start,
    }));
  }).sort((a, b) => a.position - b.position);
}

// #758: the render scopes of one route file — the page file itself plus each
// local .astro layout it renders (resolved, tagged in the page body, and not
// a component-map section). One hop: a layout's own .astro imports are never
// followed. Each scope carries its own imports, render order and content.
// Index 0 is always the page scope.
function renderScopes(projectPath, relFile, components) {
  const fileAbs = path.join(projectPath, relFile);
  const content = fs.readFileSync(fileAbs, 'utf8');
  const pageScope = {
    name: relFile,
    abs: fileAbs,
    content,
    imports: resolver.pageImports(fileAbs, projectPath),
    elements: renderElements(content),
  };
  const scopes = [pageScope];
  for (const imp of pageScope.imports) {
    if (typeof imp.resolved !== 'string') continue;
    if (!pageScope.elements.some((element) => element.local === imp.local)) continue;
    const isMapComponent = Object.values(components).some((entry) =>
      entry.astroComponent && resolver.matchComponent(imp.resolved, entry.astroComponent));
    if (isMapComponent) continue;
    let layoutContent;
    try {
      layoutContent = fs.readFileSync(imp.resolved, 'utf8');
    } catch (_) {
      continue;
    }
    scopes.push({
      local: imp.local,
      name: path.relative(projectPath, imp.resolved).replace(/\\/g, '/'),
      abs: imp.resolved,
      content: layoutContent,
      imports: resolver.pageImports(imp.resolved, projectPath),
      elements: renderElements(layoutContent),
    });
  }
  return scopes;
}

// Check 17: Overflow compliance (BLOCKING when composition_maps_path provided)
//
// For each overflow-triggering section (section overflow:true, or the
// component-map contentArea maxParagraphs/overflow), strategy-declared markup
// must exist in the route file OR in the section's resolved component file
// (the page import matching astroComponent). Missing page-map entries and
// missing route/component files are named findings, never skipped.
function checkOverflowCompliance(projectPath, compositionMapsPath, componentLibraryPath, mockupPath) {
  if (!compositionMapsPath) {
    return { ok: true, message: 'Composition maps not provided — overflow check skipped', files: [] };
  }
  if (!fs.existsSync(compositionMapsPath)) {
    return {
      ok: false,
      message: 'Found 1 overflow compliance violation(s)',
      files: [{ file: compositionMapsPath, section: '-', issue: 'COMPOSITION_MAPS_MISSING' }],
    };
  }

  const pageMap = resolver.readPageMap(projectPath);
  if (pageMap.missing) {
    return {
      ok: false,
      message: 'Found 1 overflow compliance violation(s)',
      files: [{ file: path.join(projectPath, '.page-map.json'), section: '-', issue: 'PAGE_MAP_MISSING' }],
    };
  }

  const map = loadComponentMap(componentLibraryPath, mockupPath);
  const components = map ? map.components : {};
  const violations = [];

  const overflowTrigger = (section) => {
    if (section.overflow === true) return true;
    const entry = section.component && components[section.component];
    return !!(entry && entry.contentArea && (entry.contentArea.maxParagraphs != null || entry.contentArea.overflow));
  };

  // Route file path -> overflow-triggering sections checked against it.
  const units = new Map();
  const addUnit = (file, section) => {
    if (!units.has(file)) units.set(file, []);
    units.get(file).push(section);
  };

  const customs = loadCustomCompositions(compositionMapsPath);
  for (const custom of customs) {
    if (custom.finding) {
      violations.push({ file: custom.name, section: '-', issue: custom.finding });
      continue;
    }
    const composition = custom.composition;
    if (!composition.sections || !Array.isArray(composition.sections)) continue;
    const overflowSections = composition.sections.filter(overflowTrigger);
    if (overflowSections.length === 0) continue;
    if (!composition.page) {
      violations.push({ file: custom.name, section: '-', issue: 'custom composition has no page route to resolve through the page map' });
      continue;
    }
    const entry = resolver.entryForRoute(pageMap.entries, composition.page);
    if (!entry) {
      violations.push({ file: custom.name, section: '-', issue: `no page-map entry for ${composition.page}` });
      continue;
    }
    const routeFile = resolver.routeFileFor(entry);
    if (routeFile.finding) {
      violations.push({ file: custom.name, section: '-', issue: routeFile.finding });
      continue;
    }
    for (const section of overflowSections) addUnit(routeFile.file, section);
  }

  const templates = loadTemplateCompositions(compositionMapsPath);
  const familyByComposition = new Map(templates.map((t) => [t.composition, t.name]));
  for (const template of templates) {
    if (template.finding) {
      violations.push({ file: template.name, section: '-', issue: template.finding });
      continue;
    }
    for (const entry of resolver.templateEntries(pageMap.entries, template.composition)) {
      const routeFile = resolver.routeFileFor(entry);
      if (routeFile.finding) {
        violations.push({ file: template.name, section: entry.unit_id, issue: routeFile.finding });
      }
    }
  }
  const families = resolver.routeFamilies(pageMap.entries, templates.map((t) => t.composition).filter(Boolean));
  for (const [file, compositions] of families) {
    for (const composition of compositions) {
      const sections = composition.contentArea && composition.contentArea.sections;
      if (!sections || !Array.isArray(sections)) continue;
      for (const section of sections.filter(overflowTrigger)) addUnit(file, section);
    }
  }

  for (const [file, sections] of units) {
    const fileAbs = path.join(projectPath, file);
    if (!fs.existsSync(fileAbs)) {
      violations.push({ file, section: '-', issue: 'page-map route file does not exist' });
      continue;
    }
    const scopes = renderScopes(projectPath, file, components);
    for (const scope of scopes) {
      const unresolvable = scope.imports.find((i) => i.resolved && i.resolved.finding);
      if (unresolvable) {
        violations.push({ file: scope.name, section: '-', issue: `import source not resolvable — ${unresolvable.specifier}` });
      }
    }

    for (const section of sections) {
      const compId = section.component || '-';
      let componentContent = null;
      let scopeContent = scopes[0].content;

      if (section.component) {
        const resolved = resolver.sectionComponent(section.component, section, components);
        if (resolved.finding) {
          violations.push({ file, section: compId, issue: `${resolved.finding} — ${resolved.component}` });
          continue;
        }
        if (resolved.marker !== 'inline') {
          // The section file is read from the scope whose imports resolve
          // it — the page or the rendered layout owning the section (#758).
          const scope = scopes.find((candidate) =>
            candidate.imports.some((i) => resolver.matchComponent(i.resolved, resolved.astroComponent)));
          if (scope) {
            scopeContent = scope.content;
            const imp = scope.imports.find((i) => resolver.matchComponent(i.resolved, resolved.astroComponent));
            componentContent = fs.readFileSync(imp.resolved, 'utf8');
          }
        }
      }

      const bodies = componentContent === null ? [scopeContent] : [scopeContent, componentContent];
      const baseEntry = section.component ? components[section.component] : null;
      const resolvedStrategy = section.overflowStrategy
        || (baseEntry && baseEntry.contentArea && baseEntry.contentArea.overflowStrategies && baseEntry.contentArea.overflowStrategies[0])
        || 'subsection';

      if (resolvedStrategy === 'accordion') {
        if (!bodies.some((body) => /<details[\s>]/.test(body) && /<summary[\s>]/.test(body))) {
          violations.push({ file, section: compId, issue: 'Strategy "accordion" requires <details>/<summary> elements but none found' });
        }
      } else if (resolvedStrategy === 'readmore') {
        if (!bodies.some((body) => /aria-expanded/.test(body))) {
          violations.push({ file, section: compId, issue: 'Strategy "readmore" requires aria-expanded attribute for accessibility but none found' });
        }
        if (!bodies.some((body) => /aria-controls/.test(body))) {
          violations.push({ file, section: compId, issue: 'Strategy "readmore" requires aria-controls attribute for accessibility but none found' });
        }
      }
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} overflow compliance violation(s)`
      : 'Overflow compliance verified',
  };
}

// Check 18: CUSTOM Page File Strategy (BLOCKING — hard architectural invariant)
// A custom composition's page route resolves through .page-map.json to one
// src/pages source; that file must be a static file, not a [param] route.
function checkCustomPageFileStrategy(projectPath, compositionMapsPath, componentLibraryPath, mockupPath) {
  if (!compositionMapsPath) {
    return { ok: true, message: 'Skipping CUSTOM page file strategy (no composition maps path)', files: [] };
  }

  const pageMap = resolver.readPageMap(projectPath);
  if (pageMap.missing) {
    return {
      ok: false,
      message: 'CUSTOM page file strategy violations: 1',
      files: [`PAGE_MAP_MISSING: ${path.join(projectPath, '.page-map.json')}`],
    };
  }

  const customDir = path.join(compositionMapsPath, 'custom');
  if (!fs.existsSync(customDir)) {
    return { ok: true, message: 'No custom compositions directory — skipping', files: [] };
  }

  const violations = [];
  for (const file of walkFiles(customDir, '.json')) {
    const slug = path.relative(customDir, file).replace(/\.json$/, '').replace(/\\/g, '/');
    const read = readComposition(file);
    if (read.finding) {
      violations.push(read.finding);
      continue;
    }
    const composition = read.composition;
    if (!composition.page) {
      violations.push(`${slug}: custom composition has no page route — CUSTOM pages MUST have individual page files.`);
      continue;
    }
    const entry = resolver.entryForRoute(pageMap.entries, composition.page);
    if (!entry) {
      violations.push(`${slug}: no page-map entry for ${composition.page} — CUSTOM pages MUST have individual page files.`);
      continue;
    }
    const routeFile = resolver.routeFileFor(entry);
    if (routeFile.finding) {
      violations.push(`${slug}: ${routeFile.finding} — CUSTOM pages MUST have individual page files.`);
      continue;
    }
    if (routeFile.file.includes('[')) {
      violations.push(`${slug}: served by dynamic route ${routeFile.file} — CUSTOM pages MUST have individual page files.`);
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `CUSTOM page file strategy violations: ${violations.length}`
      : 'CUSTOM page file strategy verified — all custom pages have dedicated files',
  };
}

module.exports = { checkCompositionParity, checkOverflowCompliance, checkCustomPageFileStrategy };
