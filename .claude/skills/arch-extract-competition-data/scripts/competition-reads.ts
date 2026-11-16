// Library for the arch-extract-competition-data scripts: the reads plan, the next browser step,
// raw page parsing, the footer check, saved read files and the report.
import { existsSync, readdirSync, statSync } from 'fs';
import * as path from 'path';
import {
  type Bad,
  type Out,
  type Phrases,
  type Settings,
  type Shape,
  USPS_STATES,
  bool,
  cityOf,
  compareText,
  fieldInvalid,
  hasWord,
  list,
  num,
  object,
  optional,
  readYamlFile,
  runCli,
  slugify,
  str,
  text
} from '../../arch-research-keywords/scripts/keyword-research';
import { type Yaml, isRecord } from '../../admin-add-business-records/scripts/business-facts';
import { AREA_JS, CITY_JS } from './serp-js';

export type CompetitionReadsCode =
  | 'ROUTE_MISMATCH'
  | 'PAGE_UNPLACED'
  | 'COUNTRY_UNKNOWN'
  | 'READ_UNKNOWN'
  | 'PENDING_MISSING'
  | 'PENDING_INVALID'
  | 'READ_INVALID';

export class CompetitionReadsError extends Error {
  constructor(
    readonly code: CompetitionReadsCode,
    readonly detail: string
  ) {
    super(`${code}: ${detail}`);
  }
}

// ---------- shapes ----------

const choice =
  <T extends string>(values: readonly T[]): Shape<T> =>
  (value, where, bad) =>
    typeof value === 'string' && (values as readonly string[]).includes(value) ? (value as T) : bad(where, `must be one of ${values.join('|')}`);
const pageNumber: Shape<1 | 2> = (value, where, bad) => (value === 1 || value === 2 ? value : bad(where, 'must be 1 or 2'));
const link: Shape<string> = (value, where, bad) => (typeof value === 'string' && value.indexOf('/') > 0 ? value : bad(where, 'must be host/path'));

export const KINDS = ['city', 'area'] as const;
export type ReadKind = (typeof KINDS)[number];
const FAILURES = ['RAW_INVALID', 'EMPTY', 'FOOTER_MISMATCH'] as const;
export type Failure = (typeof FAILURES)[number];

const PLANNED_READ_SHAPE = object({
  id: text,
  query: text,
  place: text,
  uule: optional(text),
  office: text,
  bucket: choice(['service', 'town'] as const),
  pages: list(text),
  urls: object({ p1: text, p2: text })
});
const UNREAD_SHAPE = object({ id: text, query: text, place: text, pages: list(text), reason: choice(['service_limit', 'town_limit'] as const) });
const PLAN_SHAPE = object({ kind: choice(KINDS), reads: list(PLANNED_READ_SHAPE), unread: list(UNREAD_SHAPE) });
const STOP_SHAPE = object({ read: text, page: pageNumber, at: text });
const RESULT_SHAPE = object({ position: num, page: pageNumber, host: text, path: str });
const READ_SHAPE = object({
  id: text,
  query: text,
  place: text,
  uule: optional(text),
  kind: choice(KINDS),
  location_honored: bool,
  footer: optional(text),
  status: choice(['ok', 'failed'] as const),
  failure: optional(choice(FAILURES)),
  read_at: text,
  pages: list(text),
  results: list(RESULT_SHAPE)
});
const RAW_SHAPE = object({ r: list(link), f: optional(str) });

export type PlannedRead = Out<typeof PLANNED_READ_SHAPE>;
export type UnreadRead = Out<typeof UNREAD_SHAPE>;
export type ReadsPlan = Out<typeof PLAN_SHAPE>;
export type Stop = Out<typeof STOP_SHAPE>;
export type SavedResult = Out<typeof RESULT_SHAPE>;
export type SavedRead = Out<typeof READ_SHAPE>;

