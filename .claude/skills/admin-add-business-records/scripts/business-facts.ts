// Types, parsers and readers for the business facts records under <business>/facts/:
// gbp-profiles.yaml, services.yaml, market.yaml and trust.yaml.
import { existsSync, readFileSync } from 'fs';
import * as path from 'path';
import { CORE_SCHEMA, YAMLException, load } from 'js-yaml';
import { PAGE_TYPES } from '../../write-content/scripts/unit-type-rules';

export type GbpOffice = {
  name: string;
  place_id: string;
  phone: string | null;
  primary_category: string;
  secondary_categories: string[];
  office_type: 'plb' | 'sab';
  read_place: string;
};
export type GbpProfiles = { offices: GbpOffice[] };
export type ServicesFacts = { always_page: string[]; never_page: string[]; aliases: Record<string, string[]> };
export type MarketRegion = { name: string; offices: string[] };
export type MarketFacts = {
  read_place?: string;
  business_model?: 'B2B' | 'B2C' | 'B2B2C' | 'D2C';
  ecommerce_model?: 'B2C' | 'DTC' | 'MARKETPLACE' | 'B2B';
  regions?: (string | MarketRegion)[];
};
export type TrustDisclosure = { text: string; page_types: string[] };
export type TrustFacts = {
  licences: string[];
  insurance: string[];
  guarantees: string[];
  pricing_stance: string | null;
  disclosures: TrustDisclosure[];
};
export type LocationRow = { location_name: string; location_code: number; location_type: string };
export type LocationLists = { serp: ReadonlySet<string>; ads: ReadonlySet<string> };

export type BusinessFactsCode =
  | 'MISSING_BUSINESS_DATA'
  | 'YAML_INVALID'
  | 'FIELD_INVALID'
  | 'UNKNOWN_KEY'
  | 'PLACE_NOT_IN_LIST'
  | 'LIST_INVALID';

export class BusinessFactsError extends Error {
  constructor(readonly code: BusinessFactsCode, readonly detail: string) {
    super(`${code}: ${detail}`);
  }
}

export const GBP_FILE = 'facts/gbp-profiles.yaml';
export const SERVICES_FILE = 'facts/services.yaml';
export const MARKET_FILE = 'facts/market.yaml';
export const TRUST_FILE = 'facts/trust.yaml';
export const COORDINATES_FILE = 'facts/office-coordinates.yaml';
export const COORDINATES_REBUILD = 'rebuild it with admin-add-business-records/scripts/build-office-coordinates.ts';

export type Coordinates = { latitude: number; longitude: number };
export type OfficeCoordinates = { offices: { name: string; coordinates: Coordinates | null }[] };

const OFFICE_TYPES = ['plb', 'sab'] as const;
const BUSINESS_MODELS = ['B2B', 'B2C', 'B2B2C', 'D2C'] as const;
const ECOMMERCE_MODELS = ['B2C', 'DTC', 'MARKETPLACE', 'B2B'] as const;
const SERVICES_KEYS = ['always_page', 'never_page', 'aliases'] as const;
const MARKET_KEYS = ['read_place', 'business_model', 'ecommerce_model', 'regions'] as const;
const MAX_REGIONS = 3;
const TRUST_KEYS = ['licences', 'insurance', 'guarantees', 'pricing_stance', 'disclosures'] as const;
const DISCLOSURE_KEYS = ['text', 'page_types'] as const;

export type Yaml = ReturnType<typeof load>;
export type YamlRecord = Record<string, Yaml>;

export const isRecord = (value: Yaml): value is YamlRecord => typeof value === 'object' && value !== null && !Array.isArray(value);

export const isText = (value: Yaml): value is string => typeof value === 'string' && value.trim() !== '';

const oneOf = <T extends string>(values: readonly T[], value: Yaml): value is T =>
  typeof value === 'string' && (values as readonly string[]).includes(value);

