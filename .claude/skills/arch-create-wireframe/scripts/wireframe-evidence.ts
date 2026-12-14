// Library for the wireframe evidence scripts: defaults, the parse list (competitor and landing marks per read and side, capped,
// each URL once), digests of saved content-parsing responses, usable counts per read and the per-topic counts.
// Files live in <deliverables>/architecture/evidence/<project>/; every evidence YAML refuses an unknown key.
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'fs';
import * as path from 'path';
import { type Yaml, readServicesFacts } from '../../admin-add-business-records/scripts/business-facts';
import { type SavedRead, type SavedResult, readReport, readSavedRead } from '../../arch-extract-competition-data/scripts/competition-reads';
import { type MarkClass, readMarks, readPagePlan, runIaCli } from '../../arch-create-ia/scripts/ia-plan';
import {
  type Bad,
  type Out,
  type Route,
  type Shape,
  bool,
  list,
  num,
  object,
  offerings,
  openObject,
  optional,
  readSettings,
  readYamlFile,
  setting,
  slugify,
  str,
  text,
  writeAtomic
} from '../../arch-research-keywords/scripts/keyword-research';
import { fingerprintTask } from '../../../../integrations/dataforseo/shared';

export type WireframeEvidenceCode = 'EVIDENCE_INVALID' | 'DEFAULTS_INVALID' | 'READ_NOT_IN_REPORT' | 'RESPONSE_MISSING' | 'TOPIC_MAP_INVALID';

export class WireframeEvidenceError extends Error {
  constructor(
    readonly code: WireframeEvidenceCode,
    readonly detail: string
  ) {
    super(`${code}: ${detail}`);
  }
}

const RERUN = 'rerun wireframe evidence';
const refuse =
  (code: WireframeEvidenceCode, file: string): Bad =>
  (where, detail) => {
    throw new WireframeEvidenceError(code, `${file}: ${where}: ${detail}; ${RERUN}`);
  };

// ---------- defaults ----------

const DEFAULTS_SHAPE = object({
  parse_cap_page1: setting(num),
  parse_cap_page2: setting(num),
  punish_min_usable_side: setting(num),
  punish_page2_share: setting(num),
  thin_min_usable_page1: setting(num),
  excerpt_chars: setting(num)
});
export type Defaults = Out<typeof DEFAULTS_SHAPE>;
export const DEFAULTS_FILE = path.join(import.meta.dir, '..', 'data', 'wireframe-defaults.json');

// A per-side cap below the punish floor could never reach the floor, so it is refused before any output.
export function readDefaults(file: string = DEFAULTS_FILE): Defaults {
  const bad = refuse('DEFAULTS_INVALID', file);
  const defaults = DEFAULTS_SHAPE(readYamlFile(file), '', bad);
  const floor = defaults.punish_min_usable_side.value;
  for (const key of ['parse_cap_page1', 'parse_cap_page2'] as const) {
    if (defaults[key].value < floor) bad(`${key}.value`, `${defaults[key].value} is below punish_min_usable_side ${floor}`);
  }
  return defaults;
}

// ---------- files ----------

export const evidenceDir = (deliverables: string, project: string): string => path.join(deliverables, 'architecture', 'evidence', project);
export const EVIDENCE_FILES = { parseList: 'parse-list.yaml', tasks: 'content-parsing-tasks.json', digests: 'digests.yaml', reads: 'reads.yaml', counts: 'counts.yaml' } as const;
const CP_ENDPOINT = 'on_page/content_parsing/live';
export const pageId = (url: string): string => fingerprintTask({ url }, CP_ENDPOINT);
export const responseFile = (dir: string, id: string): string => path.join(dir, `content-parsing-${id}.json`);

const INDEX_SHAPE = object({ id: text, read: text, position: num, mark: text });
const PARSE_LIST_SHAPE = object({ reads: list(text), pages: list(object({ id: text, url: text })), index: list(INDEX_SHAPE) });
const HEADING_SHAPE = object({ id: text, text: str, level: num, words: num });
export const DIGEST_SHAPE = object({
  id: text,
  headings: list(HEADING_SHAPE),
  excerpt: str,
  flags: object({ question: bool, steps: bool, table: bool, price: bool }),
  usable: bool
});
const DIGESTS_SHAPE = object({ digests: list(DIGEST_SHAPE) });
const READ_COUNTS_SHAPE = object({ reads: list(object({ read: text, usable_page1: num, usable_page2: num, thin: bool })) });
const TOPIC_COUNTS_SHAPE = object({
  topic: text,
  usable_page1: num,
  usable_page2: num,
  winners_with: num,
  page2_with: num,
  punished: bool,
  inconclusive: bool,
  not_offered: bool
});
const COUNTS_SHAPE = object({ reads: list(object({ read: text, topics: list(TOPIC_COUNTS_SHAPE) })) });
const TOPIC_MAP_SHAPE = object({ topics: list(object({ read: text, topic: text, service: optional(text), heading_ids: list(text) })) });

