// Library for the arch-create-ia scripts: competitor marks, the merge bands, unread pages, geo pages and title
// suggestions (plan-pages.ts), and the page-plan check (check-page-plan.ts).
import { existsSync, readFileSync } from 'fs';
import * as path from 'path';
import MarkdownIt, { type Token } from 'markdown-it';
import {
  type Bad,
  type OfficePhrases,
  type Phrases,
  type ServicePhrase,
  type ServiceTerm,
  type Settings,
  type Shape,
  cityOf,
  hasWord,
  list,
  num,
  object,
  optional,
  readPhrases,
  readSettings,
  readYamlFile,
  requireMainKeywords,
  runCli,
  searchCity,
  slugify,
  str,
  text
} from '../../arch-research-keywords/scripts/keyword-research';
import {
  CompetitionReadsError,
  type ReadKind,
  type ReadsPlan,
  type ReadsReport,
  type SavedRead,
  type SavedResult,
  readPlan,
  readReport,
  readSavedRead
} from '../../arch-extract-competition-data/scripts/competition-reads';
import { type GbpProfiles, type MarketFacts, type Yaml, type YamlRecord, isRecord, loadYaml, readGbpProfiles, readMarketFacts } from '../../admin-add-business-records/scripts/business-facts';
import { type LocalFacts, LocalFactsError, parseLocalFacts } from '../../write-research-voc/scripts/check-local-facts';
import { classify } from '../../write-content/scripts/unit-type-rules';
import { type IaRow, IaTreeError, pageIdentities, parseIaRows } from './ia-tree';

export type IaPlanCode = 'MARKS_INVALID' | 'SUGGESTIONS_INVALID' | 'GEO_AREA_SHARED' | 'PAGE_PLAN_INVALID' | 'PAGE_PLAN_UNSTAMPED' | 'STAMP_ROUTE_UNKNOWN';

export class IaPlanError extends Error {
  constructor(
    readonly code: IaPlanCode,
    readonly detail: string
  ) {
    super(`${code}: ${detail}`);
  }
}

const RERUN = 'rerun information architecture (arch-create-ia)';
const RERUN_STAMP = 'rerun arch-create-ia/scripts/stamp-page-plan.ts';
const refuse =
  (code: IaPlanCode, file: string): Bad =>
  (where, detail) => {
    throw new IaPlanError(code, `${file}: ${where}: ${detail}; ${RERUN}`);
  };

// ---------- shapes ----------

const choice =
  <T extends string>(values: readonly T[]): Shape<T> =>
  (value, where, bad) =>
    typeof value === 'string' && (values as readonly string[]).includes(value) ? (value as T) : bad(where, `must be one of ${values.join('|')}`);
const nullable =
  <T>(item: Shape<T>): Shape<T | null> =>
  (value, where, bad) =>
    value === null ? null : item(value, where, bad);

const MARK_CLASSES = ['competitor', 'directory', 'marketplace', 'article', 'local', 'other', 'landing'] as const;
export type MarkClass = (typeof MARK_CLASSES)[number];
const MARKS_SHAPE = object({ marks: list(object({ read: text, position: num, class: choice(MARK_CLASSES) })) });

const NONE_REASONS = ['no_titles', 'no_agreement', 'business_type_only'] as const;
const SUGGESTIONS_SHAPE = object({
  suggestions: list(object({ office: text, service: text, read: text, term: text, titles: list(str), volume: nullable(num) })),
  none: list(object({ office: text, service: text, read: text, reason: choice(NONE_REASONS) }))
});

// Page role -> the tree TYPE values its route may carry (D9).
const ROLE_TYPES = {
  home: ['HOME'],
  gbp_landing_page: ['HOME', 'LOCATION'],
  service: ['SERVICE'],
  city_service: ['SERVICE', 'SERVICE-LOCATION'],
  geo_area: ['SERVICE-AREA'],
  geo_service: ['SERVICE-AREA-COMBO'],
  hub: ['CUSTOM'],
  utility: ['CUSTOM', 'SECONDARY'],
  offering: ['SOLUTION', 'INDUSTRY', 'CATEGORY', 'PRODUCT', 'COLLECTION'],
  article: ['RESOURCE', 'BUYING-GUIDE', 'COMPARISON'],
  functional: ['FUNCTIONAL']
} as const satisfies Record<string, readonly string[]>;
type PageRole = keyof typeof ROLE_TYPES;
const PAGE_ROLES = Object.keys(ROLE_TYPES) as PageRole[];
const IDENTITY_KEYS = ['name', 'type', 'page_type', 'keyword', 'tree_parent'] as const;

const PLAN_ENTRY_SHAPE = object({
  route: text,
  page_role: optional(choice(PAGE_ROLES)),
  pages: optional(list(text)),
  services: optional(list(text)),
  landing_services: optional(list(text)),
  reads: optional(list(text)),
  offices: optional(list(object({ office: text, office_type: choice(['plb', 'sab'] as const) }))),
  locks: optional(list(text)),
  office: optional(text),
  area: optional(text),
  parent: optional(object({ route: text, lock: optional(text) })),
  name: optional(text),
  type: optional(text),
  page_type: optional(text),
  keyword: optional(text),
  tree_parent: optional(text)
});
const PAGE_PLAN_SHAPE = object({ routes: list(PLAN_ENTRY_SHAPE) });
export type PlanEntry = ReturnType<typeof PLAN_ENTRY_SHAPE>;

const parsePagePlan = (file: string, yaml: Yaml): PlanEntry[] =>
  PAGE_PLAN_SHAPE(yaml, '', (where, detail) => {
    const field: string | undefined = /^routes\[\d+\]\.(\w+)$/.exec(where)?.[1];
    const recovery: string = [...IDENTITY_KEYS, 'borrows'].some((key) => field === key) ? RERUN_STAMP : RERUN;
    throw new IaPlanError('PAGE_PLAN_INVALID', `${file}: ${where}: ${detail}; ${recovery}`);
  }).routes;

