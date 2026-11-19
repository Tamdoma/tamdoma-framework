// Wireframe reader: the one reader of wireframe output (stem lists, stem briefs, page briefs, sidecars,
// cards, route facts, overrides), the stem of a route, and the joined per-route view. Every file shape is
// strict: an unknown key is refused naming the key. The `## Sections` list is parsed here only.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isRecord, type YamlRecord } from '../../../admin-add-business-records/scripts/business-facts';
import { type Bad, type Shape, bool, list, mapOf, nullable, num, object, oneOf, optional, readYamlFile, str, text } from '../../../arch-research-keywords/scripts/keyword-research';

export type WireframeErrorCode = 'WIREFRAME_INVALID' | 'LAYOUT_INVALID' | 'ROUTE_STEM_MISSING' | 'ROUTE_STEM_AMBIGUOUS';

export class WireframeError extends Error {
  constructor(readonly code: WireframeErrorCode, subject: string, detail: string) {
    super(`${code}: ${subject}: ${detail}; rerun wireframing`);
  }
}

// ---------- layout ----------

export const routeKey = (route: string): string => {
  const key = route.replace(/^\/+|\/+$/g, '');
  return key === '' ? 'index' : key;
};

export function wireframeLayout(w: string): {
  stemList(stem: string): string;
  stemBrief(stem: string): string;
  pageBrief(stem: string, route: string): string;
  sidecar(stem: string): string;
  overrides: string;
} {
  return {
    stemList: (stem: string): string => join(w, 'wireframes', `${stem}.md`),
    stemBrief: (stem: string): string => join(w, 'wireframes', 'briefs', `${stem}.yaml`),
    pageBrief: (stem: string, route: string): string => join(w, 'wireframes', 'briefs', stem, `${routeKey(route)}.yaml`),
    sidecar: (stem: string): string => join(w, '_section-source-map', `${stem}.yaml`),
    overrides: join(w, 'overrides.yaml')
  };
}

// ---------- types ----------

export type SourceKind = 'consensus' | 'rare' | 'lock' | 'client_fact' | 'default' | 'operator';
export type Source = { kind: SourceKind; ref: string };
export type SectionEntry = {
  section_id: string;
  source: Source;
  required_topics: { topic: string; source: Source }[];
  heading_directive?: string;
  resolution_brief: string;
  word_ceiling: number | null;
};
export type Lock = { key: string; section_id: string } | { key: string; dropped: { reason: 'punished' | 'not_offered' } } | { key: string; dropped: { reason: 'operator'; section_id: string } };
export type StemBrief = {
  stem: string;
  template_type: string;
  routes: string[];
  blocks: string[];
  required_sections: SectionEntry[];
  prohibited_sections: { section_id: string; reason: 'operator'; source: string }[];
};
// The unit model's evidence call on a read, with its reason (AM2).
export type Call = { use: 'sections' | 'facts_only'; rationale: string };
export type ReadRef = { id: string; query: string; place: string };
export type FactsOnlyEvidence = { kind: 'facts_only'; reason: 'captcha_skipped' | 'unread' | 'no_read' };
// Route facts evidence: a page's own or borrowed read, or why it has none. Only cards and page briefs carry a call.
export type RouteEvidence = { kind: 'read'; read: ReadRef; borrowed_from?: string } | FactsOnlyEvidence;
export type Evidence = { kind: 'read'; read: ReadRef; call: Call; borrowed_from?: string } | FactsOnlyEvidence;
export type ProhibitedTopic = {
  topic: string;
  reason: 'punished' | 'not_offered' | 'operator';
  source: string;
  counts?: { usable_page1: number; usable_page2: number; winners_with: number; page2_with: number } | { banning_pages: number; read_pages: number };
  reads?: string[];
  borrowed?: true;
  rationale?: string;
};
export type PageBrief = {
  route: string;
  stem: string;
  office?: string;
  evidence: Evidence;
  required_sections: SectionEntry[];
  prohibited_topics: ProhibitedTopic[];
  prohibited_sections: StemBrief['prohibited_sections'];
  locks: Lock[];
};
export type Sidecar = {
  stem: string;
  template_type: string;
  base_stem?: string;
  routes: string[];
  blocks: string[];
  sections: { id: string; source_tier: SourceKind; source_name: string; topics: string[]; resolution_brief: string }[];
  omission_waivers: {
    section_id: string;
    source_tier: SourceKind;
    source_name: string;
    reason: string;
    template: string;
    read?: string;
    counts?: { usable_page1: number; usable_page2: number; winners_with: number; page2_with: number };
    ref?: string;
  }[];
  borrowed_bans: { route: string; topic: string; rationale: string }[];
  punished_bans?: { route: string; topic: string; rationale: string }[];
};
export type Card = {
  read: string;
  call: Call;
  topics: { topic: string; service?: string; heading_ids: string[]; heading_directive?: string; resolution_brief: string; required_topics: string[] }[];
};
export type Overrides = Record<string, { required_sections?: string[]; prohibited_sections?: string[]; required_topics?: Record<string, string[]>; prohibited_topics?: string[] }>;
export type RouteFactsPage = {
  route: string;
  page_role: string;
  template_type: string;
  stem: string;
  services: string[];
  locks: { key: string; offered: boolean }[];
  disclosures: string[];
  office?: string;
  area?: string;
  evidence: RouteEvidence;
};
export type RouteFacts = { pages: RouteFactsPage[] };

