// Library for the arch-extract-competition-data scripts: the reads plan, the next browser step and its pause,
// raw page parsing, the footer check, saved read files and the report.
import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import * as path from 'path';
import {
  type Bad,
  type OfficePhrases,
  type Out,
  type Page,
  type Phrases,
  type ServicePhrase,
  type Settings,
  type Shape,
  USPS_STATES,
  bool,
  cityOf,
  foldAccents,
  hasWord,
  list,
  num,
  object,
  openObject,
  optional,
  readYamlFile,
  requireLanguage,
  runCli,
  slugify,
  str,
  termKey,
  toYaml,
  text
} from '../../arch-research-keywords/scripts/keyword-research';
import { type Yaml, isRecord } from '../../admin-add-business-records/scripts/business-facts';
import { AREA_JS, CITY_JS, checksum } from './serp-js';

export type CompetitionReadsCode =
  | 'ROUTE_MISMATCH'
  | 'PAGE_UNPLACED'
  | 'COUNTRY_UNKNOWN'
  | 'LANGUAGE_MISMATCH'
  | 'READ_UNKNOWN'
  | 'PENDING_MISSING'
  | 'PENDING_INVALID'
  | 'RAW_INVALID'
  | 'READ_INVALID'
  | 'PLAN_INVALID'
  | 'STOP_INVALID'
  | 'REPORT_INVALID'
  | 'NOT_MOBILE';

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
const nullable =
  <T>(item: Shape<T>): Shape<T | null> =>
  (value, where, bad) =>
    value === null ? null : item(value, where, bad);
const counts: Shape<Record<string, number>> = (value, where, bad) =>
  isRecord(value)
    ? Object.fromEntries(Object.entries(value).map(([key, entry]: [string, Yaml]): [string, number] => [key, num(entry, `${where}.${key}`, bad)]))
    : bad(where, 'must be a mapping');
const pageNumber: Shape<1 | 2> = (value, where, bad) => (value === 1 || value === 2 ? value : bad(where, 'must be 1 or 2'));
const link: Shape<string> = (value, where, bad) => (typeof value === 'string' && value.indexOf('/') > 0 ? value : bad(where, 'must be host/path'));
const linkTitle: Shape<[string, string]> = (value, where, bad) =>
  Array.isArray(value) && value.length === 2 ? [link(value[0], `${where}[0]`, bad), str(value[1], `${where}[1]`, bad)] : bad(where, 'must be a [host/path, title] pair');

export const KINDS = ['city', 'area'] as const;
export type ReadKind = (typeof KINDS)[number];
const FAILURES = ['RAW_INVALID', 'EMPTY', 'FOOTER_MISMATCH'] as const;
export type Failure = (typeof FAILURES)[number];

const PLANNED_READ_SHAPE = object({
  id: text,
  query: text,
  place: text,
  uule: optional(text),
  city_names: optional(list(text)),
  office: text,
  pages: list(text),
  urls: object({ p1: text, p2: text })
});
const UNREAD_SHAPE = object({ id: text, query: text, place: text, pages: list(text), reason: choice(['service_limit', 'hub_term'] as const) });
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
  results: list(RESULT_SHAPE),
  titles: optional(list(str))
});
const REPORT_SHAPE = object({
  kind: choice(KINDS),
  built: text,
  planned: num,
  ok: num,
  failed: num,
  skipped: num,
  unread: num,
  stop: nullable(STOP_SHAPE),
  skipped_pages: counts,
  unread_pages: counts,
  reads: list(object({ id: text, file: text, status: choice(['ok', 'failed'] as const), failure: optional(choice(FAILURES)), pages: list(text) }))
});
// Page output is the extension's, so extra keys pass.
const RAW_SHAPE = openObject({ r: list(linkTitle), f: optional(str), w: optional(num) });

