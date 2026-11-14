const fs = require('node:fs');
const path = require('node:path');

const BINDINGS_FILE = '.page-bindings.json';
const PAGE_MAP_FILE = '.page-map.json';

function bindingsInvalid(detail) {
  return new Error(`PAGE_MAP_BINDINGS_INVALID: ${detail}`);
}

function entryInvalid(index, detail) {
  return bindingsInvalid(`entry ${index}: ${detail}`);
}

function assertEntryShape(entry, index) {
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
    throw entryInvalid(index, 'not an object');
  }
  if (typeof entry.route !== 'string' || entry.route.length === 0) {
    throw entryInvalid(index, 'route must be a non-empty string');
  }
  if (entry.unit_id !== null && typeof entry.unit_id !== 'string') {
    throw entryInvalid(index, 'unit_id must be a string or null');
  }
  if (entry.data_file !== null && typeof entry.data_file !== 'string') {
    throw entryInvalid(index, 'data_file must be a string or null');
  }
  if (entry.template !== null && typeof entry.template !== 'string') {
    throw entryInvalid(index, 'template must be a string or null');
  }
  if (!Array.isArray(entry.sources) || entry.sources.some((source) => typeof source !== 'string')) {
    throw entryInvalid(index, 'sources must be an array of strings');
  }
}

// Same rule as _shared/scripts/route-key.ts, carried inline because this
// file is copied into client sites where that path does not exist.
function routeKey(route) {
  const key = route.replace(/\/+$/, '');
  return key === '' ? '/' : key;
}

function pageSources(entry) {
  return Array.from(new Set(entry.sources.filter((source) => source.startsWith('src/pages/')))).sort();
}

function sameOwner(left, right) {
  const leftPages = pageSources(left);
  const rightPages = pageSources(right);
  const samePages =
    leftPages.length > 0 &&
    leftPages.length === rightPages.length &&
    leftPages.every((source, index) => source === rightPages[index]);
  const unitIds = (left.unit_id === null ? 0 : 1) + (right.unit_id === null ? 0 : 1);
  return samePages && unitIds <= 1;
}

function readBindings(projectRoot) {
  const bindingsPath = path.join(projectRoot, BINDINGS_FILE);
  let raw;
  try {
    raw = fs.readFileSync(bindingsPath, 'utf8');
  } catch {
    throw bindingsInvalid(`cannot read ${bindingsPath}`);
  }
  let bindings;
  try {
    bindings = JSON.parse(raw);
  } catch (error) {
    throw bindingsInvalid(`${bindingsPath}: ${error.message}`);
  }
  if (!Array.isArray(bindings)) {
    throw bindingsInvalid(`${bindingsPath}: top level must be an array`);
  }
  bindings.forEach(assertEntryShape);
  return bindings;
}

function writePageMap(projectRoot) {
  const bindings = readBindings(projectRoot);
  const byRoute = new Map();
  for (const entry of bindings) {
    const key = routeKey(entry.route);
    const group = byRoute.get(key);
    if (group === undefined) {
      byRoute.set(key, [entry]);
      continue;
    }
    const other = group.find((candidate) => !sameOwner(candidate, entry));
    if (other !== undefined) {
      throw bindingsInvalid(
        'routes ' + other.route + ' and ' + entry.route + ' are bound by different owners (sources ' +
          JSON.stringify(other.sources) + ' vs ' + JSON.stringify(entry.sources) + ', data files ' +
          other.data_file + ' vs ' + entry.data_file + ')'
      );
    }
    group.push(entry);
  }
  const sorted = bindings
    .slice()
    .sort((left, right) => (left.route < right.route ? -1 : left.route > right.route ? 1 : 0))
    .map((entry) => ({
      route: entry.route,
      unit_id: entry.unit_id,
      data_file: entry.data_file,
      template: entry.template,
      sources: entry.sources,
    }));
  const mapPath = path.join(projectRoot, PAGE_MAP_FILE);
  fs.writeFileSync(mapPath, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
  return mapPath;
}

writePageMap.writePageMap = writePageMap;
writePageMap.readBindings = readBindings;
writePageMap.routeKey = routeKey;

module.exports = writePageMap;

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length !== 1 || args[0] === '--help' || args[0] === '-h') {
    process.stderr.write('usage: node pattern-page-map-writer.cjs <project-root>\n');
    process.exit(2);
  }
  try {
    const mapPath = writePageMap(args[0]);
    process.stdout.write(`page-map-writer: wrote ${mapPath}\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