// ---------- shapes ----------

// A union shape: pick the branch from the mapping, then parse it strictly.
const pick =
  <T>(choose: (value: YamlRecord) => Shape<T>): Shape<T> =>
  (value, where, bad) =>
    isRecord(value) ? choose(value)(value, where, bad) : bad(where, 'must be a mapping');
const yes: Shape<true> = (value, where, bad) => (value === true ? true : bad(where, 'must be true'));

const SOURCE_KINDS = ['consensus', 'rare', 'lock', 'client_fact', 'default', 'operator'] as const;
const SOURCE: Shape<Source> = object({ kind: oneOf(SOURCE_KINDS), ref: text });
const SECTION_ENTRY: Shape<SectionEntry> = object({
  section_id: text,
  source: SOURCE,
  required_topics: list(object({ topic: text, source: SOURCE })),
  heading_directive: optional(text),
  resolution_brief: text,
  word_ceiling: nullable(num)
});
const PROHIBITED_SECTION: Shape<StemBrief['prohibited_sections'][number]> = object({ section_id: text, reason: oneOf(['operator'] as const), source: text });
const LOCK: Shape<Lock> = pick((value: YamlRecord): Shape<Lock> =>
  !('dropped' in value)
    ? object({ key: text, section_id: text })
    : isRecord(value.dropped) && value.dropped.reason === 'operator'
      ? object({ key: text, dropped: object({ reason: oneOf(['operator'] as const), section_id: text }) })
      : object({ key: text, dropped: object({ reason: oneOf(['punished', 'not_offered'] as const) }) })
);
const READ_REF: Shape<ReadRef> = object({ id: text, query: text, place: text });
const CALL: Shape<Call> = object({ use: oneOf(['sections', 'facts_only'] as const), rationale: text });
const FACTS_ONLY: Shape<FactsOnlyEvidence> = object({ kind: oneOf(['facts_only'] as const), reason: oneOf(['captcha_skipped', 'unread', 'no_read'] as const) });
const ROUTE_EVIDENCE: Shape<RouteEvidence> = pick((value: YamlRecord): Shape<RouteEvidence> =>
  value.kind === 'read' ? object({ kind: oneOf(['read'] as const), read: READ_REF, borrowed_from: optional(text) }) : FACTS_ONLY
);
const EVIDENCE: Shape<Evidence> = pick((value: YamlRecord): Shape<Evidence> =>
  value.kind === 'read' ? object({ kind: oneOf(['read'] as const), read: READ_REF, call: CALL, borrowed_from: optional(text) }) : FACTS_ONLY
);
const USABLE_COUNTS = object({ usable_page1: num, usable_page2: num, winners_with: num, page2_with: num });
const BANNING_COUNTS = object({ banning_pages: num, read_pages: num });
const COUNTS: Shape<NonNullable<ProhibitedTopic['counts']>> = pick((value: YamlRecord): Shape<NonNullable<ProhibitedTopic['counts']>> => ('banning_pages' in value ? BANNING_COUNTS : USABLE_COUNTS));