export type PlannedRead = Out<typeof PLANNED_READ_SHAPE>;
export type UnreadRead = Out<typeof UNREAD_SHAPE>;
export type ReadsPlan = Out<typeof PLAN_SHAPE>;
export type Stop = Out<typeof STOP_SHAPE>;
export type SavedResult = Out<typeof RESULT_SHAPE>;
export type SavedRead = Out<typeof READ_SHAPE>;
export type ReadsReport = Out<typeof REPORT_SHAPE>;
export type LinkTitle = [string, string];

export const planFile = (run: string): string => path.join(run, 'reads-plan.yaml');
export const stopFile = (run: string): string => path.join(run, 'stop.yaml');
export const reportFile = (run: string): string => path.join(run, 'report.yaml');
export const readFile = (run: string, id: string): string => path.join(run, 'reads', `${id}.yaml`);
export const pendingFile = (run: string, id: string): string => path.join(run, 'pending', `${id}.json`);

const refuse =
  (code: CompetitionReadsCode, file: string): Bad =>
  (where, detail) => {
    throw new CompetitionReadsError(code, `${file}: ${where}: ${detail}; rerun competition reads`);
  };

export const readPlan = (run: string): ReadsPlan => PLAN_SHAPE(readYamlFile(planFile(run)), '', refuse('PLAN_INVALID', planFile(run)));
export const readStop = (run: string): Stop => STOP_SHAPE(readYamlFile(stopFile(run)), '', refuse('STOP_INVALID', stopFile(run)));
export const readReport = (run: string): ReadsReport => REPORT_SHAPE(readYamlFile(reportFile(run)), '', refuse('REPORT_INVALID', reportFile(run)));
export const readSavedRead = (file: string): SavedRead => READ_SHAPE(readYamlFile(file), '', refuse('READ_INVALID', file));

export function plannedRead(plan: ReadsPlan, id: string): PlannedRead {
  const read = plan.reads.find((entry: PlannedRead) => entry.id === id);
  if (read === undefined) throw new CompetitionReadsError('READ_UNKNOWN', `"${id}" is not a planned read in reads-plan.yaml`);
  return read;
}

// ---------- plan (D6, D7) ----------

type Need = { query: string; place: string; page: string; office: OfficePhrases };
type Candidate = { id: string; query: string; office: OfficePhrases; pages: string[] };
type UnreadReason = UnreadRead['reason'];

const REGION_NAMES = new Intl.DisplayNames(['en'], { type: 'region' });
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
// Withdrawn ISO 3166 codes that share a current country's name and sort before its code.
const WITHDRAWN = ['AN', 'BU', 'CS', 'DD', 'NH', 'RH', 'VD', 'YD'];
const REGION_CODES = LETTERS.flatMap((first: string) => LETTERS.map((second: string) => `${first}${second}`)).filter((code: string) => !WITHDRAWN.includes(code));

export function countryCode(place: string): string {
  const country = place.split(',').at(-1)!;
  const code = REGION_CODES.find((entry: string) => REGION_NAMES.of(entry) === country);
  if (code === undefined) throw new CompetitionReadsError('COUNTRY_UNKNOWN', `"${country}" in place "${place}" names no ISO region`);
  return code;
}

export const readId = (place: string, query: string): string => `${slugify(place)}--${termKey(query)}`;

function checkRoute(phrases: Phrases, kind: ReadKind): void {
  const missing = phrases.offices.filter((office: OfficePhrases) => office.uule === undefined).map((office: OfficePhrases) => office.office);
  const present = phrases.offices.filter((office: OfficePhrases) => office.uule !== undefined).map((office: OfficePhrases) => office.office);
  const problems =
    kind === 'city'
      ? [...(phrases.area.location_honored ? [] : ['area.location_honored is false']), ...missing.map((name: string) => `${name} has no uule`)]
      : [...(phrases.area.location_honored ? ['area.location_honored is true'] : []), ...present.map((name: string) => `${name} has a uule`)];
  if (problems.length > 0) throw new CompetitionReadsError('ROUTE_MISMATCH', `--kind ${kind}: ${problems.join('; ')}`);
}

