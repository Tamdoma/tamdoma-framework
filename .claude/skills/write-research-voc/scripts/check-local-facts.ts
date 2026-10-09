// Checks a facts/local.md file against the "Facts file format" in
// write-research-voc/libraries/local-facts.md.
//
// Usage: bun check-local-facts.ts <path>
// Exit 0 printing `usable`, then one `NO_AREA_FACTS <place>` line per scope place with no entry.
// Exit 1 printing `check-local-facts: <CODE>: <detail>` on stderr for any invalid file.
import { existsSync, readFileSync } from 'fs';
import { CORE_SCHEMA, YAMLException, load } from 'js-yaml';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';

export type AreaFactType = 'history' | 'landmark' | 'neighbourhood' | 'community' | 'geography' | 'market';
export type ScopePlace = { place: string; location: string | null; source_path: string; folder_text: string };
export type AreaEntry = { id: string; place: string; type: AreaFactType; statement: string; excerpt: string; context: string;
  url: string; retrieved: string; subject: string; qualifications: { place: string; time: string } };
export type OwnerConflict = { place: string; subject: string; owner_value: string; owner_source: string;
  outside_value: string; outside_url: string; retrieved: string };
export type LocalFacts = { built: string; route: 'local'; scope: { places: ScopePlace[] };
  sources_tried: { place: string; source: string; url: string; result: 'found' | 'none' | 'blocked'; reason: string }[];
  conflicts: OwnerConflict[]; entries: AreaEntry[] };

export type LocalFactsCode =
  | 'FILE_MISSING'
  | 'NO_FRONTMATTER'
  | 'FRONTMATTER_INVALID'
  | 'FIELD_MISSING'
  | 'PLACE_UNKNOWN'
  | 'UNKNOWN_TYPE'
  | 'DUPLICATE_ID'
  | 'URL_NOT_HTTPS'
  | 'ENTRY_FIELD_MISSING'
  | 'CONFLICT_FIELD_MISSING'
  | 'NO_PLACES'
  | 'INVISIBLE_CHARACTER';

export class LocalFactsError extends Error {
  constructor(readonly code: LocalFactsCode, readonly detail: string) {
    super(`${code}: ${detail}`);
  }
}

const AREA_FACT_TYPES: readonly AreaFactType[] = ['history', 'landmark', 'neighbourhood', 'community', 'geography', 'market'];
const RESULTS = ['found', 'none', 'blocked'] as const;
// The save retypes the checked draft in one Write, which silently turns these into plain spaces or drops them.
const INVISIBLE = /[\u00A0\u1680\u2000-\u200F\u2028\u2029\u202F\u205F\u2060\u3000\uFEFF]/;

type Yaml = ReturnType<typeof load>;
type YamlRecord = Record<string, Yaml>;

const isRecord = (value: Yaml): value is YamlRecord => typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: Yaml): value is string => typeof value === 'string' && value.trim() !== '';

const oneOf = <T extends string>(values: readonly T[], value: string): value is T => (values as readonly string[]).includes(value);

function recordAt(value: Yaml, code: LocalFactsCode, where: string): YamlRecord {
  if (!isRecord(value)) throw new LocalFactsError(code, `${where} must be a mapping`);
  return value;
}

function textAt(record: YamlRecord, field: string, code: LocalFactsCode, where: string): string {
  const value = record[field];
  if (!isText(value)) throw new LocalFactsError(code, `${where}.${field} is missing or blank`);
  return value;
}

function listAt(value: Yaml, code: LocalFactsCode, where: string): Yaml[] {
  if (!Array.isArray(value)) throw new LocalFactsError(code, `${where} must be a list`);
  return value;
}

function parsePlace(value: Yaml, index: number): ScopePlace {
  const where = `scope.places[${index}]`;
  const row = recordAt(value, 'FIELD_MISSING', where);
  const location = row.location;
  if (location !== null && !isText(location)) throw new LocalFactsError('FIELD_MISSING', `${where}.location must be a non-blank string or null`);
  return {
    place: textAt(row, 'place', 'FIELD_MISSING', where),
    location,
    source_path: textAt(row, 'source_path', 'FIELD_MISSING', where),
    folder_text: textAt(row, 'folder_text', 'FIELD_MISSING', where)
  };
}

function parsePlaces(value: Yaml): ScopePlace[] {
  const places = listAt(recordAt(value, 'FIELD_MISSING', 'scope').places, 'FIELD_MISSING', 'scope.places');
  if (places.length === 0) throw new LocalFactsError('NO_PLACES', 'scope.places is empty');
  return places.map(parsePlace);
}

function parseSourceTried(value: Yaml, index: number): LocalFacts['sources_tried'][number] {
  const where = `sources_tried[${index}]`;
  const row = recordAt(value, 'FIELD_MISSING', where);
  const result = textAt(row, 'result', 'FIELD_MISSING', where);
  if (!oneOf(RESULTS, result)) throw new LocalFactsError('FIELD_MISSING', `${where}.result "${result}" is not one of ${RESULTS.join('|')}`);
  return {
    place: textAt(row, 'place', 'FIELD_MISSING', where),
    source: textAt(row, 'source', 'FIELD_MISSING', where),
    url: textAt(row, 'url', 'FIELD_MISSING', where),
    result,
    reason: textAt(row, 'reason', 'FIELD_MISSING', where)
  };
}