export type IndexEntry = Out<typeof INDEX_SHAPE>;
export type ParseList = Out<typeof PARSE_LIST_SHAPE>;
export type Digest = Out<typeof DIGEST_SHAPE>;
export type ReadCounts = Out<typeof READ_COUNTS_SHAPE>['reads'][number];
export type TopicCounts = Out<typeof TOPIC_COUNTS_SHAPE>;
export type Counts = Out<typeof COUNTS_SHAPE>;
export type TopicEntry = Out<typeof TOPIC_MAP_SHAPE>['topics'][number];

const reader =
  <T>(shape: Shape<T>, code: WireframeEvidenceCode) =>
  (file: string): T =>
    shape(readYamlFile(file), '', refuse(code, file));
export const readParseList = reader(PARSE_LIST_SHAPE, 'EVIDENCE_INVALID');
export const readDigests = (file: string): Digest[] => reader(DIGESTS_SHAPE, 'EVIDENCE_INVALID')(file).digests;
export const readReadCounts = (file: string): ReadCounts[] => reader(READ_COUNTS_SHAPE, 'EVIDENCE_INVALID')(file).reads;
export const readCountsFile = reader(COUNTS_SHAPE, 'EVIDENCE_INVALID');
export const readTopicMap = (file: string): TopicEntry[] => reader(TOPIC_MAP_SHAPE, 'TOPIC_MAP_INVALID')(file).topics;

export function writeEvidence(dir: string, files: Record<string, string>): void {
  mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) writeAtomic(path.join(dir, name), content);
}

// ---------- parse list ----------

const PAGE1_LAST = 10;
const isPage1 = (position: number): boolean => position <= PAGE1_LAST;
const markKey = (read: string, position: number): string => `${read}#${position}`;
const resultUrl = (result: SavedResult): string => `https://${result.host}${result.path}`;

export type Omitted = { read: string; position: number; url: string };
export type ParseListResult = { list: ParseList; omitted: Omitted[]; notParsed: string[] };

// Per scope read (report order): its competitor- and landing-marked results together in position order per side,
// up to the side's cap. Every reference is kept in the index carrying its real mark; the pages list holds each URL
// once across the whole run, so no task is submitted twice.
export function buildParseList(planFile: string, competition: string, marksFile: string, defaults: Defaults): ParseListResult {
  const scope = new Set(readPagePlan(planFile).flatMap((entry) => entry.reads ?? []));
  const report = readReport(competition);
  const known = new Set(report.reads.map((entry) => entry.id));
  const unknown = [...scope].find((read: string) => !known.has(read));
  if (unknown !== undefined) throw new WireframeEvidenceError('READ_NOT_IN_REPORT', `${planFile}: read ${unknown} is not in ${competition}/report.yaml; rerun competition reads`);
  // Report-current pages, as readInputs passes them: which pages a read serves is a fact of the current plan.
  const current: SavedRead[] = report.reads.map((entry) => ({ ...readSavedRead(path.join(competition, entry.file)), pages: entry.pages }));
  const classes: ReadonlyMap<string, MarkClass> = readMarks(marksFile, current, report.kind);
  const inScope = report.reads.filter((entry) => scope.has(entry.id));
  const ok = current.filter((read: SavedRead) => scope.has(read.id) && read.status === 'ok');
  const caps = { 1: defaults.parse_cap_page1.value, 2: defaults.parse_cap_page2.value } as const;
  type Ref = { read: string; position: number; url: string; mark: MarkClass };
  const sides = ok.flatMap((read: SavedRead) =>
    ([1, 2] as const).map((page: 1 | 2) => {
      const marked = (result: SavedResult): MarkClass | undefined => classes.get(markKey(read.id, result.position));
      const selected = read.results.filter((result: SavedResult) => isPage1(result.position) === (page === 1) && (marked(result) === 'competitor' || marked(result) === 'landing'));
      const ref = (result: SavedResult): Ref => ({ read: read.id, position: result.position, url: resultUrl(result), mark: marked(result)! });
      return {
        kept: selected.slice(0, caps[page]).map(ref),
        omitted: selected.slice(caps[page]).map((result: SavedResult): Omitted => ({ read: read.id, position: result.position, url: resultUrl(result) }))
      };
    })
  );
  const kept = sides.flatMap((side) => side.kept);
  const urls = [...new Set(kept.map((ref: Ref) => ref.url))];
  return {
    list: {
      reads: ok.map((read: SavedRead) => read.id),
      pages: urls.map((url: string) => ({ id: pageId(url), url })),
      index: kept.map((ref: Ref): IndexEntry => ({ id: pageId(ref.url), read: ref.read, position: ref.position, mark: ref.mark }))
    },
    omitted: sides.flatMap((side) => side.omitted),
    notParsed: inScope.filter((entry) => entry.status !== 'ok').map((entry) => entry.id)
  };
}