// The strict loader every consumer shares: a bare `reads:` (YAML null) on any entry fails validation.
export const readPagePlan = (file: string): PlanEntry[] => parsePagePlan(file, readYamlFile(file));

// Only the checker reads the plan this way: a bare `reads:` on a geo entry parses as null and is normalized to the
// empty list before validation, so the entry reaches the READS_MISMATCH refusal naming its route instead of dying in
// shape validation without one. Non-geo entries keep the strict list validation here too.
const readPagePlanForCheck = (file: string): PlanEntry[] => {
  const yaml: Yaml = readYamlFile(file);
  if (isRecord(yaml) && Array.isArray(yaml.routes)) {
    for (const entry of yaml.routes) {
      if (isRecord(entry) && (entry.page_role === 'geo_area' || entry.page_role === 'geo_service') && 'reads' in entry && entry.reads === null) entry.reads = [];
    }
  }
  return parsePagePlan(file, yaml);
};

export type StampedEntry = PlanEntry & { name: string; type: string; page_type: string; keyword: string; tree_parent?: string };

// The plan with the identity stamp-page-plan.ts writes; the first entry missing a stamped key is refused.
export function readStampedPlan(file: string): StampedEntry[] {
  return readPagePlan(file).map((entry: PlanEntry): StampedEntry => {
    const unstamped = (key: string): never => {
      throw new IaPlanError('PAGE_PLAN_UNSTAMPED', `${file}: ${entry.route} has no ${key}; run arch-create-ia/scripts/stamp-page-plan.ts`);
    };
    const stamped = (key: 'name' | 'type' | 'page_type' | 'keyword'): string => entry[key] ?? unstamped(key);
    return { ...entry, name: stamped('name'), type: stamped('type'), page_type: stamped('page_type'), keyword: stamped('keyword') };
  });
}

// ---------- inputs ----------

type Bands = Settings['merge_bands']['value'];
export type Inputs = {
  phrases: Phrases;
  kind: ReadKind;
  readsPlan: ReadsPlan;
  report: ReadsReport;
  okReads: SavedRead[];
  classes: ReadonlyMap<string, MarkClass>;
  localFacts: LocalFacts | null;
  bands: Bands;
};
export type InputFiles = { phrases: string; competition: string; marks: string; business: string };

const markKey = (read: string, position: number): string => `${read}#${position}`;

// One mark per result of every current read (report.yaml reads only; reads/ is never scanned). A `landing` mark is
// valid only on a result of a local city service read: kind `city` and a current `city/<city>/<service>` page.
export function readMarks(file: string, current: readonly SavedRead[], kind: ReadKind): Map<string, MarkClass> {
  const bad = refuse('MARKS_INVALID', file);
  const marks = MARKS_SHAPE(readYamlFile(file), '', bad).marks;
  const expected = new Set(current.flatMap((read: SavedRead) => read.results.map((result: SavedResult) => markKey(read.id, result.position))));
  const pagesById = new Map(current.map((read: SavedRead): readonly [string, string[]] => [read.id, read.pages]));
  const classes = new Map<string, MarkClass>();
  marks.forEach((mark, index: number) => {
    const key = markKey(mark.read, mark.position);
    if (!expected.has(key)) bad(`marks[${index}]`, `${key} is not a result of a current read in report.yaml`);
    if (classes.has(key)) bad(`marks[${index}]`, `${key} is marked twice`);
    if (mark.class === 'landing' && (kind !== 'city' || !(pagesById.get(mark.read) ?? []).some((page: string): boolean => /^city\/[^/]+\/[^/]+$/.test(page))))
      bad(`marks[${index}]`, `${key} is marked landing outside a local city service read`);
    classes.set(key, mark.class);
  });
  const missing = [...expected].find((key: string) => !classes.has(key));
  if (missing !== undefined) bad('marks', `${missing} has no mark`);
  return classes;
}

export function readInputs(files: InputFiles): Inputs {
  const report = readReport(files.competition);
  // Which pages a read serves is a fact of the current plan; the report entry's list overrides the saved file's frozen pages.
  const current = report.reads.map((entry) => ({ ...readSavedRead(path.join(files.competition, entry.file)), pages: entry.pages }));
  const localFile = path.join(files.business, 'facts', 'local.md');
  return {
    phrases: readPhrases(files.phrases),
    kind: report.kind,
    readsPlan: readPlan(files.competition),
    report,
    okReads: current.filter((read: SavedRead) => read.status === 'ok'),
    classes: readMarks(files.marks, current, report.kind),
    localFacts: existsSync(localFile) ? parseLocalFacts(readFileSync(localFile, 'utf8')) : null,
    bands: readSettings().merge_bands.value
  };
}

// ---------- page keys and reads ----------

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];
const sameSet = (a: readonly string[], b: readonly string[]): boolean => [...a].sort().join('\n') === [...b].sort().join('\n');
export const routeKey = (route: string): string => (route === '/' ? '/' : route.replace(/\/+$/, ''));

export type OfficeEntry = {
  route: string;
  page_role?: string;
  pages?: string[];
  office?: string;
  offices?: { office: string }[];
  parent?: { route: string };
};

