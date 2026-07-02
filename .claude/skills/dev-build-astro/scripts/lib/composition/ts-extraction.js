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

module.exports = { extractTsCompositionSections, extractTsDataKeys };