// ---------- digests ----------

const maybe =
  <T>(item: Shape<T>): Shape<T | null> =>
  (value, where, bad) =>
    value === null || value === undefined ? null : item(value, where, bad);
const anyValue: Shape<Yaml> = (value) => value;
// Vendor JSON: undeclared keys ignored, every level may be absent or null.
const TOPIC_SHAPE = openObject({
  h_title: maybe(str),
  level: maybe(num),
  primary_content: maybe(list(openObject({ text: maybe(str) }))),
  table_content: maybe(anyValue)
});
const ITEM_SHAPE = openObject({ status_code: maybe(num), page_content: maybe(openObject({ main_topic: maybe(list(TOPIC_SHAPE)) })) });
const RESPONSE_SHAPE = openObject({ tasks: maybe(list(openObject({ result: maybe(list(openObject({ items: maybe(list(ITEM_SHAPE)) }))) }))) });
const MANIFEST_SHAPE = openObject({ tasks: list(openObject({ fingerprint: text, state: text, task_status: optional(num) })) });

const QUESTION = /\?\s*$|^(what|how|why|when|where|who|which|can|do|does|is|are|should|will)\b/i;
const STEP = /\bsteps?\b|^\d+[.)]/i;
const PRICE = /\$\s?\d/;
const wordCount = (value: string): number => value.split(/\s+/).filter((word: string) => word !== '').length;
const emptyTable = (value: Yaml): boolean => value === null || (Array.isArray(value) && value.length === 0);

export function digestPage(id: string, file: string, defaults: Defaults): Digest {
  const response = RESPONSE_SHAPE(JSON.parse(readFileSync(file, 'utf8')) as Yaml, '', refuse('EVIDENCE_INVALID', file));
  const item = response.tasks?.[0]?.result?.[0]?.items?.[0] ?? null;
  const topics = item?.page_content?.main_topic ?? [];
  const texts = topics.map((topic) => (topic.primary_content ?? []).map((entry) => entry.text ?? '').filter((entry: string) => entry.trim() !== ''));
  const headings = topics.map((topic, index: number) => ({
    id: `${id}.${index + 1}`,
    text: topic.h_title ?? '',
    level: topic.level ?? 0,
    words: texts[index]!.reduce((sum: number, entry: string) => sum + wordCount(entry), 0)
  }));
  const status = item?.status_code ?? 0;
  const body = texts.flat().join(' ');
  return {
    id,
    headings,
    excerpt: body.slice(0, defaults.excerpt_chars.value),
    flags: {
      question: headings.some((heading) => QUESTION.test(heading.text.trim())),
      steps: headings.some((heading) => STEP.test(heading.text.trim())),
      table: topics.some((topic) => !emptyTable(topic.table_content)),
      price: PRICE.test(body) || headings.some((heading) => PRICE.test(heading.text))
    },
    usable: status >= 200 && status < 300 && headings.some((heading) => heading.words > 0)
  };
}

const unusable = (id: string): Digest => ({ id, headings: [], excerpt: '', flags: { question: false, steps: false, table: false, price: false }, usable: false });

// The newest manifest row per fingerprint that carries a fact about the page (manifest names sort by their UTC stamp).
// A failed row with no task status is an account or transport failure, so it never hides an earlier vendor answer.
function latestRows(dir: string): Map<string, Out<typeof MANIFEST_SHAPE>['tasks'][number]> {
  const names = readdirSync(dir)
    .filter((name: string) => name.startsWith('manifest-') && name.endsWith('.json'))
    .sort();
  return new Map(
    names.flatMap((name: string) => {
      const file = path.join(dir, name);
      return MANIFEST_SHAPE(JSON.parse(readFileSync(file, 'utf8')) as Yaml, '', refuse('EVIDENCE_INVALID', file))
        .tasks.filter((row) => row.state !== 'failed' || row.task_status !== undefined)
        .map((row) => [row.fingerprint, row] as const);
    })
  );
}

