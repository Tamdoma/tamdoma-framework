// Library for the arch-research-keywords scripts: settings, record offerings, area and offices,
// towns, uule, DataForSEO answer volumes, the groups check, the head-term rule, phrases and the office merge.
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'fs';
import * as path from 'path';
import { parseArgs } from 'util';
import { dump } from 'js-yaml';
import {
  BusinessFactsError,
  GBP_FILE,
  MARKET_FILE,
  type GbpOffice,
  type LocationRow,
  type ServicesFacts,
  type Yaml,
  isRecord,
  isText,
  loadYaml,
  readGbpProfiles,
  readMarketFacts,
  readServicesFacts
} from '../../admin-add-business-records/scripts/business-facts';

export type KeywordResearchCode = 'ANSWER_MISSING' | 'GROUPS_INVALID' | 'UULE_NAME_TOO_LONG' | 'ENTRIES_INVALID' | 'OFFICE_UNKNOWN';

export class KeywordResearchError extends Error {
  constructor(readonly code: KeywordResearchCode, readonly detail: string) {
    super(`${code}: ${detail}`);
  }
}

// ---------- shapes: one parser per file, failing with the file and the field path ----------

type Bad = (where: string, detail: string) => never;
type Shape<T> = (value: Yaml, where: string, bad: Bad) => T;
type Out<X> = X extends Shape<infer T> ? T : never;
type Flat<T> = { [K in keyof T]: T[K] };
// A field whose shape may yield undefined is an optional key.
type Parsed<S> = Flat<
  { [K in keyof S as undefined extends Out<S[K]> ? never : K]: Out<S[K]> } & { [K in keyof S as undefined extends Out<S[K]> ? K : never]?: Exclude<Out<S[K]>, undefined> }
>;

const str: Shape<string> = (value, where, bad) => (typeof value === 'string' ? value : bad(where, 'must be a string'));
const text: Shape<string> = (value, where, bad) => (isText(value) ? value : bad(where, 'must be a non-blank string'));
const num: Shape<number> = (value, where, bad) => (typeof value === 'number' && Number.isFinite(value) ? value : bad(where, 'must be a number'));
const nullableNum: Shape<number | null> = (value, where, bad) => (value === null ? null : num(value, where, bad));
const bool: Shape<boolean> = (value, where, bad) => (typeof value === 'boolean' ? value : bad(where, 'must be true or false'));
const nullableText: Shape<string | null> = (value, where, bad) => (value === null ? null : text(value, where, bad));
const list =
  <T>(item: Shape<T>): Shape<T[]> =>
  (value, where, bad) =>
    Array.isArray(value) ? value.map((entry: Yaml, index: number) => item(entry, `${where}[${index}]`, bad)) : bad(where, 'must be a list');
const nullableList =
  <T>(item: Shape<T>): Shape<T[]> =>
  (value, where, bad) =>
    value === null ? [] : list(item)(value, where, bad);
const optional =
  <T>(item: Shape<T>): Shape<T | undefined> =>
  (value, where, bad) =>
    value === undefined ? undefined : item(value, where, bad);
const mapOf =
  <T>(item: Shape<T>): Shape<Record<string, T>> =>
  (value, where, bad) =>
    isRecord(value)
      ? Object.fromEntries(Object.entries(value).map(([key, entry]: [string, Yaml]): [string, T] => [key, item(entry, `${where}.${key}`, bad)]))
      : bad(where, 'must be a mapping');
// Keys are written in field order; an absent optional field stays absent.
const object =
  <S extends Record<string, Shape<unknown>>>(fields: S): Shape<Parsed<S>> =>
  (value, where, bad) => {
    if (!isRecord(value)) return bad(where, 'must be a mapping');
    const entries = Object.entries(fields).map(([key, field]: [string, Shape<unknown>]): [string, unknown] => [key, field(value[key], where === '' ? key : `${where}.${key}`, bad)]);
    return Object.fromEntries(entries.filter(([, parsed]: [string, unknown]) => parsed !== undefined)) as Parsed<S>;
  };

const fieldInvalid =
  (file: string): Bad =>
  (where, detail) => {
    throw new BusinessFactsError('FIELD_INVALID', `${file}: ${where}: ${detail}`);
  };

export const readYamlFile = (file: string): Yaml => loadYaml(readFileSync(file, 'utf8'), file);

export function writeAtomic(file: string, content: string): void {
  const temp = `${file}.tmp-${process.pid}`;
  writeFileSync(temp, content, 'utf8');
  renameSync(temp, file);
}

export const toYaml = (value: object): string => dump(value, { lineWidth: -1, noRefs: true });

// ---------- settings ----------