// The page's office: its own `office`, else the first office of the gbp_landing_page entry holding
// `city/<city>` for a page carrying a `city/<city>/<service>` key, else its own `offices`, else the parent walk.
export function officeOf(entry: OfficeEntry, entries: readonly OfficeEntry[]): string | undefined {
  if (entry.office !== undefined) return entry.office;
  const city: string | undefined = (entry.pages ?? []).map((page: string): string | undefined => /^city\/([^/]+)\/[^/]+$/.exec(page)?.[1]).find((value: string | undefined): boolean => value !== undefined);
  if (city !== undefined) {
    const landingOffice: string | undefined = entries.find((item: OfficeEntry): boolean => item.page_role === 'gbp_landing_page' && (item.pages ?? []).includes(`city/${city}`))?.offices?.[0]?.office;
    if (landingOffice !== undefined) return landingOffice;
  }
  const ownOffice: string | undefined = entry.offices?.[0]?.office;
  if (ownOffice !== undefined) return ownOffice;
  if (entry.parent === undefined) return undefined;
  const parent: OfficeEntry | undefined = entries.find((item: OfficeEntry): boolean => item.route === entry.parent!.route);
  return parent === undefined ? undefined : officeOf(parent, entries);
}

const officeCity = (office: OfficePhrases): string => slugify(cityOf(office.read_place));
const servicePage = (kind: ReadKind, city: string, service: string): string => (kind === 'city' ? `city/${city}/${service}` : `offering/${service}`);
const servicesOfPage = (page: string): string[] => {
  const parts = page.split('/');
  return parts[0] === 'city' && parts.length === 3 ? [parts[2]!] : (parts[0] === 'service' || parts[0] === 'offering') && parts.length === 2 ? [parts[1]!] : [];
};
// Pages that may share a route when their services merge: the same city, or the same hub level.
const levelOf = (page: string): string => (servicesOfPage(page).length === 0 ? page : page.slice(0, page.lastIndexOf('/')));

const readHolding = (inputs: Inputs, page: string): SavedRead | undefined => inputs.okReads.find((read: SavedRead) => read.pages.includes(page));

const resultPage = (result: SavedResult): string => `${result.host.toLowerCase()}${result.path.replace(/\/+$/, '')}`;
// Indexes into results of the page-1 results marked competitor.
const competitorIndexes = (inputs: Inputs, read: SavedRead): number[] =>
  read.results.flatMap((result: SavedResult, index: number) => (result.page === 1 && inputs.classes.get(markKey(read.id, result.position)) === 'competitor' ? [index] : []));
const isThin = (inputs: Inputs, read: SavedRead): boolean => competitorIndexes(inputs, read).length < inputs.bands.thin_real_competitors_below;

// ---------- selection (D3-D7) ----------

type Band = 'merge' | 'keep' | 'model' | 'unread' | 'city_phrase';
type PairCity = { city: string; reads: string[]; band: Band; shared: number };
type Pair = { services: [string, string]; decision: 'merge' | 'keep' | 'model'; reason: string; cities: PairCity[] };
type UnreadReason = 'service_limit' | 'hub_term' | 'skipped' | 'failed' | 'missing';
type GeoPage = { office: string; area: string; facts: number };
type GeoRefused = { office: string; area: string; reason: 'no_place' | 'no_facts' };
type Due = { office: string; service: string; read: string; why: ('unsure' | 'thin')[] };
export type Selection = {
  pairs: Pair[];
  unread: { page: string; reason: UnreadReason }[];
  thin: string[];
  geo_pages: GeoPage[];
  geo_refused: GeoRefused[];
  suggestions_due: Due[];
};

// Cities in page order; an area route has its one area.
const citiesOf = (inputs: Inputs): { city: string; office: OfficePhrases }[] => {
  const order = (city: string): number => inputs.phrases.pages.findIndex((page) => page.page === `city/${city}`);
  return inputs.phrases.offices.map((office: OfficePhrases) => ({ city: officeCity(office), office })).sort((a, b) => order(a.city) - order(b.city));
};

function cityBand(inputs: Inputs, city: string, office: OfficePhrases, a: string, b: string): PairCity {
  const readA = readHolding(inputs, servicePage(inputs.kind, city, a));
  const readB = readHolding(inputs, servicePage(inputs.kind, city, b));
  if (readA === undefined || readB === undefined) {
    return { city, reads: [readA, readB].flatMap((read: SavedRead | undefined) => (read === undefined ? [] : [read.id])), band: 'unread', shared: 0 };
  }
  const reads = [readA.id, readB.id];
  const cityPhrase = (service: string): boolean => office.services.some((entry: ServicePhrase) => entry.service === service && entry.city_phrase);
  if (cityPhrase(a) && cityPhrase(b)) return { city, reads, band: 'city_phrase', shared: 0 };
  const pagesOf = (read: SavedRead): Set<string> => new Set(competitorIndexes(inputs, read).map((index: number) => resultPage(read.results[index]!)));
  const other = pagesOf(readB);
  const shared = [...pagesOf(readA)].filter((page: string) => other.has(page)).length;
  const band: Band = shared >= inputs.bands.merge_min_shared ? 'merge' : shared <= inputs.bands.keep_max_shared ? 'keep' : 'model';
  return { city, reads, band, shared };
}

function pairOf(inputs: Inputs, a: string, b: string): Pair {
  const cities = citiesOf(inputs).map(({ city, office }) => cityBand(inputs, city, office, a, b));
  const any = (band: Band): boolean => cities.some((city: PairCity) => city.band === band);
  const keep = (['unread', 'city_phrase', 'keep'] as const).find(any);
  const services: [string, string] = [a, b];
  if (keep !== undefined) return { services, decision: 'keep', reason: keep, cities };
  return { services, decision: cities.every((city: PairCity) => city.band === 'merge') ? 'merge' : 'model', reason: 'shared', cities };
}

function unreadReason(inputs: Inputs, page: string): UnreadReason {
  const planned = inputs.readsPlan.unread.find((entry) => entry.pages.includes(page));
  if (planned !== undefined) return planned.reason;
  if (inputs.report.reads.some((entry) => entry.status === 'failed' && entry.pages.includes(page))) return 'failed';
  return inputs.readsPlan.reads.some((entry) => entry.pages.includes(page)) ? 'skipped' : 'missing';
}

