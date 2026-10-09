// Gives each requested unit spec its own inputs.area_facts rows from a facts/local.md file
// (format: write-research-voc/libraries/local-facts.md). Prep Step 5b runs it.
//
// Usage: printf '%s' '{"units":[{"unit_id":"...","places":["..."]}]}' | bun allocate-area-facts.ts <facts_path> <spec_dir>
// Entries held by specs outside the request are never assigned, so one rule covers create and rewrite.
// Exit 0 printing `ALLOCATED <unit_id> <n research rows>` per unit, then `EXHAUSTED <unit_id> <place>`, then `UNRESEARCHED <place>`.
// Exit 1 printing `allocate-area-facts: <CODE>: <detail>` on stderr.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import * as path from 'path';
import { CORE_SCHEMA, dump, load } from 'js-yaml';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { LocalFactsError, parseLocalFacts, type AreaEntry, type LocalFacts } from '../../write-research-voc/scripts/check-local-facts';

export type AreaRequest = { unit_id: string; places: string[] };
export type AreaFactRow = ({ origin: 'research' } & AreaEntry) | { origin: 'folder'; place: string; text: string; source_path: string };
export type Allocation = { units: Record<string, AreaFactRow[]>; exhausted: { unit_id: string; place: string }[]; unresearched: string[] };

type AllocateCode = 'UNIT_UNKNOWN' | 'REQUEST_INVALID';
type Yaml = ReturnType<typeof load>;
type YamlRecord = Record<string, Yaml>;
type Spec = { file: string; record: YamlRecord; inputs: YamlRecord };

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

export function allocateAreaFacts(facts: LocalFacts, units: AreaRequest[], held: ReadonlySet<string>,
  unitTypes: ReadonlyMap<string, string>): Allocation {
  const known: ReadonlySet<string> = new Set(facts.scope.places.map((row) => row.place));
  const unresearched: string[] = [...new Set(units.flatMap((unit) => unit.places.filter((place) => !known.has(place))))];
  const covered: string[][] = units.map((unit) => [...new Set(unit.places.filter((place) => known.has(place)))]);
  const perPlace: boolean[] = units.map((unit) => unitTypes.get(unit.unit_id) === 'location-page');
  const wanted: number[] = units.map((unit, i) => (perPlace[i] ? covered[i].length : 2));
  const picked: AreaEntry[][] = units.map(() => []);
  const taken = new Set<string>(held);
  const score = (entry: AreaEntry, index: number, mine: AreaEntry[]): number[] => [
    mine.some((row) => row.place === entry.place) ? 1 : 0,
    mine.some((row) => row.type === entry.type) ? 1 : 0,
    picked.filter((rows) => rows.some((row) => row.type === entry.type && row.place === entry.place)).length,
    index
  ];
  let progress = true;
  while (progress) {
    progress = false;
    for (const [i, mine] of picked.entries()) {
      if (mine.length >= wanted[i]) continue;
      const best = facts.entries
        .map((entry, index) => ({ entry, score: score(entry, index, mine) }))
        .filter(({ entry }) => !taken.has(entry.id) && covered[i].includes(entry.place)
          && !(perPlace[i] && mine.some((row) => row.place === entry.place)))
        .sort((a, b) => compareScores(a.score, b.score))[0];
      if (best === undefined) continue;
      mine.push(best.entry);
      taken.add(best.entry.id);
      progress = true;
    }
  }
  const folder = units.map((unit, i) => facts.scope.places
    .filter((row) => covered[i].includes(row.place) && !picked[i].some((entry) => entry.place === row.place))
    .slice(0, wanted[i] - picked[i].length));
  return {
    units: Object.fromEntries(units.map((unit, i): [string, AreaFactRow[]] => [unit.unit_id, [
      ...picked[i].map((entry): AreaFactRow => ({ origin: 'research', ...entry })),
      ...folder[i].map((row): AreaFactRow => ({ origin: 'folder', place: row.place, text: row.folder_text, source_path: row.source_path }))
    ]])),
    exhausted: units.flatMap((unit, i) => folder[i].map((row) => ({ unit_id: unit.unit_id, place: row.place }))),
    unresearched
  };
}

