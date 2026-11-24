// Builds facts/gbp-profiles.yaml from saved business-info answers, one per office.
//
// Usage: bun build-gbp-profiles.ts --offices <offices.yaml> --serp-list <file> --ads-list <file> [--confirm <confirmation.yaml>]
// Exit 0 printing the record YAML on stdout and one summary line per office on stderr. Writes no file.
// Exit 1 with nothing on stdout when an office needs a place id confirmation, a listing is missing,
// or the built record fails the shared office check. Exit 2 on bad usage.
import { readFileSync } from 'fs';
import * as path from 'path';
import { parseArgs } from 'util';
import { dump } from 'js-yaml';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import {
  BusinessFactsError,
  checkGbpProfiles,
  isRecord,
  isText,
  loadYaml,
  readLocationLists,
  type GbpOffice,
  type LocationLists,
  type GbpProfiles,
  type Yaml,
  type YamlRecord
} from './business-facts';

type Identifiers = { phone: string | null; website: string | null; address: string | null };
type OfficeInput = { name: string; city_place: string; response: string; record: Identifiers; raw: Identifiers };
type Listing = {
  title: string;
  place_id: string;
  phone: string | null;
  category: string;
  additional_categories: string[] | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  identifiers: Identifiers;
  raw: Identifiers;
};
type Confirmation = { place_id: string; read_place: string | null };
export type Built = { office: GbpOffice; listing: Listing; stops: string[]; settled: string };
export type CheckedBuild = { built: Built[]; stops: string[] };

const IDENTIFIERS = ['phone', 'website', 'address'] as const;

export class BuildError extends Error {
  constructor(readonly code: 'INPUT_INVALID' | 'LISTING_NOT_FOUND', readonly detail: string) {
    super(`${code}: ${detail}`);
  }
}

const normalizePhone = (value: string): string => {
  const digits = value.replace(/\D/g, '');
  return digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
};

const normalizeWebsite = (value: string): string => {
  const url = new URL(value);
  return `${url.hostname.replace(/^www\./, '')}${url.pathname}`.toLowerCase().replace(/\/+$/, '');
};

const normalizeAddress = (streetNumber: string, zip: string): string => `${streetNumber} ${zip}`;

const normalize = (raw: Identifiers): Identifiers => ({
  phone: raw.phone === null ? null : normalizePhone(raw.phone),
  website: raw.website === null ? null : normalizeWebsite(raw.website),
  address: raw.address
});

function field(record: YamlRecord, name: string, where: string): string {
  const value = record[name];
  if (!isText(value)) throw new BuildError('INPUT_INVALID', `${where}.${name} is missing or blank`);
  return value;
}

function nullableField(record: YamlRecord, name: string, where: string): string | null {
  const value = record[name] ?? null;
  if (value !== null && !isText(value)) throw new BuildError('INPUT_INVALID', `${where}.${name} must be a non-blank string or null`);
  return value;
}

function nullableNumber(record: YamlRecord, name: string, where: string): number | null {
  const value = record[name] ?? null;
  if (value !== null && typeof value !== 'number') throw new BuildError('INPUT_INVALID', `${where}.${name} must be a number or null`);
  return value;
}

function parseOffices(value: Yaml, officesFile: string): OfficeInput[] {
  if (!isRecord(value) || !Array.isArray(value.offices)) throw new BuildError('INPUT_INVALID', `${officesFile}: offices must be a list`);
  return value.offices.map((row: Yaml, index: number): OfficeInput => {
    const where = `${officesFile}: offices[${index}]`;
    if (!isRecord(row)) throw new BuildError('INPUT_INVALID', `${where} must be a mapping`);
    const streetNumber = nullableField(row, 'street_number', where);
    const zip = nullableField(row, 'zip', where);
    const raw: Identifiers = {
      phone: nullableField(row, 'phone', where),
      website: nullableField(row, 'website', where),
      address: streetNumber === null || zip === null ? null : normalizeAddress(streetNumber, zip)
    };
    return {
      name: field(row, 'name', where),
      city_place: field(row, 'city_place', where),
      response: path.resolve(path.dirname(officesFile), field(row, 'response', where)),
      record: normalize(raw),
      raw
    };
  });
}