const invalid = (file: string, where: string, detail: string): BusinessFactsError =>
  new BusinessFactsError('FIELD_INVALID', `${file}: ${where}: ${detail}`);

function textList(value: Yaml, file: string, where: string): string[] {
  if (!Array.isArray(value) || !value.every(isText)) throw invalid(file, where, 'must be a list of non-blank strings');
  return value;
}

function refuseUnknownKeys(record: YamlRecord, known: readonly string[], file: string, prefix: string = ''): void {
  const unknown = Object.keys(record).find((key: string) => !known.includes(key));
  if (unknown !== undefined) throw new BusinessFactsError('UNKNOWN_KEY', `${file}: ${prefix}${unknown}: unknown key; allowed ${known.join('|')}`);
}

// CORE_SCHEMA keeps dates and other plain scalars as strings.
export function loadYaml(text: string, file: string): Yaml {
  try {
    return load(text, { schema: CORE_SCHEMA });
  } catch (error) {
    if (!(error instanceof YAMLException)) throw error;
    throw new BusinessFactsError('YAML_INVALID', `${file}: ${error.message}`);
  }
}

function parseOffice(value: Yaml, index: number): GbpOffice {
  const label = isRecord(value) && isText(value.name) ? value.name : `offices[${index}]`;
  if (!isRecord(value)) throw invalid(GBP_FILE, label, 'must be a mapping');
  const text = (field: string): string => {
    const found = value[field];
    if (!isText(found)) throw invalid(GBP_FILE, `${label}.${field}`, 'is missing or blank');
    return found;
  };
  const phone = value.phone;
  if (phone !== null && typeof phone !== 'string') throw invalid(GBP_FILE, `${label}.phone`, 'must be a string or null');
  const officeType = value.office_type;
  if (!oneOf(OFFICE_TYPES, officeType)) throw invalid(GBP_FILE, `${label}.office_type`, `must be one of ${OFFICE_TYPES.join('|')}`);
  return {
    name: text('name'),
    place_id: text('place_id'),
    phone,
    primary_category: text('primary_category'),
    secondary_categories: textList(value.secondary_categories, GBP_FILE, `${label}.secondary_categories`),
    office_type: officeType,
    read_place: text('read_place')
  };
}

export function parseGbpProfiles(value: Yaml): GbpProfiles {
  if (!isRecord(value) || !Array.isArray(value.offices)) throw invalid(GBP_FILE, 'offices', 'must be a list');
  const offices = value.offices.map(parseOffice);
  const duplicate = offices.find((office: GbpOffice, index: number) => offices.findIndex((other: GbpOffice) => other.name === office.name) !== index);
  if (duplicate !== undefined) throw invalid(GBP_FILE, `${duplicate.name}.name`, 'appears more than once');
  return { offices };
}

export function parseServicesFacts(value: Yaml): ServicesFacts {
  if (value === null || value === undefined) return { always_page: [], never_page: [], aliases: {} };
  if (!isRecord(value)) throw invalid(SERVICES_FILE, 'services', 'must be a mapping');
  refuseUnknownKeys(value, SERVICES_KEYS, SERVICES_FILE);
  const list = (key: string): string[] => (value[key] === undefined ? [] : textList(value[key], SERVICES_FILE, key));
  const aliases = value.aliases ?? {};
  if (!isRecord(aliases)) throw invalid(SERVICES_FILE, 'aliases', 'must be a mapping of service to alias list');
  return {
    always_page: list('always_page'),
    never_page: list('never_page'),
    aliases: Object.fromEntries(Object.entries(aliases).map(([service, names]: [string, Yaml]): [string, string[]] => {
      const parsed = textList(names, SERVICES_FILE, `aliases.${service}`);
      if (parsed.length === 0) throw invalid(SERVICES_FILE, `aliases.${service}`, 'must not be empty');
      return [service, parsed];
    }))
  };
}

