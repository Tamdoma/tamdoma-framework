class MetaMappingError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'MetaMappingError';
    this.code = code;
  }
}

function normalizeRouteKey(route) {
  const unquoted = route.replace(/^`|`$/g, '');
  const withoutFragment = unquoted.split('#')[0];
  const withLeadingSlash = withoutFragment.startsWith('/') ? withoutFragment : `/${withoutFragment}`;
  const lower = withLeadingSlash.toLowerCase();
  return lower.length > 1 ? lower.replace(/\/+$/, '') : lower;
}

function splitMarkdownRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells = [];
  let cell = '';
  for (let index = 0; index < trimmed.length; index += 1) {
    const char = trimmed[index];
    if (char === '\\' && index + 1 < trimmed.length) {
      cell += trimmed[index + 1];
      index += 1;
      continue;
    }
    if (char === '|') {
      cells.push(cell.trim());
      cell = '';
      continue;
    }
    cell += char;
  }
  cells.push(cell.trim());
  return cells;
}

function cleanFieldName(value) {
  return value.replace(/\*/g, '').trim().toLowerCase();
}

function parseQuickReferenceTable(lines, startIndex, records) {
  const h1Index = splitMarkdownRow(lines[startIndex]).findIndex(cell => cell.toLowerCase() === 'h1');
  if (h1Index === -1) {
    throw new MetaMappingError('META_MAPPING_H1_MISSING', 'Quick Reference Table has no H1 column; rerun seo-planning');
  }
  for (let index = startIndex + 2; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim().startsWith('|')) return;
    const cells = splitMarkdownRow(line);
    if (cells.length < 3) continue;
    records.set(normalizeRouteKey(cells[0]), {
      route: cells[0],
      title: cells[1],
      description: cells[2],
      h1: cells[h1Index] || '',
      primary_keyword: ''
    });
  }
}

function parsePageMappingTables(lines, records) {
  let current = {};
  const commit = () => {
    if (!current.route) return;
    const routeKey = normalizeRouteKey(current.route);
    const existing = records.get(routeKey);
    if (existing) {
      records.set(routeKey, {
        route: existing.route,
        title: existing.title || current.title || '',
        description: existing.description || current.description || '',
        h1: existing.h1 || current.h1 || '',
        primary_keyword: current.primary_keyword || existing.primary_keyword || ''
      });
    }
    current = {};
  };

  for (const line of lines) {
    if (line.startsWith('### ')) commit();
    if (!line.trim().startsWith('|')) continue;
    const cells = splitMarkdownRow(line);
    if (cells.length < 2) continue;
    const field = cleanFieldName(cells[0]);
    if (field === 'url') current.route = cells[1];
    if (field === 'title tag') current.title = cells[1];
    if (field === 'meta description') current.description = cells[1];
    if (field === 'h1') current.h1 = cells[1];
    if (field === 'target keyword') current.primary_keyword = cells[1];
  }
  commit();
}

function parseMetaMapping(markdown) {
  const lines = markdown.split(/\r?\n/);
  const records = new Map();
  const quickReferenceIndex = lines.findIndex(line => {
    const normalized = line.toLowerCase();
    return normalized.includes('| page url |') && normalized.includes('| title tag |') && normalized.includes('| meta description |');
  });

  if (quickReferenceIndex !== -1) parseQuickReferenceTable(lines, quickReferenceIndex, records);
  parsePageMappingTables(lines, records);

  return records;
}

module.exports = {
  parseMetaMapping,
  normalizeRouteKey,
  MetaMappingError
};