function parseConfirmations(value: Yaml, confirmFile: string): ReadonlyMap<string, Confirmation> {
  if (!isRecord(value) || !isRecord(value.offices)) throw new BuildError('INPUT_INVALID', `${confirmFile}: offices must be a mapping of office name`);
  return new Map(Object.entries(value.offices).map(([name, row]: [string, Yaml]): [string, Confirmation] => {
    const where = `${confirmFile}: offices.${name}`;
    if (!isRecord(row)) throw new BuildError('INPUT_INVALID', `${where} must be a mapping`);
    return [name, { place_id: field(row, 'place_id', where), read_place: nullableField(row, 'read_place', where) }];
  }));
}

const at = (value: Yaml, key: string | number): Yaml =>
  typeof key === 'number' ? (Array.isArray(value) ? value[key] : undefined) : isRecord(value) ? value[key] : undefined;

function parseListing(office: OfficeInput): Listing {
  const body: Yaml = JSON.parse(readFileSync(office.response, 'utf8'));
  const items = at(at(at(at(at(body, 'tasks'), 0), 'result'), 0), 'items');
  const first = at(items, 0);
  if (!isRecord(first)) throw new BuildError('LISTING_NOT_FOUND', `${office.name}: no listing at tasks[0].result[0].items[0] in ${office.response}`);
  const where = `${office.response}: items[0]`;
  const categories = first.additional_categories ?? null;
  if (categories !== null && !(Array.isArray(categories) && categories.every((entry: Yaml) => typeof entry === 'string'))) {
    throw new BuildError('INPUT_INVALID', `${where}.additional_categories must be a list of strings or null`);
  }
  const info = isRecord(first.address_info) ? first.address_info : {};
  const street = nullableField(info, 'address', `${where}.address_info`);
  const zip = nullableField(info, 'zip', `${where}.address_info`);
  const raw: Identifiers = {
    phone: nullableField(first, 'phone', where),
    website: nullableField(first, 'url', where),
    address: street === null || zip === null ? null : normalizeAddress(street.split(/\s+/)[0], zip)
  };
  return {
    title: field(first, 'title', where),
    place_id: field(first, 'place_id', where),
    phone: raw.phone,
    category: field(first, 'category', where),
    additional_categories: categories,
    address: nullableField(first, 'address', where),
    latitude: nullableNumber(first, 'latitude', where),
    longitude: nullableNumber(first, 'longitude', where),
    identifiers: normalize(raw),
    raw
  };
}

// D3: identifiers are compared only when the listing value is non-null.
function identityReasons(index: number, offices: OfficeInput[], listings: Listing[]): string[] {
  const office = offices[index];
  const listing = listings[index];
  const compared = IDENTIFIERS.filter((key) => listing.identifiers[key] !== null && office.record[key] !== null);
  const shared = IDENTIFIERS.flatMap((key) => offices
    .filter((other: OfficeInput, otherIndex: number) => otherIndex !== index && listing.identifiers[key] !== null && other.record[key] === listing.identifiers[key])
    .map((other: OfficeInput) => `${key} ${listing.raw[key]} shared with ${other.name}`));
  const contradicted = compared
    .filter((key) => listing.identifiers[key] !== office.record[key])
    .map((key) => `listing ${key} ${listing.raw[key]} contradicts the record ${office.raw[key]}`);
  const unmatched = compared.some((key) => listing.identifiers[key] === office.record[key]) ? [] : ['no listing identifier matches the record'];
  const samePlace = offices
    .filter((other: OfficeInput, otherIndex: number) => otherIndex !== index && listings[otherIndex].place_id === listing.place_id)
    .map((other: OfficeInput) => `listing place_id shared with ${other.name}`);
  return [...shared, ...contradicted, ...unmatched, ...samePlace];
}