function geoPages(inputs: Inputs): { geo_pages: GeoPage[]; geo_refused: GeoRefused[] } {
  const areas = inputs.phrases.geo_areas;
  areas.forEach((row, index: number) => {
    const twin = areas.slice(index + 1).find((other) => other.area.toLowerCase() === row.area.toLowerCase() && other.office !== row.office);
    if (twin !== undefined) throw new IaPlanError('GEO_AREA_SHARED', `${row.area} is a geo area of ${row.office} and ${twin.office}; keep it under one office in phrases.yaml`);
  });
  const rows = areas.map((row) => {
    const placed = inputs.localFacts?.scope.places.some((place) => place.place === row.area && place.location === row.office) ?? false;
    const facts = inputs.localFacts?.entries.filter((entry) => entry.place === row.area).length ?? 0;
    return { ...row, placed, facts };
  });
  return {
    geo_pages: rows.filter((row) => row.placed && row.facts > 0).map((row) => ({ office: row.office, area: row.area, facts: row.facts })),
    geo_refused: rows.filter((row) => !row.placed || row.facts === 0).map((row) => ({ office: row.office, area: row.area, reason: row.placed ? 'no_facts' : 'no_place' }))
  };
}

function suggestionsDue(inputs: Inputs): Due[] {
  return inputs.phrases.offices.flatMap((office: OfficePhrases) =>
    office.services.flatMap((service: ServicePhrase): Due[] => {
      const read = readHolding(inputs, servicePage(inputs.kind, officeCity(office), service.service));
      if (read === undefined) return [];
      const why: Due['why'] = [...(service.unsure.length > 0 ? (['unsure'] as const) : []), ...(isThin(inputs, read) ? (['thin'] as const) : [])];
      return why.length === 0 ? [] : [{ office: office.office, service: service.service, read: read.id, why }];
    })
  );
}

export type LandingService = { office: string; service: string; read: string; landing: number; band: 'landing' | 'model' };

// Page-1 `landing` marks per office service read (ok reads only), banded with the merge settings: a row above
// `keep_max_shared`, band `landing` at `merge_min_shared` or more, else `model`. A read serving two merged service
// pages gives each service its row with the read's full count.
export function landingServices(inputs: Inputs): LandingService[] {
  return inputs.phrases.offices.flatMap((office: OfficePhrases) =>
    office.services.flatMap((entry: ServicePhrase): LandingService[] => {
      const read = readHolding(inputs, servicePage(inputs.kind, officeCity(office), entry.service));
      if (read === undefined) return [];
      const landing = read.results.filter((result: SavedResult) => result.page === 1 && inputs.classes.get(markKey(read.id, result.position)) === 'landing').length;
      return landing > inputs.bands.keep_max_shared
        ? [{ office: office.office, service: entry.service, read: read.id, landing, band: landing >= inputs.bands.merge_min_shared ? 'landing' : 'model' }]
        : [];
    })
  );
}

export function selectPages(inputs: Inputs): Selection {
  const services = unique(inputs.phrases.offices.flatMap((office: OfficePhrases) => office.services.map((entry: ServicePhrase) => entry.service)));
  return {
    pairs: services.flatMap((a: string, index: number) => services.slice(index + 1).map((b: string) => pairOf(inputs, a, b))),
    unread: inputs.phrases.pages
      .filter((page) => readHolding(inputs, page.page) === undefined)
      .map((page) => ({ page: page.page, reason: unreadReason(inputs, page.page) })),
    thin: inputs.okReads.filter((read: SavedRead) => isThin(inputs, read)).map((read: SavedRead) => read.id),
    ...geoPages(inputs),
    suggestions_due: suggestionsDue(inputs)
  };
}

// ---------- keyword cells (seed decision #696) ----------

type Cell = { page: string; keyword: string };
type GeoCell = { office: string; area: string; keyword: string };
export type PlaceCells = { main_keywords: ServiceTerm[]; cells: Cell[]; geo_cells: GeoCell[] };

// The term alone when there is no place or the term already names it.
const placed = (term: string, place: string | null): string => (place === null || hasWord(term, place) ? term : `${term} ${place.toLowerCase()}`);

// Local route only: one cell per place page in page order and one per geo page. `/` holds its own cell only beside several office
// landings; with one office city `/` is that landing and takes the city/<c> cell.
export function placeCells(inputs: Inputs, geo: readonly GeoPage[], phrasesFile: string): PlaceCells {
  const { homepage, offices, pages } = inputs.phrases;
  const mains = requireMainKeywords(inputs.phrases, phrasesFile);
  const main = new Map(mains.map((entry: ServiceTerm): [string, string] => [entry.service, entry.term]));
  const cities = new Map(offices.map((office: OfficePhrases): [string, string] => [officeCity(office), searchCity(office)]));
  const landings = pages.filter((page) => /^city\/[^/]+$/.test(page.page)).length;
  // Market region (seed decision #697): `/` and the service hubs take the region only when the first market_regions entry covers every office.
  const region = inputs.phrases.market_regions?.[0]?.covers_all ? inputs.phrases.market_regions[0].name : null;
  const keyword = (page: string): string | undefined => {
    const [kind, first, second] = page.split('/');
    if (kind === 'home') return landings > 1 ? placed(homepage.term, region) : undefined;
    if (kind === 'service') return placed(main.get(first!)!, region);
    return second === undefined ? placed(homepage.term, cities.get(first!)!) : placed(main.get(second)!, cities.get(first!)!);
  };
  return {
    main_keywords: mains,
    cells: pages.flatMap((page): Cell[] => {
      const cell = keyword(page.page);
      return cell === undefined ? [] : [{ page: page.page, keyword: cell }];
    }),
    geo_cells: geo.map((row: GeoPage) => {
      const name = inputs.phrases.geo_areas.find((entry) => entry.office === row.office && entry.area === row.area)?.name ?? row.area;
      return { office: row.office, area: row.area, keyword: placed(homepage.term, name) };
    })
  };
}