function parseConflict(value: Yaml, index: number): OwnerConflict {
  const where = `conflicts[${index}]`;
  const row = recordAt(value, 'CONFLICT_FIELD_MISSING', where);
  const field = (name: string): string => textAt(row, name, 'CONFLICT_FIELD_MISSING', where);
  return {
    place: field('place'),
    subject: field('subject'),
    owner_value: field('owner_value'),
    owner_source: field('owner_source'),
    outside_value: field('outside_value'),
    outside_url: field('outside_url'),
    retrieved: field('retrieved')
  };
}

function parseEntry(value: Yaml, index: number, places: ReadonlySet<string>): AreaEntry {
  const where = `entries[${index}]`;
  const row = recordAt(value, 'ENTRY_FIELD_MISSING', where);
  const field = (name: string): string => textAt(row, name, 'ENTRY_FIELD_MISSING', where);
  const qualifications = recordAt(row.qualifications, 'ENTRY_FIELD_MISSING', `${where}.qualifications`);
  const entry = {
    id: field('id'),
    place: field('place'),
    type: field('type'),
    statement: field('statement'),
    excerpt: field('excerpt'),
    context: field('context'),
    url: field('url'),
    retrieved: field('retrieved'),
    subject: field('subject'),
    qualifications: {
      place: textAt(qualifications, 'place', 'ENTRY_FIELD_MISSING', `${where}.qualifications`),
      time: textAt(qualifications, 'time', 'ENTRY_FIELD_MISSING', `${where}.qualifications`)
    }
  };
  const type = entry.type;
  if (!oneOf(AREA_FACT_TYPES, type)) throw new LocalFactsError('UNKNOWN_TYPE', `${where}.type "${type}" is not one of ${AREA_FACT_TYPES.join('|')}`);
  if (!places.has(entry.place)) throw new LocalFactsError('PLACE_UNKNOWN', `${where}.place "${entry.place}" is not in scope.places`);
  if (!entry.url.startsWith('https://')) throw new LocalFactsError('URL_NOT_HTTPS', `${where}.url "${entry.url}" is not https`);
  return { ...entry, type };
}

function parseEntries(value: Yaml, places: ScopePlace[]): AreaEntry[] {
  const known: ReadonlySet<string> = new Set(places.map((row) => row.place));
  const entries = listAt(value, 'FIELD_MISSING', 'entries').map((row, index) => parseEntry(row, index, known));
  const duplicate = entries.find((entry, index) => entries.findIndex((other) => other.id === entry.id) !== index);
  if (duplicate !== undefined) throw new LocalFactsError('DUPLICATE_ID', `entries id "${duplicate.id}" appears more than once`);
  return entries;
}

// CORE_SCHEMA keeps YYYY-MM-DD dates as strings.
function loadYaml(text: string): Yaml {
  try {
    return load(text, { schema: CORE_SCHEMA });
  } catch (error) {
    if (!(error instanceof YAMLException)) throw error;
    throw new LocalFactsError('FRONTMATTER_INVALID', error.message);
  }
}

export function parseLocalFacts(text: string): LocalFacts {
  const lines: string[] = text.split('\n');
  const invisibleAt: number = lines.findIndex((line) => INVISIBLE.test(line));
  if (invisibleAt !== -1) {
    const codePoint = (lines[invisibleAt].match(INVISIBLE) as RegExpMatchArray)[0].codePointAt(0) as number;
    throw new LocalFactsError('INVISIBLE_CHARACTER',
      `line ${invisibleAt + 1} has U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}; write a plain space or remove it`);
  }
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (match === null) throw new LocalFactsError('NO_FRONTMATTER', 'file does not start with a --- frontmatter block');
  const frontmatter = recordAt(loadYaml(match[1]), 'NO_FRONTMATTER', 'frontmatter');
  const route = textAt(frontmatter, 'route', 'FIELD_MISSING', 'frontmatter');
  if (route !== 'local') throw new LocalFactsError('FIELD_MISSING', `frontmatter.route "${route}" must be local`);
  const places = parsePlaces(frontmatter.scope);
  return {
    built: textAt(frontmatter, 'built', 'FIELD_MISSING', 'frontmatter'),
    route,
    scope: { places },
    sources_tried: listAt(frontmatter.sources_tried, 'FIELD_MISSING', 'sources_tried').map(parseSourceTried),
    conflicts: listAt(frontmatter.conflicts, 'FIELD_MISSING', 'conflicts').map(parseConflict),
    entries: parseEntries(frontmatter.entries, places)
  };
}

export function placesWithoutEntries(facts: LocalFacts): string[] {
  const covered: ReadonlySet<string> = new Set(facts.entries.map((entry) => entry.place));
  return facts.scope.places.map((row) => row.place).filter((place) => !covered.has(place));
}

if (import.meta.main) {
  const input = process.argv[2];
  if (input === undefined) {
    console.error('check-local-facts: usage: check-local-facts.ts <path>');
    process.exit(2);
  }
  const filePath = resolveRepoPathField(input);
  try {
    if (!existsSync(filePath)) throw new LocalFactsError('FILE_MISSING', 'file does not exist');
    const facts = parseLocalFacts(readFileSync(filePath, 'utf8'));
    console.log(['usable', ...placesWithoutEntries(facts).map((place) => `NO_AREA_FACTS ${place}`)].join('\n'));
  } catch (error) {
    if (!(error instanceof LocalFactsError)) throw error;
    console.error(`check-local-facts: ${error.message} (${filePath})`);
    process.exit(1);
  }
}
