// Library for the arch-research-keywords scripts: settings, record offerings, area and offices,
// city phrases, geo areas, uule, overrides pins, DataForSEO answer volumes, the groups check, the head-term rules, phrases and the office merge.
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'fs';
import * as path from 'path';
import { parseArgs } from 'util';
import { dump } from 'js-yaml';
import {
  BusinessFactsError,
  GBP_FILE,
  MARKET_FILE,
  SERVICES_FILE,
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

export type KeywordResearchCode =
  | 'ANSWER_MISSING'
  | 'GROUPS_INVALID'
  | 'UULE_NAME_TOO_LONG'
  | 'ENTRIES_INVALID'
  | 'OFFICE_UNKNOWN'
  | 'OVERRIDE_STALE'
  | 'MAIN_KEYWORD_REFUSED'
  | 'MAIN_KEYWORD_MISSING'
  | 'OFFICE_PAGES_REFUSED'
  | 'KEYWORD_REFUSED'
  | 'WORDS_INVALID'
  | 'LANGUAGE_MISMATCH'
  | 'FIELD_INVALID'
  | 'GEO_AREAS_MISSING';

export class KeywordResearchError extends Error {
  constructor(readonly code: KeywordResearchCode, readonly detail: string) {
    super(`${code}: ${detail}`);
  }
}

// ---------- shapes: one parser per file, failing with the file and the field path ----------

export type Bad = (where: string, detail: string) => never;
export type Shape<T> = (value: Yaml, where: string, bad: Bad) => T;
export type Out<X> = X extends Shape<infer T> ? T : never;
type Flat<T> = { [K in keyof T]: T[K] };
// A field whose shape may yield undefined is an optional key.
type Parsed<S> = Flat<
  { [K in keyof S as undefined extends Out<S[K]> ? never : K]: Out<S[K]> } & { [K in keyof S as undefined extends Out<S[K]> ? K : never]?: Exclude<Out<S[K]>, undefined> }
>;

export const str: Shape<string> = (value, where, bad) => (typeof value === 'string' ? value : bad(where, 'must be a string'));
export const text: Shape<string> = (value, where, bad) => (isText(value) ? value : bad(where, 'must be a non-blank string'));
export const num: Shape<number> = (value, where, bad) => (typeof value === 'number' && Number.isFinite(value) ? value : bad(where, 'must be a number'));
const nullableNum: Shape<number | null> = (value, where, bad) => (value === null ? null : num(value, where, bad));
export const bool: Shape<boolean> = (value, where, bad) => (typeof value === 'boolean' ? value : bad(where, 'must be true or false'));
const nullableText: Shape<string | null> = (value, where, bad) => (value === null ? null : text(value, where, bad));
export const oneOf =
  <T extends string>(values: readonly T[]): Shape<T> =>
  (value, where, bad) =>
    typeof value === 'string' && (values as readonly string[]).includes(value) ? (value as T) : bad(where, `must be one of ${values.join('|')}`);
export const list =
  <T>(item: Shape<T>): Shape<T[]> =>
  (value, where, bad) =>
    Array.isArray(value) ? value.map((entry: Yaml, index: number) => item(entry, `${where}[${index}]`, bad)) : bad(where, 'must be a list');
const nullableList =
  <T>(item: Shape<T>): Shape<T[]> =>
  (value, where, bad) =>
    value === null ? [] : list(item)(value, where, bad);
export const nullable =
  <T>(item: Shape<T>): Shape<T | null> =>
  (value, where, bad) =>
    value === null ? null : item(value, where, bad);
export const optional =
  <T>(item: Shape<T>): Shape<T | undefined> =>
  (value, where, bad) =>
    value === undefined ? undefined : item(value, where, bad);
export const mapOf =
  <T>(item: Shape<T>): Shape<Record<string, T>> =>
  (value, where, bad) =>
    isRecord(value)
      ? Object.fromEntries(Object.entries(value).map(([key, entry]: [string, Yaml]): [string, T] => [key, item(entry, `${where}.${key}`, bad)]))
      : bad(where, 'must be a mapping');
const keyPath = (where: string, key: string): string => (where === '' ? key : `${where}.${key}`);
// Keys are written in field order; an absent optional field stays absent. Undeclared keys are ignored (vendor answers).
export const openObject =
  <S extends Record<string, Shape<unknown>>>(fields: S): Shape<Parsed<S>> =>
  (value, where, bad) => {
    if (!isRecord(value)) return bad(where, 'must be a mapping');
    const entries = Object.entries(fields).map(([key, field]: [string, Shape<unknown>]): [string, unknown] => [key, field(value[key], keyPath(where, key), bad)]);
    return Object.fromEntries(entries.filter(([, parsed]: [string, unknown]) => parsed !== undefined)) as Parsed<S>;
  };
// Files keyword research writes: an undeclared key is refused.
export const object =
  <S extends Record<string, Shape<unknown>>>(fields: S): Shape<Parsed<S>> =>
  (value, where, bad) => {
    const allowed = Object.keys(fields);
    const unknown = isRecord(value) ? Object.keys(value).find((key: string) => !allowed.includes(key)) : undefined;
    if (unknown !== undefined) return bad(keyPath(where, unknown), `unknown key; allowed ${allowed.join(', ')}`);
    return openObject(fields)(value, where, bad);
  };

export const fieldInvalid =
  (file: string): Bad =>
  (where, detail) => {
    throw new BusinessFactsError('FIELD_INVALID', `${file}: ${where}: ${detail}; rerun keyword research`);
  };

export const readYamlFile = (file: string): Yaml => loadYaml(readFileSync(file, 'utf8'), file);

export function writeAtomic(file: string, content: string): void {
  const temp = `${file}.tmp-${process.pid}`;
  writeFileSync(temp, content, 'utf8');
  renameSync(temp, file);
}

export const toYaml = (value: object): string => dump(value, { lineWidth: -1, noRefs: true });

// ---------- settings ----------

export const setting = <T>(value: Shape<T>) => object({ value, source: text });
const sourceShape = object({ folders: list(text), fact_keys: list(text) });
const SETTINGS_SHAPE = object({
  ideas_cap_per_area: setting(num),
  ads_volume_buckets: setting(list(num)),
  max_cost_usd_per_call: setting(num),
  read_services_per_office: setting(num),
  google_load_pause_seconds: setting(num),
  office_pause_seconds: setting(num),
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

// ---------- language.yaml ----------

// The session writes it from the business records: the search language as Google names it, its Google Ads code when Ads lists one,
// the reason, and for a text of the records what a searcher types instead, best first.
const LANGUAGE_SHAPE = object({ language_code: text, ads_language_code: optional(text), reason: text, words: optional(mapOf(list(text))) });
export type Language = Out<typeof LANGUAGE_SHAPE>;
export function readLanguage(file: string): Language {
  if (!existsSync(file)) throw new KeywordResearchError('FIELD_INVALID', `${file}: missing; write language.yaml before the plan step`);
  return LANGUAGE_SHAPE(readYamlFile(file), '', fieldInvalid(file));
}

const NEAR_ME = 'near me';
type Words = (text: string) => string[];
const asRecorded: Words = (text: string): string[] => [text];

// ---------- plan.yaml ----------

export const ROUTES = ['local', 'national', 'ecommerce'] as const;
export type Route = (typeof ROUTES)[number];
export const isRoute = (value: string): value is Route => (ROUTES as readonly string[]).includes(value);
const route: Shape<Route> = (value, where, bad) => (typeof value === 'string' && isRoute(value) ? value : bad(where, `must be one of ${ROUTES.join('|')}`));

const AREA_SHAPE = object({ name: text, ads_location_code: num, location_honored: bool });
const OFFERING_SHAPE = object({ service: text, name: text, record_phrase: text, seeds: list(text), category: optional(text) });
const SERVICE_TERM_SHAPE = object({ service: text, term: text });
const PLAN_OFFICE_SHAPE = object({ office: text, read_place: text, ads_location_code: num, uule: optional(text), city_names: list(text), city_phrases: list(SERVICE_TERM_SHAPE) });
// name: the area as searchers write it, when the record writes it otherwise. area stays the key to the records.
const GEO_SHAPE = object({ office: text, area: text, name: optional(text) });
const PIN_SHAPE = object({ service: text, office: text, term: text });
const PLAN_SHAPE = object({
  route,
  language_code: text,
  ads_language_code: optional(text),
  near_me: list(text),
  area: AREA_SHAPE,
  main_term: str,
  offerings: list(OFFERING_SHAPE),
  offices: list(PLAN_OFFICE_SHAPE),
  regions: list(object({ region: text, phrase: text, offices: list(text) })),
  geo_areas: list(GEO_SHAPE),
  pins: list(PIN_SHAPE),
  main_keyword_pins: optional(list(SERVICE_TERM_SHAPE)),
  office_pages: optional(list(text)),
  homepage_only: optional(bool)
});
export type Area = Out<typeof AREA_SHAPE>;
export type Offering = Out<typeof OFFERING_SHAPE>;
export type ServiceTerm = Out<typeof SERVICE_TERM_SHAPE>;
export type PlanOffice = Out<typeof PLAN_OFFICE_SHAPE>;
export type Geo = Out<typeof GEO_SHAPE>;
export type Pin = Out<typeof PIN_SHAPE>;
export type Plan = Out<typeof PLAN_SHAPE>;
export type Task = { keywords: string[]; location_code: number; language_code?: string };

export const readPlan = (file: string): Plan => PLAN_SHAPE(readYamlFile(file), '', fieldInvalid(file));

// ---------- names ----------

// termKey keeps every letter, so two different searches never share a key. slugify also folds accents on Latin letters, for names that reach a route.
export const termKey = (value: string): string => value.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
export const foldAccents = (value: string): string => value.normalize('NFKD').replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1').normalize('NFC');
export const slugify = (value: string): string => termKey(foldAccents(value));
const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Scripts written without spaces have no word edge to look for.
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const wordPattern = (name: string): RegExp => new RegExp(UNSPACED.test(name) ? escapeRegex(name) : `(?<![\\p{L}\\p{N}])${escapeRegex(name)}(?![\\p{L}\\p{N}])`, 'giu');
export const hasWord = (haystack: string, name: string): boolean => wordPattern(name).test(haystack);
// The word that keeps a term from being a main keyword (seed decision #696): "near me" or an office city it names.
export const bannedWord = (term: string, nearMe: readonly string[], cities: readonly string[]): string | undefined => [...nearMe, ...cities].find((word: string) => hasWord(term, word));
const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];
export const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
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
type BulletLine = { text: string; line: number };
const bulletLines = (content: string): BulletLine[] =>
  content.split('\n').flatMap((line: string, index: number): BulletLine[] => (line.startsWith('- ') ? [{ text: factText(line.slice(2)), line: index + 1 }] : []));
const bullets = (content: string): string[] => bulletLines(content).map((entry: BulletLine) => entry.text);
const keyedBullets = (content: string, key: string): string[] =>
  bullets(content)
    .filter((bullet: string) => bullet.startsWith(`${key}:`))
    .map((bullet: string) => bullet.slice(key.length + 1).trim());
const keyedBulletLines = (content: string, key: string): BulletLine[] =>
  bulletLines(content)
    .filter((entry: BulletLine) => entry.text.startsWith(`${key}:`))
    .map((entry: BulletLine): BulletLine => ({ text: entry.text.slice(key.length + 1).trim(), line: entry.line }));

function markdownFiles(dir: string, rel: string): RecordFile[] {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => compareText(a.name, b.name))
    .flatMap((entry): RecordFile[] => {
      const childRel = path.posix.join(rel, entry.name);
      if (entry.isDirectory()) return markdownFiles(path.join(dir, entry.name), childRel);
      return entry.name.endsWith('.md') ? [{ rel: childRel, text: readFileSync(path.join(dir, entry.name), 'utf8') }] : [];
    });
}

function heading(file: RecordFile): BulletLine {
  const lines = file.text.split('\n');
  const index = lines.findIndex((entry: string) => entry.startsWith('# '));
  if (index < 0) throw new BusinessFactsError('MISSING_BUSINESS_DATA', `${file.rel}: # title`);
  return { text: lines[index]!.slice(2).trim(), line: index + 1 };
}

// ---------- offerings (D4, IN7) ----------

type Named = { service: string; name: string; folder: string; source: string; category?: string };

// A list-file bullet's category is the `## ` heading above it: a leading `N.` and a trailing parenthesized part go.
// `## Facts` heads the fact bullets of a record, never a category.
const categoryOf = (heading: string): string | undefined => {
  const stripped = heading.replace(/^\d+\.\s*/, '').replace(/\s*\([^()]*\)\s*$/, '').trim();
  return stripped === '' || stripped.toLowerCase() === 'facts' ? undefined : stripped;
};
const bulletCategories = (content: string): Map<number, string | undefined> => {
  const categories = new Map<number, string | undefined>();
  let current: string | undefined;
  content.split('\n').forEach((line: string, index: number): void => {
    if (/^##\s/.test(line)) current = categoryOf(line.slice(2).trim());
    else if (/^#\s/.test(line)) current = undefined;
    else if (line.startsWith('- ')) categories.set(index + 1, current);
  });
  return categories;
};

function namedOfferings(business: string, route: Route, settings: Settings): Named[] {
  const { folders, fact_keys: factKeys } = settings.offering_sources.value[route];
  const listFiles = settings.list_files.value;
  const filesOf = (folder: string): RecordFile[] => {
    const dir = path.join(business, folder);
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter((name: string) => name.endsWith('.md') && name !== 'README.md')
      .sort(compareText)
      .map((name: string): RecordFile => ({ rel: path.posix.join(folder, name), text: readFileSync(path.join(dir, name), 'utf8') }));
  };
  const items = folders.flatMap((folder: string) =>
    filesOf(folder)
      .filter((file: RecordFile) => !listFiles.includes(path.posix.basename(file.rel)))
      .map((file: RecordFile): Named => {
        const title = heading(file);
        return { service: path.posix.basename(file.rel, '.md'), name: title.text, folder, source: `${file.rel}:${title.line}` };
      })
  );
  const fromBullets = (folder: string, rel: string, entries: readonly BulletLine[], categories?: ReadonlyMap<number, string | undefined>): Named[] =>
    entries.map((entry: BulletLine): Named => {
      const category: string | undefined = categories?.get(entry.line);
      return { service: slugify(entry.text), name: entry.text, folder, source: `${rel}:${entry.line}`, ...(category === undefined ? {} : { category }) };
    });
  const listed = folders.flatMap((folder: string) =>
    filesOf(folder).flatMap((file: RecordFile): Named[] => {
      const base = path.posix.basename(file.rel);
      if (listFiles.includes(base)) return fromBullets(folder, file.rel, bulletLines(file.text), bulletCategories(file.text));
      return fromBullets(
        folder,
        file.rel,
        factKeys.flatMap((key: string) => keyedBulletLines(file.text, key).flatMap((entry: BulletLine): BulletLine[] => entry.text.split(',').map((part: string): BulletLine => ({ text: part.trim(), line: entry.line }))))
      ).filter((entry: Named) => isText(entry.name));
    })
  );
  const grouped = listed.filter((entry: Named) => entry.category !== undefined).map((entry: Named): Named => {
    const record = items.find((item: Named) => item.name.toLowerCase() === entry.name.toLowerCase());
    return record === undefined ? entry : { ...record, category: entry.category };
  });
  const groupedNames = new Set(grouped.map((entry: Named) => entry.name.toLowerCase()));
  const all = [...[...items, ...listed].filter((entry: Named) => !groupedNames.has(entry.name.toLowerCase())), ...grouped];
  const named = all.filter((entry: Named, index: number) => all.findIndex((other: Named) => other.name.toLowerCase() === entry.name.toLowerCase()) === index);
  if (named.length === 0) throw new BusinessFactsError('MISSING_BUSINESS_DATA', `no offering records under ${folders.join(', ')}`);
  return named;
}

const stripSuffixes = (category: string, suffixes: readonly string[]): string =>
  suffixes.reduce((name: string, suffix: string) => (name.toLowerCase().endsWith(suffix.toLowerCase()) ? name.slice(0, -suffix.length) : name), category).trim().toLowerCase();

export type SeedCheck = { text: string; sources: string[]; parts: string[] };
type OfferingCheck = { offering: Offering; record: SeedCheck; seeds: SeedCheck[] };
type CategoryInput = { text: string; source: string };

function offeringsChecked(
  business: string,
  route: Route,
  settings: Settings,
  services: ServicesFacts,
  categoryInputs: readonly CategoryInput[],
  words: Words
): { offerings: Offering[]; checks: OfferingCheck[] } {
  const named = namedOfferings(business, route, settings);
  const solutions = named.filter((entry: Named) => entry.folder === 'solutions/');
  const aliasesOf = (entry: Named): SeedCheck[] =>
    Object.entries(services.aliases)
      .filter(([key]: [string, string[]]) => [entry.name.toLowerCase(), entry.service].includes(key.toLowerCase()))
      .flatMap(([key, names]: [string, string[]]): SeedCheck[] =>
        names.map((name: string): SeedCheck => {
          const text = name.toLowerCase();
          return { text, sources: [`${SERVICES_FILE}: aliases.${key}`], parts: [text] };
        })
      );
  const categories: CategoryInput[] = categoryInputs.map((entry: CategoryInput): CategoryInput => ({
    text: stripSuffixes(entry.text, settings.category_suffixes_stripped.value),
    source: entry.source
  }));
  const checks = named.map((entry: Named): OfferingCheck => {
    const aliases = aliasesOf(entry);
    const matched = categories
      .filter((category: CategoryInput) => [entry.name.toLowerCase(), ...aliases.map((alias: SeedCheck) => alias.text)].some((name: string) => hasWord(category.text, name)))
      .map((category: CategoryInput): SeedCheck => ({ text: category.text, sources: [category.source], parts: [category.text] }));
    // A seed as searchers type it; a text with no words entry stays as it is.
    const typed = (seed: SeedCheck): SeedCheck[] => words(seed.text).map((text: string): SeedCheck => (text === seed.text ? seed : { text, sources: seed.sources, parts: [text] }));
    const dedupe = (seeds: SeedCheck[]): SeedCheck[] => seeds.filter((seed: SeedCheck, index: number) => seeds.findIndex((other: SeedCheck) => other.text === seed.text) === index);
    if (entry.folder !== 'industries/') {
      const recordName = entry.name.toLowerCase();
      const seeds = dedupe([{ text: recordName, sources: [entry.source], parts: [recordName] }, ...aliases, ...matched].flatMap(typed));
      const record = seeds[0]!;
      const recordPhrase = record.text;
      return { offering: { service: entry.service, name: entry.name, record_phrase: recordPhrase, seeds: seeds.map((seed: SeedCheck) => seed.text), ...(entry.category === undefined ? {} : { category: entry.category }) }, record, seeds };
    }
    if (solutions.length === 0) throw new BusinessFactsError('MISSING_BUSINESS_DATA', `solutions/: industry "${entry.name}" needs a solution record for its phrase`);
    const solutionSeeds = solutions.map((solution: Named): SeedCheck => {
      const solutionText = solution.name.toLowerCase();
      const industryText = entry.name.toLowerCase();
      return { text: `${solutionText} for ${industryText}`, sources: [solution.source, entry.source], parts: [solutionText, industryText] };
    });
    const seeds = dedupe([...solutionSeeds, ...aliases, ...matched].flatMap(typed));
    return {
      offering: { service: entry.service, name: entry.name, record_phrase: seeds[0]!.text, seeds: seeds.map((seed: SeedCheck) => seed.text), ...(entry.category === undefined ? {} : { category: entry.category }) },
      record: seeds[0]!,
      seeds
    };
  });
  return { offerings: checks.map((entry: OfferingCheck) => entry.offering), checks };
}

export function offerings(business: string, route: Route, settings: Settings, services: ServicesFacts, secondaryCategories: readonly string[]): Offering[] {
  return offeringsChecked(
    business,
    route,
    settings,
    services,
    secondaryCategories.map((text: string): CategoryInput => ({ text, source: '' })),
    asRecorded
  ).offerings;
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

// ---------- geo areas (D11) ----------

export const USPS_STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico',
  NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island',
  SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming'
} as const satisfies Record<string, string>;
const USPS_CODES: readonly string[] = Object.keys(USPS_STATES);

// Bullets and table rows (not a header or separator) in file order.
function geoAreaTexts(content: string): string[] {
  const lines = content.split('\n');
  const separator = (line: string | undefined): boolean => line !== undefined && /^\|[\s:|-]+$/.test(line.trim());
  return lines
    .flatMap((line: string, index: number): string[] => {
      if (line.startsWith('- ')) return [factText(line.slice(2))];
      const row = line.trim();
      return row.startsWith('|') && !separator(row) && !separator(lines[index + 1]) ? [factText(row.split('|')[1]!)] : [];
    })
    .filter(isText);
}

// Each geo-areas.md row as {office, area}: a trailing USPS (or non-US two-letter) code and parentheses are stripped.
export function officeTowns(business: string, office: string, readPlace: string): Geo[] {
  const file = path.join(business, 'locations', office, 'geo-areas.md');
  if (!existsSync(file)) {
    throw new KeywordResearchError(
      'GEO_AREAS_MISSING',
      `locations/${office}/geo-areas.md: create it with one town per line using admin-add-business-records; an empty file means no towns. Use admin-amend-business-records for later edits only`
    );
  }
  const country = countryOf(readPlace);
  return geoAreaTexts(readFileSync(file, 'utf8')).map((entry: string): Geo => {
    const code = /, ([A-Z]{2})$/.exec(entry)?.[1];
    const coded = code !== undefined && (country !== 'United States' || USPS_CODES.includes(code));
    const record = coded ? entry.slice(0, -4).trim() : entry;
    return { office, area: record.replace(/\s*\([^)]*\)/g, '').trim() };
  });
}

// ---------- plan (D5-D7, D9) ----------

export type PlanInput = { business: string; route: Route; lists: Lists; settings: Settings; office: string | undefined; language: Language };

// DataForSEO refuses a keyword holding any character outside letters and marks, decimal digits, space and & ' + - . /, over 80 characters, or over 10 words.
const KEYWORD_CHAR = /[\p{L}\p{M}\p{Nd} &'+./-]/u;
function keywordReasons(text: string): string[] {
  const bad = unique([...text].filter((char: string) => !KEYWORD_CHAR.test(char)));
  const trimmed = text.trim();
  const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length;
  const chars = [...text].length;
  return [
    ...(bad.length === 0 ? [] : [`refused character${bad.length === 1 ? '' : 's'} ${bad.map((char: string) => `"${char}"`).join(' ')}`]),
    ...(chars > 80 ? [`${chars} characters over 80`] : []),
    ...(words > 10 ? [`${words} words over 10`] : [])
  ];
}

// A part that fails alone is listed once and suppresses every text built from it; a composite failing only combined is listed with every part's record.
function refuseBadTexts(parts: readonly SeedCheck[], sent: readonly SeedCheck[]): void {
  const refusals = new Map<string, { reasons: string[]; sources: string[] }>();
  const add = (entry: SeedCheck): void => {
    const reasons = keywordReasons(entry.text);
    if (reasons.length === 0) return;
    const held = refusals.get(entry.text);
    if (held === undefined) refusals.set(entry.text, { reasons, sources: unique(entry.sources) });
    else held.sources = unique([...held.sources, ...entry.sources]);
  };
  parts.forEach(add);
  sent.forEach((entry: SeedCheck) => {
    if (entry.parts.some((part: string) => keywordReasons(part).length > 0)) return;
    add(entry);
  });
  if (refusals.size === 0) return;
  const detail = [...refusals.entries()].map(([text, refusal]) => `"${text}" (${refusal.reasons.join('; ')}; ${refusal.sources.join('; ')})`).join('; ');
  throw new KeywordResearchError('KEYWORD_REFUSED', detail);
}

function simpleParts(checks: readonly OfferingCheck[]): SeedCheck[] {
  return checks.flatMap((check: OfferingCheck): SeedCheck[] => check.seeds.filter((seed: SeedCheck) => seed.parts.length === 1));
}

function mainTerm(offices: readonly GbpOffice[], settings: Settings, words: Words): { term: string; sources: string[] } {
  const categories = offices.map((office: GbpOffice) => office.primary_category);
  const count = (category: string): number => categories.filter((entry: string) => entry === category).length;
  const top = categories.reduce((best: string, category: string) => (count(category) > count(best) ? category : best), categories[0]!);
  return {
    term: words(stripSuffixes(top, settings.category_suffixes_stripped.value))[0]!,
    sources: offices.filter((office: GbpOffice) => office.primary_category === top).map((office: GbpOffice) => `${GBP_FILE}: ${office.name}.primary_category`)
  };
}

type DraftPlan = { plan: Plan; parts: SeedCheck[]; sent: SeedCheck[] };

function localPlan(input: PlanInput, words: Words): DraftPlan {
  const { business, lists, settings } = input;
  const gbp = readGbpProfiles(business).offices;
  const chosen = input.office === undefined ? gbp : gbp.filter((office: GbpOffice) => office.name === input.office);
  if (chosen.length === 0) throw new KeywordResearchError('OFFICE_UNKNOWN', `${GBP_FILE}: no office named "${input.office}"`);
  const checked = offeringsChecked(
    business,
    'local',
    settings,
    readServicesFacts(business),
    gbp.flatMap((office: GbpOffice): CategoryInput[] => office.secondary_categories.map((text: string): CategoryInput => ({ text, source: `${GBP_FILE}: ${office.name}.secondary_categories` }))),
    words
  );
  const planOfferings = checked.offerings;
  const offices = chosen.map((office: GbpOffice): PlanOffice => {
    const cityNames = words(cityOf(office.read_place).toLowerCase());
    const city = cityNames[0]!;
    return {
      office: office.name,
      read_place: office.read_place,
      ads_location_code: adsCode(lists, office.read_place, GBP_FILE, `${office.name}.read_place`),
      uule: uule(office.read_place),
      city_names: cityNames,
      city_phrases: planOfferings.map((offering: Offering): ServiceTerm => ({
        service: offering.service,
        term: cityNames.some((name: string) => hasWord(offering.record_phrase, name)) ? offering.record_phrase : `${offering.record_phrase} ${city}`
      }))
    };
  });
  const areaStates = unique(chosen.map((office: GbpOffice) => stateAndCountry(office.read_place)));
  const areaCountries = unique(chosen.map((office: GbpOffice) => countryOf(office.read_place)));
  if (areaCountries.length !== 1) throw new BusinessFactsError('MISSING_BUSINESS_DATA', `${GBP_FILE}: offices span several countries: ${areaCountries.join(', ')}`);
  const areaName = areaStates.length === 1 ? areaStates[0]! : areaCountries[0]!;
  const area: Area = { name: areaName, ads_location_code: adsCode(lists, areaName, GBP_FILE, 'offices area'), location_honored: true };
  const main = mainTerm(gbp, settings, words);
  const term = main.term;
  const chosenNames = chosen.map((office: GbpOffice) => office.name);
  const allNames = gbp.map((office: GbpOffice) => office.name);
  // market.yaml regions (seed decision #697): a bare name covers every office; {name, offices} covers only the named offices.
  // A named office must exist in gbp-profiles; a region covering none of the chosen offices is dropped before region_limit slices.
  const candidates = (readMarketFacts(business).regions ?? []).map(
    (entry: string | { name: string; offices: string[] }, index: number): { region: string; offices: string[]; source: string } => {
      if (typeof entry === 'string') return { region: entry, offices: allNames, source: `${MARKET_FILE}: regions[${index}]` };
      const unknown = entry.offices.find((name: string) => !allNames.includes(name));
      if (unknown !== undefined) throw new KeywordResearchError('OFFICE_UNKNOWN', `${GBP_FILE}: no office named "${unknown}"`);
      return { region: entry.name, offices: entry.offices, source: `${MARKET_FILE}: regions[${index}].name` };
    }
  ).filter((entry) => entry.offices.some((name: string) => chosenNames.includes(name)));
  const sliced = candidates.slice(0, settings.region_limit.value).map((entry) => ({ ...entry, region: words(entry.region.toLowerCase())[0] === entry.region.toLowerCase() ? entry.region : words(entry.region.toLowerCase())[0]! }));
  const plan: Plan = {
    route: 'local',
    ...languageFields(input.route, input.language, words),
    area,
    main_term: term,
    offerings: planOfferings,
    offices,
    regions: sliced.map((entry) => ({ region: entry.region, phrase: `${term} ${entry.region.toLowerCase()}`, offices: entry.offices })),
    geo_areas: offices
      .flatMap((office: PlanOffice) => officeTowns(business, office.office, office.read_place))
      .map((row: Geo): Geo => {
        const name = words(row.area.toLowerCase())[0]!;
        return name === row.area.toLowerCase() ? row : { ...row, name };
      }),
    pins: []
  };
  const cityPart = (office: GbpOffice): SeedCheck => {
    const text = words(cityOf(office.read_place).toLowerCase())[0]!;
    return { text, sources: [`${GBP_FILE}: ${office.name}.read_place`], parts: [text] };
  };
  const cityPhrases: SeedCheck[] = chosen.flatMap((office: GbpOffice): SeedCheck[] => {
    const city = cityPart(office);
    const planned = offices.find((entry: PlanOffice) => entry.office === office.name)!;
    return checked.checks.map((check: OfferingCheck, index: number): SeedCheck => {
      const termText = planned.city_phrases[index]!.term;
      const builtIn = termText === check.offering.record_phrase;
      return {
        text: termText,
        sources: builtIn ? check.record.sources : [...check.record.sources, ...city.sources],
        parts: builtIn ? [check.offering.record_phrase] : [check.offering.record_phrase, city.text]
      };
    });
  });
  return {
    plan,
    parts: [
      ...simpleParts(checked.checks),
      { text: term, sources: main.sources, parts: [term] },
      ...sliced.map((entry): SeedCheck => ({ text: entry.region.toLowerCase(), sources: [entry.source], parts: [entry.region.toLowerCase()] })),
      ...chosen.map(cityPart)
    ],
    sent: [
      ...checked.checks.flatMap((check: OfferingCheck) => check.seeds),
      ...cityPhrases,
      ...plan.regions.map((region, index: number): SeedCheck => ({
        text: region.phrase,
        sources: [...main.sources, sliced[index]!.source],
        parts: [term, region.region.toLowerCase()]
      }))
    ]
  };
}

function areaPlan(input: PlanInput, words: Words): DraftPlan {
  const { business, lists, settings, route } = input;
  const market = readMarketFacts(business);
  const name = market.read_place ?? inferArea(business, settings, lists);
  const code = adsCode(lists, name, MARKET_FILE, 'read_place');
  const checked = offeringsChecked(business, route, settings, readServicesFacts(business), [], words);
  const plan: Plan = {
    route,
    ...languageFields(input.route, input.language, words),
    area: { name, ads_location_code: code, location_honored: false },
    main_term: '',
    offerings: checked.offerings,
    offices: [{ office: name, read_place: name, ads_location_code: code, city_names: [name.toLowerCase()], city_phrases: [] }],
    regions: [],
    geo_areas: [],
    pins: []
  };
  return { plan, parts: simpleParts(checked.checks), sent: checked.checks.flatMap((check: OfferingCheck) => check.seeds) };
}

const languageFields = (route: Route, language: Language, words: Words): Pick<Plan, 'language_code' | 'ads_language_code' | 'near_me'> => ({
  language_code: language.language_code,
  ...(language.ads_language_code === undefined ? {} : { ads_language_code: language.ads_language_code }),
  near_me: route === 'local' ? words(NEAR_ME) : []
});

// Every text of the plan goes through one lookup. Records and Google Business Profile categories are English by default, so a run in
// another language, or one that maps any text, names the searcher's words for every text before anything is paid.
export function buildPlan(input: PlanInput): Plan {
  const { language_code, words: given } = input.language;
  const entries = new Map(Object.entries(given ?? {}).map(([key, typed]: [string, string[]]): [string, string[]] => [key.toLowerCase(), typed]));
  const missing = new Set<string>();
  const words: Words = (text: string): string[] => {
    const typed = entries.get(text.toLowerCase());
    if (typed === undefined || typed.length === 0) missing.add(text);
    return typed !== undefined && typed.length > 0 ? typed : [text];
  };
  const { plan, parts, sent } = input.route === 'local' ? localPlan(input, words) : areaPlan(input, words);
  if (missing.size > 0 && (given !== undefined || language_code !== 'en')) {
    throw new KeywordResearchError('WORDS_INVALID', `language.yaml words has no entry for: ${[...missing].join(', ')}`);
  }
  refuseBadTexts(parts, sent);
  // Two offerings on one page key or one head phrase could never be told apart after the paid calls.
  const shared = plan.offerings.filter((one: Offering) => plan.offerings.some((other: Offering) => other !== one && (other.service === one.service || other.record_phrase === one.record_phrase)));
  if (shared.length > 0) throw new KeywordResearchError('WORDS_INVALID', `offerings share a key or first phrase: ${shared.map((one: Offering) => `${one.name} (${one.service}, ${one.record_phrase})`).join(', ')}`);
  return plan;
}

// ---------- overrides.yaml pins (E4) ----------

const OVERRIDES_SHAPE = object({ pins: mapOf(mapOf(text)), main_keyword: optional(mapOf(text)), office_pages: optional(list(text)) });
export type Overrides = Out<typeof OVERRIDES_SHAPE>;

export const readOverrides = (file: string): Overrides => (existsSync(file) ? OVERRIDES_SHAPE(readYamlFile(file), '', fieldInvalid(file)) : { pins: {} });

// The --head-terms file: a mapping of service to term, kept in file order.
export function readHeadTerms(file: string): ServiceTerm[] {
  const refuse: Bad = (where, detail) => {
    throw new KeywordResearchError('ENTRIES_INVALID', `${file}: ${where}: ${detail}`);
  };
  return Object.entries(mapOf(text)(readYamlFile(file), 'head_terms', refuse)).map(([service, term]: [string, string]): ServiceTerm => ({ service, term }));
}

// Head terms at one office merged into the pins: an existing service+office keeps its place, a new service or office is appended.
export function pinHeadTerms(overrides: Overrides, office: string, file: string, plan: Plan): Overrides {
  const services = plan.offerings.map((offering: Offering) => offering.service);
  const headTerms = readHeadTerms(file);
  const outside = headTerms.find((entry: ServiceTerm) => !services.includes(entry.service));
  if (outside !== undefined) throw new KeywordResearchError('ENTRIES_INVALID', `${file}: head_terms.${outside.service}: not a plan offering`);
  return {
    ...overrides,
    pins: headTerms.reduce(
      (pins: Record<string, Record<string, string>>, entry: ServiceTerm) => ({ ...pins, [entry.service]: { ...pins[entry.service], [office]: entry.term } }),
      overrides.pins
    )
  };
}

// Every pin checked against the plan offerings and every GBP office; the pins at planned offices in overrides order.
export function planPins(overrides: Overrides, file: string, plan: Plan, business: string): Pin[] {
  const stale = (where: string, detail: string): never => {
    throw new KeywordResearchError('OVERRIDE_STALE', `${file}: ${where}: ${detail}`);
  };
  const services = plan.offerings.map((offering: Offering) => offering.service);
  const offices = readGbpProfiles(business).offices.map((office: GbpOffice) => office.name);
  const planned = plan.offices.map((office: PlanOffice) => office.office);
  return Object.entries(overrides.pins)
    .flatMap(([service, byOffice]: [string, Record<string, string>]): Pin[] => {
      if (!services.includes(service)) stale(`pins.${service}`, 'not a plan offering');
      return Object.entries(byOffice).map(([office, term]: [string, string]): Pin =>
        offices.includes(office) ? { service, office, term } : stale(`pins.${service}.${office}`, `not an office in ${GBP_FILE}`)
      );
    })
    .filter((pin: Pin) => planned.includes(pin.office));
}

// Every main_keyword pin checked against the plan offerings and the cities of every GBP office, in overrides order.
export function planMainKeywordPins(overrides: Overrides, file: string, plan: Plan, business: string): ServiceTerm[] {
  const services = plan.offerings.map((offering: Offering) => offering.service);
  const cities = [...readGbpProfiles(business).offices.map((office: GbpOffice) => cityOf(office.read_place)), ...plan.offices.flatMap((office: PlanOffice) => office.city_names)];
  return Object.entries(overrides.main_keyword ?? {}).map(([service, term]: [string, string]): ServiceTerm => {
    if (!services.includes(service)) throw new KeywordResearchError('OVERRIDE_STALE', `${file}: main_keyword.${service}: not a plan offering`);
    const word = bannedWord(term, plan.near_me, cities);
    if (word !== undefined) throw new KeywordResearchError('MAIN_KEYWORD_REFUSED', `${file}: main_keyword.${service}: "${term}" holds "${word}"; a main keyword never holds "near me" or an office city`);
    return { service, term };
  });
}

// Every office_pages entry checked against the plan offerings and repeats; a present list, [] included, refuses on a
// business whose GBP offices sit in one distinct office city (the slugify key buildPhrases dedupes on), over every GBP office.
export function planOfficePages(overrides: Overrides, file: string, plan: Plan, business: string): string[] | undefined {
  const pages = overrides.office_pages;
  if (pages === undefined) return undefined;
  const services = plan.offerings.map((offering: Offering) => offering.service);
  pages.forEach((entry: string, index: number) => {
    if (!services.includes(entry)) throw new KeywordResearchError('OVERRIDE_STALE', `${file}: office_pages[${index}]: "${entry}" is not a plan offering`);
    if (pages.indexOf(entry) !== index) throw new KeywordResearchError('OFFICE_PAGES_REFUSED', `${file}: office_pages[${index}]: "${entry}" appears more than once`);
  });
  const cities = unique(readGbpProfiles(business).offices.map((office: GbpOffice) => slugify(cityOf(office.read_place))));
  if (cities.length === 1) {
    throw new KeywordResearchError('OFFICE_PAGES_REFUSED', `${file}: office_pages: the GBP offices sit in one office city (${cities[0]!}); office_pages needs more than one office city`);
  }
  return pages;
}

const MAX_SEEDS_PER_TASK = 20;

const adsLanguage = (plan: Plan): { language_code?: string } => (plan.ads_language_code === undefined ? {} : { language_code: plan.ads_language_code });

export function ideasTasks(plan: Plan): Task[] {
  if (plan.homepage_only === true) return [];
  const seeds = unique(plan.offerings.flatMap((offering: Offering) => offering.seeds));
  const chunks = Array.from({ length: Math.ceil(seeds.length / MAX_SEEDS_PER_TASK) }, (_, index: number) => seeds.slice(index * MAX_SEEDS_PER_TASK, (index + 1) * MAX_SEEDS_PER_TASK));
  return unique(plan.offices.map((office: PlanOffice) => office.ads_location_code)).flatMap((code: number) =>
    chunks.map((keywords: string[]): Task => ({ keywords, location_code: code, ...adsLanguage(plan) }))
  );
}

// ---------- answers (D7, IN4) ----------

const MONTHLY_SHAPE = openObject({ year: num, month: num, search_volume: nullableNum });
const ROW_SHAPE = openObject({
  keyword: text,
  location_code: num,
  search_volume: nullableNum,
  monthly_searches: nullable(list(MONTHLY_SHAPE)),
  cpc: nullableNum,
  low_top_of_page_bid: nullableNum,
  high_top_of_page_bid: nullableNum
});
const ANSWER_SHAPE = openObject({
  tasks: list(openObject({ data: openObject({ keywords: list(text), location_code: num, language_code: optional(text) }), result: nullableList(ROW_SHAPE) }))
});
type Row = Out<typeof ROW_SHAPE>;
type Answer = { file: string; kind: 'keyword-ideas' | 'search-volume'; keywords: string[]; location_code: number; language_code: string | undefined; rows: Row[] };

const ANSWER_FILE = /^(keyword-ideas|search-volume)-.*\.json$/;

// Only the answers in the plan's Ads language: an earlier run in another language may have left its own.
export function readAnswers(dir: string, plan: Pick<Plan, 'ads_language_code'>): Answer[] {
  return readdirSync(dir)
    .filter((name: string) => ANSWER_FILE.test(name) && !name.includes('.manifest'))
    .sort(compareText)
    .map((name: string): Answer => {
      const file = path.join(dir, name);
      const body = ANSWER_SHAPE(JSON.parse(readFileSync(file, 'utf8')), '', fieldInvalid(file));
      const task = body.tasks[0];
      if (task === undefined) return fieldInvalid(file)('tasks', 'must hold one task');
      return { file, kind: name.startsWith('keyword-ideas-') ? 'keyword-ideas' : 'search-volume', keywords: task.data.keywords, location_code: task.data.location_code, language_code: task.data.language_code, rows: task.result };
    })
    .filter((answer: Answer) => answer.language_code === plan.ads_language_code);
}

const volumeKey = (code: number, keyword: string): string => `${code}|${keyword}`;
export type Volumes = ReadonlyMap<string, Row>;

export const volumeMap = (answers: readonly Answer[]): Volumes =>
  new Map(answers.flatMap((answer: Answer) => answer.rows.map((row: Row): [string, Row] => [volumeKey(row.location_code, row.keyword), row])));

const groupVolume = (volumes: Volumes, code: number, term: string): number | null => volumes.get(volumeKey(code, term))?.search_volume ?? null;

export const VOLUME_TASKS_FILE = 'volume-tasks.json';

function requiredVolume(volumes: Volumes, code: number, term: string, file: string): number | null {
  const row = volumes.get(volumeKey(code, term));
  if (row === undefined) throw new KeywordResearchError('ANSWER_MISSING', `no saved volume for "${term}" at location ${code}; run search-volume with ${file}`);
  return row.search_volume;
}

// Sum of search_volume over the distinct rows of the terms at one code; rows equal on all five fields count once.
// Null only when no term has a known volume (D5).
function groupedVolume(volumes: Volumes, code: number, terms: readonly string[]): number | null {
  const known = unique(terms).flatMap((term: string): Row[] => {
    const row = volumes.get(volumeKey(code, term));
    return row === undefined || row.search_volume === null ? [] : [row];
  });
  if (known.length === 0) return null;
  const distinct = new Map(
    known.map((row: Row): [string, number] => [JSON.stringify([row.search_volume, row.monthly_searches, row.cpc, row.low_top_of_page_bid, row.high_top_of_page_bid]), row.search_volume!])
  );
  return [...distinct.values()].reduce((sum: number, volume: number) => sum + volume, 0);
}

const sameKeywords = (a: readonly string[], b: readonly string[]): boolean => [...a].sort().join('\n') === [...b].sort().join('\n');
const byVolume =
  (volumeOf: (term: string) => number | null) =>
  (a: string, b: string): number =>
    (volumeOf(b) ?? -1) - (volumeOf(a) ?? -1) || compareText(a, b);
// Highest value first, null after every known value; Array.prototype.sort is stable, so ties keep input order.
const byValueDesc =
  <T>(scoreOf: (item: T) => number | null) =>
  (a: T, b: T): number =>
    (scoreOf(b) ?? -1) - (scoreOf(a) ?? -1);

export type Cut = { candidates: { terms: string[] }; volumeTasks: Task[] };

export function cutIdeas(plan: Plan, answers: readonly Answer[], settings: Settings): Cut {
  if (plan.homepage_only === true) {
    const regionPhrases = unique(plan.regions.map((region) => region.phrase));
    return {
      candidates: { terms: [] },
      volumeTasks: regionPhrases.length === 0 ? [] : [{ keywords: regionPhrases, location_code: plan.area.ads_location_code, ...adsLanguage(plan) }]
    };
  }
  const ideas = answers.filter((answer: Answer) => answer.kind === 'keyword-ideas');
  const answered = ideasTasks(plan).map((task: Task): Answer => {
    const found = ideas.find((answer: Answer) => answer.location_code === task.location_code && sameKeywords(answer.keywords, task.keywords));
    if (found === undefined) throw new KeywordResearchError('ANSWER_MISSING', `no keyword-ideas answer for location ${task.location_code} seeds ${task.keywords.join(', ')}`);
    return found;
  });
  const rowsAt = (code: number): Row[] => answered.filter((answer: Answer) => answer.location_code === code).flatMap((answer: Answer) => answer.rows);
  const codes = unique(plan.offices.map((office: PlanOffice) => office.ads_location_code));
  const kept = codes.flatMap((code: number) => {
    // Place is the row index counted against its answer's seed count, so tied terms rank alike in every answer; a term in several answers counts at its best place.
    const placed = answered
      .filter((answer: Answer) => answer.location_code === code)
      .flatMap((answer: Answer) => answer.rows.map((row: Row, index: number) => ({ keyword: row.keyword, volume: row.search_volume, place: index / answer.keywords.length })))
      .sort((a, b) => a.place - b.place);
    const best = placed.filter((entry, index: number) => placed.findIndex((other) => other.keyword === entry.keyword) === index);
    return best
      .sort(byValueDesc((entry) => entry.volume))
      .slice(0, settings.ideas_cap_per_area.value)
      .map((entry) => entry.keyword);
  });
  const recordPhrases = plan.offerings.map((offering: Offering) => offering.record_phrase);
  const omitted = (code: number, terms: readonly string[]): string[] => {
    const seen = new Set(rowsAt(code).map((row: Row) => row.keyword));
    return terms.filter((term: string) => !seen.has(term));
  };
  // Per code: omitted record phrases, then the omitted city phrases of the offices at that code (N1).
  const needs: [number, string[]][] = [
    ...codes.map((code: number): [number, string[]] => [code, omitted(code, recordPhrases)]),
    ...plan.offices.map((office: PlanOffice): [number, string[]] => [office.ads_location_code, omitted(office.ads_location_code, office.city_phrases.map((entry: ServiceTerm) => entry.term))]),
    [plan.area.ads_location_code, omitted(plan.area.ads_location_code, plan.regions.map((region) => region.phrase))]
  ];
  const volumeTasks = unique(needs.map(([code]) => code))
    .map((code: number): Task => ({
      keywords: unique(needs.filter(([other]) => other === code).flatMap(([, terms]) => terms)),
      location_code: code,
      ...adsLanguage(plan)
    }))
    .filter((task: Task) => task.keywords.length > 0);
  return { candidates: { terms: unique([...kept, ...recordPhrases]).sort(compareText) }, volumeTasks };
}

export const readCandidates = (file: string): { terms: string[] } => object({ terms: list(text) })(readYamlFile(file), '', fieldInvalid(file));

// ---------- groups check (D8, IN3): shared by check-groups.ts and build-phrases.ts ----------

const GROUPS_SHAPE = object({ assignments: mapOf(list(text)), unfit: list(object({ term: text, reason: text })), provider: optional(mapOf(list(text))) });
export type Groups = Out<typeof GROUPS_SHAPE>;

export function checkGroups(plan: Plan, candidates: readonly string[], file: string): Groups {
  const refuse = (detail: string): never => {
    throw new KeywordResearchError('GROUPS_INVALID', detail);
  };
  const groups = GROUPS_SHAPE(readYamlFile(file), '', (where, detail) => refuse(`${file}: ${where}: ${detail}; rerun keyword research`));
  const slugs = plan.offerings.map((offering: Offering) => offering.service);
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
  const stray = plan.offerings.find((offering: Offering) => !(groups.assignments[offering.service] ?? []).includes(offering.record_phrase));
  if (stray !== undefined) refuse(`"${stray.record_phrase}": record phrase of ${stray.service} must sit in the ${stray.service} group`);
  // D1: the local route marks provider terms, each inside its own group; other routes mark none.
  if (plan.route !== 'local') {
    if (groups.provider !== undefined) refuse('provider: only the local route marks provider terms');
    return groups;
  }
  if (groups.provider === undefined) return refuse('provider: the local route needs a provider mapping (it may be {})');
  for (const [slug, terms] of Object.entries(groups.provider)) {
    if (!slugs.includes(slug)) refuse(`provider.${slug}: not a plan offering slug`);
    const outside = terms.find((term: string) => !(groups.assignments[slug] ?? []).includes(term));
    if (outside !== undefined) refuse(`provider.${slug}: "${outside}" is not in the ${slug} group`);
  }
  return groups;
}

// ---------- head term (D8, IN4, IN5; local D3) ----------

export type Head = { head_term: string; volume: number | null; unknown_volume: boolean };

const bucketIndex = (buckets: readonly number[], volume: number): number => buckets.findLastIndex((bucket: number) => bucket <= volume);

// National and e-commerce rule.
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

// Local rule: the provider terms plus the office city phrase, highest volume first; on an exact tie the term
// not naming the office city, then provider-list order (stable sort; the city phrase is listed last). All null: the marked record phrase, else the first provider term, else the city phrase.
export function localHeadTerm(
  marked: readonly string[],
  cityPhrase: string,
  recordPhrase: string,
  cityNames: readonly string[],
  volumeOf: (term: string) => number | null
): { head_term: string; volume: number | null } {
  const namesCity = (term: string): number => (cityNames.some((name: string) => hasWord(term, name)) ? 1 : 0);
  const top = unique([...marked, cityPhrase]).sort((a: string, b: string) => (volumeOf(b) ?? -1) - (volumeOf(a) ?? -1) || namesCity(a) - namesCity(b))[0]!;
  const volume = volumeOf(top);
  if (volume !== null) return { head_term: top, volume };
  return { head_term: marked.includes(recordPhrase) ? recordPhrase : (marked[0] ?? cityPhrase), volume: null };
}

// ---------- phrases.yaml (D11, D4-D9, D14, D16) ----------

const UNSURE = ['city_only', 'unknown_volume'] as const;
type Unsure = (typeof UNSURE)[number];
const SERVICE_SHAPE = object({
  service: text,
  head_term: text,
  volume: nullableNum,
  grouped_volume: nullableNum,
  city_phrase: bool,
  pinned: bool,
  unsure: list(oneOf(UNSURE)),
  terms: list(object({ term: text, volume: nullableNum })),
  category: optional(text)
});
const OFFICE_PHRASES_SHAPE = object({ office: text, read_place: text, uule: optional(text), city_names: optional(list(text)), services: list(SERVICE_SHAPE) });
const PAGE_SHAPE = object({ page: text, queries: list(text) });
const MARKET_REGION_SHAPE = object({ name: text, phrase: text, volume: nullableNum, covers_all: bool });
const PHRASES_SHAPE = object({
  language_code: optional(text),
  area: AREA_SHAPE,
  offices: list(OFFICE_PHRASES_SHAPE),
  homepage: object({ term: text, region: optional(nullableText) }),
  homepage_only: optional(bool),
  market_regions: optional(list(MARKET_REGION_SHAPE)),
  main_keywords: optional(list(SERVICE_TERM_SHAPE)),
  geo_areas: list(GEO_SHAPE),
  pages: list(PAGE_SHAPE)
});
export type ServicePhrase = Out<typeof SERVICE_SHAPE>;
export type OfficePhrases = Out<typeof OFFICE_PHRASES_SHAPE>;
export type Page = Out<typeof PAGE_SHAPE>;
export type Phrases = Out<typeof PHRASES_SHAPE>;

const officeTotal = (office: OfficePhrases): number => office.services.reduce((sum: number, service: ServicePhrase) => sum + (service.grouped_volume ?? 0), 0);

export function buildPhrases(plan: Plan, groups: Groups | null, volumes: Volumes, settings: Settings): Phrases {
  const buckets = settings.ads_volume_buckets.value;
  const local = plan.route === 'local';
  const homepageOnly = plan.homepage_only === true;
  const assignments = groups?.assignments ?? {};
  const provider = groups?.provider ?? {};
  if (!homepageOnly) for (const office of plan.offices) for (const offering of plan.offerings) requiredVolume(volumes, office.ads_location_code, offering.record_phrase, VOLUME_TASKS_FILE);
  const serviceAt = (office: PlanOffice, offering: Offering): ServicePhrase => {
    const code = office.ads_location_code;
    const volumeOf = (term: string): number | null => groupVolume(volumes, code, term);
    const terms = assignments[offering.service]!;
    const marked = provider[offering.service] ?? [];
    const cityPhrase: string | null = local ? office.city_phrases.find((entry: ServiceTerm) => entry.service === offering.service)!.term : null;
    const pin = plan.pins.find((entry: Pin) => entry.service === offering.service && entry.office === office.office);
    const head = ((): { head_term: string; volume: number | null; unsure: Unsure[] } => {
      if (pin !== undefined) {
        const volume = volumeOf(pin.term);
        return { head_term: pin.term, volume, unsure: volume === null ? ['unknown_volume'] : [] };
      }
      if (cityPhrase === null) {
        const found = headTerm(terms, offering.record_phrase, volumeOf, buckets);
        return { head_term: found.head_term, volume: found.volume, unsure: found.unknown_volume ? ['unknown_volume'] : [] };
      }
      const found = localHeadTerm(marked, cityPhrase, offering.record_phrase, office.city_names, (term: string) =>
        term === cityPhrase ? requiredVolume(volumes, code, term, VOLUME_TASKS_FILE) : volumeOf(term)
      );
      const cityOnly: Unsure[] = marked.every((term: string) => term === cityPhrase) ? ['city_only'] : [];
      return { ...found, unsure: [...cityOnly, ...(found.volume === null ? (['unknown_volume'] as const) : [])] };
    })();
    return {
      service: offering.service,
      head_term: head.head_term,
      volume: head.volume,
      grouped_volume: groupedVolume(volumes, code, cityPhrase === null ? terms : [...terms, cityPhrase]),
      city_phrase: head.head_term === cityPhrase,
      pinned: pin !== undefined,
      unsure: head.unsure,
      terms: [...terms].sort(byVolume(volumeOf)).map((term: string) => ({ term, volume: volumeOf(term) }))
    };
  };
  const homepageService = (offering: Offering): ServicePhrase => ({
    service: offering.service,
    head_term: offering.record_phrase,
    volume: null,
    grouped_volume: null,
    city_phrase: false,
    pinned: false,
    unsure: [],
    terms: [{ term: offering.record_phrase, volume: null }],
    ...(offering.category === undefined ? {} : { category: offering.category })
  });
  const ranked = plan.offices.map((office: PlanOffice) => ({
    plan: office,
    phrases: {
      office: office.office,
      read_place: office.read_place,
      ...(office.uule === undefined ? {} : { uule: office.uule }),
      ...(local ? { city_names: office.city_names } : {}),
      services: homepageOnly ? plan.offerings.map(homepageService) : plan.offerings.map((offering: Offering) => serviceAt(office, offering)).sort(byValueDesc((service: ServicePhrase) => service.grouped_volume))
    }
  }));
  const ordered = homepageOnly ? ranked : [...ranked].sort(byValueDesc((entry) => officeTotal(entry.phrases)));
  const offices = ordered.map((entry): OfficePhrases => entry.phrases);
  const regionVolume = (phrase: string): number | null => requiredVolume(volumes, plan.area.ads_location_code, phrase, VOLUME_TASKS_FILE);
  // Market region pick (seed decision #697): rank by volume desc with nulls last, record-order ties (stable sort).
  // market_regions holds only the highest-ranked region covering every office; none covers: every candidate in rank order.
  const officeNames = plan.offices.map((office: PlanOffice) => office.office);
  const rankedRegions = [...plan.regions].sort(byValueDesc((entry) => regionVolume(entry.phrase)));
  const covering = (entry: { offices: string[] }): boolean => officeNames.every((name: string) => entry.offices.includes(name));
  const winner = rankedRegions.find(covering);
  const marketRegions = winner !== undefined
    ? [{ name: winner.region, phrase: winner.phrase, volume: regionVolume(winner.phrase), covers_all: true }]
    : rankedRegions.map((entry) => ({ name: entry.region, phrase: entry.phrase, volume: regionVolume(entry.phrase), covers_all: covering(entry) }));
  const heads = offices[0]!.services.map((service: ServicePhrase) => ({ term: service.head_term, volume: service.volume }));
  const homepage = local
    ? { term: plan.main_term }
    : { term: [...heads].sort((a, b) => (b.volume ?? -1) - (a.volume ?? -1) || compareText(a.term, b.term))[0]!.term };
  const cityOffices = ordered
    .map((entry) => ({ city: slugify(cityOf(entry.plan.read_place)), phrases: entry.phrases }))
    .filter((entry, index: number, all) => all.findIndex((other) => other.city === entry.city) === index);
  const codes = unique(plan.offices.map((office: PlanOffice) => office.ads_location_code));
  const summed = (term: string): number | null => {
    const total = codes.reduce((sum: number, code: number) => sum + (groupVolume(volumes, code, term) ?? 0), 0);
    return total === 0 ? null : total;
  };
  // Hub (D9): the bare provider terms by volume over office codes, then provider-list order (stable sort); all null: the marked record phrase, the first provider term, the record phrase.
  const hubHead = (offering: Offering): string => {
    const marked = provider[offering.service] ?? [];
    const top = [...marked].sort((a: string, b: string) => (summed(b) ?? -1) - (summed(a) ?? -1))[0];
    if (top !== undefined && summed(top) !== null) return top;
    return marked.includes(offering.record_phrase) ? offering.record_phrase : (marked[0] ?? offering.record_phrase);
  };
  // Main keyword (seed decision #696): the pin, else the provider terms free of "near me" and office cities by volume over office codes,
  // then provider-list order (stable sort); none left: the record phrase, unless it is banned too.
  const cities = plan.offices.flatMap((office: PlanOffice) => office.city_names);
  const mainKeyword = (offering: Offering): ServiceTerm => {
    const pin = (plan.main_keyword_pins ?? []).find((entry: ServiceTerm) => entry.service === offering.service);
    if (pin !== undefined) return pin;
    const free = (provider[offering.service] ?? []).filter((term: string) => bannedWord(term, plan.near_me, cities) === undefined);
    const top = [...free].sort((a: string, b: string) => (summed(b) ?? -1) - (summed(a) ?? -1))[0];
    if (top !== undefined) return { service: offering.service, term: top };
    if (bannedWord(offering.record_phrase, plan.near_me, cities) === undefined) return { service: offering.service, term: offering.record_phrase };
    throw new KeywordResearchError(
      'MAIN_KEYWORD_MISSING',
      `${offering.service}: no provider term is free of "near me" and office cities, and neither is the record phrase "${offering.record_phrase}"; pin one under main_keyword.${offering.service} in overrides.yaml`
    );
  };
  const pages: Page[] = [
    { page: 'home', queries: [homepage.term] },
    ...(local
      ? [
          ...cityOffices.flatMap((entry): Page[] => [
            { page: `city/${entry.city}`, queries: [homepage.term] },
            ...entry.phrases.services
              .filter((service: ServicePhrase) => plan.office_pages === undefined || plan.office_pages.includes(service.service))
              .map((service: ServicePhrase): Page => ({ page: `city/${entry.city}/${service.service}`, queries: [service.head_term] }))
          ]),
          ...(cityOffices.length > 1 ? plan.offerings.map((offering: Offering): Page => ({ page: `service/${offering.service}`, queries: [hubHead(offering)] })) : [])
        ]
      : offices[0]!.services.map((service: ServicePhrase): Page => ({ page: `offering/${service.service}`, queries: [service.head_term] })))
  ];
  return {
    language_code: plan.language_code,
    area: plan.area,
    offices,
    homepage,
    ...(homepageOnly ? { homepage_only: true } : {}),
    market_regions: marketRegions,
    ...(local ? { main_keywords: plan.offerings.map(mainKeyword) } : {}),
    geo_areas: plan.geo_areas,
    pages
  };
}

export const readPhrases = (file: string): Phrases => PHRASES_SHAPE(readYamlFile(file), '', fieldInvalid(file));

// The search language; a file written before it was recorded is rebuilt, at $0 from its saved answers.
export function requireLanguage(phrases: Pick<Phrases, 'language_code'>, file: string): string {
  if (phrases.language_code === undefined) throw new BusinessFactsError('FIELD_INVALID', `${file}: language_code: missing; rerun full keyword research`);
  return phrases.language_code;
}

// The office city as searchers write it.
export const searchCity = (office: Pick<OfficePhrases, 'read_place' | 'city_names'>): string => office.city_names?.[0] ?? cityOf(office.read_place);

export function requireMainKeywords(phrases: Phrases, file: string): ServiceTerm[] {
  if (phrases.main_keywords === undefined) {
    throw new BusinessFactsError('FIELD_INVALID', `${file}: main_keywords: missing from local phrases; rerun full local keyword research`);
  }
  return phrases.main_keywords;
}

// Lines the skill copies into its log (build-phrases entry point only).
export function noteLines(groups: Groups | null): string[] {
  return (groups?.unfit ?? []).map((entry) => `unfit: ${entry.term} (${entry.reason})`);
}

// The one stdout line reporting the market region pick (seed decision #697): the winner and its reason,
// or that nothing covers every office so all candidates stay in rank order.
export function regionPickLines(plan: Plan, phrases: Phrases, volumes: Volumes): string[] {
  const entries = phrases.market_regions ?? [];
  if (entries.length === 0 || plan.regions.length === 0) return [];
  const officeNames = plan.offices.map((office: PlanOffice) => office.office);
  const volumeOf = (phrase: string): number | null => groupVolume(volumes, plan.area.ads_location_code, phrase);
  // The line enumerates every ranked candidate, losers included, so the pick is auditable from stdout alone.
  const list = [...plan.regions]
    .sort(byValueDesc((entry) => volumeOf(entry.phrase)))
    .map((entry) => {
      const covers = officeNames.every((name: string) => entry.offices.includes(name));
      return `${entry.region}: ${covers ? 'every office' : `offices ${entry.offices.join(', ')}`}, volume ${volumeOf(entry.phrase) ?? 'null'}`;
    })
    .join('; ');
  const winner = entries[0]!;
  return [
    winner.covers_all
      ? `region pick: ${winner.name} — ${list} — covers every office, picked by volume, record order on ties`
      : `region pick: none covers every office — ${list} — all kept in rank order`
  ];
}

// ---------- targeted merge (D12, N6, D17) ----------

// With head services (--head-terms): keep base and change only each named service's head fields and its city page query, taken from the entries.
// Without: replace mode splices the office entry, its geo rows and its city/<city> and city/<city>/* pages.
export function mergeOffice(base: Phrases, office: string, entriesValue: Yaml, headServices: readonly string[] | undefined): { phrases: Phrases; notes: string[] } {
  const refuse = (detail: string): never => {
    throw new KeywordResearchError('ENTRIES_INVALID', detail);
  };
  const entries = PHRASES_SHAPE(entriesValue, '', (where, detail) => refuse(`${where}: ${detail}`));
  const at = base.offices.findIndex((entry: OfficePhrases) => entry.office === office);
  if (at < 0) throw new KeywordResearchError('OFFICE_UNKNOWN', `"${office}" is not an office in phrases.yaml`);
  const named = entries.offices.map((entry: OfficePhrases) => entry.office);
  if (named.length !== 1 || named[0] !== office) refuse(`offices must hold exactly one entry for "${office}"; found ${named.join(', ') || 'none'}`);
  const otherGeo = entries.geo_areas.find((row: Geo) => row.office !== office);
  if (otherGeo !== undefined) refuse(`geo_areas name office "${otherGeo.office}"; only "${office}" may be merged`);
  const entryOffice = entries.offices[0]!;
  const heads = new Map(
    (headServices ?? []).map((name: string): [string, ServicePhrase] => [
      name,
      entryOffice.services.find((service: ServicePhrase) => service.service === name) ?? refuse(`offices[0].services: no service "${name}" for --head-terms`)
    ])
  );
  const city = slugify(cityOf(base.offices[at]!.read_place));
  const owned = (page: Page): boolean => page.page === `city/${city}` || page.page.startsWith(`city/${city}/`);
  const splice = <T>(items: readonly T[], mine: (item: T) => boolean, replacement: readonly T[]): T[] => {
    const first = items.findIndex(mine);
    const kept = items.filter((item: T) => !mine(item));
    const position = first < 0 ? kept.length : items.slice(0, first).filter((item: T) => !mine(item)).length;
    return [...kept.slice(0, position), ...replacement, ...kept.slice(position)];
  };
  const replaceAt = (replacement: (entry: OfficePhrases) => OfficePhrases): OfficePhrases[] =>
    base.offices.map((entry: OfficePhrases, index: number) => (index === at ? replacement(entry) : entry));
  const phrases: Phrases =
    headServices === undefined
      ? {
          ...base,
          offices: replaceAt(() => entryOffice),
          geo_areas: splice(base.geo_areas, (row: Geo) => row.office === office, entries.geo_areas),
          pages: splice(base.pages, owned, entries.pages.filter(owned))
        }
      : {
          ...base,
          offices: replaceAt((entry: OfficePhrases) => ({
            ...entry,
            services: entry.services.map((service: ServicePhrase) => {
              const head = heads.get(service.service);
              return head === undefined
                ? service
                : { ...service, head_term: head.head_term, volume: head.volume, unsure: head.unsure, pinned: head.pinned, city_phrase: head.city_phrase };
            })
          })),
          pages: base.pages.map((page: Page): Page => {
            const head = [...heads.values()].find((service: ServicePhrase) => page.page === `city/${city}/${service.service}`);
            return head === undefined ? page : { ...page, queries: [head.head_term] };
          })
        };
  return {
    phrases,
    notes: [
      ...phrases.offices.map((entry: OfficePhrases) => `office total: ${entry.office} ${officeTotal(entry)}`),
      ...base.pages.filter((page: Page) => page.page.startsWith('service/')).map((page: Page) => `hub not recomputed: ${page.page}`)
    ]
  };
}

// ---------- CLI ----------

type Args<R extends string, O extends string, B extends string> = Record<R, string> & Partial<Record<O, string>> & Partial<Record<B, boolean>>;

// Strict string flags, plus bare boolean flags when given. Exit 2 on bad usage, exit 1 with `<script>: <CODE>: <detail>` on a refusal.
export function runCli<R extends string, O extends string, B extends string = never>(
  script: string,
  required: readonly R[],
  optionalFlags: readonly O[],
  main: (args: Args<R, O, B>, usage: (message: string) => never) => string[],
  booleanFlags: readonly B[] = [] as const
): void {
  const usage = (message: string): never => {
    const expected = [
      ...required.map((name: R) => `--${name} <value>`),
      ...optionalFlags.map((name: O) => `[--${name} <value>]`),
      ...booleanFlags.map((name: B) => `[--${name}]`)
    ].join(' ');
    console.error(`${script}: usage: ${message}; expected ${expected}`);
    process.exit(2);
  };
  const options = Object.fromEntries([
    ...[...required, ...optionalFlags].map((name: string) => [name, { type: 'string' as const }]),
    ...booleanFlags.map((name: string) => [name, { type: 'boolean' as const }])
  ]);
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
  const args = Object.fromEntries(Object.entries(values).filter(([, value]) => typeof value === 'string' || value === true)) as Args<R, O, B>;
  try {
    const lines = main(args, usage);
    if (lines.length > 0) console.log(lines.join('\n'));
  } catch (error) {
    if (!(error instanceof BusinessFactsError) && !(error instanceof KeywordResearchError)) throw error;
    console.error(`${script}: ${error.message}`);
    process.exit(1);
  }
}