// ---------- title suggestions (D7) ----------

const TITLE_COMPETITORS = 3;

// Page-1 titles of the first 3 real competitors, or of the first one on a thin read.
const expectedTitles = (inputs: Inputs, read: SavedRead): string[] =>
  competitorIndexes(inputs, read)
    .slice(0, isThin(inputs, read) ? 1 : TITLE_COMPETITORS)
    .flatMap((index: number) => (read.titles?.[index] === undefined ? [] : [read.titles[index]!]));

export function checkSuggestions(inputs: Inputs, due: readonly Due[], file: string): void {
  const parsed = SUGGESTIONS_SHAPE(readYamlFile(file), '', refuse('SUGGESTIONS_INVALID', file));
  const bad = (detail: string): never => {
    throw new IaPlanError('SUGGESTIONS_INVALID', `${file}: ${detail}; ${RERUN}`);
  };
  const key = (entry: { office: string; service: string }): string => `${entry.office}/${entry.service}`;
  const listed = [...parsed.suggestions, ...parsed.none];
  const stray = listed.find((entry) => !due.some((row: Due) => key(row) === key(entry)));
  if (stray !== undefined) bad(`${key(stray)} is not due a title suggestion`);
  for (const row of due) {
    const count = listed.filter((entry) => key(entry) === key(row)).length;
    if (count !== 1) bad(`${key(row)} is listed ${count} times; list it once under suggestions or none`);
    const read = inputs.okReads.find((entry: SavedRead) => entry.id === row.read)!;
    const suggestion = parsed.suggestions.find((entry) => key(entry) === key(row));
    const none = parsed.none.find((entry) => key(entry) === key(row));
    if (suggestion?.read !== row.read && none?.read !== row.read) bad(`${key(row)}: read must be ${row.read}`);
    if ((read.titles ?? []).length === 0 && none?.reason !== 'no_titles') bad(`${key(row)}: read ${row.read} has no titles; list it under none with reason no_titles`);
    if (suggestion === undefined) continue;
    const titles = expectedTitles(inputs, read);
    if (suggestion.titles.join('\n') !== titles.join('\n')) bad(`${key(row)}: titles must be ${JSON.stringify(titles)}`);
    const office = inputs.phrases.offices.find((entry: OfficePhrases) => entry.office === row.office)!;
    const volume = office.services.find((entry: ServicePhrase) => entry.service === row.service)!.terms.find((term) => term.term === suggestion.term)?.volume ?? null;
    if (suggestion.volume !== volume) bad(`${key(row)}: volume of "${suggestion.term}" must be ${volume}`);
  }
}

// ---------- page-plan check (D9-D11) ----------

export type Problem = { code: string; detail: string };
const problem = (code: string, detail: string): Problem => ({ code, detail });

type Context = {
  inputs: Inputs;
  selection: Selection;
  plan: PlanEntry[];
  rows: IaRow[];
  ia: string;
  gbp: GbpProfiles | null;
  market: MarketFacts;
  front: YamlRecord;
  nav: string;
};

const HUB_ROUTES = ['/resources', '/blog'];
const PLACEHOLDER = /[[\]<>{}]|TBD|TODO/;
const isLanding = (entry: PlanEntry): boolean => entry.page_role === 'gbp_landing_page';
const landingOf = (plan: readonly PlanEntry[], office: string): PlanEntry | undefined =>
  plan.find((entry: PlanEntry) => isLanding(entry) && (entry.offices ?? []).some((item) => item.office === office));
const childRoute = (parent: string, office: string, area: string): string => `${routeKey(parent) === '/' ? `/locations/${slugify(office)}` : routeKey(parent)}/${slugify(area)}`;

// Each value listed more than once, with its count.
const twice = (values: readonly string[]): [string, number][] =>
  unique(values)
    .map((value: string): [string, number] => [value, values.filter((item: string) => item === value).length])
    .filter(([, count]: [string, number]) => count > 1);

function routeProblems({ plan, rows }: Context): Problem[] {
  const treeRoutes = unique(rows.map((row: IaRow) => routeKey(row.route)));
  const planRoutes = plan.map((entry: PlanEntry) => routeKey(entry.route));
  return [
    ...unique([...planRoutes, ...treeRoutes]).filter((route: string) => PLACEHOLDER.test(route)).map((route: string) => problem('PLACEHOLDER_ROUTE', `${route} holds a placeholder`)),
    ...treeRoutes.filter((route: string) => !planRoutes.includes(route)).map((route: string) => problem('ROUTE_UNPLANNED', `${route} is in ia.md but not in page-plan.yaml`)),
    ...planRoutes.filter((route: string) => !treeRoutes.includes(route)).map((route: string) => problem('PLAN_ROUTE_UNKNOWN', `${route} is in page-plan.yaml but not in the ia.md tree`)),
    ...twice(planRoutes).map(([route, count]: [string, number]) => problem('ROUTE_TWICE', `${route} is on ${count} page-plan.yaml entries`)),
    ...twice(rows.map((row: IaRow) => routeKey(row.route))).map(([route, count]: [string, number]) => problem('ROUTE_TWICE', `${route} has ${count} ia.md tree rows`))
  ];
}