function buildOffice(index: number, offices: OfficeInput[], listings: Listing[], confirmations: ReadonlyMap<string, Confirmation>): Built {
  const office = offices[index];
  const listing = listings[index];
  const confirmation = confirmations.get(office.name);
  const reasons = identityReasons(index, offices, listings);
  const confirmed = confirmation !== undefined && confirmation.place_id === listing.place_id;
  const mismatch = confirmation !== undefined && !confirmed ? [`confirmed place_id ${confirmation.place_id} differs from the listing`] : [];
  const stops = [...mismatch, ...(confirmed ? [] : reasons)];
  return {
    office: {
      name: office.name,
      place_id: listing.place_id,
      phone: listing.phone,
      primary_category: listing.category,
      secondary_categories: listing.additional_categories ?? [],
      office_type: listing.address === null ? 'sab' : 'plb',
      read_place: confirmation?.read_place ?? office.city_place
    },
    listing,
    stops,
    settled: stops.length > 0 ? 'place_id confirmation required' : confirmed ? `place_id confirmed by operator${reasons.length > 0 ? ` (${reasons.join('; ')})` : ''}` : 'listing identifiers match the record'
  };
}

export function buildGbpProfiles(officesFile: string, confirmFile: string | null): Built[] {
  const offices = parseOffices(loadYaml(readFileSync(officesFile, 'utf8'), officesFile), officesFile);
  const confirmations = confirmFile === null ? new Map<string, Confirmation>() : parseConfirmations(loadYaml(readFileSync(confirmFile, 'utf8'), confirmFile), confirmFile);
  const listings = offices.map(parseListing);
  return offices.map((_: OfficeInput, index: number) => buildOffice(index, offices, listings, confirmations));
}

// The build plus the shared office check: build-gbp-profiles.ts and build-office-coordinates.ts print only when stops is empty.
export function buildCheckedProfiles(officesFile: string, confirmFile: string | null, lists: LocationLists): CheckedBuild {
  const built = buildGbpProfiles(officesFile, confirmFile);
  const stops = built
    .filter((entry: Built) => entry.stops.length > 0)
    .map((entry: Built) => `CONFIRMATION_REQUIRED: ${entry.office.name}: confirm place_id ${entry.listing.place_id}: ${entry.stops.join('; ')}`);
  checkGbpProfiles({ offices: built.map((entry: Built) => entry.office) }, lists);
  return { built, stops };
}

const summary = ({ office, listing, settled }: Built): string =>
  `build-gbp-profiles: ${office.name}: listing "${listing.title}" place_id ${office.place_id}; primary_category "${office.primary_category}"; `
  + `secondary_categories [${office.secondary_categories.map((name: string) => `"${name}"`).join(', ')}]; office_type ${office.office_type}; `
  + `read_place ${office.read_place}; identity: ${settled}`;

function usage(message: string): never {
  console.error(`build-gbp-profiles: usage: ${message}; expected --offices <offices.yaml> --serp-list <file> --ads-list <file> [--confirm <confirmation.yaml>]`);
  process.exit(2);
}

const OPTIONS = {
  offices: { type: 'string' },
  'serp-list': { type: 'string' },
  'ads-list': { type: 'string' },
  confirm: { type: 'string' }
} as const;

function cliArgs(): ReturnType<typeof parseArgs<{ options: typeof OPTIONS; strict: true }>>['values'] {
  try {
    return parseArgs({ options: OPTIONS, strict: true }).values;
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return usage(error.message);
  }
}

if (import.meta.main) {
  const { offices, 'serp-list': serpList, 'ads-list': adsList, confirm } = cliArgs();
  if (offices === undefined || serpList === undefined || adsList === undefined) usage('missing argument');
  try {
    const lists = readLocationLists(resolveRepoPathField(serpList), resolveRepoPathField(adsList));
    const { built, stops } = buildCheckedProfiles(resolveRepoPathField(offices), confirm === undefined ? null : resolveRepoPathField(confirm), lists);
    if (stops.length > 0) console.error(stops.map((line: string) => `build-gbp-profiles: ${line}`).join('\n'));
    const profiles: GbpProfiles = { offices: built.map((entry: Built) => entry.office) };
    console.error(built.map(summary).join('\n'));
    if (stops.length > 0) process.exit(1);
    process.stdout.write(dump(profiles));
  } catch (error) {
    if (!(error instanceof BusinessFactsError || error instanceof BuildError)) throw error;
    console.error(`build-gbp-profiles: ${error.message}`);
    process.exit(1);
  }
}