export const planFile = (run: string): string => path.join(run, 'reads-plan.yaml');
export const stopFile = (run: string): string => path.join(run, 'stop.yaml');
export const readFile = (run: string, id: string): string => path.join(run, 'reads', `${id}.yaml`);
export const pendingFile = (run: string, id: string): string => path.join(run, 'pending', `${id}.json`);

export const readPlan = (run: string): ReadsPlan => PLAN_SHAPE(readYamlFile(planFile(run)), '', fieldInvalid(planFile(run)));
export const readStop = (run: string): Stop => STOP_SHAPE(readYamlFile(stopFile(run)), '', fieldInvalid(stopFile(run)));

export function readSavedRead(file: string): SavedRead {
  const bad: Bad = (where, detail) => {
    throw new CompetitionReadsError('READ_INVALID', `${file}: ${where}: ${detail}`);
  };
  return READ_SHAPE(readYamlFile(file), '', bad);
}

export function plannedRead(plan: ReadsPlan, id: string): PlannedRead {
  const read = plan.reads.find((entry: PlannedRead) => entry.id === id);
  if (read === undefined) throw new CompetitionReadsError('READ_UNKNOWN', `"${id}" is not a planned read in reads-plan.yaml`);
  return read;
}

// ---------- plan (D6, D7, D8) ----------

type Need = { query: string; place: string; page: string };
type Spot = { place: string; office: string; bucket: 'service' | 'town'; uule: string | undefined; rank: number };
type Candidate = { id: string; query: string; spot: Spot; pages: string[] };

const REGION_NAMES = new Intl.DisplayNames(['en'], { type: 'region' });
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const REGION_CODES = LETTERS.flatMap((first: string) => LETTERS.map((second: string) => `${first}${second}`));

export function countryCode(place: string): string {
  const country = place.split(',').at(-1)!;
  const code = REGION_CODES.find((entry: string) => REGION_NAMES.of(entry) === country);
  if (code === undefined) throw new CompetitionReadsError('COUNTRY_UNKNOWN', `"${country}" in place "${place}" names no ISO region`);
  return code;
}

export const readId = (place: string, query: string): string => `${slugify(place)}--${slugify(query)}`;

function checkRoute(phrases: Phrases, kind: ReadKind): void {
  const missing = phrases.offices.filter((office) => office.uule === undefined).map((office) => office.office);
  const present = [...phrases.offices.filter((office) => office.uule !== undefined).map((office) => office.office), ...phrases.towns.map((town) => town.town)];
  const problems =
    kind === 'city'
      ? [...(phrases.area.location_honored ? [] : ['area.location_honored is false']), ...missing.map((name: string) => `${name} has no uule`)]
      : [...(phrases.area.location_honored ? ['area.location_honored is true'] : []), ...present.map((name: string) => `${name} has a uule`)];
  if (problems.length > 0) throw new CompetitionReadsError('ROUTE_MISMATCH', `--kind ${kind}: ${problems.join('; ')}`);
}

const unplaced = (page: string, kind: ReadKind): never => {
  throw new CompetitionReadsError('PAGE_UNPLACED', `page "${page}" has no read place for --kind ${kind}`);
};

function needsOf(phrases: Phrases, kind: ReadKind, page: string, queries: readonly string[]): Need[] {
  const home = phrases.offices[0]!.read_place;
  const at = (place: string): Need[] => queries.map((query: string) => ({ query, place, page }));
  const [head, first, second] = page.split('/');
  if (page === 'home') return [{ query: phrases.homepage.term, place: home, page }];
  if (kind === 'area') return head === 'offering' ? at(home) : unplaced(page, kind);
  if (head === 'service') return at(home);
  if (head === 'city') return at((phrases.offices.find((office) => slugify(cityOf(office.read_place)) === first) ?? unplaced(page, kind)).read_place);
  if (head !== 'town') return unplaced(page, kind);
  const town = phrases.towns.find((entry) => entry.office === first && slugify(entry.town) === second) ?? unplaced(page, kind);
  const office = phrases.offices.find((entry) => entry.office === first) ?? unplaced(page, kind);
  return [...at(town.read_place), { query: town.term, place: office.read_place, page }];
}