const urlsOf = (query: string, office: OfficePhrases, language: string): { p1: string; p2: string } => {
  const p1 = `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=${language}&gl=${countryCode(office.read_place)}&pws=0${office.uule === undefined ? '' : `&uule=${office.uule}`}`;
  return { p1, p2: `${p1}&start=10` };
};

const withPage = (pages: string[], page: string): string[] => (pages.includes(page) ? pages : [...pages, page]);

// Per office in phrases order: the home read (the main office's home page, then city/<city> on city reads), then the pages of
// its first read_services_per_office services. Service pages past the cap are service_limit; a service/<slug> hub joins a
// planned read at the main office place or is hub_term.
export function planReads(phrases: Phrases, kind: ReadKind, settings: Settings): ReadsPlan {
  checkRoute(phrases, kind);
  const language = requireLanguage(phrases, 'phrases.yaml');
  const cap = settings.read_services_per_office.value;
  const main = phrases.offices[0]!;
  const cityPage = (office: OfficePhrases): string => `city/${slugify(cityOf(office.read_place))}`;
  const servicePage = (office: OfficePhrases, service: ServicePhrase): string => (kind === 'city' ? `${cityPage(office)}/${service.service}` : `offering/${service.service}`);
  const paged = (office: OfficePhrases, service: ServicePhrase): boolean => phrases.pages.some((entry: Page) => entry.page === servicePage(office, service));
  const needsAt = (office: OfficePhrases, page: string): Need[] =>
    phrases.pages.filter((entry: Page) => entry.page === page).flatMap((entry: Page) => entry.queries.map((query: string): Need => ({ query, place: office.read_place, page, office })));
  const hubs = kind === 'city' ? phrases.pages.filter((entry: Page) => entry.page.startsWith('service/')) : [];

  const placed = new Set([
    'home',
    ...phrases.offices.flatMap((office: OfficePhrases) => [...(kind === 'city' ? [cityPage(office)] : []), ...office.services.map((service: ServicePhrase) => servicePage(office, service))]),
    ...hubs.map((entry: Page) => entry.page)
  ]);
  const stray = phrases.pages.find((entry: Page) => !placed.has(entry.page));
  if (stray !== undefined) throw new CompetitionReadsError('PAGE_UNPLACED', `page "${stray.page}" has no read place for --kind ${kind}`);

  const readNeeds = phrases.offices.flatMap((office: OfficePhrases): Need[] => [
    ...(office === main ? [{ query: phrases.homepage.term, place: office.read_place, page: 'home', office }] : []),
    ...(kind === 'city' ? needsAt(office, cityPage(office)) : []),
    ...office.services.filter((service: ServicePhrase) => paged(office, service)).slice(0, cap).flatMap((service: ServicePhrase) => needsAt(office, servicePage(office, service)))
  ]);
  const limitNeeds = phrases.offices.flatMap((office: OfficePhrases) => office.services.filter((service: ServicePhrase) => paged(office, service)).slice(cap).flatMap((service: ServicePhrase) => needsAt(office, servicePage(office, service))));
  const hubNeeds = hubs.flatMap((entry: Page) => needsAt(main, entry.page));
  const plannedIds = new Set(readNeeds.map((need: Need) => readId(need.place, need.query)));
  const joins = (need: Need): boolean => plannedIds.has(readId(need.place, need.query));

  const candidates = [...readNeeds, ...hubNeeds.filter(joins)].reduce((byId: Map<string, Candidate>, need: Need) => {
    const id = readId(need.place, need.query);
    const known = byId.get(id);
    return byId.set(id, known === undefined ? { id, query: need.query, office: need.office, pages: [need.page] } : { ...known, pages: withPage(known.pages, need.page) });
  }, new Map<string, Candidate>());
  const unread = [
    ...limitNeeds.map((need: Need) => ({ need, reason: 'service_limit' as const })),
    ...hubNeeds.filter((need: Need) => !joins(need)).map((need: Need) => ({ need, reason: 'hub_term' as const }))
  ].reduce((byKey: Map<string, UnreadRead>, entry: { need: Need; reason: UnreadReason }) => {
    const id = readId(entry.need.place, entry.need.query);
    const key = `${id}|${entry.reason}`;
    const known = byKey.get(key);
    return byKey.set(
      key,
      known === undefined ? { id, query: entry.need.query, place: entry.need.place, pages: [entry.need.page], reason: entry.reason } : { ...known, pages: withPage(known.pages, entry.need.page) }
    );
  }, new Map<string, UnreadRead>());

  return {
    kind,
    reads: [...candidates.values()].map(
      (candidate: Candidate): PlannedRead => ({
        id: candidate.id,
        query: candidate.query,
        place: candidate.office.read_place,
        ...(candidate.office.uule === undefined ? {} : { uule: candidate.office.uule, ...(candidate.office.city_names === undefined ? {} : { city_names: candidate.office.city_names }) }),
        office: candidate.office.office,
        pages: candidate.pages,
        urls: urlsOf(candidate.query, candidate.office, language)
      })
    ),
    unread: [...unread.values()]
  };
}