export function parseMarketFacts(value: Yaml): MarketFacts {
  if (value === null || value === undefined) return {};
  if (!isRecord(value)) throw invalid(MARKET_FILE, 'market', 'must be a mapping');
  refuseUnknownKeys(value, MARKET_KEYS, MARKET_FILE);
  const { read_place: readPlace, business_model: businessModel, ecommerce_model: ecommerceModel, regions } = value;
  if (readPlace !== undefined && !isText(readPlace)) throw invalid(MARKET_FILE, 'read_place', 'must be a non-blank string');
  if (businessModel !== undefined && !oneOf(BUSINESS_MODELS, businessModel)) {
    throw invalid(MARKET_FILE, 'business_model', `must be one of ${BUSINESS_MODELS.join('|')}`);
  }
  if (ecommerceModel !== undefined && !oneOf(ECOMMERCE_MODELS, ecommerceModel)) {
    throw invalid(MARKET_FILE, 'ecommerce_model', `must be one of ${ECOMMERCE_MODELS.join('|')}`);
  }
  const regionList = regions === undefined ? undefined : parseMarketRegions(regions);
  if (regionList !== undefined && (regionList.length < 1 || regionList.length > MAX_REGIONS)) {
    throw invalid(MARKET_FILE, 'regions', `must hold 1 to ${MAX_REGIONS} region entries`);
  }
  return {
    ...(readPlace === undefined ? {} : { read_place: readPlace }),
    ...(businessModel === undefined ? {} : { business_model: businessModel }),
    ...(ecommerceModel === undefined ? {} : { ecommerce_model: ecommerceModel }),
    ...(regionList === undefined ? {} : { regions: regionList })
  };
}

function parseDisclosure(value: Yaml, index: number): TrustDisclosure {
  const where = `disclosures[${index}]`;
  if (!isRecord(value)) throw invalid(TRUST_FILE, where, 'must be a mapping with text and page_types');
  refuseUnknownKeys(value, DISCLOSURE_KEYS, TRUST_FILE, `${where}.`);
  if (!isText(value.text)) throw invalid(TRUST_FILE, `${where}.text`, 'must be a non-blank string');
  const pageTypes = value.page_types;
  if (!Array.isArray(pageTypes) || pageTypes.length === 0) throw invalid(TRUST_FILE, `${where}.page_types`, 'must be a non-empty list of pageType values');
  if (!pageTypes.every((entry: Yaml): entry is string => oneOf(PAGE_TYPES, entry))) {
    const unknown = pageTypes.find((entry: Yaml) => !oneOf(PAGE_TYPES, entry));
    throw invalid(TRUST_FILE, `${where}.page_types`, `"${String(unknown)}" is not a pageType; allowed ${PAGE_TYPES.join('|')}`);
  }
  return { text: value.text, page_types: pageTypes };
}

export function parseTrustFacts(value: Yaml): TrustFacts {
  if (!isRecord(value)) throw invalid(TRUST_FILE, 'trust', 'must be a mapping with at least one fact');
  refuseUnknownKeys(value, TRUST_KEYS, TRUST_FILE);
  const list = (key: string): string[] => {
    if (value[key] === undefined) return [];
    const parsed = textList(value[key], TRUST_FILE, key);
    if (parsed.length === 0) throw invalid(TRUST_FILE, key, 'must not be empty');
    return parsed;
  };
  const { pricing_stance: stance, disclosures } = value;
  if (stance !== undefined && !isText(stance)) throw invalid(TRUST_FILE, 'pricing_stance', 'must be a non-blank string');
  if (disclosures !== undefined && (!Array.isArray(disclosures) || disclosures.length === 0)) {
    throw invalid(TRUST_FILE, 'disclosures', 'must be a non-empty list of mappings');
  }
  return {
    licences: list('licences'),
    insurance: list('insurance'),
    guarantees: list('guarantees'),
    pricing_stance: stance ?? null,
    disclosures: disclosures === undefined ? [] : disclosures.map(parseDisclosure)
  };
}