const setting = <T>(value: Shape<T>) => object({ value, source: text });
const sourceShape = object({ folders: list(text), fact_keys: list(text) });
const SETTINGS_SHAPE = object({
  language_code: setting(text),
  ideas_cap_per_area: setting(num),
  ads_volume_buckets: setting(list(num)),
  max_cost_usd_per_call: setting(num),
  service_search_limit_per_office: setting(num),
  town_search_limit_per_office: setting(num),
  merge_bands: setting(object({ merge_min_shared: num, keep_max_shared: num, model_decides_shared: num, thin_real_competitors_below: num })),
  list_heavy_share: setting(object({ national: num, ecommerce: num })),
  offering_sources: setting(object({ local: sourceShape, national: sourceShape, ecommerce: sourceShape })),
  list_files: setting(list(text)),
  area_fact_keys: setting(list(text)),
  category_suffixes_stripped: setting(list(text)),
  region_limit: setting(num)
});
export type Settings = Out<typeof SETTINGS_SHAPE>;
export const SETTINGS_FILE = path.join(import.meta.dir, '..', 'data', 'settings.yaml');

export function readSettings(file: string = SETTINGS_FILE): Settings {
  return SETTINGS_SHAPE(readYamlFile(file), '', fieldInvalid(file));
}

// ---------- plan.yaml ----------

export const ROUTES = ['local', 'national', 'ecommerce'] as const;
export type Route = (typeof ROUTES)[number];
export const isRoute = (value: string): value is Route => (ROUTES as readonly string[]).includes(value);
const route: Shape<Route> = (value, where, bad) => (typeof value === 'string' && isRoute(value) ? value : bad(where, `must be one of ${ROUTES.join('|')}`));

const AREA_SHAPE = object({ name: text, ads_location_code: num, location_honored: bool });
const OFFERING_SHAPE = object({ slug: text, name: text, record_phrase: text, seeds: list(text) });
const PLAN_OFFICE_SHAPE = object({ office: text, read_place: text, ads_location_code: num, uule: optional(text) });
const PLAN_TOWN_SHAPE = object({ office: text, town: text, read_place: text, uule: text });
const PLAN_SHAPE = object({
  route,
  area: AREA_SHAPE,
  main_term: str,
  offerings: list(OFFERING_SHAPE),
  offices: list(PLAN_OFFICE_SHAPE),
  regions: list(object({ region: text, phrase: text })),
  refused_regions: list(object({ region: text, office_city: text })),
  towns: list(PLAN_TOWN_SHAPE),
  unresolved_towns: list(object({ office: text, town: text }))
});
export type Area = Out<typeof AREA_SHAPE>;
export type Offering = Out<typeof OFFERING_SHAPE>;
export type PlanOffice = Out<typeof PLAN_OFFICE_SHAPE>;
export type PlanTown = Out<typeof PLAN_TOWN_SHAPE>;
export type Plan = Out<typeof PLAN_SHAPE>;
export type Task = { keywords: string[]; location_code: number; language_code: string };

export const readPlan = (file: string): Plan => PLAN_SHAPE(readYamlFile(file), '', fieldInvalid(file));

// ---------- names ----------

export const slugify = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordPattern = (name: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(name)}(?![\\p{L}\\p{N}])`, 'giu');
const hasWord = (haystack: string, name: string): boolean => wordPattern(name).test(haystack);
const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];
const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const segments = (place: string): string[] => place.split(',');
export const cityOf = (place: string): string => segments(place)[0]!;
const stateAndCountry = (place: string): string => segments(place).slice(-2).join(',');
const countryOf = (place: string): string => segments(place).at(-1)!;

const UULE_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function uule(name: string): string {
  const bytes = Buffer.byteLength(name);
  if (bytes >= UULE_KEYS.length) throw new KeywordResearchError('UULE_NAME_TOO_LONG', `"${name}" is ${bytes} bytes; uule names must be under ${UULE_KEYS.length}`);
  return `w+CAIQICI${UULE_KEYS[bytes]}${Buffer.from(name).toString('base64')}`;
}

// ---------- record markdown ----------

type RecordFile = { rel: string; text: string };

const factText = (line: string): string => line.split(' (source:')[0]!.trim();
const bullets = (content: string): string[] => content.split('\n').filter((line: string) => line.startsWith('- ')).map((line: string) => factText(line.slice(2)));
const keyedBullets = (content: string, key: string): string[] =>
  bullets(content)
    .filter((bullet: string) => bullet.startsWith(`${key}:`))
    .map((bullet: string) => bullet.slice(key.length + 1).trim());

function markdownFiles(dir: string, rel: string): RecordFile[] {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => compareText(a.name, b.name))
    .flatMap((entry): RecordFile[] => {
      const childRel = path.posix.join(rel, entry.name);
      if (entry.isDirectory()) return markdownFiles(path.join(dir, entry.name), childRel);
      return entry.name.endsWith('.md') ? [{ rel: childRel, text: readFileSync(path.join(dir, entry.name), 'utf8') }] : [];
    });
}

function heading(file: RecordFile): string {
  const line = file.text.split('\n').find((entry: string) => entry.startsWith('# '));
  if (line === undefined) throw new BusinessFactsError('MISSING_BUSINESS_DATA', `${file.rel}: # title`);
  return line.slice(2).trim();
}

// ---------- offerings (D4, IN7) ----------