// ---------- next step (D11, D17) ----------

// Saved reads are keyed by place and query, so one folder holds one Google language.
export function refuseOtherLanguage(run: string, plan: ReadsPlan): void {
  if (!existsSync(planFile(run))) return;
  const language = (file: string): string | undefined => /[?&]hl=([^&\s"']+)/.exec(file)?.[1];
  const [before, now] = [language(readFileSync(planFile(run), 'utf8')), language(toYaml(plan))];
  if (before !== undefined && now !== undefined && before !== now) throw new CompetitionReadsError('LANGUAGE_MISMATCH', `${planFile(run)} reads Google in ${before}, this plan in ${now}: use another competition folder`);
}

export const isSaved = (run: string, id: string): boolean => existsSync(readFile(run, id));

// Milliseconds still to wait before the next Google load, counted from the newest saved page: the office pause when the next
// read is in another office than the newest page's read or that read has no plan entry, else the load pause; 0 before the first.
export function pauseLeftMs(run: string, pauses: { load: number; office: number }, now: number): number {
  const saved = [path.join(run, 'reads'), path.join(run, 'pending')]
    .filter((dir: string) => existsSync(dir))
    .flatMap((dir: string) => readdirSync(dir).map((name: string) => ({ id: name.replace(/\.(yaml|json)$/, ''), at: statSync(path.join(dir, name)).mtimeMs })));
  if (saved.length === 0) return 0;
  const newest = saved.reduce((best, entry) => (entry.at > best.at ? entry : best));
  const plan = readPlan(run);
  const newestOffice = plan.reads.find((read: PlannedRead) => read.id === newest.id)?.office;
  const nextOffice = plan.reads.find((read: PlannedRead) => !isSaved(run, read.id))?.office;
  const seconds = newestOffice !== undefined && newestOffice === nextOffice ? pauses.load : pauses.office;
  return Math.max(0, newest.at + seconds * 1000 - now);
}

const WAIT_CAP_MS = 100_000;

// One wait-next call: sleep at most WAIT_CAP_MS, so every call ends under the 120 s default Bash timeout; while pause is left after
// the sleep, print the wait and the same wait-next command, else the next step (provider-marking PM9). The wait line says to run the
// command at once: a bare "wait 140" made the reader sleep 140 s itself, past the timeout (capture 17).
export function waitStep(run: string, pauses: { load: number; office: number }, now: number): { sleepMs: number; lines: string[] } {
  const step = nextStep(run);
  if (!step.startsWith('read ')) return { sleepMs: 0, lines: [step] };
  const left = pauseLeftMs(run, pauses, now);
  const sleepMs = Math.min(left, WAIT_CAP_MS);
  return { sleepMs, lines: left > sleepMs ? [`wait ${Math.ceil((left - sleepMs) / 1000)} s left: run the next command now, unchanged, with no sleep; it does the waiting`, nextCommand(run)] : [step] };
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
    'do: use one browser_batch with the navigate item for the url, then 4 javascript_tool items (action: javascript_exec) running js1 to js4 in order, then run the save command with the 4 outputs pasted one per line in order between the RAW lines',
    `url ${page === 1 ? read.urls.p1 : read.urls.p2}`,
    ...(plan.kind === 'city' ? CITY_JS : AREA_JS).map((js: string, index: number) => `js${index + 1} ${js}`),
    `save bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/save-page.ts" --run ${run} --read ${read.id} --page ${page} <<'RAW'`,
    '<paste the 4 javascript_tool outputs here, one per line in order>',
    'RAW'
  ].join('\n');
}

// ---------- raw pages (D9, D10) ----------

export type Raw = { type: 'blocked' } | { type: 'mismatch' } | { type: 'invalid'; detail: string } | { type: 'page'; results: LinkTitle[]; footer: string | undefined; width: number | undefined };
export type PageOutcome = { type: 'blocked' } | { type: 'mismatch' } | { type: 'desktop'; width: number | undefined } | { type: 'failed'; failure: Failure } | { type: 'page'; results: LinkTitle[]; footer: string | undefined };

class RawShapeError extends Error {}

const SCRIPTS_PER_PAGE = 4;

// The 4 page-script outputs, one per line in order; a city footer rides on line 1 only. A line whose "c" is not the checksum of the
// rest of its JSON is not what its page script printed: mismatch.
export function parseRaw(raw: string): Raw {
  const bad: Bad = (where, detail) => {
    throw new RawShapeError(`${where}: ${detail}`);
  };
  try {
    const lines = raw.split('\n').filter((line: string) => line.trim() !== '');
    // javascript_tool may show the returned string still JSON-quoted; unwrap that one level.
    const outputs = lines.map((line: string): Yaml => {
      const shown: Yaml = JSON.parse(line);
      return typeof shown === 'string' ? JSON.parse(shown) : shown;
    });
    if (outputs.some((output: Yaml) => isRecord(output) && output.b === 1)) return { type: 'blocked' };
    if (outputs.length !== SCRIPTS_PER_PAGE) return bad('', `must be ${SCRIPTS_PER_PAGE} lines, got ${outputs.length}`);
    const signed = (output: Yaml): boolean => {
      if (!isRecord(output)) return false;
      const { c, ...rest } = output;
      return c === checksum(JSON.stringify(rest));
    };
    if (!outputs.every(signed)) return { type: 'mismatch' };
    const parts = outputs.map((output: Yaml, index: number) => RAW_SHAPE(output, `line ${index + 1}`, bad));
    const stray = parts.findIndex((part, index: number) => index > 0 && part.f !== undefined);
    if (stray !== -1) return bad(`line ${stray + 1}.f`, 'the footer rides on line 1 only');
    return { type: 'page', results: parts.flatMap((part) => part.r), footer: parts[0]!.f, width: parts[0]!.w };
  } catch (error) {
    if (!(error instanceof SyntaxError) && !(error instanceof RawShapeError)) throw error;
    return { type: 'invalid', detail: error.message };
  }
}

// In Chinese and Japanese a place part starts with its name (京都市 is Kyoto, 東京都 is not); elsewhere the name is a word.
const namesPlace = (footer: string, name: string): boolean =>
  /^\p{Script=Han}/u.test(name) ? footer.split(/[^\p{L}\p{M}\p{N}]+/u).some((part: string) => part.startsWith(name)) : hasWord(foldAccents(footer), foldAccents(name));

// Google writes the city in the page's language, and names the state only in the United States.
export function footerNamesPlace(footer: string, place: string, cityNames: readonly string[]): boolean {
  if (![...cityNames, cityOf(place)].some((name: string) => namesPlace(footer, name))) return false;
  if (!place.endsWith(',United States')) return true;
  const state = place.split(',')[1]!;
  const codes = Object.entries(USPS_STATES)
    .filter(([, name]: [string, string]) => name === state)
    .map(([code]: [string, string]) => code);
  return [state, ...codes].some((name: string) => hasWord(footer, name));
}

const MOBILE_MAX_WIDTH = 500;

export function pageOutcome(kind: ReadKind, read: Pick<PlannedRead, 'place' | 'city_names'>, page: 1 | 2, raw: string): PageOutcome {
  const parsed = parseRaw(raw);
  if (parsed.type === 'invalid') return { type: 'failed', failure: 'RAW_INVALID' };
  if (parsed.type !== 'page') return parsed;
  // Reads run as an iPhone 16 (393 px); a wider page means the tab lost its mobile emulation.
  if (parsed.width === undefined || parsed.width > MOBILE_MAX_WIDTH) return { type: 'desktop', width: parsed.width };
  if ((kind === 'area') !== (parsed.footer === undefined)) return { type: 'failed', failure: 'RAW_INVALID' };
  if (page === 1 && parsed.results.length === 0) return { type: 'failed', failure: 'EMPTY' };
  if (parsed.footer !== undefined && !footerNamesPlace(parsed.footer, read.place, read.city_names ?? [])) return { type: 'failed', failure: 'FOOTER_MISMATCH' };
  return { type: 'page', results: parsed.results, footer: parsed.footer };
}

export type ReadOutcome = { status: 'ok'; footer: string | undefined; pages: [LinkTitle[], LinkTitle[]] } | { status: 'failed'; failure: Failure };

const splitLink = (entry: string, position: number, page: 1 | 2): SavedResult => {
  const slash = entry.indexOf('/');
  return { position, page, host: entry.slice(0, slash), path: entry.slice(slash) };
};

export function buildRead(read: PlannedRead, kind: ReadKind, outcome: ReadOutcome, readAt: string): SavedRead {
  const items =
    outcome.status === 'ok'
      ? outcome.pages.flatMap((results: LinkTitle[], at: number) => results.map((result: LinkTitle, index: number) => ({ result, page: (at + 1) as 1 | 2, position: at * 10 + index + 1 })))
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
    results: items.map((item): SavedResult => splitLink(item.result[0], item.position, item.page)),
    ...(outcome.status === 'ok' ? { titles: items.map((item) => item.result[1]) } : {})
  };
}

