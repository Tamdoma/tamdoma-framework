const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { loadComponentMap } = require('../component-map.js');
const { splitFrontmatter } = require('./scan-helpers.js');
const resolver = require('./composition-page-map-resolver.js');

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

// Component-map key for an entry object (used to tell whether an extra import
// resolves to a known component).
function componentIdOf(entry, components) {
  return Object.keys(components).find((id) => components[id] === entry) || null;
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
  if (!compositionMapsPath || !fs.existsSync(compositionMapsPath)) {
    return { ok: true, message: 'Composition maps not provided — skipped', files: [] };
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
    const pageContent = fs.readFileSync(fileAbs, 'utf8');
    const imports = resolver.pageImports(fileAbs);
    const renderOrder = extractRenderOrder(pageContent);
    const usedIds = new Set();

    // Order is defined on a file serving one composition. A route file
    // serving several template families gets presence checks only.
    if (unitList.length > 1) {
      console.log(`  [WARN] ${file}: route file serves multiple template families (${unitList.map((u) => u.name).join(', ')}) — section order unchecked, presence verified only`);
    }

    for (const unit of unitList) {
      const sorted = [...unit.sections].sort((a, b) => (a.order || 0) - (b.order || 0));
      const expected = [];

      for (const section of sorted) {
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
        const id = componentIdOf(resolved, components);
        if (id) usedIds.add(id);
        const imp = imports.find((i) => resolver.matchComponent(i.resolved, resolved.astroComponent));
        if (!imp) {
          violations.push(`${unit.name}: missing import for ${section.component} (resolved component ${resolved.astroComponent})`);
          continue;
        }
        expected.push({ component: section.component, local: imp.local });
      }

      if (unitList.length > 1) continue;
      const locals = expected.map((e) => e.local);
      const relevant = renderOrder.filter((tag) => locals.includes(tag));
      if (relevant.length !== expected.length) {
        violations.push(`${unit.name}: Render count mismatch — composition has ${expected.length} sections, page renders ${relevant.length} matching components`);
      } else {
        for (let i = 0; i < expected.length; i++) {
          if (relevant[i] !== expected[i].local) {
            violations.push(`${unit.name}: Order mismatch at position ${i + 1} — composition expects ${expected[i].component} but page renders ${relevant[i]}`);
          }
        }
      }
    }

    for (const imp of imports) {
      if (imp.resolved && imp.resolved.finding) {
        violations.push(`${file}: import source not resolvable — ${imp.specifier}`);
        continue;
      }
      const hit = Object.entries(components).find(([, entry]) =>
        entry.astroComponent && entry.status !== 'inline' && resolver.matchComponent(imp.resolved, entry.astroComponent));
      if (hit && !usedIds.has(hit[0]) && !WRAPPER_NAMES.has(imp.local)) {
        violations.push(`${file}: extra imported component ${imp.local} (${hit[0]}) not in composition sections`);
      }
    }
  }

  if (violations.length > 0) {
    return { ok: false, message: `Composition parity violations found: ${violations.length}`, files: violations };
  }
  return { ok: true, message: 'Composition map parity verified', files: [] };
}

/**
 * Extract component render order from an Astro page file.
 * Parses the template body (after ---) for <ComponentName tags.
 */
function extractRenderOrder(pageContent) {
  const parts = pageContent.split('---');
  const templateBody = parts.length >= 3 ? parts.slice(2).join('---') : pageContent;

  const tagPattern = /<([A-Z][A-Za-z0-9]+)/g;
  const renderOrder = [];
  let match;
  while ((match = tagPattern.exec(templateBody)) !== null) {
    renderOrder.push(match[1]);
  }
  return renderOrder;
}

// Check 17: Overflow compliance (BLOCKING when composition_maps_path provided)
//
// For each overflow-triggering section (section overflow:true, or the
// component-map contentArea maxParagraphs/overflow), the paragraph-split
// pattern and strategy markup must exist in the route file OR in the section's
// resolved component file (the page import matching astroComponent). The md()
// sanitization sub-check scans both files' frontmatter. Missing page-map
// entries and missing route/component files are named findings, never skipped.
function checkOverflowCompliance(projectPath, compositionMapsPath, componentLibraryPath, mockupPath) {
  if (!compositionMapsPath || !fs.existsSync(compositionMapsPath)) {
    return { ok: true, message: 'Composition maps not provided — overflow check skipped', files: [] };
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
    const pageContent = fs.readFileSync(fileAbs, 'utf8');
    const imports = resolver.pageImports(fileAbs);
    const unresolvable = imports.find((i) => i.resolved && i.resolved.finding);
    if (unresolvable) {
      violations.push({ file, section: '-', issue: `import source not resolvable — ${unresolvable.specifier}` });
    }

    // Frontmatter sources scanned by the md() sub-check: the route file plus
    // the component files resolved for its overflow sections.
    const frontmatterSources = [pageContent];

    for (const section of sections) {
      const compId = section.component || '-';
      let componentContent = null;

      if (section.component) {
        const resolved = resolver.sectionComponent(section.component, section, components);
        if (resolved.finding) {
          violations.push({ file, section: compId, issue: `${resolved.finding} — ${resolved.component}` });
          continue;
        }
        if (resolved.marker !== 'inline') {
          const imp = imports.find((i) => resolver.matchComponent(i.resolved, resolved.astroComponent));
          if (imp) {
            componentContent = fs.readFileSync(imp.resolved, 'utf8');
            frontmatterSources.push(componentContent);
          }
        }
      }

      const bodies = componentContent === null ? [pageContent] : [pageContent, componentContent];
      const hasSplit = bodies.some((body) => /\.split\(\s*\/\\n\\n/.test(body) || /\.split\(\s*\/\n\n/.test(body));
      if (!hasSplit) {
        violations.push({
          file,
          section: compId,
          issue: `No paragraph split pattern found — overflow section "${compId}" requires content partitioning`,
        });
      }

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

    const bareOverflowHtml = /set:html\s*=\s*\{\s*overflow(?:Html|Content)\s*\}/;
    const overflowVarAssignment = /(?:overflow(?:Html|Content))\s*=\s*(?:.*md\(|.*\?\s*md\()/;
    if (frontmatterSources.some((content) => bareOverflowHtml.test(content))
        && !frontmatterSources.some((content) => overflowVarAssignment.test(splitFrontmatter(content).frontmatter))) {
      violations.push({
        file,
        section: '-',
        issue: 'Overflow content variable used in set:html but not created via md() — sanitization violation',
      });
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
