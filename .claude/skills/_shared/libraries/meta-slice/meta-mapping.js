function normalizeRouteKey(route) {
  const withoutFragment = route.split('#')[0];
  const withLeadingSlash = withoutFragment.startsWith('/') ? withoutFragment : `/${withoutFragment}`;
  const lower = withLeadingSlash.toLowerCase();
  return lower.length > 1 ? lower.replace(/\/+$/, '') : lower;
}

function splitMarkdownRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
}

function cleanFieldName(value) {
  return value.replace(/\*/g, '').trim().toLowerCase();
}

function parseQuickReferenceTable(lines, startIndex, records) {
  for (let index = startIndex + 2; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim().startsWith('|')) return;
    const cells = splitMarkdownRow(line);
    if (cells.length < 3) continue;
    records.set(normalizeRouteKey(cells[0]), {
      route: cells[0],
      title: cells[1],
      description: cells[2],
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
    records.set(routeKey, {
      route: existing ? existing.route : current.route,
      title: existing && existing.title ? existing.title : current.title || '',
      description: existing && existing.description ? existing.description : current.description || '',
      primary_keyword: current.primary_keyword || (existing ? existing.primary_keyword : '') || ''
    });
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
  normalizeRouteKey
};