function pageProblems({ inputs, plan }: Context): Problem[] {
  const keys = inputs.phrases.pages.map((page) => page.page);
  const isCity = (page: string): boolean => /^city\/[^/]+$/.test(page);
  const cityPages = keys.filter(isCity);
  const sharingAllowed = (entry: PlanEntry): boolean => {
    const pages = entry.pages ?? [];
    return (
      pages.length <= 1 ||
      (pages.every((page: string) => servicesOfPage(page).length === 1) && unique(pages.map(levelOf)).length === 1) ||
      (cityPages.length === 1 && sameSet(pages, ['home', cityPages[0]!])) ||
      (routeKey(entry.route) === '/' && isLanding(entry) && pages.length === 2 && pages.includes('home') && pages.filter(isCity).length === 1)
    );
  };
  return [
    ...plan.flatMap((entry: PlanEntry) =>
      (entry.pages ?? []).filter((page: string) => !keys.includes(page)).map((page: string) => problem('PAGE_KEY_UNKNOWN', `${entry.route}: ${page} is not a page in phrases.yaml`))
    ),
    ...keys.flatMap((page: string) => {
      const holders = plan.filter((entry: PlanEntry) => (entry.pages ?? []).includes(page)).map((entry: PlanEntry) => entry.route);
      if (holders.length === 0) return [problem('PAGE_UNCOVERED', `${page} is on no route`)];
      return holders.length > 1 ? [problem('PAGE_TWICE', `${page} is on ${holders.join(', ')}`)] : [];
    }),
    ...plan
      .filter((entry: PlanEntry) => !sharingAllowed(entry))
      .map((entry: PlanEntry) => problem('MERGE_REFUSED', `${entry.route}: ${(entry.pages ?? []).join(', ')} may not share a route; only a merged pair at one level shares one`))
  ];
}

function entryProblems({ inputs, plan, rows }: Context): Problem[] {
  const local = inputs.kind === 'city';
  const cityServiceEntries: PlanEntry[] = plan.filter((entry: PlanEntry) => entry.page_role === 'city_service');
  const typeOf = (route: string): string | undefined => rows.find((row: IaRow) => routeKey(row.route) === routeKey(route))?.type;
  const byRoute = (route: string): PlanEntry | undefined => plan.find((entry: PlanEntry) => routeKey(entry.route) === routeKey(route));
  const readsOf = (pages: readonly string[]): string[] =>
    unique(inputs.okReads.filter((read: SavedRead) => pages.some((page: string) => read.pages.includes(page))).map((read: SavedRead) => read.id));
  return plan.flatMap((entry: PlanEntry): Problem[] => {
    const office = inputs.phrases.offices.find((item: OfficePhrases) => item.office === entry.office);
    const cityKey: string | undefined = office === undefined ? undefined : `city/${officeCity(office)}`;
    const geoService: boolean = entry.page_role === 'geo_service';
    const services: string[] = entry.services ?? [];
    const geoKey =
      entry.page_role === 'geo_area'
        ? cityKey
        : geoService && cityKey !== undefined && services.length === 1
          ? `${cityKey}/${services[0]}`
          : undefined;
    const holder = geoKey === undefined ? undefined : (geoService ? cityServiceEntries : plan).find((item: PlanEntry) => (item.pages ?? []).includes(geoKey));
    const ownServices = unique((entry.pages ?? []).flatMap(servicesOfPage));
    const servicesHold = geoService ? holder !== undefined : sameSet(services, ownServices);
    const cityServices: string[] =
      geoService && !servicesHold && cityKey !== undefined
        ? unique(cityServiceEntries.flatMap((item: PlanEntry) => (item.pages ?? []).filter((page: string) => page.startsWith(`${cityKey}/`)).flatMap(servicesOfPage)))
        : [];
    const geoEntry = entry.page_role === 'geo_area' || geoService;
    const expected = geoEntry ? [] : readsOf(entry.pages ?? []);
    const type = typeOf(entry.route);
    const parent = entry.parent === undefined ? undefined : byRoute(entry.parent.route);
    return [
      ...(servicesHold
        ? []
        : [
            problem(
              'SERVICES_MISMATCH',
              geoService
                ? `${entry.route}: services [${services.join(', ')}] must be one service of office ${entry.office ?? 'absent'}'s city_service services [${cityServices.join(', ')}]`
                : `${entry.route}: services must be [${ownServices.join(', ')}]`
            )
          ]),
      ...(geoEntry
        ? entry.reads === undefined
          ? []
          : [problem('READS_MISMATCH', `${entry.route}: geo entries carry no reads`)]
        : sameSet(entry.reads ?? [], expected)
          ? []
          : [problem('READS_MISMATCH', `${entry.route}: reads must be [${expected.join(', ')}]`)]),
      ...(entry.page_role === undefined && local ? [problem('ROLE_MISSING', `${entry.route} has no page_role`)] : []),
      ...(entry.page_role !== undefined && type !== undefined && !(ROLE_TYPES[entry.page_role] as readonly string[]).includes(type)
        ? [problem('ROLE_TYPE_MISMATCH', `${entry.route}: page_role ${entry.page_role} allows ${ROLE_TYPES[entry.page_role].join('|')}, the tree says ${type}`)]
        : []),
      ...(entry.parent !== undefined && (parent === undefined || !isLanding(parent)) ? [problem('PARENT_INVALID', `${entry.route}: parent ${entry.parent.route} is not a gbp_landing_page entry`)] : []),
      ...(entry.parent?.lock !== undefined && parent !== undefined && isLanding(parent) && !(parent.locks ?? []).includes(entry.parent.lock)
        ? [problem('LOCK_MISMATCH', `${entry.route}: parent lock "${entry.parent.lock}" is not a lock of ${parent.route}`)]
        : [])
    ];
  });
}

function identityProblems({ plan, rows }: Context): Problem[] {
  const identities = pageIdentities(rows);
  const shown = (value: string | undefined): string => value ?? 'absent';
  return plan.flatMap((entry: PlanEntry): Problem[] => {
    const identity = identities.get(routeKey(entry.route));
    if (identity === undefined) return [];
    return IDENTITY_KEYS.filter((key) => entry[key] !== identity[key]).map((key) =>
      problem('IDENTITY_MISMATCH', `${entry.route}: ${key} is ${shown(entry[key])}, the tree says ${shown(identity[key])}; ${RERUN_STAMP}`)
    );
  });
}