// ---------- report (D13, D18) ----------

const pageCounts = (entries: readonly { pages: string[] }[]): Record<string, number> =>
  Object.fromEntries(
    entries.flatMap((entry) => entry.pages).reduce((counts: Map<string, number>, page: string) => counts.set(page, (counts.get(page) ?? 0) + 1), new Map<string, number>())
  );

// The saved reads of the current plan only: a read file outside the plan (a superseded head term) is never opened.
export const savedReads = (run: string, plan: ReadsPlan): SavedRead[] =>
  plan.reads.filter((read: PlannedRead) => isSaved(run, read.id)).map((read: PlannedRead) => readSavedRead(readFile(run, read.id)));

export function buildReport(plan: ReadsPlan, saved: readonly SavedRead[], stop: Stop | null, built: string): ReadsReport {
  const byId = new Map(saved.map((read: SavedRead) => [read.id, read]));
  const done = plan.reads.flatMap((read: PlannedRead) => {
    const savedRead = byId.get(read.id);
    return savedRead === undefined ? [] : [{ read, savedRead }];
  });
  const skipped = plan.reads.filter((read: PlannedRead) => !byId.has(read.id));
  return {
    kind: plan.kind,
    built,
    planned: plan.reads.length,
    ok: done.filter(({ savedRead }) => savedRead.status === 'ok').length,
    failed: done.filter(({ savedRead }) => savedRead.status === 'failed').length,
    skipped: skipped.length,
    unread: plan.unread.length,
    stop,
    skipped_pages: pageCounts(skipped),
    unread_pages: pageCounts(plan.unread),
    reads: done.map(({ read, savedRead }) => ({
      id: savedRead.id,
      file: `reads/${savedRead.id}.yaml`,
      status: savedRead.status,
      ...(savedRead.failure === undefined ? {} : { failure: savedRead.failure }),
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