// A saved response is digested; a page the vendor failed to fetch is not usable; any other missing response is refused.
export function digestPages(dir: string, list: ParseList, defaults: Defaults): Digest[] {
  const rows = latestRows(dir);
  return list.pages
    .map((page): Digest => {
      const file = responseFile(dir, page.id);
      if (existsSync(file)) return digestPage(page.id, file, defaults);
      const row = rows.get(page.id);
      if (row?.state === 'failed' && row.task_status !== undefined) return unusable(page.id);
      throw new WireframeEvidenceError(
        'RESPONSE_MISSING',
        `${page.id} (${page.url}) has no saved response in ${dir}; rerun bun run integration dataforseo content-parsing --input ${path.join(dir, EVIDENCE_FILES.tasks)} --out ${dir}`
      );
    })
    .sort((a: Digest, b: Digest) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

// Distinct usable pages of one read on one side, by that read's own positions.
const usableOnSide = (list: ParseList, usable: ReadonlySet<string>, read: string, page1: boolean): Set<string> =>
  new Set(list.index.filter((entry: IndexEntry) => entry.read === read && isPage1(entry.position) === page1 && usable.has(entry.id)).map((entry: IndexEntry) => entry.id));
const usableIds = (digests: readonly Digest[]): Set<string> => new Set(digests.filter((digest: Digest) => digest.usable).map((digest: Digest) => digest.id));

export function readCounts(list: ParseList, digests: readonly Digest[], defaults: Defaults): ReadCounts[] {
  const usable = usableIds(digests);
  return list.reads.map((read: string): ReadCounts => {
    const page1 = usableOnSide(list, usable, read, true).size;
    return { read, usable_page1: page1, usable_page2: usableOnSide(list, usable, read, false).size, thin: page1 < defaults.thin_min_usable_page1.value };
  });
}

// ---------- topic counts ----------

// A service is offered when it names a record offering (name, record phrase, alias seed or file slug) or a never_page service.
export function offeredMatcher(business: string, route: Route): (service: string) => boolean {
  const services = readServicesFacts(business);
  const names = new Set(
    [
      ...offerings(business, route, readSettings(), services, []).flatMap((offering) => [offering.name, offering.service, ...offering.seeds]),
      ...services.never_page.flatMap((service: string) => [service, ...(services.aliases[service] ?? [])])
    ].map(slugify)
  );
  return (service: string): boolean => names.has(slugify(service));
}

export function countTopics(file: string, list: ParseList, digests: readonly Digest[], topics: readonly TopicEntry[], offered: (service: string) => boolean, defaults: Defaults): Counts {
  const bad = refuse('TOPIC_MAP_INVALID', file);
  const usable = usableIds(digests);
  const pageOf = new Map(digests.flatMap((digest: Digest) => digest.headings.map((heading) => [heading.id, digest.id] as const)));
  const seen = new Set<string>();
  const counted = topics.map((entry: TopicEntry, index: number): { read: string; counts: TopicCounts } => {
    const where = `topics[${index}]`;
    if (!list.reads.includes(entry.read)) bad(where, `read ${entry.read} is not in the parse list`);
    const topicKey = `${entry.read}#${entry.topic}`;
    if (seen.has(topicKey)) bad(where, `read ${entry.read} names topic ${entry.topic} twice`);
    seen.add(topicKey);
    const indexed = new Set(list.index.filter((ref: IndexEntry) => ref.read === entry.read).map((ref: IndexEntry) => ref.id));
    const pages = new Set(
      entry.heading_ids.map((heading: string) => {
        const page = pageOf.get(heading);
        if (page === undefined) return bad(where, `read ${entry.read}: heading ${heading} is not in the digests`);
        if (!indexed.has(page)) return bad(where, `read ${entry.read}: heading ${heading} belongs to a page not listed under that read`);
        return page;
      })
    );
    const page1 = usableOnSide(list, usable, entry.read, true);
    const page2 = usableOnSide(list, usable, entry.read, false);
    const winners = [...page1].filter((page: string) => pages.has(page)).length;
    const losers = [...page2].filter((page: string) => pages.has(page)).length;
    const floor = defaults.punish_min_usable_side.value;
    const inconclusive = page1.size < floor || page2.size < floor;
    return {
      read: entry.read,
      counts: {
        topic: entry.topic,
        usable_page1: page1.size,
        usable_page2: page2.size,
        winners_with: winners,
        page2_with: losers,
        punished: !inconclusive && winners === 0 && losers / page2.size >= defaults.punish_page2_share.value,
        inconclusive,
        not_offered: entry.service !== undefined && !offered(entry.service)
      }
    };
  });
  const reads = [...new Set(counted.map((entry) => entry.read))];
  return { reads: reads.map((read: string) => ({ read, topics: counted.filter((entry) => entry.read === read).map((entry) => entry.counts) })) };
}

// ---------- CLI ----------

// runIaCli plus this step's refusals, printed as `<script>: <CODE>: <detail>` with exit 1.
export function runEvidenceCli<R extends string, O extends string>(
  script: string,
  required: readonly R[],
  optionalFlags: readonly O[],
  main: (args: Record<R, string> & Partial<Record<O, string>>, usage: (message: string) => never) => string[]
): void {
  runIaCli(script, required, optionalFlags, (args, usage) => {
    try {
      return main(args, usage);
    } catch (error) {
      if (!(error instanceof WireframeEvidenceError)) throw error;
      console.error(`${script}: ${error.message}`);
      return process.exit(1);
    }
  });
}