export function checkReadPlace(place: string, lists: LocationLists, file: string, where: string): void {
  const missing = (['serp', 'ads'] as const).filter((list: 'serp' | 'ads') => !lists[list].has(place));
  if (missing.length > 0) {
    throw new BusinessFactsError('PLACE_NOT_IN_LIST', `${file}: ${where}: "${place}" is not in the ${missing.join(' and ')} location list`);
  }
}

// A region entry is a bare name (covers every office) or {name, offices} (covers only the named offices).
const REGION_KEYS = ['name', 'offices'] as const;
function parseMarketRegions(value: Yaml): (string | MarketRegion)[] {
  if (!Array.isArray(value)) throw invalid(MARKET_FILE, 'regions', 'must be a list of region names or {name, offices} mappings');
  return value.map((entry: Yaml, index: number): string | MarketRegion => {
    const where = `regions[${index}]`;
    if (isText(entry)) return entry;
    if (!isRecord(entry)) throw invalid(MARKET_FILE, where, 'must be a region name or a {name, offices} mapping');
    refuseUnknownKeys(entry, REGION_KEYS, MARKET_FILE, `${where}.`);
    if (!isText(entry.name)) throw invalid(MARKET_FILE, `${where}.name`, 'must be a non-blank string');
    if (!Array.isArray(entry.offices) || entry.offices.length === 0 || !entry.offices.every(isText)) {
      throw invalid(MARKET_FILE, `${where}.offices`, 'must be a non-empty list of office names');
    }
    return { name: entry.name, offices: entry.offices as string[] };
  });
}

function coordinate(value: Yaml, where: string, limit: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > limit) {
    throw invalid(COORDINATES_FILE, where, `must be a finite number from -${limit} to ${limit}`);
  }
  return value;
}

function parseCoordinatesRow(row: YamlRecord, office: GbpOffice): OfficeCoordinates['offices'][number] {
  refuseUnknownKeys(row, ['name', 'coordinates'], COORDINATES_FILE, `${office.name}.`);
  const value = row.coordinates;
  if (value === null) return { name: office.name, coordinates: null };
  if (office.office_type === 'sab') throw invalid(COORDINATES_FILE, `${office.name}.coordinates`, 'must be null on a sab office');
  if (!isRecord(value)) throw invalid(COORDINATES_FILE, `${office.name}.coordinates`, 'must be {latitude, longitude} or null');
  refuseUnknownKeys(value, ['latitude', 'longitude'], COORDINATES_FILE, `${office.name}.coordinates.`);
  return {
    name: office.name,
    coordinates: {
      latitude: coordinate(value.latitude, `${office.name}.coordinates.latitude`, 90),
      longitude: coordinate(value.longitude, `${office.name}.coordinates.longitude`, 180)
    }
  };
}

// Reads the record against gbp-profiles.yaml: the same office names in the same order, sab rows null.
export function parseOfficeCoordinates(value: Yaml, profiles: GbpProfiles): OfficeCoordinates {
  if (!isRecord(value) || !Array.isArray(value.offices) || !value.offices.every(isRecord)) throw invalid(COORDINATES_FILE, 'offices', 'must be a list of mappings');
  refuseUnknownKeys(value, ['offices'], COORDINATES_FILE);
  const rows = value.offices as YamlRecord[];
  const names = rows.map((row: YamlRecord) => String(row.name));
  const expected = profiles.offices.map((office: GbpOffice) => office.name);
  if (rows.length !== expected.length || rows.some((row: YamlRecord, index: number) => row.name !== expected[index])) {
    throw invalid(COORDINATES_FILE, 'offices', `names [${names.join(', ')}] must be the ${GBP_FILE} offices [${expected.join(', ')}] in order; ${COORDINATES_REBUILD}`);
  }
  return { offices: rows.map((row: YamlRecord, index: number) => parseCoordinatesRow(row, profiles.offices[index]!)) };
}