type Named = { slug: string; name: string; folder: string };

function namedOfferings(business: string, route: Route, settings: Settings): Named[] {
  const { folders, fact_keys: factKeys } = settings.offering_sources.value[route];
  const listFiles = settings.list_files.value;
  const filesOf = (folder: string): RecordFile[] => {
    const dir = path.join(business, folder);
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter((name: string) => name.endsWith('.md'))
      .sort(compareText)
      .map((name: string): RecordFile => ({ rel: path.posix.join(folder, name), text: readFileSync(path.join(dir, name), 'utf8') }));
  };
  const items = folders.flatMap((folder: string) =>
    filesOf(folder)
      .filter((file: RecordFile) => !listFiles.includes(path.posix.basename(file.rel)))
      .map((file: RecordFile): Named => ({ slug: path.posix.basename(file.rel, '.md'), name: heading(file), folder }))
  );
  const fromBullets = (folder: string, names: string[]): Named[] => names.map((name: string): Named => ({ slug: slugify(name), name, folder }));
  const listed = folders.flatMap((folder: string) =>
    filesOf(folder).flatMap((file: RecordFile): Named[] => {
      const base = path.posix.basename(file.rel);
      if (listFiles.includes(base)) return fromBullets(folder, bullets(file.text));
      return fromBullets(
        folder,
        factKeys.flatMap((key: string) => keyedBullets(file.text, key).flatMap((value: string) => value.split(',').map((part: string) => part.trim()))).filter(isText)
      );
    })
  );
  const all = [...items, ...listed];
  const named = all.filter((entry: Named, index: number) => all.findIndex((other: Named) => other.name.toLowerCase() === entry.name.toLowerCase()) === index);
  if (named.length === 0) throw new BusinessFactsError('MISSING_BUSINESS_DATA', `no offering records under ${folders.join(', ')}`);
  return named;
}

const stripSuffixes = (category: string, suffixes: readonly string[]): string =>
  suffixes.reduce((name: string, suffix: string) => (name.toLowerCase().endsWith(suffix.toLowerCase()) ? name.slice(0, -suffix.length) : name), category).trim().toLowerCase();

export function offerings(business: string, route: Route, settings: Settings, services: ServicesFacts, secondaryCategories: readonly string[]): Offering[] {
  const named = namedOfferings(business, route, settings);
  const solutions = named.filter((entry: Named) => entry.folder === 'solutions/');
  const aliasesOf = (entry: Named): string[] =>
    Object.entries(services.aliases)
      .filter(([key]: [string, string[]]) => [entry.name.toLowerCase(), entry.slug].includes(key.toLowerCase()))
      .flatMap(([, names]: [string, string[]]) => names.map((name: string) => name.toLowerCase()));
  const categories = secondaryCategories.map((category: string) => stripSuffixes(category, settings.category_suffixes_stripped.value));
  return named.map((entry: Named): Offering => {
    const aliases = aliasesOf(entry);
    const matched = categories.filter((category: string) => [entry.name.toLowerCase(), ...aliases].some((name: string) => hasWord(category, name)));
    if (entry.folder !== 'industries/') {
      const recordPhrase = entry.name.toLowerCase();
      return { slug: entry.slug, name: entry.name, record_phrase: recordPhrase, seeds: unique([recordPhrase, ...aliases, ...matched]) };
    }
    if (solutions.length === 0) throw new BusinessFactsError('MISSING_BUSINESS_DATA', `solutions/: industry "${entry.name}" needs a solution record for its phrase`);
    const seeds = solutions.map((solution: Named) => `${solution.name} for ${entry.name}`.toLowerCase());
    return { slug: entry.slug, name: entry.name, record_phrase: seeds[0]!, seeds: unique([...seeds, ...aliases, ...matched]) };
  });
}

// ---------- lists ----------

export type Lists = { serp: readonly LocationRow[]; ads: readonly LocationRow[] };

function adsCode(lists: Lists, place: string, file: string, where: string): number {
  const missing = (['serp', 'ads'] as const).filter((list) => !lists[list].some((row: LocationRow) => row.location_name === place));
  if (missing.length > 0) throw new BusinessFactsError('PLACE_NOT_IN_LIST', `${file}: ${where}: "${place}" is not in the ${missing.join(' and ')} location list`);
  return lists.ads.find((row: LocationRow) => row.location_name === place)!.location_code;
}

// ---------- national and e-commerce area (D5, IN6) ----------

const REGION_CODES: string[] = Array.from({ length: 26 * 26 }, (_, index: number) => String.fromCharCode(65 + Math.floor(index / 26), 65 + (index % 26)));
const COUNTRY_NAMES: string[] = (() => {
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  return REGION_CODES.map((code: string) => names.of(code) ?? code).filter((name: string, index: number) => name !== REGION_CODES[index]);
})();

