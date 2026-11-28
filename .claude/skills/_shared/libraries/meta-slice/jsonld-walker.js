// Shared JSON-LD walker: the one home for locating ld+json script blocks in
// built HTML, parsing them, and collecting every object in the document order
// walk. verify-schema-conformance.js imports these; test-verify's
// verify-schema-required.ts reads them through a createRequire typed seam.

function jsonLdNodes(root) {
  return root.querySelectorAll('script').filter((node) => (
    (node.getAttribute('type') || '').toLowerCase() === 'application/ld+json'
  ));
}

function parseJsonLd(node, route) {
  const raw = node.text.replace(/<\\\/script>/gi, '</script>');
  try {
    return JSON.parse(raw);
  } catch (error) {
    return {
      finding: `SCHEMA_JSONLD_PARSE:${route}:${error.message}`
    };
  }
}

function arrayFromType(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') return [value];
  return [];
}

function collectObjects(value, objects) {
  if (Array.isArray(value)) {
    for (const item of value) collectObjects(item, objects);
    return objects;
  }
  if (!value || typeof value !== 'object') return objects;

  objects.push(value);
  for (const child of Object.values(value)) {
    collectObjects(child, objects);
  }
  return objects;
}

module.exports = { jsonLdNodes, parseJsonLd, arrayFromType, collectObjects };