function parseRequest(text: string): AreaRequest[] {
  const parsed: Yaml = (() => {
    try {
      return JSON.parse(text) as Yaml;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new AllocateError('REQUEST_INVALID', error.message);
    }
  })();
  const units = isRecord(parsed) ? parsed.units : undefined;
  if (!Array.isArray(units)) throw new AllocateError('REQUEST_INVALID', 'request must be {"units":[...]}');
  const request = units.map((unit, index): AreaRequest => {
    if (!isRecord(unit) || !isText(unit.unit_id) || !Array.isArray(unit.places) || !unit.places.every(isText)) {
      throw new AllocateError('REQUEST_INVALID', `units[${index}] must be {"unit_id": string, "places": [string]}`);
    }
    return { unit_id: unit.unit_id, places: unit.places };
  });
  const duplicate = request.find((unit, index) => request.findIndex((other) => other.unit_id === unit.unit_id) !== index);
  if (duplicate !== undefined) throw new AllocateError('REQUEST_INVALID', `unit_id "${duplicate.unit_id}" appears more than once`);
  return request;
}

const loadYaml = (file: string): Yaml => load(readFileSync(file, 'utf8'), { schema: CORE_SCHEMA });

function loadSpec(specDir: string, unitId: string): Spec {
  const file = path.join(specDir, `${unitId}.yaml`);
  if (!existsSync(file)) throw new AllocateError('UNIT_UNKNOWN', `no spec ${file} for unit_id "${unitId}"`);
  const record = loadYaml(file);
  if (!isRecord(record) || record.unit_id !== unitId || !isRecord(record.inputs)) {
    throw new AllocateError('UNIT_UNKNOWN', `${file} is not the spec of unit_id "${unitId}"`);
  }
  return { file, record, inputs: record.inputs };
}

// Research row ids in one spec-dir file. Files that are not unit specs (link map, batch files) hold none.
function heldIds(value: Yaml, requested: ReadonlySet<string>): string[] {
  if (!isRecord(value) || !isText(value.unit_id) || requested.has(value.unit_id) || !isRecord(value.inputs)) return [];
  const specInputs: YamlRecord = value.inputs;
  const rows = specInputs.area_facts;
  return Array.isArray(rows) ? rows.flatMap((row) => (isRecord(row) && row.origin === 'research' && isText(row.id) ? [row.id] : [])) : [];
}

if (import.meta.main) {
  const [factsArg, specArg] = process.argv.slice(2);
  if (factsArg === undefined || specArg === undefined) {
    console.error('allocate-area-facts: usage: allocate-area-facts.ts <facts_path> <spec_dir> < request.json');
    process.exit(2);
  }
  try {
    const factsPath = resolveRepoPathField(factsArg);
    const specDir = resolveRepoPathField(specArg);
    if (!existsSync(factsPath)) throw new LocalFactsError('FILE_MISSING', `${factsPath} does not exist`);
    const facts = parseLocalFacts(readFileSync(factsPath, 'utf8'));
    const request = parseRequest(await Bun.stdin.text());
    const specs = new Map(request.map((unit): [string, Spec] => [unit.unit_id, loadSpec(specDir, unit.unit_id)]));
    const requested: ReadonlySet<string> = new Set(specs.keys());
    const held: ReadonlySet<string> = new Set(readdirSync(specDir).filter((name) => name.endsWith('.yaml'))
      .flatMap((name) => heldIds(loadYaml(path.join(specDir, name)), requested)));
    const unitTypes = new Map([...specs].map(([unitId, spec]): [string, string] => [unitId, String(spec.record.unit_type)]));
    const allocation = allocateAreaFacts(facts, request, held, unitTypes);
    // ponytail: dump drops comments in requested specs. Prep has just written them and nothing reads
    // the comments; the upgrade is a comment-preserving YAML library.
    for (const [unitId, spec] of specs) {
      const record = { ...spec.record, inputs: { ...spec.inputs, area_facts: allocation.units[unitId] } };
      writeFileSync(spec.file, dump(record, { lineWidth: -1 }));
    }
    console.log([
      ...request.map((unit) => `ALLOCATED ${unit.unit_id} ${allocation.units[unit.unit_id].filter((row) => row.origin === 'research').length}`),
      ...allocation.exhausted.map((row) => `EXHAUSTED ${row.unit_id} ${row.place}`),
      ...allocation.unresearched.map((place) => `UNRESEARCHED ${place}`)
    ].join('\n'));
  } catch (error) {
    if (!(error instanceof LocalFactsError || error instanceof AllocateError)) throw error;
    console.error(`allocate-area-facts: ${error.message}`);
    process.exit(1);
  }
}