export function inferArea(business: string, settings: Settings, lists: Lists): string {
  const facts = markdownFiles(business, '')
    .flatMap((file: RecordFile) => settings.area_fact_keys.value.flatMap((key: string) => keyedBullets(file.text, key)))
    .join('\n');
  const states = lists.serp.filter((row: LocationRow) => row.location_type === 'State');
  const names: { name: string; place: string; state: boolean }[] = [
    ...states.map((row: LocationRow) => ({ name: cityOf(row.location_name), place: row.location_name, state: true })),
    ...COUNTRY_NAMES.map((name: string) => ({ name, place: name, state: false }))
  ].sort((a, b) => b.name.length - a.name.length);
  const found = names.reduce(
    (acc: { rest: string; places: { place: string; state: boolean }[] }, entry) =>
      hasWord(acc.rest, entry.name) ? { rest: acc.rest.replace(wordPattern(entry.name), ' '), places: [...acc.places, entry] } : acc,
    { rest: facts, places: [] }
  ).places;
  const countries = unique(found.map((entry) => countryOf(entry.place)));
  const foundStates = unique(found.filter((entry) => entry.state).map((entry) => entry.place));
  if (countries.length !== 1) {
    const detail = countries.length === 0 ? 'no served state or country found in the records' : `records name several countries: ${countries.join(', ')}`;
    throw new BusinessFactsError('MISSING_BUSINESS_DATA', `${MARKET_FILE}: read_place: ${detail}; set read_place`);
  }
  return foundStates.length === 1 ? foundStates[0]! : countries[0]!;
}

// ---------- towns (D9, IN8) ----------

const USPS_STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico',
  NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island',
  SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming'
} as const satisfies Record<string, string>;
const isUsps = (code: string): code is keyof typeof USPS_STATES => code in USPS_STATES;

function geoAreaTexts(content: string): string[] {
  const lines = content.split('\n').map((line: string) => line.trim());
  const separator = (line: string | undefined): boolean => line !== undefined && /^\|[\s:|-]+$/.test(line);
  const cells = lines
    .filter((line: string, index: number) => line.startsWith('|') && !separator(line) && !separator(lines[index + 1]))
    .map((line: string) => factText(line.split('|')[1]!));
  return [...cells, ...bullets(content)].filter(isText);
}

type TownResult = { towns: PlanTown[]; unresolved: { office: string; town: string }[] };

export function officeTowns(business: string, office: string, readPlace: string, serpNames: ReadonlySet<string>): TownResult {
  const file = path.join(business, 'locations', office, 'geo-areas.md');
  if (!existsSync(file)) return { towns: [], unresolved: [] };
  const country = countryOf(readPlace);
  const officeState = segments(readPlace).at(-2)!;
  const parsed = geoAreaTexts(readFileSync(file, 'utf8')).map((entry: string) => {
    const code = /, ([A-Z]{2})$/.exec(entry)?.[1];
    const coded = code !== undefined && (country !== 'United States' || isUsps(code));
    const record = coded ? entry.slice(0, -4).trim() : entry;
    const state = coded && country === 'United States' && isUsps(code) ? USPS_STATES[code] : officeState;
    const town = record.replace(/\s*\([^)]*\)/g, '').trim();
    return { record, town, place: `${town},${state},${country}` };
  });
  return {
    towns: parsed.filter((entry) => serpNames.has(entry.place)).map((entry): PlanTown => ({ office, town: entry.town, read_place: entry.place, uule: uule(entry.place) })),
    unresolved: parsed.filter((entry) => !serpNames.has(entry.place)).map((entry) => ({ office, town: entry.record }))
  };
}

// ---------- plan (D5-D7, D9) ----------

export type PlanInput = { business: string; route: Route; lists: Lists; settings: Settings; office: string | undefined };

function mainTerm(offices: readonly GbpOffice[], settings: Settings): string {
  const categories = offices.map((office: GbpOffice) => office.primary_category);
  const count = (category: string): number => categories.filter((entry: string) => entry === category).length;
  const top = categories.reduce((best: string, category: string) => (count(category) > count(best) ? category : best), categories[0]!);
  return stripSuffixes(top, settings.category_suffixes_stripped.value);
}