const urlsOf = (query: string, spot: Spot, settings: Settings): { p1: string; p2: string } => {
  const p1 = `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=${settings.language_code.value}&gl=${countryCode(spot.place)}&pws=0${spot.uule === undefined ? '' : `&uule=${spot.uule}`}`;
  return { p1, p2: `${p1}&start=10` };
};

const volumeOrder = (a: number | null, b: number | null): number => (a === b ? 0 : a === null ? 1 : b === null ? -1 : b - a);

export function planReads(phrases: Phrases, kind: ReadKind, settings: Settings): ReadsPlan {
  checkRoute(phrases, kind);
  const spots: Spot[] = [
    ...phrases.towns.map((town, rank: number): Spot => ({ place: town.read_place, office: town.office, bucket: 'town', uule: town.uule, rank })),
    ...phrases.offices.map((office): Spot => ({ place: office.read_place, office: office.office, bucket: 'service', uule: office.uule, rank: 0 }))
  ];
  const needs = phrases.pages.flatMap((page) => needsOf(phrases, kind, page.page, page.queries));
  const candidates = needs.reduce((byId: Map<string, Candidate>, need: Need) => {
    const id = readId(need.place, need.query);
    const known = byId.get(id);
    const spot = spots.find((entry: Spot) => entry.place === need.place)!;
    return byId.set(id, known === undefined ? { id, query: need.query, spot, pages: [need.page] } : { ...known, pages: known.pages.includes(need.page) ? known.pages : [...known.pages, need.page] });
  }, new Map<string, Candidate>());

  const volumeOf = (candidate: Candidate): number | null =>
    phrases.offices
      .filter((office) => office.office === candidate.spot.office)
      .flatMap((office) => office.services)
      .filter((service) => service.head_term === candidate.query)
      .map((service) => service.volume)
      .reduce((best: number | null, volume: number | null) => (volumeOrder(best, volume) > 0 ? volume : best), null);
  const priority = (candidate: Candidate): number => (candidate.pages.some((page: string) => page === 'home' || page.startsWith('town/')) ? 0 : 1);
  const serviceOrder = (a: Candidate, b: Candidate): number => priority(a) - priority(b) || volumeOrder(volumeOf(a), volumeOf(b)) || compareText(a.id, b.id);
  const townOrder = (a: Candidate, b: Candidate): number => a.spot.rank - b.spot.rank;
  const limits = {
    service: { take: Math.floor(settings.service_search_limit_per_office.value / 2), reason: 'service_limit', order: serviceOrder },
    town: { take: Math.floor(settings.town_search_limit_per_office.value / 2), reason: 'town_limit', order: townOrder }
  } as const;

  const buckets = phrases.offices.flatMap((office) =>
    (['service', 'town'] as const).map((bucket) => {
      const rule = limits[bucket];
      const sorted = [...candidates.values()].filter((candidate: Candidate) => candidate.spot.office === office.office && candidate.spot.bucket === bucket).sort(rule.order);
      return { read: sorted.slice(0, rule.take), unread: sorted.slice(rule.take), reason: rule.reason };
    })
  );
  return {
    kind,
    reads: buckets.flatMap((bucket) =>
      bucket.read.map(
        (candidate: Candidate): PlannedRead => ({
          id: candidate.id,
          query: candidate.query,
          place: candidate.spot.place,
          ...(candidate.spot.uule === undefined ? {} : { uule: candidate.spot.uule }),
          office: candidate.spot.office,
          bucket: candidate.spot.bucket,
          pages: candidate.pages,
          urls: urlsOf(candidate.query, candidate.spot, settings)
        })
      )
    ),
    unread: buckets.flatMap((bucket) =>
      bucket.unread.map((candidate: Candidate): UnreadRead => ({ id: candidate.id, query: candidate.query, place: candidate.spot.place, pages: candidate.pages, reason: bucket.reason }))
    )
  };
}

// ---------- next step (D11) ----------

export const isSaved = (run: string, id: string): boolean => existsSync(readFile(run, id));