function officeProblems({ plan, gbp }: Context): Problem[] {
  if (gbp === null) return [];
  return plan.filter(isLanding).flatMap((entry: PlanEntry): Problem[] => {
    const names = (entry.offices ?? []).map((item) => item.office);
    const locks = unique(gbp.offices.filter((office) => names.includes(office.name)).flatMap((office) => office.secondary_categories));
    return [
      ...((entry.locks ?? []).join('\n') === locks.join('\n') ? [] : [problem('LOCK_MISMATCH', `${entry.route}: locks must be [${locks.join(', ')}]`)]),
      ...(entry.offices ?? [])
        .filter((item) => gbp.offices.find((office) => office.name === item.office)?.office_type !== item.office_type)
        .map((item) => problem('OFFICE_TYPE_MISMATCH', `${entry.route}: ${item.office} office_type ${item.office_type} does not match facts/gbp-profiles.yaml`))
    ];
  });
}

// A gbp_landing_page entry lists every landing-band service of its offices, plus any model-band ones; a service
// outside both bands is refused. A missing `landing_services` reads as empty; other roles are never refused here.
function landingProblems({ inputs, plan }: Context): Problem[] {
  const rows = landingServices(inputs);
  return plan.filter(isLanding).flatMap((entry: PlanEntry): Problem[] => {
    const offices = (entry.offices ?? []).map((item) => item.office);
    const own = rows.filter((row: LandingService) => offices.includes(row.office));
    const required = unique(own.filter((row: LandingService) => row.band === 'landing').map((row: LandingService) => row.service));
    const allowed = unique(own.map((row: LandingService) => row.service));
    const listed = entry.landing_services ?? [];
    const missing = required.filter((service: string) => !listed.includes(service));
    const outside = unique(listed.filter((service: string) => !allowed.includes(service)));
    return [
      ...(missing.length === 0 ? [] : [problem('LANDING_SERVICES_MISMATCH', `${entry.route}: landing_services must list landing-band [${required.join(', ')}], missing [${missing.join(', ')}]`)]),
      ...(outside.length === 0 ? [] : [problem('LANDING_SERVICES_MISMATCH', `${entry.route}: landing_services lists [${outside.join(', ')}] outside the landing and model bands`)])
    ];
  });
}

function mergeProblems({ inputs, selection, plan }: Context): Problem[] {
  const keys = new Set(inputs.phrases.pages.map((page) => page.page));
  const holder = (page: string): PlanEntry | undefined => plan.find((entry: PlanEntry) => (entry.pages ?? []).includes(page));
  return selection.pairs.flatMap((pair: Pair): Problem[] => {
    const [a, b] = pair.services;
    if (pair.decision === 'keep') {
      return plan
        .filter((entry: PlanEntry) => (entry.services ?? []).includes(a) && (entry.services ?? []).includes(b))
        .map((entry: PlanEntry) => problem('MERGE_REFUSED', `${entry.route}: ${a} and ${b} keep their own pages (${pair.reason})`));
    }
    if (pair.decision !== 'merge') return [];
    const levels = [...pair.cities.map((city: PairCity) => [servicePage(inputs.kind, city.city, a), servicePage(inputs.kind, city.city, b)]), [`service/${a}`, `service/${b}`]];
    return levels
      .filter((pages: string[]) => pages.every((page: string) => keys.has(page)))
      .filter(([pageA, pageB]: string[]) => holder(pageA!) === undefined || holder(pageA!) !== holder(pageB!))
      .map(([pageA, pageB]: string[]) => problem('MERGE_MISSING', `${pageA} and ${pageB} merge (${a} + ${b}) and must share one route`));
  });
}

