// Library for the wireframe prep, assembly and gate scripts: the business route, lock offered status (D6), trust
// facts with blank disclosure texts set aside (D11), the section id vocabulary, override views and key checks (D20),
// unit inputs, cards, sidecars and the CLI runner. File shapes come from the shared reader or a strict object shape.
import { existsSync, readFileSync, readdirSync } from 'fs';
import * as path from 'path';
import {
  BusinessFactsError,
  GBP_FILE,
  TRUST_FILE,
  type TrustFacts,
  type Yaml,
  factsFileExists,
  isRecord,
  isText,
  parseTrustFacts,
  readFactsYaml,
  readMarketFacts,
  readServicesFacts,
  readTrustFacts
} from '../../admin-add-business-records/scripts/business-facts';
import { type Out, type Route, bool, compareText, list, num, object, offerings, readSettings, readYamlFile, text } from '../../arch-research-keywords/scripts/keyword-research';
import {
  type Card,
  type Overrides,
  type RouteFactsPage,
  type Sidecar,
  type StemBrief,
  WireframeError,
  readCard,
  readSidecar
} from '../../_shared/libraries/wireframe/wireframe';
import { type Counts, DIGEST_SHAPE, type TopicCounts, runEvidenceCli } from './wireframe-evidence';

export type WireframeScriptCode = 'OVERRIDE_STALE' | 'CARD_MISSING' | 'EVIDENCE_STALE' | 'PLAN_INVALID' | 'LOCK_UNHOSTED' | 'SOURCE_UNRESOLVED';

export class WireframeScriptError extends Error {
  constructor(
    readonly code: WireframeScriptCode,
    readonly detail: string
  ) {
    super(`${code}: ${detail}`);
  }
}

// ---------- business ----------

// The site route the business records imply: an e-commerce model is ecommerce, a GBP record is local, else national.
export const businessRoute = (business: string): Route =>
  readMarketFacts(business).ecommerce_model !== undefined ? 'ecommerce' : factsFileExists(business, GBP_FILE) ? 'local' : 'national';

export const offeringsFolder = (route: Route): string => readSettings().offering_sources.value[route].folders[0]!;

// Same rule as keyword-research's category suffix strip.
const stripSuffixes = (category: string, suffixes: readonly string[]): string =>
  suffixes.reduce((name: string, suffix: string) => (name.toLowerCase().endsWith(suffix.toLowerCase()) ? name.slice(0, -suffix.length) : name), category).trim().toLowerCase();

// A lock is offered when offerings() adds its suffix-stripped key to some offering's seeds (D6).
export function lockOffered(business: string, route: Route, key: string): boolean {
  const settings = readSettings();
  const stripped = stripSuffixes(key, settings.category_suffixes_stripped.value);
  return offerings(business, route, settings, readServicesFacts(business), [key]).some((offering) => offering.seeds.includes(stripped));
}

export type BlankDisclosure = { index: number; page_types: string[] };

// trust.yaml parsed with every disclosure lacking text set aside; the gate names those, every other fault refuses.
export function readTrust(business: string): { facts: TrustFacts; blank: BlankDisclosure[] } {
  if (!factsFileExists(business, TRUST_FILE)) return { facts: readTrustFacts(business), blank: [] };
  const raw = readFactsYaml(business, TRUST_FILE);
  const entries: Yaml[] = isRecord(raw) && Array.isArray(raw.disclosures) ? raw.disclosures : [];
  const blank = entries.flatMap((entry: Yaml, index: number): BlankDisclosure[] => {
    if (!isRecord(entry) || isText(entry.text)) return [];
    const types = entry.page_types;
    if (!Array.isArray(types) || !types.every(isText)) throw new BusinessFactsError('FIELD_INVALID', `${TRUST_FILE}: disclosures[${index}].page_types: must be a list of pageType values`);
    return [{ index, page_types: types }];
  });
  const kept = entries.filter((_entry: Yaml, index: number) => !blank.some((entry: BlankDisclosure) => entry.index === index));
  const value = isRecord(raw) && blank.length > 0 ? { ...raw, disclosures: kept.length > 0 ? kept : undefined } : raw;
  return { facts: parseTrustFacts(value), blank };
}