const STEM_BRIEF: Shape<StemBrief> = object({
  stem: text,
  template_type: text,
  routes: list(text),
  blocks: list(text),
  required_sections: list(SECTION_ENTRY),
  prohibited_sections: list(PROHIBITED_SECTION)
});
const PAGE_BRIEF: Shape<PageBrief> = object({
  route: text,
  stem: text,
  office: optional(text),
  evidence: EVIDENCE,
  required_sections: list(SECTION_ENTRY),
  prohibited_topics: list(
    object({
      topic: text,
      reason: oneOf(['punished', 'not_offered', 'operator'] as const),
      source: text,
      counts: optional(COUNTS),
      reads: optional(list(text)),
      borrowed: optional(yes),
      rationale: optional(str)
    })
  ),
  prohibited_sections: list(PROHIBITED_SECTION),
  locks: list(LOCK)
});
const SIDECAR: Shape<Sidecar> = object({
  stem: text,
  template_type: text,
  base_stem: optional(text),
  routes: list(text),
  blocks: list(text),
  sections: list(object({ id: text, source_tier: oneOf(SOURCE_KINDS), source_name: text, topics: list(text), resolution_brief: text })),
  omission_waivers: list(
    object({
      section_id: text,
      source_tier: oneOf(SOURCE_KINDS),
      source_name: text,
      reason: text,
      template: text,
      read: optional(text),
      counts: optional(USABLE_COUNTS),
      ref: optional(text)
    })
  ),
  borrowed_bans: list(object({ route: text, topic: text, rationale: text })),
  punished_bans: optional(list(object({ route: text, topic: text, rationale: str })))
});
const CARD: Shape<Card> = object({
  read: text,
  call: CALL,
  topics: list(
    object({ topic: text, service: optional(text), heading_ids: list(text), heading_directive: optional(text), resolution_brief: text, required_topics: list(text) })
  )
});
const OVERRIDES: Shape<Overrides> = mapOf(
  object({ required_sections: optional(list(text)), prohibited_sections: optional(list(text)), required_topics: optional(mapOf(list(text))), prohibited_topics: optional(list(text)) })
);
const ROUTE_FACTS: Shape<RouteFacts> = object({
  pages: list(
    object({
      route: text,
      page_role: text,
      template_type: text,
      stem: text,
      services: list(text),
      locks: list(object({ key: text, offered: bool })),
      disclosures: list(text),
      office: optional(text),
      area: optional(text),
      evidence: ROUTE_EVIDENCE
    })
  )
});

// ---------- readers ----------

const invalid =
  (file: string): Bad =>
  (where, detail) => {
    throw new WireframeError('WIREFRAME_INVALID', file, `${where}: ${detail}`);
  };
const reader =
  <T>(shape: Shape<T>) =>
  (file: string): T =>
    shape(readYamlFile(file), '', invalid(file));

export const readStemBrief = reader(STEM_BRIEF);
export const readPageBrief = reader(PAGE_BRIEF);
export const readSidecar = reader(SIDECAR);
export const readCard = reader(CARD);
export const readRouteFacts = reader(ROUTE_FACTS);
export const readOverrides = (file: string): Overrides => (existsSync(file) ? reader(OVERRIDES)(file) : {});

const SECTION_ITEM = /^(\d+)[.)]\s+(\S+)$/;
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// The section ids of a stem list, in order: a numbered `N. kebab-id` list under `## Sections`, 1..n with no gaps.
export function readStemList(file: string): string[] {
  const lines = readFileSync(file, 'utf8').split('\n');
  const start = lines.findIndex((line: string) => line.trim() === '## Sections');
  const layout = (detail: string): never => {
    throw new WireframeError('LAYOUT_INVALID', file, detail);
  };
  if (start === -1) return layout('## Sections missing');
  const end = lines.findIndex((line: string, index: number) => index > start && line.startsWith('## '));
  const items = lines.slice(start + 1, end === -1 ? undefined : end).filter((line: string) => line.trim() !== '');
  if (items.length === 0) return layout('## Sections has no numbered items');
  return items.map((line: string, index: number): string => {
    const match = SECTION_ITEM.exec(line.trim());
    if (match === null) return layout(`## Sections line "${line}" is not "N. kebab-id"`);
    if (Number(match[1]) !== index + 1) return layout(`## Sections item ${match[1]} must be numbered ${index + 1}`);
    if (!KEBAB.test(match[2]!)) return layout(`## Sections id "${match[2]}" is not kebab-case`);
    return match[2]!;
  });
}

// ---------- set and view ----------

export type Wireframes = { w: string; stems: Map<string, { list: string[]; brief: StemBrief; sidecar: Sidecar; pages: Map<string, PageBrief> }> };

function readPages(w: string, stem: string, brief: StemBrief): Map<string, PageBrief> {
  const paths = wireframeLayout(w);
  const dir = join(w, 'wireframes', 'briefs', stem);
  const files = existsSync(dir)
    ? readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .filter((name: string) => name.endsWith('.yaml'))
        .map((name: string) => join(dir, name))
    : [];
  return new Map(
    files.map((file: string): [string, PageBrief] => {
      const page = readPageBrief(file);
      if (file !== paths.pageBrief(page.stem, page.route))
        throw new WireframeError('LAYOUT_INVALID', file, `page brief for stem ${page.stem} route ${page.route} belongs at ${paths.pageBrief(page.stem, page.route)}`);
      if (!brief.routes.includes(page.route)) throw new WireframeError('LAYOUT_INVALID', file, `route ${page.route} is not in the ${stem} stem brief routes`);
      return [page.route, page];
    })
  );
}

