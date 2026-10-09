// Checks a voc/research.md file against the "Research file format" in
// _shared/libraries/r0-intel-method/voc-mining.md.
//
// Usage: bun check-voc-research.ts <path>
// Exit 0 printing `usable` (at least one entry) or `empty` (no entries, every source tried has a reason).
// Exit 1 printing `check-voc-research: <CODE>: <detail>` on stderr for any invalid file.
import { existsSync, readFileSync } from 'fs';
import { CORE_SCHEMA, YAMLException, load } from 'js-yaml';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';

const SOURCE_TAGS = ['client', 'competitor', 'market'] as const;
const BUCKETS = ['pains', 'desired_outcomes', 'tried_before', 'triggers', 'objections'] as const;
const RESULTS = ['found', 'none', 'blocked'] as const;
const ENTRY_FIELDS = ['quote', 'source_url', 'context', 'retrieved', 'source_tag', 'bucket'] as const;

type SourceTag = (typeof SOURCE_TAGS)[number];
type Bucket = (typeof BUCKETS)[number];
type Result = (typeof RESULTS)[number];
type Yaml = ReturnType<typeof load>;

interface Scope {
  offer: string;
  audience: string;
  market: string;
  sources: string[];
}

interface SourceTried {
  source: string;
  url: string;
  result: Result;
  reason: string;
}

interface Entry {
  quote: string;
  source_url: string;
  context: string;
  retrieved: string;
  source_tag: SourceTag;
  bucket: Bucket;
}

interface ResearchFile {
  scope: Scope;
  built: string;
  route: string;
  sources_tried: SourceTried[];
  entries: Entry[];
}

class CheckError extends Error {
  constructor(code: string, detail: string) {
    super(`${code}: ${detail}`);
  }
}

const isRecord = (value: Yaml): value is Record<string, Yaml> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: Yaml): value is string => typeof value === 'string' && value.trim() !== '';

const oneOf = <T extends string>(values: readonly T[], value: string): value is T =>
  (values as readonly string[]).includes(value);

function recordAt(value: Yaml, code: string, where: string): Record<string, Yaml> {
  if (!isRecord(value)) throw new CheckError(code, `${where} must be a mapping`);
  return value;
}

function textAt(record: Record<string, Yaml>, field: string, code: string, where: string): string {
  const value = record[field];
  if (!isText(value)) throw new CheckError(code, `${where}.${field} is missing or blank`);
  return value;
}

function listAt(value: Yaml, code: string, where: string): Yaml[] {
  if (!Array.isArray(value)) throw new CheckError(code, `${where} must be a list`);
  return value;
}

function parseScope(value: Yaml): Scope {
  const scope = recordAt(value, 'SCOPE_FIELD_MISSING', 'scope');
  const sources = scope.sources;
  if (!Array.isArray(sources) || sources.length === 0 || !sources.every(isText)) {
    throw new CheckError('SCOPE_FIELD_MISSING', 'scope.sources must list at least one non-blank source type');
  }
  return {
    offer: textAt(scope, 'offer', 'SCOPE_FIELD_MISSING', 'scope'),
    audience: textAt(scope, 'audience', 'SCOPE_FIELD_MISSING', 'scope'),
    market: textAt(scope, 'market', 'SCOPE_FIELD_MISSING', 'scope'),
    sources
  };
}

function parseSourceTried(value: Yaml, index: number): SourceTried {
  const where = `sources_tried[${index}]`;
  const row = recordAt(value, 'SOURCE_ROW_INVALID', where);
  const reason = textAt(row, 'reason', 'SOURCE_REASON_MISSING', where);
  const result = textAt(row, 'result', 'SOURCE_ROW_INVALID', where);
  if (!oneOf(RESULTS, result)) throw new CheckError('SOURCE_ROW_INVALID', `${where}.result "${result}" is not one of ${RESULTS.join('|')}`);
  return { source: textAt(row, 'source', 'SOURCE_ROW_INVALID', where), url: textAt(row, 'url', 'SOURCE_ROW_INVALID', where), result, reason };
}

function parseEntry(value: Yaml, index: number): Entry {
  const where = `entries[${index}]`;
  const entry = recordAt(value, 'ENTRY_FIELD_MISSING', where);
  const [quote, source_url, context, retrieved, source_tag, bucket] = ENTRY_FIELDS.map((field) => textAt(entry, field, 'ENTRY_FIELD_MISSING', where));
  if (!oneOf(SOURCE_TAGS, source_tag)) throw new CheckError('UNKNOWN_SOURCE_TAG', `${where}.source_tag "${source_tag}" is not one of ${SOURCE_TAGS.join('|')}`);
  if (!oneOf(BUCKETS, bucket)) throw new CheckError('UNKNOWN_BUCKET', `${where}.bucket "${bucket}" is not one of ${BUCKETS.join('|')}`);
  if (!source_url.startsWith('https://')) throw new CheckError('SOURCE_URL_NOT_HTTPS', `${where}.source_url "${source_url}" is not https`);
  return { quote, source_url, context, retrieved, source_tag, bucket };
}

// CORE_SCHEMA keeps YYYY-MM-DD dates as strings.
function loadYaml(text: string): Yaml {
  try {
    return load(text, { schema: CORE_SCHEMA });
  } catch (error) {
    if (!(error instanceof YAMLException)) throw error;
    throw new CheckError('FRONTMATTER_INVALID', error.message);
  }
}

function parseResearchFile(text: string): ResearchFile {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (match === null) throw new CheckError('NO_FRONTMATTER', 'file does not start with a --- frontmatter block');
  const frontmatter = recordAt(loadYaml(match[1]), 'NO_FRONTMATTER', 'frontmatter');
  return {
    scope: parseScope(frontmatter.scope),
    built: textAt(frontmatter, 'built', 'FIELD_MISSING', 'frontmatter'),
    route: textAt(frontmatter, 'route', 'FIELD_MISSING', 'frontmatter'),
    sources_tried: listAt(frontmatter.sources_tried, 'FIELD_MISSING', 'sources_tried').map(parseSourceTried),
    entries: listAt(frontmatter.entries, 'FIELD_MISSING', 'entries').map(parseEntry)
  };
}

function verdict(file: ResearchFile): 'usable' | 'empty' {
  if (file.entries.length > 0) return 'usable';
  if (file.sources_tried.length === 0) throw new CheckError('NO_SOURCES_TRIED', 'entries is empty and sources_tried is empty');
  return 'empty';
}

const input = process.argv[2];
if (input === undefined) {
  console.error('check-voc-research: usage: check-voc-research.ts <path>');
  process.exit(2);
}
const filePath = resolveRepoPathField(input);
try {
  if (!existsSync(filePath)) throw new CheckError('FILE_MISSING', 'file does not exist');
  console.log(verdict(parseResearchFile(readFileSync(filePath, 'utf8'))));
} catch (error) {
  if (!(error instanceof CheckError)) throw error;
  console.error(`check-voc-research: ${error.message} (${filePath})`);
  process.exit(1);
}
