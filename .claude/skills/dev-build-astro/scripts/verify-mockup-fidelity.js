/**
 * Mockup Fidelity Verification (no deps)
 *
 * Requires stable `data-section="..."` markers in the mockup AND in each component root tag.
 * Verifies: per-section presence + tag name + id + class (class check normalizes whitespace).
 *
 * Usage:
 *   bun verify-mockup-fidelity.js <project-path> --mockup-path <path-to-mockup.html> [--strict]
 *
 * Exit codes:
 *   0 = pass (findings may exist)
 *   1 = fail (blocking mismatches)
 */

const fs = require('fs');
const path = require('path');

// Section Padding Ownership (Principle 5): section-edge padding utilities may be
// hoisted to/from the <section> wrapper. Strip them before class comparison so
// padding rearrangement doesn't trigger false fidelity errors.
const SECTION_PADDING_RE = /\b(py|pt|pb|px|pl|pr)-\S+/g;
function stripSectionPadding(cls) {
  if (!cls) return cls;
  return cls.replace(SECTION_PADDING_RE, '').replace(/\s+/g, ' ').trim() || null;
}

// Class token order is form, not function. Compare classes as a sorted token
// multiset so reordering is at most a finding, never a mismatch.
function normalizeClassTokens(cls) {
  if (!cls) return cls;
  return cls.split(/\s+/).sort().join(' ');
}

// Canonical component ID to root name normalizer.
// Three-prefix convention: comp-section-{root}, comp-block-{root}, comp-{root}.
// Strip prefix in specificity order, then strip -image suffix if present for alias matching.
function compIdToRoot(compId) {
  let id = compId;
  // Strip -image suffix first (image variants derive from the same root)
  const hadImage = id.endsWith('-image');
  if (hadImage) id = id.replace(/-image$/, '');
  // Strip prefix in specificity order (longest first)
  if (id.startsWith('comp-section-')) id = id.slice('comp-section-'.length);
  else if (id.startsWith('comp-block-')) id = id.slice('comp-block-'.length);
  else if (id.startsWith('comp-')) id = id.slice('comp-'.length);
  // Re-append -image so callers can detect image variants
  if (hadImage) id = id + '-image';
  return id;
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

const ALLOWED_CATEGORIES = [
  'atoms', 'content-blocks', 'form-elements', 'cards', 'heroes-banners',
  'navigation', 'feedback', 'data-display', 'layout', 'overlays',
];
const SECTION_SHAPE_ROLES = [
  'body-prose', 'list-items', 'callout', 'section-intro', 'faq', 'stats',
  'process-steps', 'cta', 'related-links', 'child-listing', 'client-gallery',
  'service-area-grid',
];
const SHAPE_OPTIONAL_CATEGORIES = ['atoms', 'navigation', 'form-elements', 'layout', 'overlays'];

function normalizeWhitespace(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value;
}

function parseJsonFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const sanitized = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
  return JSON.parse(sanitized);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const out = { projectPath: args[0] || '.', mockupPath: null, componentLibraryPath: null, strict: args.includes('--strict') };
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === '--mockup-path') out.mockupPath = args[i + 1];
    if (a === '--component-library-path') out.componentLibraryPath = args[i + 1];
  }
  return out;
}

function requiresConsumesShape(compId, entry) {
  if (!compId.startsWith('comp-section-') && !compId.startsWith('comp-block-')) return false;
  if (SHAPE_OPTIONAL_CATEGORIES.includes(entry.category)) return false;
  return entry.source === 'content' || Boolean(entry.contentArea) || Array.isArray(entry.consumes_shape);
}