function localPlan(input: PlanInput): Plan {
  const { business, lists, settings } = input;
  const gbp = readGbpProfiles(business).offices;
  const chosen = input.office === undefined ? gbp : gbp.filter((office: GbpOffice) => office.name === input.office);
  if (chosen.length === 0) throw new KeywordResearchError('OFFICE_UNKNOWN', `${GBP_FILE}: no office named "${input.office}"`);
  const offices = chosen.map((office: GbpOffice): PlanOffice => ({
    office: office.name,
    read_place: office.read_place,
    ads_location_code: adsCode(lists, office.read_place, GBP_FILE, `${office.name}.read_place`),
    uule: uule(office.read_place)
  }));
  const areaStates = unique(chosen.map((office: GbpOffice) => stateAndCountry(office.read_place)));
  const areaCountries = unique(chosen.map((office: GbpOffice) => countryOf(office.read_place)));
  if (areaCountries.length !== 1) throw new BusinessFactsError('MISSING_BUSINESS_DATA', `${GBP_FILE}: offices span several countries: ${areaCountries.join(', ')}`);
  const areaName = areaStates.length === 1 ? areaStates[0]! : areaCountries[0]!;
  const area: Area = { name: areaName, ads_location_code: adsCode(lists, areaName, GBP_FILE, 'offices area'), location_honored: true };
  const term = mainTerm(gbp, settings);
  const cities = unique(gbp.map((office: GbpOffice) => cityOf(office.read_place)));
  const candidates = (readMarketFacts(business).regions ?? []).slice(0, settings.region_limit.value);
  const refusedBy = (region: string): string | undefined => cities.find((city: string) => hasWord(region, city));
  const serpNames = new Set(lists.serp.map((row: LocationRow) => row.location_name));
  const towns = offices.map((office: PlanOffice) => officeTowns(business, office.office, office.read_place, serpNames));
  return {
    route: 'local',
    area,
    main_term: term,
    offerings: offerings(business, 'local', settings, readServicesFacts(business), gbp.flatMap((office: GbpOffice) => office.secondary_categories)),
    offices,
    regions: candidates.filter((region: string) => refusedBy(region) === undefined).map((region: string) => ({ region, phrase: `${term} ${region.toLowerCase()}` })),
    refused_regions: candidates.flatMap((region: string) => {
      const city = refusedBy(region);
      return city === undefined ? [] : [{ region, office_city: city }];
    }),
    towns: towns.flatMap((result: TownResult) => result.towns),
    unresolved_towns: towns.flatMap((result: TownResult) => result.unresolved)
  };
}

function areaPlan(input: PlanInput): Plan {
  const { business, lists, settings, route } = input;
  const market = readMarketFacts(business);
  const name = market.read_place ?? inferArea(business, settings, lists);
  const code = adsCode(lists, name, MARKET_FILE, 'read_place');
  return {
    route,
    area: { name, ads_location_code: code, location_honored: false },
    main_term: '',
    offerings: offerings(business, route, settings, readServicesFacts(business), []),
    offices: [{ office: name, read_place: name, ads_location_code: code }],
    regions: [],
    refused_regions: [],
    towns: [],
    unresolved_towns: []
  };
}

export const buildPlan = (input: PlanInput): Plan => (input.route === 'local' ? localPlan(input) : areaPlan(input));

const MAX_SEEDS_PER_TASK = 20;

export function ideasTasks(plan: Plan, settings: Settings): Task[] {
  const seeds = unique(plan.offerings.flatMap((offering: Offering) => offering.seeds));
  const chunks = Array.from({ length: Math.ceil(seeds.length / MAX_SEEDS_PER_TASK) }, (_, index: number) => seeds.slice(index * MAX_SEEDS_PER_TASK, (index + 1) * MAX_SEEDS_PER_TASK));
  return unique(plan.offices.map((office: PlanOffice) => office.ads_location_code)).flatMap((code: number) =>
    chunks.map((keywords: string[]): Task => ({ keywords, location_code: code, language_code: settings.language_code.value }))
  );
}

// ---------- answers (D7, IN4) ----------

const ROW_SHAPE = object({ keyword: text, location_code: num, search_volume: nullableNum });
const ANSWER_SHAPE = object({
  tasks: list(object({ data: object({ keywords: list(text), location_code: num }), result: nullableList(ROW_SHAPE) }))
});
type Row = Out<typeof ROW_SHAPE>;
type Answer = { file: string; kind: 'keyword-ideas' | 'search-volume'; keywords: string[]; location_code: number; rows: Row[] };

const ANSWER_FILE = /^(keyword-ideas|search-volume)-.*\.json$/;

export function readAnswers(dir: string): Answer[] {
  return readdirSync(dir)
    .filter((name: string) => ANSWER_FILE.test(name) && !name.includes('.manifest'))
    .sort(compareText)
    .map((name: string): Answer => {
      const file = path.join(dir, name);
      const body = ANSWER_SHAPE(JSON.parse(readFileSync(file, 'utf8')), '', fieldInvalid(file));
      const task = body.tasks[0];
      if (task === undefined) return fieldInvalid(file)('tasks', 'must hold one task');
      return { file, kind: name.startsWith('keyword-ideas-') ? 'keyword-ideas' : 'search-volume', keywords: task.data.keywords, location_code: task.data.location_code, rows: task.result };
    });
}

const volumeKey = (code: number, keyword: string): string => `${code}|${keyword}`;
export type Volumes = ReadonlyMap<string, number | null>;

export const volumeMap = (answers: readonly Answer[]): Volumes =>
  new Map(answers.flatMap((answer: Answer) => answer.rows.map((row: Row): [string, number | null] => [volumeKey(row.location_code, row.keyword), row.search_volume])));

const groupVolume = (volumes: Volumes, code: number, term: string): number | null => volumes.get(volumeKey(code, term)) ?? null;