// ---------- pages ----------

export const hasRouteFacts = (page: RouteFactsPage): boolean => page.services.length > 0 || page.locks.length > 0 || page.disclosures.length > 0 || page.office !== undefined;
export const hasBrief = (page: RouteFactsPage): boolean => page.evidence.kind === 'read' || hasRouteFacts(page);
// The read a page's brief draws on: its own or its parent's (geo), null for facts-only pages.
export const readOf = (page: RouteFactsPage): string | null => (page.evidence.kind === 'read' ? page.evidence.read.id : null);
export const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

// ---------- borrowed bans ----------

export type BorrowCandidate = { route: string; topic: string; banning_pages: number; read_pages: number; reads: string[] };

// Each captcha-skipped or unread page with a brief, paired with every topic counts.yaml marks punished for at least one
// own-read page of the same route-facts stem (AM3). Lock keys and the page's operator topics are never candidates.
export function borrowCandidates(pages: readonly RouteFactsPage[], counts: Counts, operatorTopics: (route: string) => ReadonlySet<string>): BorrowCandidate[] {
  const punished = new Map(counts.reads.map((entry) => [entry.read, entry.topics.filter((row: TopicCounts) => row.punished).map((row: TopicCounts) => row.topic)]));
  const lockKeys = new Set(pages.flatMap((page: RouteFactsPage) => page.locks.map((lock) => lock.key)));
  const ownRead = (page: RouteFactsPage): string | null => (page.evidence.kind === 'read' && page.evidence.borrowed_from === undefined ? page.evidence.read.id : null);
  return pages
    .filter((page: RouteFactsPage) => page.evidence.kind === 'facts_only' && (page.evidence.reason === 'captcha_skipped' || page.evidence.reason === 'unread') && hasBrief(page))
    .flatMap((page: RouteFactsPage): BorrowCandidate[] => {
      const reads = pages.filter((member: RouteFactsPage) => member.stem === page.stem).flatMap((member: RouteFactsPage) => ownRead(member) ?? []);
      const excluded = operatorTopics(page.route);
      return unique(reads.flatMap((read: string) => punished.get(read) ?? []))
        .filter((topic: string) => !lockKeys.has(topic) && !excluded.has(topic))
        .map((topic: string): BorrowCandidate => {
          const banning = reads.filter((read: string) => (punished.get(read) ?? []).includes(topic));
          return { route: page.route, topic, banning_pages: banning.length, read_pages: reads.length, reads: unique(banning).sort(compareText) };
        });
    })
    .sort((a: BorrowCandidate, b: BorrowCandidate) => compareText(a.route, b.route) || compareText(a.topic, b.topic));
}

// ---------- section vocabulary ----------

const LIBRARIES = ['section-patterns.md', 'national-section-patterns.md', 'ecommerce-section-patterns.md'].map((name: string) => path.join(import.meta.dir, '..', 'libraries', name));
const PATTERN_ROW = /^\| `([a-z0-9]+(?:-[a-z0-9]+)*)` \|[^|]*\|([^|]+)\|\s*$/;

// Section id -> purpose, from the first column of the pattern library tables (IN5).
export const sectionPatterns = (): Map<string, string> =>
  new Map(
    LIBRARIES.flatMap((file: string) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line: string): [string, string][] => {
          const match = PATTERN_ROW.exec(line);
          return match === null ? [] : [[match[1]!, match[2]!.trim()]];
        })
    )
  );

// ---------- overrides ----------

export const OVERRIDES_REF = 'overrides.yaml#';