// Quote-aware tag tokenizer. `<tag ...>` and `</tag>` tokens are resolved into
// elements with source ranges through an element stack, so descendant lookups
// (the comp-wrapper data-section root) match nested elements at any depth,
// e.g. <div data-section> inside <dl>. Comments are skipped as whole tokens.
function scanElements(source) {
  const elements = [];
  const stack = [];
  const re = /<!--[\s\S]*?-->|<(?:[^>"']|"[^"]*"|'[^']*')+>/g;
  let m;
  while ((m = re.exec(source)) !== null) {
    const tok = m[0];
    if (tok.startsWith('<!--') || tok.startsWith('<!') || tok.startsWith('<?')) continue;
    const close = /^<\/\s*([a-zA-Z][a-zA-Z0-9-]*)/.exec(tok);
    if (close) {
      const name = close[1].toLowerCase();
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === name) {
          for (let j = stack.length - 1; j >= i; j--) stack[j].end = m.index + tok.length;
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const open = /^<\s*([a-zA-Z][a-zA-Z0-9-]*)/.exec(tok);
    if (!open) continue;
    const el = { tag: open[1].toLowerCase(), start: m.index, end: m.index + tok.length, openTag: tok };
    elements.push(el);
    if (!/\/\s*>$/.test(tok)) stack.push(el);
  }
  return elements;
}

function attrValue(openTag, name) {
  const m = openTag.match(new RegExp('\\b' + name + '\\s*=\\s*(["\'])([\\s\\S]*?)\\1', 'i'));
  return m ? m[2] : null;
}

function extractCompSections(html) {
  const elements = scanElements(html);
  const sections = [];
  for (const el of elements) {
    const id = attrValue(el.openTag, 'id');
    if (id === null || !id.startsWith('comp-')) continue;
    sections.push({
      compId: id,
      tag: el.tag,
      class: normalizeWhitespace(attrValue(el.openTag, 'class')),
      openTag: el.openTag,
      start: el.start,
      end: el.end,
    });
  }
  return { sections, elements };
}

// Descendant elements carrying a data-section value inside a comp element's
// range. The comp element itself is excluded: the contract wraps the root in
// the comp-* element, it never marks the wrapper itself.
function descendantDataSections(el, elements) {
  const out = [];
  for (const e of elements) {
    if (e.start <= el.start || e.start >= el.end) continue;
    const value = attrValue(e.openTag, 'data-section');
    if (value !== null) {
      out.push({ value, tag: e.tag, class: normalizeWhitespace(attrValue(e.openTag, 'class')) });
    }
  }
  return out;
}

// data-section may sit on any tag: the component contract roots a comp-block
// on a <div> (recorded library comp-block-stat). Used for built components;
// the mockup lane keeps extractMarkers' header|section|footer rule.
function extractDataSections(source, sourceLabel) {
  const markers = [];
  for (const el of scanElements(source)) {
    const key = attrValue(el.openTag, 'data-section');
    if (key === null) continue;
    markers.push({
      sourceLabel,
      key,
      tag: el.tag,
      id: attrValue(el.openTag, 'id'),
      class: normalizeWhitespace(attrValue(el.openTag, 'class')),
      openTag: el.openTag,
      index: el.start,
    });
  }
  return markers;
}

function extractMarkers(source, sourceLabel) {
  const markers = [];
  const re = /<\s*(header|section|footer)\b[^>]*\bdata-section\s*=\s*(['"])([^'"]+)\2[^>]*>/gi;
  let m;
  while ((m = re.exec(source)) !== null) {
    const openTag = m[0];
    const tag = m[1].toLowerCase();
    const key = m[3];

    const classMatch = openTag.match(/\bclass\s*=\s*(['"])([\s\S]*?)\1/i);
    const idMatch = openTag.match(/\bid\s*=\s*(['"])([\s\S]*?)\1/i);

    markers.push({
      sourceLabel,
      key,
      tag,
      id: idMatch ? idMatch[2] : null,
      class: classMatch ? normalizeWhitespace(classMatch[2]) : null,
      openTag,
      index: m.index,
    });
  }
  return markers;
}

function uniqueByKey(items, label) {
  const map = new Map();
  const dupes = [];
  for (const item of items) {
    const prev = map.get(item.key);
    if (prev) dupes.push({ key: item.key, first: prev, second: item });
    else map.set(item.key, item);
  }
  return { map, dupes };
}

function main() {
  const { projectPath, mockupPath, componentLibraryPath, strict } = parseArgs(process.argv);
  if (!mockupPath) {
    console.error('ERROR: --mockup-path is required');
    process.exit(1);
  }

  const absProject = path.resolve(process.cwd(), projectPath);
  const absMockup = path.resolve(process.cwd(), mockupPath);
  const componentsDir = path.join(absProject, 'src', 'components');

  if (!fs.existsSync(absMockup)) {
    console.error(`ERROR: mockup file not found: ${absMockup}`);
    process.exit(1);
  }
  if (!fs.existsSync(componentsDir)) {
    console.error(`ERROR: components dir not found: ${componentsDir}`);
    process.exit(1);
  }

  const mockupHtml = fs.readFileSync(absMockup, 'utf8');
  const mockupMarkers = extractMarkers(mockupHtml, absMockup);
  if (mockupMarkers.length === 0) {
    console.error(`ERROR: no data-section markers found in mockup: ${absMockup}`);
    console.error('Add data-section="..." to each top-level header/section/footer.');
    process.exit(1);
  }

  const { map: mockupByKey, dupes: mockupDupes } = uniqueByKey(mockupMarkers, 'mockup');
  if (mockupDupes.length > 0) {
    console.error('ERROR: duplicate data-section keys in mockup:');
    for (const d of mockupDupes) console.error(`- ${d.key}`);
    process.exit(1);
  }

  const astroFiles = walkFiles(componentsDir, '.astro');
  const componentMarkers = [];

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf8');

    // Block dynamic data-section usage (breaks deterministic verification)
    if (/\bdata-section\s*=\s*\{[\s\S]*?\}/i.test(content)) {
      componentMarkers.push({ key: '__INVALID_DYNAMIC__', tag: null, id: null, class: null, file, openTag: null });
      continue;
    }

    const markers = extractDataSections(content, file);
    if (markers.length === 0) continue;
    if (markers.length > 1) {
      // One section per component is the framework contract; multiple markers implies drift/merge.
      console.error(`ERROR: multiple data-section markers found in component: ${file}`);
      for (const mk of markers) console.error(`- ${mk.key} (${mk.tag})`);
      process.exit(1);
    }
    componentMarkers.push({ ...markers[0], file });
  }

  const { map: componentByKey, dupes: componentDupes } = uniqueByKey(componentMarkers.filter(m => m.key && !m.key.startsWith('__INVALID_')), 'components');
  if (componentDupes.length > 0) {
    console.error('ERROR: duplicate data-section keys across components:');
    for (const d of componentDupes) console.error(`- ${d.key}: ${d.first.sourceLabel} and ${d.second.sourceLabel}`);
    process.exit(1);
  }

  // Block any dynamic data-section usage
  const dynamicFiles = componentMarkers.filter(m => m.key === '__INVALID_DYNAMIC__').map(m => m.file);
  if (dynamicFiles.length > 0) {
    console.error('ERROR: dynamic data-section usage found (must be a literal string):');
    for (const f of dynamicFiles) console.error(`- ${f}`);
    process.exit(1);
  }

  const errors = [];
  const warnings = [];
  const findings = [];

  // Mockup -> component checks
  for (const [key, mock] of mockupByKey.entries()) {
    const comp = componentByKey.get(key);
    if (!comp) {
      errors.push(`Missing component for mockup data-section="${key}"`);
      continue;
    }

    if (mock.tag !== comp.tag) {
      errors.push(`Tag mismatch for "${key}": mockup <${mock.tag}> vs component <${comp.tag}> (${comp.sourceLabel})`);
    }

    if ((mock.id || null) !== (comp.id || null)) {
      errors.push(`id mismatch for "${key}": mockup id="${mock.id || ''}" vs component id="${comp.id || ''}" (${comp.sourceLabel})`);
    }

    const mockClass = mock.class || null;
    const compClass = comp.class || null;
    const mockStripped = stripSectionPadding(mockClass);
    const compStripped = stripSectionPadding(compClass);
    if (mockStripped !== compStripped) {
      const kind = normalizeClassTokens(mockStripped) === normalizeClassTokens(compStripped)
        ? 'class order differs'
        : 'class mismatch';
      findings.push(`${kind} for "${key}": mockup class="${mockClass || ''}" vs component class="${compClass || ''}" (${comp.sourceLabel})`);
    }
  }

  // Components that don't exist in the mockup (usually a drift/merge signal)
  for (const [key, comp] of componentByKey.entries()) {
    if (!mockupByKey.has(key)) {
      const msg = `Component has data-section="${key}" but mockup does not (${comp.sourceLabel})`;
      findings.push(msg);
    }
  }

  // Component library cross-reference (optional)
  let libraryCompCount = 0;
  let mapData = null;
  if (componentLibraryPath) {
    const absLibrary = path.resolve(process.cwd(), componentLibraryPath);
    if (!fs.existsSync(absLibrary)) {
      console.error(`ERROR: component library file not found: ${absLibrary}`);
      process.exit(1);
    }

    const libraryHtml = fs.readFileSync(absLibrary, 'utf8');
    const { sections: compSections, elements: libraryElements } = extractCompSections(libraryHtml);
    libraryCompCount = compSections.length;

    if (compSections.length === 0) {
      warnings.push(`No comp-* sections found in component library: ${absLibrary}`);
    } else {
      // For each comp-* section, check if a corresponding component exists with matching structure
      for (const lib of compSections) {
        // Look for components whose data-section key relates to the comp-* id
        // Three-prefix convention: comp-section-{root}, comp-block-{root}, comp-{root}
        // Strip prefix in specificity order to derive the root (data-section value)
        const sectionKey = compIdToRoot(lib.compId);
        let comp = componentByKey.get(sectionKey);
        let isAliasMatch = false;

        // Image variant matching: comp-section-{root}-image maps to data-section="{root}"
        // (dev skill builds EITHER base or image version, both are valid)
        if (!comp && sectionKey.endsWith('-image')) {
          const baseKey = sectionKey.replace(/-image$/, '');
          comp = componentByKey.get(baseKey);
          if (comp) isAliasMatch = true;
        }
        // Reverse: base comp also matches data-section="{root}-image" (dev chose image variant)
        if (!comp) {
          comp = componentByKey.get(sectionKey + '-image');
          if (comp) isAliasMatch = true;
        }

        if (!comp) {
          // In strict mode, unmatched library components are errors (library/component drift)
          // In non-strict mode, they are informational warnings
          const msg = `Library comp-* "${lib.compId}" has no matching data-section component`;
          findings.push(msg);
          continue;
        }

        // Skip tag/class checks for alias matches (base ↔ image variant).
        // The dev skill intentionally builds only ONE variant, so comparing the
        // library's image variant layout against the built base variant (or vice
        // versa) would produce false mismatches. Only enforce equality on directly
        // matched variant keys.
        if (isAliasMatch) {
          continue;
        }

        // The contract puts comp-* ids on a div.comp-wrapper showcase container
        // around the real root (design-create-components kit/contracts.md): the
        // authority is the descendant carrying data-section="<root>", never the
        // wrapper's own tag or showcase classes. Elements without the
        // comp-wrapper class keep the legacy direct comparison.
        let libTag = lib.tag;
        let libClass = lib.class;
        const isWrapped = (lib.class || '').split(/\s+/).includes('comp-wrapper');
        if (isWrapped) {
          const roots = descendantDataSections(lib, libraryElements).filter((d) => d.value === sectionKey);
          if (roots.length === 0) {
            errors.push(`Library authority: missing root "${sectionKey}" inside "${lib.compId}"`);
            continue;
          }
          if (roots.length > 1) {
            errors.push(`Library authority: ambiguous root "${sectionKey}" inside "${lib.compId}" (${roots.length} matches)`);
            continue;
          }
          libTag = roots[0].tag;
          libClass = roots[0].class;
        }

        // Verify tag match
        if (libTag !== comp.tag) {
          errors.push(`Library authority: tag mismatch for "${lib.compId}": library <${libTag}> vs component <${comp.tag}> (${comp.sourceLabel})`);
        }

        // Verify class match (library is authoritative; section padding excluded per Principle 5)
        const libStripped = stripSectionPadding(libClass);
        const compLibStripped = stripSectionPadding(comp.class);
        if (libStripped !== compLibStripped) {
          const kind = normalizeClassTokens(libStripped) === normalizeClassTokens(compLibStripped)
            ? 'class order differs'
            : 'class mismatch';
          const compTokens = new Set((compLibStripped || '').split(/\s+/));
          const missingRequiredClass = (libStripped || '').split(/\s+/).some((token) => token && !compTokens.has(token));
          (isWrapped && missingRequiredClass ? errors : findings).push(`Library authority: ${kind} for "${lib.compId}": library class="${libClass || ''}" vs component class="${comp.class || ''}" (${comp.sourceLabel})`);
        }
      }
    }

    // _component-map.json validation (co-located with library HTML)
    const mapPath = path.join(path.dirname(absLibrary), '_component-map.json');
    if (fs.existsSync(mapPath)) {
      try {
        mapData = parseJsonFile(mapPath);
      } catch (e) {
        errors.push(`Failed to parse _component-map.json: ${e.message}`);
      }

      if (mapData) {
        // Validate schema
        if (mapData['$schema'] !== 'component-map-v1') {
          errors.push(`_component-map.json: expected $schema "component-map-v1", got "${mapData['$schema'] || '(missing)'}"`);
        }

        const components = mapData.components || {};
        const statusCounts = { matched: 0, inline: 0, 'needs-creation': 0 };
        const sourceCounts = { variant: 0, content: 0, ia: 0 };
        const ALLOWED_STATUSES = ['matched', 'inline', 'needs-creation'];
        const ALLOWED_SOURCES = ['variant', 'content', 'ia'];
        const categoryCounts = {};
        const invalidCategories = [];

        for (const [compId, entry] of Object.entries(components)) {
          // Count and validate statuses
          if (entry.status in statusCounts) {
            statusCounts[entry.status]++;
          } else {
            errors.push(`_component-map.json: "${compId}" has unknown status "${entry.status}" (allowed: ${ALLOWED_STATUSES.join(', ')})`);
          }

          // Validate source field
          if (entry.source) {
            if (ALLOWED_SOURCES.includes(entry.source)) {
              sourceCounts[entry.source]++;
            } else {
              errors.push(`_component-map.json: "${compId}" has unknown source "${entry.source}" (allowed: ${ALLOWED_SOURCES.join(', ')})`);
            }
          } else {
            errors.push(`_component-map.json: "${compId}" has no source field (required: "variant", "content", or "ia")`);
          }

          // Strict mode: fail on needs-creation
          if (strict && entry.status === 'needs-creation') {
            errors.push(`_component-map.json: "${compId}" has status "needs-creation" (all components must be built in strict mode)`);
          }

          // Strict mode: fail on matched with missing astroComponent
          if (strict && entry.status === 'matched' && (!entry.astroComponent || entry.astroComponent.trim() === '')) {
            errors.push(`_component-map.json: "${compId}" has status "matched" but astroComponent is missing/empty`);
          }

          // Validate category against allowed list
          if (entry.category) {
            if (!ALLOWED_CATEGORIES.includes(entry.category)) {
              invalidCategories.push({ compId, category: entry.category });
              errors.push(`_component-map.json: "${compId}" has invalid category "${entry.category}" (allowed: ${ALLOWED_CATEGORIES.join(', ')})`);
            } else {
              categoryCounts[entry.category] = (categoryCounts[entry.category] || 0) + 1;
            }
          } else {
            warnings.push(`_component-map.json: "${compId}" has no category assigned`);
          }

          if (requiresConsumesShape(compId, entry)) {
            if (!Array.isArray(entry.consumes_shape) || entry.consumes_shape.length === 0) {
              errors.push(`COMPONENT_SHAPE_UNDECLARED: _component-map.json "${compId}" must declare consumes_shape: string[] with public section roles`);
            } else {
              for (const role of entry.consumes_shape) {
                if (role === 'unknown' || !SECTION_SHAPE_ROLES.includes(role)) {
                  errors.push(`COMPONENT_SHAPE_UNDECLARED: _component-map.json "${compId}" has unresolved consumes_shape "${role}"`);
                }
              }
            }
          }
        }

        // Store for report
        mapData._statusCounts = statusCounts;
        mapData._sourceCounts = sourceCounts;
        mapData._categoryCounts = categoryCounts;
        mapData._totalComponents = Object.keys(components).length;
      }
    } else {
      warnings.push(`_component-map.json not found co-located with library at: ${mapPath}`);
    }
  }

  // Report
  console.log('========================================');
  console.log('Mockup Fidelity Verification Report');
  console.log('========================================');
  console.log(`Project: ${absProject}`);
  console.log(`Mockup:  ${absMockup}`);
  if (componentLibraryPath) console.log(`Library: ${path.resolve(process.cwd(), componentLibraryPath)}`);
  console.log(`Mode:    ${strict ? 'strict' : 'normal'}`);
  console.log(`Mockup sections: ${mockupByKey.size}`);
  console.log(`Component sections: ${componentByKey.size}`);
  if (componentLibraryPath) console.log(`Library comp-* sections: ${libraryCompCount}`);
  if (mapData) {
    console.log(`Component map: ${mapData._totalComponents} entries`);
    console.log(`  Status: matched=${mapData._statusCounts.matched}, inline=${mapData._statusCounts.inline}, needs-creation=${mapData._statusCounts['needs-creation']}`);
    console.log(`  Source: variant=${mapData._sourceCounts.variant}, content=${mapData._sourceCounts.content}, ia=${mapData._sourceCounts.ia}`);
    const catEntries = Object.entries(mapData._categoryCounts).sort((a, b) => a[0].localeCompare(b[0]));
    if (catEntries.length > 0) {
      console.log(`  Categories: ${catEntries.map(([k, v]) => `${k}=${v}`).join(', ')}`);
    }
  }
  console.log('');

  if (warnings.length > 0) {
    console.log('[WARN]');
    for (const w of warnings) console.log(`- ${w}`);
    console.log('');
  }

  if (findings.length > 0) {
    console.log('[FINDING]');
    for (const f of findings) console.log(`- ${f}`);
    console.log('');
  }

  if (errors.length > 0) {
    console.log('[FAIL]');
    for (const e of errors) console.log(`- ${e}`);
    process.exit(1);
  }

  console.log('[PASS] Mockup fidelity checks passed');
  process.exit(0);
}

if (require.main === module) {
  main();
}
