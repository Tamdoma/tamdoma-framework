// Gives each requested unit spec its own inputs.area_facts rows from a facts/local.md file
// (format: write-research-voc/libraries/local-facts.md). Prep Step 5b runs it.
//
// Usage: printf '%s' '<request json>' | bun allocate-area-facts.ts <facts_path> <spec_dir> <wireframes_dir>
// Request: {"units":[{"unit_id":"...","places":["..."]}],"service_entries":{"<entry id>":"<service key>"}}.
// Each unit's page brief comes from the wireframes folder by its spec's route: a gbp_landing_page takes one row
// per place, a unit with one place draws without quota, others take 2. An entry in service_entries reaches only
// a unit whose page brief lists that service or no service.
// Entries held by specs outside the request are never assigned, so one rule covers create and rewrite.
// Exit 0 printing `SERVICE_ENTRY <entry id> <service key>` per request entry, then `ALLOCATED <unit_id> <n research rows>`
// per unit in unit_id order, then `EXHAUSTED <unit_id> <place>`, then `UNRESEARCHED <place>`.
// Exit 1 printing `allocate-area-facts: <CODE>: <detail>` on stderr.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import * as path from 'path';
import { CORE_SCHEMA, dump, load } from 'js-yaml';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { joinRoute, readWireframes, WireframeError } from '../../_shared/libraries/wireframe/wireframe';
import { LocalFactsError, parseLocalFacts, type AreaEntry, type LocalFacts, type ScopePlace } from '../../write-research-voc/scripts/check-local-facts';

export type AreaRequest = { unit_id: string; places: string[] };
export type AllocationRequest = { units: AreaRequest[]; service_entries: Record<string, string> };
export type AllocationUnit = AreaRequest & { page_role: string | null; services: string[] };
export type Held = { ids: ReadonlySet<string>; folderPlaces: ReadonlySet<string> };
export type AreaFactRow = ({ origin: 'research' } & AreaEntry) | { origin: 'folder'; place: string; text: string; source_path: string };
export type Allocation = { units: Record<string, AreaFactRow[]>; exhausted: { unit_id: string; place: string }[]; unresearched: string[] };

type AllocateCode = 'UNIT_UNKNOWN' | 'REQUEST_INVALID' | 'ENTRY_UNKNOWN' | 'SERVICE_UNKNOWN';
type Yaml = ReturnType<typeof load>;
type YamlRecord = Record<string, Yaml>;
type Spec = { file: string; record: YamlRecord; inputs: YamlRecord; route: string };
type Deal = { unit: AllocationUnit; covered: string[]; landing: boolean; single: boolean; wanted: number; picked: AreaEntry[] };

class AllocateError extends Error {
  constructor(code: AllocateCode, detail: string) {
    super(`${code}: ${detail}`);
  }
}

const isRecord = (value: Yaml): value is YamlRecord => typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: Yaml): value is string => typeof value === 'string' && value.trim() !== '';

// Lower sorts first: place already used by this unit, type already used by this unit,
// requested units already holding this type for this place, index in entries.
const compareScores = (a: number[], b: number[]): number => a.reduce((result, value, i) => result || value - b[i], 0);