// Override keys naming no stem or no section id the field may name (D20), as `<stem>` or `<stem>.<field>.<id>`.
// required_sections takes library ids only. prohibited_sections and required_topics also take the section ids of the
// stem's sidecar and of every split sidecar whose base_stem is the stem. An unknown stem reports the stem alone.
export function staleOverrides(overrides: Overrides, pages: readonly RouteFactsPage[], sidecars: ReadonlyMap<string, Sidecar>): string[] {
  const library = new Set(sectionPatterns().keys());
  const stems = new Set([...pages.map((page: RouteFactsPage) => page.stem), ...sidecars.keys()]);
  return Object.entries(overrides).flatMap(([stem, entry]): string[] => {
    if (!stems.has(stem)) return [stem];
    const own = new Set([...sidecars.values()].filter((sidecar: Sidecar) => sidecar.stem === stem || sidecar.base_stem === stem).flatMap((sidecar: Sidecar) => sidecar.sections.map((section) => section.id)));
    const named = (id: string): boolean => library.has(id) || own.has(id);
    return [
      ...(entry.required_sections ?? []).filter((id: string) => !library.has(id)).map((id: string) => `${stem}.required_sections.${id}`),
      ...(entry.prohibited_sections ?? []).filter((id: string) => !named(id)).map((id: string) => `${stem}.prohibited_sections.${id}`),
      ...Object.keys(entry.required_topics ?? {}).filter((id: string) => !named(id)).map((id: string) => `${stem}.required_topics.${id}`)
    ];
  });
}

export type StemOverrides = {
  required_sections: { section_id: string; ref: string }[];
  prohibited_sections: StemBrief['prohibited_sections'];
  required_topics: { section_id: string; topic: string; ref: string }[];
  prohibited_topics: { topic: string; reason: 'operator'; source: string }[];
};

// The override entries that apply to a stem: its base stem's, then its own, each citing the key that holds it.
export function stemOverrides(overrides: Overrides, stem: string, base: string): StemOverrides {
  const owners = unique([base, stem]).flatMap((key: string) => {
    const entry = overrides[key];
    return entry === undefined ? [] : [{ key, entry }];
  });
  return {
    required_sections: owners.flatMap(({ key, entry }) => (entry.required_sections ?? []).map((id: string) => ({ section_id: id, ref: `${OVERRIDES_REF}${key}.required_sections.${id}` }))),
    prohibited_sections: owners.flatMap(({ key, entry }) =>
      (entry.prohibited_sections ?? []).map((id: string) => ({ section_id: id, reason: 'operator' as const, source: `${OVERRIDES_REF}${key}.prohibited_sections` }))
    ),
    required_topics: owners.flatMap(({ key, entry }) =>
      Object.entries(entry.required_topics ?? {}).flatMap(([id, topics]) => topics.map((topic: string) => ({ section_id: id, topic, ref: `${OVERRIDES_REF}${key}.required_topics.${id}` })))
    ),
    prohibited_topics: owners.flatMap(({ key, entry }) =>
      (entry.prohibited_topics ?? []).map((topic: string) => ({ topic, reason: 'operator' as const, source: `${OVERRIDES_REF}${key}.prohibited_topics` }))
    )
  };
}

// The operator banned and required topics of each sidecar route, from its stem's and base stem's overrides.
export function operatorTopicsOf(overrides: Overrides, sidecars: ReadonlyMap<string, Sidecar>): (route: string) => ReadonlySet<string> {
  const byRoute = new Map(
    [...sidecars].flatMap(([stem, sidecar]) => {
      const ov = stemOverrides(overrides, stem, sidecar.base_stem ?? stem);
      const topics = new Set([...ov.prohibited_topics.map((entry) => entry.topic), ...ov.required_topics.map((entry) => entry.topic)]);
      return sidecar.routes.map((route: string): [string, ReadonlySet<string>] => [route, topics]);
    })
  );
  return (route: string): ReadonlySet<string> => byRoute.get(route) ?? new Set<string>();
}

// The sidecar borrowed_bans picks that are no borrow candidate of a route the sidecar holds, as indexes.
export const unresolvedPicks = (sidecar: Sidecar, candidates: readonly BorrowCandidate[]): number[] =>
  sidecar.borrowed_bans.flatMap((pick, index: number) =>
    sidecar.routes.includes(pick.route) && candidates.some((entry: BorrowCandidate) => entry.route === pick.route && entry.topic === pick.topic) ? [] : [index]
  );