// The one office check both check-business-facts.ts and build-gbp-profiles.ts run.
export function checkGbpProfiles(value: Yaml, lists: LocationLists): GbpProfiles {
  const profiles = parseGbpProfiles(value);
  for (const office of profiles.offices) checkReadPlace(office.read_place, lists, GBP_FILE, `${office.name}.read_place`);
  return profiles;
}

export function checkMarketFacts(value: Yaml, lists: LocationLists, offices: readonly string[] = []): MarketFacts {
  const market = parseMarketFacts(value);
  if (market.read_place !== undefined) checkReadPlace(market.read_place, lists, MARKET_FILE, 'read_place');
  for (const region of market.regions ?? []) {
    if (typeof region === 'string') continue;
    const unknown = region.offices.find((name: string) => !offices.includes(name));
    if (unknown !== undefined) throw invalid(MARKET_FILE, `regions.offices.${unknown}`, `not an office in ${GBP_FILE}`);
  }
  return market;
}

const factsFile = (businessDir: string, file: string): string => path.join(businessDir, file);

export function readFactsYaml(businessDir: string, file: string): Yaml {
  return loadYaml(readFileSync(factsFile(businessDir, file), 'utf8'), file);
}

export function factsFileExists(businessDir: string, file: string): boolean {
  return existsSync(factsFile(businessDir, file));
}

export function readGbpProfiles(businessDir: string): GbpProfiles {
  if (!factsFileExists(businessDir, GBP_FILE)) throw new BusinessFactsError('MISSING_BUSINESS_DATA', GBP_FILE);
  return parseGbpProfiles(readFactsYaml(businessDir, GBP_FILE));
}

export function readServicesFacts(businessDir: string): ServicesFacts {
  return parseServicesFacts(factsFileExists(businessDir, SERVICES_FILE) ? readFactsYaml(businessDir, SERVICES_FILE) : null);
}

export function readMarketFacts(businessDir: string): MarketFacts {
  return parseMarketFacts(factsFileExists(businessDir, MARKET_FILE) ? readFactsYaml(businessDir, MARKET_FILE) : null);
}

export function readTrustFacts(businessDir: string): TrustFacts {
  if (!factsFileExists(businessDir, TRUST_FILE)) return { licences: [], insurance: [], guarantees: [], pricing_stance: null, disclosures: [] };
  return parseTrustFacts(readFactsYaml(businessDir, TRUST_FILE));
}

export function readLocationRows(listFile: string): LocationRow[] {
  const body: Yaml = JSON.parse(readFileSync(listFile, 'utf8'));
  const tasks = isRecord(body) ? body.tasks : undefined;
  const task: Yaml = Array.isArray(tasks) ? tasks[0] : undefined;
  const rows = isRecord(task) ? task.result : undefined;
  if (!Array.isArray(rows)) throw new BusinessFactsError('LIST_INVALID', `${listFile}: tasks[0].result must be a list`);
  return rows.map((row: Yaml, index: number): LocationRow => {
    const where = `${listFile}: tasks[0].result[${index}]`;
    if (!isRecord(row) || !isText(row.location_name)) throw new BusinessFactsError('LIST_INVALID', `${where}.location_name is missing or blank`);
    if (typeof row.location_code !== 'number') throw new BusinessFactsError('LIST_INVALID', `${where}.location_code must be a number`);
    if (!isText(row.location_type)) throw new BusinessFactsError('LIST_INVALID', `${where}.location_type is missing or blank`);
    return { location_name: row.location_name, location_code: row.location_code, location_type: row.location_type };
  });
}

export function readLocationNames(listFile: string): ReadonlySet<string> {
  return new Set(readLocationRows(listFile).map((row: LocationRow) => row.location_name));
}

export function readLocationLists(serpList: string, adsList: string): LocationLists {
  return { serp: readLocationNames(serpList), ads: readLocationNames(adsList) };
}