export function allocateAreaFacts(facts: LocalFacts, units: AllocationUnit[], serviceEntries: Record<string, string>, held: Held): Allocation {
  const known: ReadonlySet<string> = new Set(facts.scope.places.map((row) => row.place));
  const tagged: ReadonlyMap<string, string> = new Map(Object.entries(serviceEntries));
  const sorted: AllocationUnit[] = [...units].sort((a, b) => (a.unit_id < b.unit_id ? -1 : 1));
  const unresearched: string[] = [...new Set(sorted.flatMap((unit) => unit.places.filter((place) => !known.has(place))))];
  // Single-place units draw first in every round, then the others, each in unit_id order.
  const deals: Deal[] = sorted.map((unit): Deal => {
    const landing = unit.page_role === 'gbp_landing_page';
    const single = !landing && new Set(unit.places).size === 1;
    const covered = [...new Set(unit.places.filter((place) => known.has(place)))];
    return { unit, covered, landing, single, wanted: landing ? covered.length : single ? Infinity : 2, picked: [] };
  }).sort((a, b) => Number(b.single) - Number(a.single));
  const taken = new Set<string>(held.ids);
  const score = (entry: AreaEntry, index: number, mine: AreaEntry[]): number[] => [
    mine.some((row) => row.place === entry.place) ? 1 : 0,
    mine.some((row) => row.type === entry.type) ? 1 : 0,
    deals.filter((deal) => deal.picked.some((row) => row.type === entry.type && row.place === entry.place)).length,
    index
  ];
  const fits = (entry: AreaEntry, deal: Deal): boolean => {
    const service = tagged.get(entry.id);
    return service === undefined || deal.unit.services.length === 0 || deal.unit.services.includes(service);
  };
  let progress = true;
  while (progress) {
    progress = false;
    for (const deal of deals) {
      if (deal.picked.length >= deal.wanted) continue;
      const best = facts.entries
        .map((entry, index) => ({ entry, score: score(entry, index, deal.picked) }))
        .filter(({ entry }) => !taken.has(entry.id) && deal.covered.includes(entry.place) && fits(entry, deal)
          && !(deal.landing && deal.picked.some((row) => row.place === entry.place)))
        .sort((a, b) => compareScores(a.score, b.score))[0];
      if (best === undefined) continue;
      deal.picked.push(best.entry);
      taken.add(best.entry.id);
      progress = true;
    }
  }
  // A place's folder row reaches one unit: held specs keep theirs, then units take theirs in deal order.
  const folderTaken = new Set<string>(held.folderPlaces);
  const dealt: (Deal & { folder: ScopePlace[] })[] = deals.map((deal) => {
    const folder = facts.scope.places
      .filter((row) => deal.covered.includes(row.place) && !deal.picked.some((entry) => entry.place === row.place) && !folderTaken.has(row.place))
      .slice(0, deal.wanted - deal.picked.length);
    for (const row of folder) folderTaken.add(row.place);
    return { ...deal, folder };
  }).sort((a, b) => (a.unit.unit_id < b.unit.unit_id ? -1 : 1));
  return {
    units: Object.fromEntries(dealt.map((deal): [string, AreaFactRow[]] => [deal.unit.unit_id, [
      ...deal.picked.map((entry): AreaFactRow => ({ origin: 'research', ...entry })),
      ...deal.folder.map((row): AreaFactRow => ({ origin: 'folder', place: row.place, text: row.folder_text, source_path: row.source_path }))
    ]])),
    exhausted: dealt.flatMap((deal) => [
      ...deal.folder.map((row) => ({ unit_id: deal.unit.unit_id, place: row.place })),
      ...(deal.single && deal.picked.length === 0 && deal.folder.length === 0 ? [{ unit_id: deal.unit.unit_id, place: deal.unit.places[0] }] : [])
    ]),
    unresearched
  };
}

function parseRequest(text: string): AllocationRequest {
  const parsed: Yaml = (() => {
    try {
      return JSON.parse(text) as Yaml;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new AllocateError('REQUEST_INVALID', error.message);
    }
  })();
  const serviceEntries: [string, Yaml][] = isRecord(parsed) && isRecord(parsed.service_entries) ? Object.entries(parsed.service_entries) : [];
  if (!isRecord(parsed) || !Array.isArray(parsed.units) || !isRecord(parsed.service_entries)
    || !serviceEntries.every((pair): pair is [string, string] => isText(pair[1]))) {
    throw new AllocateError('REQUEST_INVALID', 'request must be {"units":[...],"service_entries":{"<entry id>":"<service key>"}}');
  }
  const units = parsed.units.map((unit, index): AreaRequest => {
    if (!isRecord(unit) || !isText(unit.unit_id) || !Array.isArray(unit.places) || !unit.places.every(isText)) {
      throw new AllocateError('REQUEST_INVALID', `units[${index}] must be {"unit_id": string, "places": [string]}`);
    }
    return { unit_id: unit.unit_id, places: unit.places };
  });
  const duplicate = units.find((unit, index) => units.findIndex((other) => other.unit_id === unit.unit_id) !== index);
  if (duplicate !== undefined) throw new AllocateError('REQUEST_INVALID', `unit_id "${duplicate.unit_id}" appears more than once`);
  return { units, service_entries: Object.fromEntries(serviceEntries) };
}

const loadYaml = (file: string): Yaml => load(readFileSync(file, 'utf8'), { schema: CORE_SCHEMA });

function loadSpec(specDir: string, unitId: string): Spec {
  const file = path.join(specDir, `${unitId}.yaml`);
  if (!existsSync(file)) throw new AllocateError('UNIT_UNKNOWN', `no spec ${file} for unit_id "${unitId}"`);
  const record = loadYaml(file);
  if (!isRecord(record) || record.unit_id !== unitId || !isRecord(record.inputs) || !isText(record.route)) {
    throw new AllocateError('UNIT_UNKNOWN', `${file} is not the spec of unit_id "${unitId}" with a route`);
  }
  return { file, record, inputs: record.inputs, route: record.route };
}