// Every merge and model pair lands under Handoff Notes ### Decisions naming both services and a reason
// (SKILL.md Final Step, local-pages.md). Markdown list items include their nested fields. The record
// check is structural only — presence and nonblank: a word must survive the service names, the field
// labels and the decision words themselves; whether the prose gives the reason stays with the reviewer.
function decisionProblems({ selection, ia }: Context): Problem[] {
  const notes = ia.split(/^## Handoff Notes\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  const section = notes.split(/^#{3,6}\s+Decisions\s*$/m)[1]?.split(/^#{1,6} /m)[0] ?? '';
  const lines: string[] = section.split('\n');
  const bullets: string[] = new MarkdownIt()
    .parse(section, {})
    .filter((token: Token): boolean => token.type === 'list_item_open' || token.type === 'paragraph_open')
    .map((token: Token): string => lines.slice(...token.map!).join('\n'));
  const named = (service: string): RegExp => new RegExp(`\\b${service.replace(/[^\w-]/g, '\\$&').replace(/-/g, '[ -]')}\\b`, 'i');
  const reasoned = (bullet: string, a: string, b: string): boolean =>
    /\w/.test(bullet.replace(named(a), '').replace(named(b), '').replace(/[+()\[\],.:;\/\-*'"]/g, '').replace(/\b(decision|reason|choice|keep|merge|merged|model|band)s?\b/gi, ''));
  return selection.pairs
    .filter((pair: Pair) => pair.decision !== 'keep')
    .filter((pair: Pair) => !bullets.some((entry: string) => named(pair.services[0]).test(entry) && named(pair.services[1]).test(entry) && reasoned(entry, pair.services[0], pair.services[1])))
    .map((pair: Pair) => problem('DECISION_MISSING', `${pair.services.join(' + ')} is ${pair.decision} and must be named in Handoff Notes Decisions with its reason`));
}

function geoProblems({ selection, plan }: Context): Problem[] {
  const geo = plan.filter((entry: PlanEntry) => entry.page_role === 'geo_area');
  const actual = geo.map((entry: PlanEntry) => `${entry.office}|${entry.area}`).join('\n');
  const expected = selection.geo_pages.map((row: GeoPage) => `${row.office}|${row.area}`).join('\n');
  return [
    ...(actual === expected ? [] : [problem('GEO_MISMATCH', `geo_area entries must be, in order: ${selection.geo_pages.map((row: GeoPage) => `${row.office}/${row.area}`).join(', ')}`)]),
    ...plan.flatMap((entry: PlanEntry): Problem[] => {
      if (entry.page_role !== 'geo_area' && entry.page_role !== 'geo_service') return [];
      if (entry.page_role === 'geo_service' && !geo.some((area: PlanEntry) => area.office === entry.office && area.area === entry.area))
        return [problem('GEO_SERVICE_AREA', `${entry.route}: office ${entry.office ?? 'absent'} area ${entry.area ?? 'absent'} match no geo_area entry`)];
      const landing = landingOf(plan, entry.office ?? '');
      if (landing === undefined) return [problem('GEO_ROUTE', `${entry.route}: office ${entry.office} has no gbp_landing_page entry`)];
      const areaRoute = entry.page_role === 'geo_area' ? childRoute(landing.route, entry.office ?? '', entry.area ?? '') : undefined;
      return [
        ...(areaRoute !== undefined && routeKey(entry.route) !== areaRoute ? [problem('GEO_ROUTE', `${entry.route} must be ${areaRoute}`)] : []),
        ...(entry.parent !== undefined && routeKey(entry.parent.route) === routeKey(landing.route) ? [] : [problem('GEO_ROUTE', `${entry.route}: parent must be ${landing.route}`)])
      ];
    })
  ];
}

function hubProblems({ rows, nav }: Context): Problem[] {
  const treeRoutes = rows.map((row: IaRow) => routeKey(row.route));
  const hubs = unique(treeRoutes.filter((route: string) => HUB_ROUTES.includes(route)));
  const footer = nav.split(/^## Footer Navigation\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  const links = unique((footer.match(/(?<![\w.])\/[a-z0-9][a-z0-9\-/]*/gi) ?? []).map(routeKey));
  return [
    ...hubs
      .filter((hub: string) => !rows.some((row: IaRow) => row.type === 'RESOURCE' && routeKey(row.route).startsWith(`${hub}/`)))
      .map((hub: string) => problem('HUB_WITHOUT_ARTICLE', `${hub} holds no RESOURCE row; drop the hub or add an article under it`)),
    ...links
      .filter((link: string) => HUB_ROUTES.includes(link) && !treeRoutes.includes(link))
      .map((link: string) => problem('HUB_WITHOUT_ARTICLE', `## Footer Navigation links ${link} but the tree holds no hub row`))
  ];
}

const planScope = ({ inputs, front, market }: Context): Parameters<typeof classify>[1] => {
  if (inputs.kind === 'city') return 'LOCAL';
  return front['business-type'] !== 'national' && market.ecommerce_model !== undefined ? 'ECOMMERCE' : 'NATIONAL';
};

function frontmatterProblems(context: Context): Problem[] {
  const { gbp, market, front } = context;
  const scope = planScope(context);
  const expect = (key: string, value: string | undefined): Problem[] =>
    value === undefined || front[key] === value ? [] : [problem('FRONTMATTER_MISMATCH', `ia.md ${key} must be ${value}`)];
  if (scope === 'LOCAL') return expect('business-type', gbp!.offices.some((office) => office.office_type === 'plb') ? 'PLB' : 'SAB');
  return scope === 'ECOMMERCE' ? expect('ecommerce-model', market.ecommerce_model) : expect('business-model', market.business_model);
}

function unmappedProblems(context: Context): Problem[] {
  const scope = planScope(context);
  const hasEcommerce = context.market.ecommerce_model !== undefined;
  return context.plan.flatMap(({ name, route, type }: PlanEntry): Problem[] =>
    name !== undefined && type !== undefined && classify({ route, type }, scope, hasEcommerce) === null
      ? [problem('UNMAPPED_IA_PAGE', `${name} | ${type} | ${route} | ${scope}`)]
      : []
  );
}

export type CheckFiles = InputFiles & { ia: string; plan: string; nav: string };

export function checkPagePlan(files: CheckFiles): Problem[] {
  const inputs = readInputs(files);
  const plan = readPagePlanForCheck(files.plan);
  const iaText = readFileSync(files.ia, 'utf8');
  const frontText = iaText.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  const front = frontText === undefined ? null : loadYaml(frontText, files.ia);
  if (!isRecord(front)) return [problem('FRONTMATTER_MISMATCH', `${files.ia} has no frontmatter mapping`)];
  const context: Context = {
    inputs,
    selection: selectPages(inputs),
    plan,
    rows: parseIaRows(iaText),
    ia: iaText,
    gbp: inputs.kind === 'city' || plan.some(isLanding) ? readGbpProfiles(files.business) : null,
    market: readMarketFacts(files.business),
    front,
    nav: readFileSync(files.nav, 'utf8')
  };
  return [routeProblems, pageProblems, entryProblems, identityProblems, officeProblems, landingProblems, mergeProblems, decisionProblems, geoProblems, hubProblems, frontmatterProblems, unmappedProblems].flatMap((check) => check(context));
}

// ---------- CLI ----------

// runCli with this skill's, the reads' and the local facts' refusals printed as `<script>: <CODE>: <detail>` and exit 1.
export function runIaCli<R extends string, O extends string>(
  script: string,
  required: readonly R[],
  optionalFlags: readonly O[],
  main: (args: Record<R, string> & Partial<Record<O, string>>, usage: (message: string) => never) => string[]
): void {
  runCli(script, required, optionalFlags, (args, usage) => {
    try {
      return main(args, usage);
    } catch (error) {
      if (!(error instanceof IaPlanError) && !(error instanceof CompetitionReadsError) && !(error instanceof LocalFactsError) && !(error instanceof IaTreeError)) throw error;
      console.error(`${script}: ${error.message}`);
      return process.exit(1);
    }
  });
}
