// Types, parsers and readers for the business facts records under <business>/facts/:
// gbp-profiles.yaml, services.yaml and market.yaml.
import { existsSync, readFileSync } from 'fs';
import * as path from 'path';
import { CORE_SCHEMA, YAMLException, load } from 'js-yaml';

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
export type MarketFacts = {
  read_place?: string;
  business_model?: 'B2B' | 'B2C' | 'B2B2C' | 'D2C';
  ecommerce_model?: 'B2C' | 'DTC' | 'MARKETPLACE' | 'B2B';
};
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

const OFFICE_TYPES = ['plb', 'sab'] as const;
const BUSINESS_MODELS = ['B2B', 'B2C', 'B2B2C', 'D2C'] as const;
const ECOMMERCE_MODELS = ['B2C', 'DTC', 'MARKETPLACE', 'B2B'] as const;
const SERVICES_KEYS = ['always_page', 'never_page', 'aliases'] as const;
const MARKET_KEYS = ['read_place', 'business_model', 'ecommerce_model'] as const;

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

function refuseUnknownKeys(record: YamlRecord, known: readonly string[], file: string): void {
  const unknown = Object.keys(record).find((key: string) => !known.includes(key));
  if (unknown !== undefined) throw new BusinessFactsError('UNKNOWN_KEY', `${file}: ${unknown}: unknown key; allowed ${known.join('|')}`);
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
  const { read_place: readPlace, business_model: businessModel, ecommerce_model: ecommerceModel } = value;
  if (readPlace !== undefined && !isText(readPlace)) throw invalid(MARKET_FILE, 'read_place', 'must be a non-blank string');
  if (businessModel !== undefined && !oneOf(BUSINESS_MODELS, businessModel)) {
    throw invalid(MARKET_FILE, 'business_model', `must be one of ${BUSINESS_MODELS.join('|')}`);
  }
  if (ecommerceModel !== undefined && !oneOf(ECOMMERCE_MODELS, ecommerceModel)) {
    throw invalid(MARKET_FILE, 'ecommerce_model', `must be one of ${ECOMMERCE_MODELS.join('|')}`);
  }
  return {
    ...(readPlace === undefined ? {} : { read_place: readPlace }),
    ...(businessModel === undefined ? {} : { business_model: businessModel }),
    ...(ecommerceModel === undefined ? {} : { ecommerce_model: ecommerceModel })
  };
}

export function checkReadPlace(place: string, lists: LocationLists, file: string, where: string): void {
  const missing = (['serp', 'ads'] as const).filter((list: 'serp' | 'ads') => !lists[list].has(place));
  if (missing.length > 0) {
    throw new BusinessFactsError('PLACE_NOT_IN_LIST', `${file}: ${where}: "${place}" is not in the ${missing.join(' and ')} location list`);
  }
}

// The one office check both check-business-facts.ts and build-gbp-profiles.ts run.
export function checkGbpProfiles(value: Yaml, lists: LocationLists): GbpProfiles {
  const profiles = parseGbpProfiles(value);
  for (const office of profiles.offices) checkReadPlace(office.read_place, lists, GBP_FILE, `${office.name}.read_place`);
  return profiles;
}

export function checkMarketFacts(value: Yaml, lists: LocationLists): MarketFacts {
  const market = parseMarketFacts(value);
  if (market.read_place !== undefined) checkReadPlace(market.read_place, lists, MARKET_FILE, 'read_place');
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

export function readLocationNames(listFile: string): ReadonlySet<string> {
  const body: Yaml = JSON.parse(readFileSync(listFile, 'utf8'));
  const tasks = isRecord(body) ? body.tasks : undefined;
  const task: Yaml = Array.isArray(tasks) ? tasks[0] : undefined;
  const rows = isRecord(task) ? task.result : undefined;
  if (!Array.isArray(rows)) throw new BusinessFactsError('LIST_INVALID', `${listFile}: tasks[0].result must be a list`);
  return new Set(rows.map((row: Yaml, index: number): string => {
    if (!isRecord(row) || !isText(row.location_name)) {
      throw new BusinessFactsError('LIST_INVALID', `${listFile}: tasks[0].result[${index}].location_name is missing or blank`);
    }
    return row.location_name;
  }));
}

export function readLocationLists(serpList: string, adsList: string): LocationLists {
  return { serp: readLocationNames(serpList), ads: readLocationNames(adsList) };
}