function requiredVolume(volumes: Volumes, code: number, term: string): number | null {
  const key = volumeKey(code, term);
  if (!volumes.has(key)) throw new KeywordResearchError('ANSWER_MISSING', `no saved volume for "${term}" at location ${code}; run search-volume with volume-tasks.json`);
  return volumes.get(key)!;
}

const sameKeywords = (a: readonly string[], b: readonly string[]): boolean => [...a].sort().join('\n') === [...b].sort().join('\n');
const byVolume =
  (volumeOf: (term: string) => number | null) =>
  (a: string, b: string): number =>
    (volumeOf(b) ?? -1) - (volumeOf(a) ?? -1) || compareText(a, b);

export type Cut = { candidates: { terms: string[] }; volumeTasks: Task[] };

export function cutIdeas(plan: Plan, answers: readonly Answer[], settings: Settings): Cut {
  const ideas = answers.filter((answer: Answer) => answer.kind === 'keyword-ideas');
  const answered = ideasTasks(plan, settings).map((task: Task): Answer => {
    const found = ideas.find((answer: Answer) => answer.location_code === task.location_code && sameKeywords(answer.keywords, task.keywords));
    if (found === undefined) throw new KeywordResearchError('ANSWER_MISSING', `no keyword-ideas answer for location ${task.location_code} seeds ${task.keywords.join(', ')}`);
    return found;
  });
  const rowsAt = (code: number): Row[] => answered.filter((answer: Answer) => answer.location_code === code).flatMap((answer: Answer) => answer.rows);
  const codes = unique(plan.offices.map((office: PlanOffice) => office.ads_location_code));
  const kept = codes.flatMap((code: number) => {
    const rows = rowsAt(code);
    const volumes = new Map(rows.map((row: Row): [string, number | null] => [row.keyword, row.search_volume]));
    return unique(rows.map((row: Row) => row.keyword))
      .sort(byVolume((term: string) => volumes.get(term) ?? null))
      .slice(0, settings.ideas_cap_per_area.value);
  });
  const recordPhrases = plan.offerings.map((offering: Offering) => offering.record_phrase);
  const omitted = (code: number, terms: readonly string[]): string[] => {
    const seen = new Set(rowsAt(code).map((row: Row) => row.keyword));
    return terms.filter((term: string) => !seen.has(term));
  };
  const needs: [number, string[]][] = [
    ...codes.map((code: number): [number, string[]] => [code, omitted(code, recordPhrases)]),
    [plan.area.ads_location_code, omitted(plan.area.ads_location_code, plan.regions.map((region) => region.phrase))]
  ];
  const volumeTasks = unique(needs.map(([code]) => code))
    .map((code: number): Task => ({
      keywords: unique(needs.filter(([other]) => other === code).flatMap(([, terms]) => terms)),
      location_code: code,
      language_code: settings.language_code.value
    }))
    .filter((task: Task) => task.keywords.length > 0);
  return { candidates: { terms: unique([...kept, ...recordPhrases]).sort(compareText) }, volumeTasks };
}

export const readCandidates = (file: string): { terms: string[] } => object({ terms: list(text) })(readYamlFile(file), '', fieldInvalid(file));

// ---------- groups check (D8, IN3): shared by check-groups.ts and build-phrases.ts ----------

const GROUPS_SHAPE = object({ assignments: mapOf(list(text)), unfit: list(object({ term: text, reason: text })) });
export type Groups = Out<typeof GROUPS_SHAPE>;

export function checkGroups(plan: Plan, candidates: readonly string[], value: Yaml): Groups {
  const refuse = (detail: string): never => {
    throw new KeywordResearchError('GROUPS_INVALID', detail);
  };
  const groups = GROUPS_SHAPE(value, '', (where, detail) => refuse(`${where}: ${detail}`));
  const slugs = plan.offerings.map((offering: Offering) => offering.slug);
  const unknown = Object.keys(groups.assignments).find((key: string) => !slugs.includes(key));
  if (unknown !== undefined) refuse(`assignments.${unknown}: not a plan offering slug`);
  const allowed = new Set(candidates);
  const placed = [...Object.values(groups.assignments).flat(), ...groups.unfit.map((entry) => entry.term)];
  placed.forEach((term: string, index: number) => {
    if (!allowed.has(term)) refuse(`"${term}": not a candidate term`);
    if (placed.indexOf(term) !== index) refuse(`"${term}": appears more than once`);
  });
  const placedSet = new Set(placed);
  const missing = candidates.find((term: string) => !placedSet.has(term));
  if (missing !== undefined) refuse(`"${missing}": candidate missing from groups`);
  const stray = plan.offerings.find((offering: Offering) => !(groups.assignments[offering.slug] ?? []).includes(offering.record_phrase));
  if (stray !== undefined) refuse(`"${stray.record_phrase}": record phrase of ${stray.slug} must sit in the ${stray.slug} group`);
  return groups;
}

// ---------- head term (D8, IN4, IN5) ----------

export type Head = { head_term: string; volume: number | null; unknown_volume: boolean };

const bucketIndex = (buckets: readonly number[], volume: number): number => buckets.findLastIndex((bucket: number) => bucket <= volume);