// The sidecar punished_bans picks that are invalid, as indexes: a route the sidecar does not hold, a page with no
// read, no counts.yaml row for <read>#<topic>, a lock key, an operator topic of the route, or a blank rationale.
export function unresolvedPunishedPicks(
  sidecar: Sidecar,
  counts: Counts,
  pages: readonly RouteFactsPage[],
  operatorTopics: (route: string) => ReadonlySet<string>
): number[] {
  const lockKeys = new Set(pages.flatMap((page: RouteFactsPage) => page.locks.map((lock) => lock.key)));
  return (sidecar.punished_bans ?? []).flatMap((pick, index: number): number[] => {
    const page = pages.find((entry: RouteFactsPage) => entry.route === pick.route);
    const read = page === undefined ? null : readOf(page);
    const counted =
      read !== null && counts.reads.some((entry: { read: string; topics: TopicCounts[] }) => entry.read === read && entry.topics.some((row: TopicCounts) => row.topic === pick.topic));
    const invalid =
      !sidecar.routes.includes(pick.route) || read === null || !counted || lockKeys.has(pick.topic) || operatorTopics(pick.route).has(pick.topic) || pick.rationale.trim() === '';
    return invalid ? [index] : [];
  });
}

// ---------- unit inputs, cards, sidecars ----------

const READ_REF = object({ id: text, query: text, place: text });
const UNIT_SHAPE = object({ read: READ_REF, usable_page1: num, routes: list(text), services: list(text), locks: list(object({ key: text, offered: bool })), card: text, digests: list(DIGEST_SHAPE) });
export type Unit = Out<typeof UNIT_SHAPE>;

export const readUnit = (file: string): Unit =>
  UNIT_SHAPE(readYamlFile(file), '', (where: string, detail: string): never => {
    throw new WireframeError('WIREFRAME_INVALID', file, `${where}: ${detail}`);
  });

const yamlFiles = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((name: string) => name.endsWith('.yaml'))
        .sort(compareText)
        .map((name: string) => path.join(dir, name))
    : [];

export const readUnits = (evidence: string): Unit[] => yamlFiles(path.join(evidence, 'units')).map(readUnit);

// Each current unit's card, keyed by read, in read order.
export function readCards(evidence: string): Map<string, Card> {
  return new Map(
    readUnits(evidence).map((unit: Unit): [string, Card] => {
      const file = path.join(evidence, unit.card);
      if (!existsSync(file)) throw new WireframeScriptError('CARD_MISSING', `${file}: no card for read ${unit.read.id}; rerun wireframing`);
      const card = readCard(file);
      if (card.read !== unit.read.id) throw new WireframeError('WIREFRAME_INVALID', file, `read: ${card.read} differs from the unit read ${unit.read.id}`);
      return [card.read, card];
    })
  );
}

// Every sidecar under W/_section-source-map/, keyed by stem, in stem order.
export function readSidecars(w: string): Map<string, Sidecar> {
  return new Map(
    yamlFiles(path.join(w, '_section-source-map')).map((file: string): [string, Sidecar] => {
      const sidecar = readSidecar(file);
      if (`${sidecar.stem}.yaml` !== path.basename(file)) throw new WireframeError('LAYOUT_INVALID', file, `stem ${sidecar.stem} differs from the file name`);
      return [sidecar.stem, sidecar];
    })
  );
}

// ---------- CLI ----------

// runEvidenceCli plus the wireframe refusals, printed as `<script>: <CODE>: <detail>` with exit 1.
export function runWireframeCli<R extends string, O extends string>(
  script: string,
  required: readonly R[],
  optionalFlags: readonly O[],
  main: (args: Record<R, string> & Partial<Record<O, string>>, usage: (message: string) => never) => string[]
): void {
  runEvidenceCli(script, required, optionalFlags, (args, usage) => {
    try {
      return main(args, usage);
    } catch (error) {
      if (!(error instanceof WireframeError) && !(error instanceof WireframeScriptError)) throw error;
      console.error(`${script}: ${error.message}`);
      return process.exit(1);
    }
  });
}