export function readWireframes(w: string): Wireframes {
  const paths = wireframeLayout(w);
  const stems = readdirSync(join(w, 'wireframes'), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name.slice(0, -'.md'.length));
  return {
    w,
    stems: new Map(
      stems.map((stem: string) => {
        const listFile = paths.stemList(stem);
        const list = readStemList(listFile);
        for (const file of [paths.stemBrief(stem), paths.sidecar(stem)])
          if (!existsSync(file)) throw new WireframeError('LAYOUT_INVALID', listFile, `${file} is missing`);
        const brief = readStemBrief(paths.stemBrief(stem));
        const ids = brief.required_sections.map((entry: SectionEntry) => entry.section_id);
        if (ids.join('\n') !== list.join('\n'))
          throw new WireframeError('LAYOUT_INVALID', paths.stemBrief(stem), `required_sections ${ids.join(', ')} differ from the stem list ${list.join(', ')}`);
        return [stem, { list, brief, sidecar: readSidecar(paths.sidecar(stem)), pages: readPages(w, stem, brief) }];
      })
    )
  };
}

export const stemsOf = (set: Wireframes, route: string): string[] =>
  [...set.stems].filter(([, stem]) => stem.brief.routes.includes(route)).map(([name]) => name);

export type RouteView = {
  route: string;
  stem: string;
  template_type: string;
  sections: string[];
  stem_brief: StemBrief;
  page_brief: PageBrief | null;
  sidecar: Sidecar;
  locks: (Lock & { fragment: string | null })[];
};

export function joinRoute(set: Wireframes, route: string): RouteView {
  const stems = stemsOf(set, route);
  if (stems.length === 0) throw new WireframeError('ROUTE_STEM_MISSING', route, 'no stem brief lists the route');
  if (stems.length > 1) throw new WireframeError('ROUTE_STEM_AMBIGUOUS', route, `stems ${stems.join(', ')} all list the route`);
  const stem = stems[0]!;
  const entry = set.stems.get(stem)!;
  const page = entry.pages.get(route) ?? null;
  return {
    route,
    stem,
    template_type: entry.brief.template_type,
    sections: entry.list,
    stem_brief: entry.brief,
    page_brief: page,
    sidecar: entry.sidecar,
    locks: (page === null ? [] : page.locks).map((lock: Lock) => ({ ...lock, fragment: 'section_id' in lock ? `#${lock.section_id}` : null }))
  };
}

export function sectionBriefs(view: RouteView): Record<string, { heading_directive?: string; resolution_brief: string; word_ceiling: number | null; required_topics: { topic: string; source: Source }[] }> {
  const entries = (view.page_brief ?? view.stem_brief).required_sections;
  return Object.fromEntries(entries.map(({ section_id, source: _source, ...brief }: SectionEntry) => [section_id, brief]));
}

// ---------- stem of a route ----------

export const BASE_STEMS: Record<'local' | 'national' | 'ecommerce', Record<string, string>> = {
  local: {
    HOME: 'home',
    LOCATION: 'location',
    SERVICE: 'service',
    'SERVICE-LOCATION': 'service-location',
    'SERVICE-AREA': 'service-area',
    'SERVICE-AREA-COMBO': 'service-area-combo',
    SECONDARY: 'secondary'
  },
  national: { SOLUTION: 'solution', INDUSTRY: 'industry', RESOURCE: 'resource-article', SECONDARY: 'secondary' },
  ecommerce: {
    PRODUCT: 'product',
    CATEGORY: 'category',
    COLLECTION: 'collection',
    'BUYING-GUIDE': 'buying-guide',
    COMPARISON: 'comparison',
    FUNCTIONAL: 'functional',
    SECONDARY: 'secondary'
  }
};
const ALL_BASE_STEMS: Record<string, string> = { ...BASE_STEMS.local, ...BASE_STEMS.national, ...BASE_STEMS.ecommerce };

export function resolveStem(entry: { route: string; page_role?: string; type: string; parent?: { route: string } }, stemOfRoute: (route: string) => string): string {
  if (entry.route === '/') return 'home';
  if (entry.type === 'CUSTOM') return routeKey(entry.route).replaceAll('/', '-');
  if (entry.page_role === 'geo_area') {
    if (entry.parent === undefined) throw new WireframeError('ROUTE_STEM_MISSING', entry.route, 'geo_area page has no parent route');
    return stemOfRoute(entry.parent.route);
  }
  const stem = ALL_BASE_STEMS[entry.type];
  if (stem === undefined) throw new WireframeError('ROUTE_STEM_MISSING', entry.route, `no base stem for type ${entry.type}`);
  return stem;
}