// area_facts rows in one spec-dir file outside the request. Files that are not unit specs (link map, batch files) hold none.
function heldRows(value: Yaml, requested: ReadonlySet<string>): YamlRecord[] {
  if (!isRecord(value) || !isText(value.unit_id) || requested.has(value.unit_id) || !isRecord(value.inputs)) return [];
  const specInputs: YamlRecord = value.inputs;
  const rows = specInputs.area_facts;
  return Array.isArray(rows) ? rows.filter(isRecord) : [];
}

if (import.meta.main) {
  const [factsArg, specArg, wireframesArg] = process.argv.slice(2);
  if (factsArg === undefined || specArg === undefined || wireframesArg === undefined) {
    console.error('allocate-area-facts: usage: allocate-area-facts.ts <facts_path> <spec_dir> <wireframes_dir> < request.json');
    process.exit(2);
  }
  try {
    const factsPath = resolveRepoPathField(factsArg);
    const specDir = resolveRepoPathField(specArg);
    if (!existsSync(factsPath)) throw new LocalFactsError('FILE_MISSING', `${factsPath} does not exist`);
    const facts = parseLocalFacts(readFileSync(factsPath, 'utf8'));
    const wireframes = readWireframes(resolveRepoPathField(wireframesArg));
    const request = parseRequest(await Bun.stdin.text());
    const loaded: { unit: AreaRequest; spec: Spec }[] = request.units.map((unit) => ({ unit, spec: loadSpec(specDir, unit.unit_id) }));
    const services: ReadonlySet<string> = new Set([...wireframes.stems.values()]
      .flatMap((stem) => [...stem.pages.values()].flatMap((page) => page.services ?? [])));
    for (const [id, service] of Object.entries(request.service_entries)) {
      if (!facts.entries.some((entry) => entry.id === id)) throw new AllocateError('ENTRY_UNKNOWN', `service_entries id "${id}" is not in ${factsPath}`);
      if (!services.has(service)) throw new AllocateError('SERVICE_UNKNOWN', `service key "${service}" for id "${id}" is in no page brief's services`);
    }
    const units = loaded.map(({ unit, spec }): AllocationUnit => {
      const brief = joinRoute(wireframes, spec.route).page_brief;
      return { ...unit, page_role: brief?.page_role ?? null, services: brief?.services ?? [] };
    });
    const requested: ReadonlySet<string> = new Set(request.units.map((unit) => unit.unit_id));
    const rows: YamlRecord[] = readdirSync(specDir).filter((name) => name.endsWith('.yaml'))
      .flatMap((name) => heldRows(loadYaml(path.join(specDir, name)), requested));
    const held: Held = {
      ids: new Set(rows.flatMap((row) => (row.origin === 'research' && isText(row.id) ? [row.id] : []))),
      folderPlaces: new Set(rows.flatMap((row) => (row.origin === 'folder' && isText(row.place) ? [row.place] : [])))
    };
    const allocation = allocateAreaFacts(facts, units, request.service_entries, held);
    // ponytail: dump drops comments in requested specs. Prep has just written them and nothing reads
    // the comments; the upgrade is a comment-preserving YAML library.
    for (const { unit, spec } of loaded) {
      const record = { ...spec.record, inputs: { ...spec.inputs, area_facts: allocation.units[unit.unit_id] } };
      writeFileSync(spec.file, dump(record, { lineWidth: -1 }));
    }
    console.log([
      ...Object.entries(request.service_entries).map(([id, service]) => `SERVICE_ENTRY ${id} ${service}`),
      ...Object.entries(allocation.units).map(([unitId, unitRows]) => `ALLOCATED ${unitId} ${unitRows.filter((row) => row.origin === 'research').length}`),
      ...allocation.exhausted.map((row) => `EXHAUSTED ${row.unit_id} ${row.place}`),
      ...allocation.unresearched.map((place) => `UNRESEARCHED ${place}`)
    ].join('\n'));
  } catch (error) {
    if (!(error instanceof LocalFactsError || error instanceof AllocateError || error instanceof WireframeError)) throw error;
    console.error(`allocate-area-facts: ${error.message}`);
    process.exit(1);
  }
}