export function headTerm(terms: readonly string[], recordPhrase: string, volumeOf: (term: string) => number | null, buckets: readonly number[]): Head {
  const top = [...terms].sort(byVolume(volumeOf))[0]!;
  const topVolume = volumeOf(top);
  const recordVolume = volumeOf(recordPhrase);
  if (topVolume === null) return { head_term: recordPhrase, volume: null, unknown_volume: true };
  if (top === recordPhrase) return { head_term: top, volume: topVolume, unknown_volume: false };
  if (recordVolume !== null && bucketIndex(buckets, recordVolume) >= bucketIndex(buckets, topVolume) - 1) {
    return { head_term: recordPhrase, volume: recordVolume, unknown_volume: true };
  }
  return { head_term: top, volume: topVolume, unknown_volume: false };
}

// ---------- phrases.yaml (D11) ----------

const SERVICE_SHAPE = object({ service: text, head_term: text, volume: nullableNum, unknown_volume: bool, terms: list(text) });
const OFFICE_PHRASES_SHAPE = object({ office: text, read_place: text, uule: optional(text), services: list(SERVICE_SHAPE) });
const TOWN_PHRASE_SHAPE = object({ office: text, town: text, read_place: text, uule: text, term: text });
const PAGE_SHAPE = object({ page: text, queries: list(text) });
const PHRASES_SHAPE = object({
  area: AREA_SHAPE,
  offices: list(OFFICE_PHRASES_SHAPE),
  homepage: object({ term: text, region: nullableText }),
  towns: list(TOWN_PHRASE_SHAPE),
  pages: list(PAGE_SHAPE)
});
export type ServicePhrase = Out<typeof SERVICE_SHAPE>;
export type OfficePhrases = Out<typeof OFFICE_PHRASES_SHAPE>;
export type TownPhrase = Out<typeof TOWN_PHRASE_SHAPE>;
export type Page = Out<typeof PAGE_SHAPE>;
export type Phrases = Out<typeof PHRASES_SHAPE>;

export function buildPhrases(plan: Plan, groups: Groups, volumes: Volumes, settings: Settings): Phrases {
  const buckets = settings.ads_volume_buckets.value;
  const local = plan.route === 'local';
  for (const office of plan.offices) for (const offering of plan.offerings) requiredVolume(volumes, office.ads_location_code, offering.record_phrase);
  const termsOf = (offering: Offering): string[] => groups.assignments[offering.slug]!;
  const serviceAt = (offering: Offering, volumeOf: (term: string) => number | null): ServicePhrase => ({
    service: offering.slug,
    ...headTerm(termsOf(offering), offering.record_phrase, volumeOf, buckets),
    terms: [...termsOf(offering)].sort(byVolume(volumeOf))
  });
  const offices = plan.offices.map((office: PlanOffice): OfficePhrases => ({
    office: office.office,
    read_place: office.read_place,
    ...(office.uule === undefined ? {} : { uule: office.uule }),
    services: plan.offerings.map((offering: Offering) => serviceAt(offering, (term: string) => groupVolume(volumes, office.ads_location_code, term)))
  }));
  const regionVolume = (phrase: string): number | null => requiredVolume(volumes, plan.area.ads_location_code, phrase);
  const region = [...plan.regions].sort((a, b) => byVolume(regionVolume)(a.phrase, b.phrase))[0];
  const heads = offices[0]!.services.map((service: ServicePhrase) => ({ term: service.head_term, volume: service.volume }));
  const homepage = local
    ? region !== undefined && regionVolume(region.phrase) !== null
      ? { term: region.phrase, region: region.region }
      : { term: plan.main_term, region: null }
    : { term: [...heads].sort((a, b) => (b.volume ?? -1) - (a.volume ?? -1) || compareText(a.term, b.term))[0]!.term, region: null };
  const towns = plan.towns.map((town: PlanTown): TownPhrase => ({ ...town, term: plan.main_term }));
  const headOf = (service: ServicePhrase): string[] => [service.head_term];
  const cityOffices = plan.offices
    .map((office: PlanOffice, index: number) => ({ city: slugify(cityOf(office.read_place)), phrases: offices[index]! }))
    .filter((entry, index: number, all) => all.findIndex((other) => other.city === entry.city) === index);
  const codes = unique(plan.offices.map((office: PlanOffice) => office.ads_location_code));
  const summed = (term: string): number | null => {
    const total = codes.reduce((sum: number, code: number) => sum + (groupVolume(volumes, code, term) ?? 0), 0);
    return total === 0 ? null : total;
  };
  const pages: Page[] = [
    { page: 'home', queries: [homepage.term] },
    ...(local
      ? [
          ...cityOffices.flatMap((entry) => entry.phrases.services.map((service: ServicePhrase): Page => ({ page: `city/${entry.city}/${service.service}`, queries: headOf(service) }))),
          ...(cityOffices.length > 1 ? plan.offerings.map((offering: Offering): Page => ({ page: `service/${offering.slug}`, queries: headOf(serviceAt(offering, summed)) })) : []),
          ...towns.map((town: TownPhrase): Page => ({ page: `town/${town.office}/${slugify(town.town)}`, queries: [town.term] }))
        ]
      : offices[0]!.services.map((service: ServicePhrase): Page => ({ page: `offering/${service.service}`, queries: headOf(service) })))
  ];
  return { area: plan.area, offices, homepage, towns, pages };
}