// Milliseconds still to wait before the next Google load: the settings pause counted from the newest saved page, 0 before the first.
export function pauseLeftMs(run: string, pauseSeconds: number, now: number): number {
  const savedAt: number[] = [path.join(run, 'reads'), path.join(run, 'pending')]
    .filter((dir: string) => existsSync(dir))
    .flatMap((dir: string) => readdirSync(dir).map((name: string) => statSync(path.join(dir, name)).mtimeMs));
  return savedAt.length === 0 ? 0 : Math.max(0, Math.max(...savedAt) + pauseSeconds * 1000 - now);
}

export const nextCommand = (run: string): string =>
  `next bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/wait-next.ts" --run ${run}`;

export const stopLine = (stop: Stop): string => `STOP: CAPTCHA at ${stop.read} page ${stop.page}`;

export function nextStep(run: string): string {
  if (existsSync(stopFile(run))) return stopLine(readStop(run));
  const plan = readPlan(run);
  const read = plan.reads.find((entry: PlannedRead) => !isSaved(run, entry.id));
  if (read === undefined) return 'DONE';
  const page = existsSync(pendingFile(run, read.id)) ? 2 : 1;
  return [
    `read ${read.id} page ${page}`,
    'do: use one browser_batch with a navigate item for the url and a javascript_tool item (action: javascript_exec) with the js, then run the save command with the output pasted between the RAW lines',
    `url ${page === 1 ? read.urls.p1 : read.urls.p2}`,
    `js ${plan.kind === 'city' ? CITY_JS : AREA_JS}`,
    `save bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/save-page.ts" --run ${run} --read ${read.id} --page ${page} <<'RAW'`,
    '<paste the javascript_tool output here>',
    'RAW'
  ].join('\n');
}

// ---------- raw pages (D9, D10) ----------

export type Raw = { type: 'blocked' } | { type: 'invalid'; detail: string } | { type: 'page'; links: string[]; footer: string | undefined };
export type PageOutcome = { type: 'blocked' } | { type: 'failed'; failure: Failure } | { type: 'page'; links: string[]; footer: string | undefined };

class RawShapeError extends Error {}

export function parseRaw(raw: string): Raw {
  const bad: Bad = (where, detail) => {
    throw new RawShapeError(`${where}: ${detail}`);
  };
  try {
    // javascript_tool may show the returned string still JSON-quoted; unwrap that one level.
    const shown: Yaml = JSON.parse(raw);
    const json: Yaml = typeof shown === 'string' ? JSON.parse(shown) : shown;
    if (isRecord(json) && json.b === 1) return { type: 'blocked' };
    const page = RAW_SHAPE(json, '', bad);
    return { type: 'page', links: page.r, footer: page.f };
  } catch (error) {
    if (!(error instanceof SyntaxError) && !(error instanceof RawShapeError)) throw error;
    return { type: 'invalid', detail: error.message };
  }
}

export function footerNamesPlace(footer: string, place: string): boolean {
  const state = place.split(',')[1]!;
  const codes = Object.entries(USPS_STATES)
    .filter(([, name]: [string, string]) => name === state)
    .map(([code]: [string, string]) => code);
  return hasWord(footer, cityOf(place)) && [state, ...codes].some((name: string) => hasWord(footer, name));
}

export function pageOutcome(kind: ReadKind, place: string, page: 1 | 2, raw: string): PageOutcome {
  const parsed = parseRaw(raw);
  if (parsed.type !== 'page') return parsed.type === 'blocked' ? parsed : { type: 'failed', failure: 'RAW_INVALID' };
  if ((kind === 'area') !== (parsed.footer === undefined)) return { type: 'failed', failure: 'RAW_INVALID' };
  if (page === 1 && parsed.links.length === 0) return { type: 'failed', failure: 'EMPTY' };
  if (parsed.footer !== undefined && !footerNamesPlace(parsed.footer, place)) return { type: 'failed', failure: 'FOOTER_MISMATCH' };
  return parsed;
}

export type ReadOutcome = { status: 'ok'; footer: string | undefined; pages: [string[], string[]] } | { status: 'failed'; failure: Failure };

const splitLink = (entry: string, position: number, page: 1 | 2): SavedResult => {
  const slash = entry.indexOf('/');
  return { position, page, host: entry.slice(0, slash), path: entry.slice(slash) };
};

export function buildRead(read: PlannedRead, kind: ReadKind, outcome: ReadOutcome, readAt: string): SavedRead {
  const results =
    outcome.status === 'ok'
      ? [...outcome.pages[0].map((entry: string) => ({ entry, page: 1 as const })), ...outcome.pages[1].map((entry: string) => ({ entry, page: 2 as const }))].map(
          (item, index: number): SavedResult => splitLink(item.entry, index + 1, item.page)
        )
      : [];
  return {
    id: read.id,
    query: read.query,
    place: read.place,
    ...(read.uule === undefined ? {} : { uule: read.uule }),
    kind,
    location_honored: kind === 'city' && outcome.status === 'ok',
    ...(outcome.status === 'ok' && outcome.footer !== undefined ? { footer: outcome.footer.split(/\s-\s/)[0]! } : {}),
    status: outcome.status,
    ...(outcome.status === 'failed' ? { failure: outcome.failure } : {}),
    read_at: readAt,
    pages: read.pages,
    results
  };
}

// ---------- report (D13) ----------

export type ReadsReport = {
  kind: ReadKind;
  planned: number;
  ok: number;
  failed: number;
  skipped: number;
  unread: number;
  stop: Stop | null;
  skipped_pages: Record<string, number>;
  unread_pages: Record<string, number>;
  reads: { id: string; file: string; status: 'ok' | 'failed'; failure?: Failure; pages: string[] }[];
};

const pageCounts = (entries: readonly { pages: string[] }[]): Record<string, number> =>
  Object.fromEntries(
    entries.flatMap((entry) => entry.pages).reduce((counts: Map<string, number>, page: string) => counts.set(page, (counts.get(page) ?? 0) + 1), new Map<string, number>())
  );

export function savedReads(run: string): SavedRead[] {
  const dir = path.join(run, 'reads');
  return existsSync(dir)
    ? readdirSync(dir)
        .filter((file: string) => file.endsWith('.yaml'))
        .sort(compareText)
        .map((file: string) => readSavedRead(path.join(dir, file)))
    : [];
}

export function buildReport(plan: ReadsPlan, saved: readonly SavedRead[], stop: Stop | null): ReadsReport {
  const byId = new Map(saved.map((read: SavedRead) => [read.id, read]));
  const done = plan.reads.flatMap((read: PlannedRead) => {
    const entry = byId.get(read.id);
    return entry === undefined ? [] : [entry];
  });
  const skipped = plan.reads.filter((read: PlannedRead) => !byId.has(read.id));
  return {
    kind: plan.kind,
    planned: plan.reads.length,
    ok: done.filter((read: SavedRead) => read.status === 'ok').length,
    failed: done.filter((read: SavedRead) => read.status === 'failed').length,
    skipped: skipped.length,
    unread: plan.unread.length,
    stop,
    skipped_pages: pageCounts(skipped),
    unread_pages: pageCounts(plan.unread),
    reads: done.map((read: SavedRead) => ({
      id: read.id,
      file: `reads/${read.id}.yaml`,
      status: read.status,
      ...(read.failure === undefined ? {} : { failure: read.failure }),
      pages: read.pages
    }))
  };
}

// ---------- CLI ----------

// runCli with this library's refusals printed as `<script>: <CODE>: <detail>` and exit 1.
export function runReadsCli<R extends string>(script: string, required: readonly R[], main: (args: Record<R, string>, usage: (message: string) => never) => string[]): void {
  runCli(script, required, [] as const, (args, usage) => {
    try {
      return main(args, usage);
    } catch (error) {
      if (!(error instanceof CompetitionReadsError)) throw error;
      console.error(`${script}: ${error.message}`);
      return process.exit(1);
    }
  });
}