export const readPhrases = (file: string): Phrases => PHRASES_SHAPE(readYamlFile(file), '', fieldInvalid(file));

// Lines the skill copies into its log.
export function noteLines(plan: Plan, groups: Groups | null): string[] {
  return [
    ...(groups === null ? [] : groups.unfit.map((entry) => `unfit: ${entry.term} (${entry.reason})`)),
    ...plan.refused_regions.map((entry) => `refused region: ${entry.region} (contains office city ${entry.office_city})`),
    ...plan.unresolved_towns.map((entry) => `unresolved town: ${entry.office}: ${entry.town}`)
  ];
}

// ---------- targeted merge (D12, N6) ----------

export function mergeOffice(base: Phrases, office: string, entriesValue: Yaml): { phrases: Phrases; notes: string[] } {
  const refuse = (detail: string): never => {
    throw new KeywordResearchError('ENTRIES_INVALID', detail);
  };
  const entries = PHRASES_SHAPE(entriesValue, '', (where, detail) => refuse(`${where}: ${detail}`));
  const at = base.offices.findIndex((entry: OfficePhrases) => entry.office === office);
  if (at < 0) throw new KeywordResearchError('OFFICE_UNKNOWN', `"${office}" is not an office in phrases.yaml`);
  const named = entries.offices.map((entry: OfficePhrases) => entry.office);
  if (named.length !== 1 || named[0] !== office) refuse(`offices must hold exactly one entry for "${office}"; found ${named.join(', ') || 'none'}`);
  const otherTown = entries.towns.find((town: TownPhrase) => town.office !== office);
  if (otherTown !== undefined) refuse(`towns name office "${otherTown.office}"; only "${office}" may be merged`);
  const city = slugify(cityOf(base.offices[at]!.read_place));
  const under =
    (prefix: string) =>
    (page: Page): boolean =>
      page.page.startsWith(prefix);
  const [cityPages, townPages] = [under(`city/${city}/`), under(`town/${office}/`)];
  const splice = <T>(items: readonly T[], mine: (item: T) => boolean, replacement: readonly T[]): T[] => {
    const first = items.findIndex(mine);
    const kept = items.filter((item: T) => !mine(item));
    const position = first < 0 ? kept.length : items.slice(0, first).filter((item: T) => !mine(item)).length;
    return [...kept.slice(0, position), ...replacement, ...kept.slice(position)];
  };
  return {
    phrases: {
      ...base,
      offices: base.offices.map((entry: OfficePhrases, index: number) => (index === at ? entries.offices[0]! : entry)),
      towns: splice(base.towns, (town: TownPhrase) => town.office === office, entries.towns),
      pages: splice(splice(base.pages, cityPages, entries.pages.filter(cityPages)), townPages, entries.pages.filter(townPages))
    },
    notes: base.pages.filter((page: Page) => page.page.startsWith('service/')).map((page: Page) => `hub not recomputed: ${page.page}`)
  };
}

// ---------- CLI ----------

type Args<R extends string, O extends string> = Record<R, string> & Partial<Record<O, string>>;

// Strict string flags. Exit 2 on bad usage, exit 1 with `<script>: <CODE>: <detail>` on a refusal.
export function runCli<R extends string, O extends string>(
  script: string,
  required: readonly R[],
  optionalFlags: readonly O[],
  main: (args: Args<R, O>, usage: (message: string) => never) => string[]
): void {
  const usage = (message: string): never => {
    const expected = [...required.map((name: R) => `--${name} <value>`), ...optionalFlags.map((name: O) => `[--${name} <value>]`)].join(' ');
    console.error(`${script}: usage: ${message}; expected ${expected}`);
    process.exit(2);
  };
  const options = Object.fromEntries([...required, ...optionalFlags].map((name: string) => [name, { type: 'string' as const }]));
  const values = ((): Record<string, string | boolean | (string | boolean)[] | undefined> => {
    try {
      return parseArgs({ options, strict: true }).values;
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      return usage(error.message);
    }
  })();
  const missing = required.find((name: R) => typeof values[name] !== 'string');
  if (missing !== undefined) usage(`missing --${missing}`);
  const args = Object.fromEntries(Object.entries(values).filter(([, value]) => typeof value === 'string')) as Args<R, O>;
  try {
    const lines = main(args, usage);
    if (lines.length > 0) console.log(lines.join('\n'));
  } catch (error) {
    if (!(error instanceof BusinessFactsError) && !(error instanceof KeywordResearchError)) throw error;
    console.error(`${script}: ${error.message}`);
    process.exit(1);
  }
}
