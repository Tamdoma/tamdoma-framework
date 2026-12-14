// Finalize gate: checks every stem list, stem brief, page brief and sidecar against route facts, cards, counts, overrides,
// borrow candidates and business records. Brief and card wording is never compared (AM6). Exit 0 PASS, 1 FAIL or refusal,
// 2 usage. Each detail reads `<CODE>: <route or stem> <field>: <detail>`; `reports` holds trust gaps no source cites.
// Usage: bun verify-section-traceability.ts --wireframes <W> --evidence <E> --business <dir> [--defaults <json>] [--json]
import { existsSync, readdirSync } from 'fs';
import * as path from 'path';
import { TRUST_FILE, type TrustFacts, type Yaml, isRecord } from '../../admin-add-business-records/scripts/business-facts';
import { readYamlFile } from '../../arch-research-keywords/scripts/keyword-research';
import {
  type Lock,
  type Overrides,
  type RouteFactsPage,
  type SectionEntry,
  type Source,
  type StemBrief,
  readOverrides,
  readRouteFacts,
  readWireframes,
  stemsOf,
  wireframeLayout
} from '../../_shared/libraries/wireframe/wireframe';
import { EVIDENCE_FILES, readCountsFile, readDefaults } from './wireframe-evidence';
import {
  OVERRIDES_REF,
  WireframeScriptError,
  borrowCandidates,
  businessRoute,
  hasBrief,
  lockOffered,
  operatorTopicsOf,
  readCards,
  readOf,
  readSidecars,
  readTrust,
  runWireframeCli,
  sectionPatterns,
  staleOverrides,
  stemOverrides,
  unique,
  unresolvedPicks,
  unresolvedPunishedPicks
} from './wireframe-scripts';

export type GateCode =
  | 'UNADDRESSED_LOCK'
  | 'SOURCE_UNRESOLVED'
  | 'ROUTE_STEM_MISSING'
  | 'ROUTE_STEM_AMBIGUOUS'
  | 'CARD_TOPIC_UNMAPPED'
  | 'AREA_SECTION_MISSING'
  | 'SERVICES_SECTION_MISSING'
  | 'BRIEF_MISSING'
  | 'TRUST_FACT_GAP'
  | 'SOURCE_MAP_MISSING'
  | 'UNBACKED_SECTION'
  | 'INVALID_SOURCE_TIER'
  | 'OVERRIDE_STALE';
export type GateResult = { verdict: 'PASS' | 'FAIL'; codes: GateCode[]; details: string[]; reports: string[] };
type Finding = { code: GateCode; line: string };

const TRUST_KEYS = ['licences', 'insurance', 'guarantees', 'pricing_stance'] as const;
type TrustKey = (typeof TRUST_KEYS)[number];
const isTrustKey = (key: string): key is TrustKey => (TRUST_KEYS as readonly string[]).includes(key);
const trustMissing = (trust: TrustFacts, key: TrustKey): boolean => (key === 'pricing_stance' ? trust.pricing_stance === null : trust[key].length === 0);
const blankValue = (value: Yaml | undefined): boolean => value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

// An operator ref `overrides.yaml#<stem>.<field>[.<section_id>]` names an existing entry.
function operatorEntry(overrides: Overrides, ref: string): boolean {
  if (!ref.startsWith(OVERRIDES_REF)) return false;
  const [stem, field, id] = ref.slice(OVERRIDES_REF.length).split('.');
  const entry = overrides[stem!];
  if (entry === undefined) return false;
  if (field === 'required_sections' || field === 'prohibited_sections') return id === undefined ? entry[field] !== undefined : (entry[field] ?? []).includes(id);
  if (field === 'required_topics') return id !== undefined && entry.required_topics?.[id] !== undefined;
  return field === 'prohibited_topics' && id === undefined && entry.prohibited_topics !== undefined;
}

export function runGate(w: string, evidence: string, business: string, defaultsFile: string | undefined): GateResult {
  readDefaults(defaultsFile);
  const layout = wireframeLayout(w);
  const findings: Finding[] = [];
  const add = (code: GateCode, subject: string, field: string, detail: string): void => {
    findings.push({ code, line: `${code}: ${subject} ${field}: ${detail}` });
  };
  const result = (reports: string[]): GateResult => ({
    verdict: findings.length === 0 ? 'PASS' : 'FAIL',
    codes: unique(findings.map((finding: Finding) => finding.code)),
    details: findings.map((finding: Finding) => finding.line),
    reports
  });

  const listStems = readdirSync(path.join(w, 'wireframes'), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name.slice(0, -'.md'.length));
  for (const stem of listStems) {
    if (!existsSync(layout.sidecar(stem))) add('SOURCE_MAP_MISSING', stem, 'sidecar', `${layout.sidecar(stem)} is missing`);
    if (!existsSync(layout.stemBrief(stem))) add('BRIEF_MISSING', stem, 'stem_brief', `${layout.stemBrief(stem)} is missing`);
  }
  if (findings.length > 0) return result([]);

  const set = readWireframes(w);
  const pages = readRouteFacts(path.join(evidence, 'route-facts.yaml')).pages;
  const factOf = new Map(pages.map((page: RouteFactsPage) => [page.route, page]));
  const cards = readCards(evidence);
  const countsData = readCountsFile(path.join(evidence, EVIDENCE_FILES.counts));
  const counts = new Map(countsData.reads.flatMap((entry) => entry.topics.map((row) => [`${entry.read}#${row.topic}`, row] as const)));
  const overrides = readOverrides(layout.overrides);
  const sidecars = readSidecars(w);
  const operatorTopics = operatorTopicsOf(overrides, sidecars);
  const candidates = borrowCandidates(pages, countsData, operatorTopics);
  const patterns = sectionPatterns();
  const trust = readTrust(business).facts;
  const route = businessRoute(business);
  const lockKeys = new Set(pages.flatMap((page: RouteFactsPage) => page.locks.map((lock) => lock.key)));
  const cited = new Set<TrustKey>();

  const resolve = (
    source: Source,
    stemPages: readonly RouteFactsPage[],
    subject: string,
    field: string,
    where: string,
    brief: 'stem' | 'page',
    sectionId: string | null
  ): void => {
    const unresolved = (detail: string): void => add('SOURCE_UNRESOLVED', subject, field, `${where}: ${source.kind} ${source.ref} ${detail}`);
    const hash = source.ref.indexOf('#');
    const [file, key] = hash === -1 ? [source.ref, undefined] : [source.ref.slice(0, hash), source.ref.slice(hash + 1)];
    if (source.kind === 'consensus' || source.kind === 'rare') {
      if (key === undefined || !(cards.get(file)?.topics.some((topic) => topic.topic === key) ?? false)) unresolved('names no card topic');
    } else if (source.kind === 'lock') {
      if (!stemPages.some((page: RouteFactsPage) => page.locks.some((lock) => lock.key === source.ref))) unresolved('is no lock of a page of the stem');
    } else if (source.kind === 'default') {
      if (!patterns.has(source.ref) && !(brief === 'page' && source.ref === sectionId)) unresolved('is no pattern-library section id');
    } else if (source.kind === 'operator') {
      if (!operatorEntry(overrides, source.ref)) unresolved('names no overrides.yaml entry');
    } else if (file === TRUST_FILE && key !== undefined && isTrustKey(key)) {
      cited.add(key);
      if (trustMissing(trust, key)) add('TRUST_FACT_GAP', subject, field, `${where}: ${source.ref} cites a fact missing from ${TRUST_FILE}`);
    } else {
      const records: (readonly [string, string])[] =
        brief === 'stem' && file.includes('<office>')
          ? unique(stemPages.flatMap((page: RouteFactsPage) => page.office ?? [])).map((office: string) => [file.replaceAll('<office>', office), ` for office ${office}`] as const)
          : [[file, '']];
      if (records.length === 0) unresolved('names <office>, and no page of the stem has an office');
      for (const [record, forOffice] of records) {
        const full = path.join(business, record);
        if (!existsSync(full)) unresolved(`names no business record${forOffice}`);
        else if (key !== undefined) {
          const value = readYamlFile(full);
          if (!isRecord(value) || blankValue(value[key])) unresolved(`key ${key} is missing or empty${forOffice}`);
        }
      }
    }
  };

  const checkSections = (sections: readonly SectionEntry[], stemPages: readonly RouteFactsPage[], subject: string, brief: 'stem' | 'page'): void => {
    for (const section of sections) {
      const where = `section ${section.section_id}`;
      resolve(section.source, stemPages, subject, 'source', where, brief, section.section_id);
      for (const topic of section.required_topics) resolve(topic.source, stemPages, subject, 'required_topics', `${where} topic "${topic.topic}"`, brief, null);
    }
  };
  const checkProhibited = (entries: StemBrief['prohibited_sections'], subject: string): void => {
    for (const entry of entries) if (!operatorEntry(overrides, entry.source)) add('SOURCE_UNRESOLVED', subject, 'prohibited_sections', `section ${entry.section_id}: ${entry.source} names no overrides.yaml entry`);
  };

  for (const page of pages) {
    const stems = stemsOf(set, page.route);
    if (stems.length === 0) add('ROUTE_STEM_MISSING', page.route, 'routes', 'no stem brief lists the route');
    else if (stems.length > 1) add('ROUTE_STEM_AMBIGUOUS', page.route, 'routes', `stems ${stems.join(', ')} all list the route`);
    else if (hasBrief(page) && !set.stems.get(stems[0]!)!.pages.has(page.route)) add('BRIEF_MISSING', page.route, 'page_brief', `${layout.pageBrief(stems[0]!, page.route)} is missing`);
  }

  for (const [stem, entry] of set.stems) {
    const stemPages = pages.filter((page: RouteFactsPage) => entry.brief.routes.includes(page.route));
    const ov = stemOverrides(overrides, stem, entry.sidecar.base_stem ?? stem);
    const sidecarIds = new Set(entry.sidecar.sections.map((section) => section.id));
    for (const id of entry.list)
      if (!sidecarIds.has(id) && !ov.required_sections.some((section) => section.section_id === id))
        add('UNBACKED_SECTION', stem, 'sections', `${id} has no sidecar section and no operator required_sections entry`);
    if (stemPages.some((page: RouteFactsPage) => page.page_role === 'city_service' || page.area !== undefined) && !entry.list.includes('local-area'))
      add('AREA_SECTION_MISSING', stem, 'sections', 'a stem holding a city_service page or a page with an area needs local-area');
    if (route === 'local' && stemPages.some((page: RouteFactsPage) => page.page_role === 'gbp_landing_page' || page.page_role === 'home') && !entry.list.includes('services-grid'))
      add('SERVICES_SECTION_MISSING', stem, 'sections', 'a local stem holding a gbp_landing_page or home page needs services-grid');
    for (const read of unique(stemPages.flatMap((page: RouteFactsPage) => readOf(page) ?? []))) {
      const card = cards.get(read);
      if (card === undefined) throw new WireframeScriptError('CARD_MISSING', `${evidence}: no unit card for read ${read} used by stem ${stem}; rerun wireframing`);
      for (const { topic } of card.topics) {
        if (lockKeys.has(topic)) continue;
        const mapped =
          entry.sidecar.sections.some((section) => section.topics.includes(topic)) ||
          entry.sidecar.omission_waivers.some((waiver) => waiver.source_name === topic && (waiver.source_tier === 'consensus' || waiver.source_tier === 'rare'));
        if (!mapped) add('CARD_TOPIC_UNMAPPED', stem, 'sections', `topic "${topic}" of read ${read} is in no section topics and has no consensus or rare waiver`);
      }
    }
    for (const index of unresolvedPicks(entry.sidecar, candidates)) {
      const pick = entry.sidecar.borrowed_bans[index]!;
      add('SOURCE_UNRESOLVED', pick.route, `borrowed_bans[${index}]`, `${pick.topic} is not a borrow candidate`);
    }
    for (const index of unresolvedPunishedPicks(entry.sidecar, countsData, pages, operatorTopics)) {
      const pick = entry.sidecar.punished_bans![index]!;
      add('SOURCE_UNRESOLVED', pick.route, `punished_bans[${index}]`, `${pick.topic} is no punished counts.yaml topic of the route's read`);
    }
    checkSections(entry.brief.required_sections, stemPages, stem, 'stem');
    checkProhibited(entry.brief.prohibited_sections, stem);

    for (const [pageRoute, brief] of entry.pages) {
      const ids = brief.required_sections.map((section: SectionEntry) => section.section_id);
      if (ids.join('\n') !== entry.list.join('\n')) add('UNBACKED_SECTION', pageRoute, 'required_sections', `${ids.join(', ')} differ from the stem list ${entry.list.join(', ')}`);
      checkSections(brief.required_sections, stemPages, pageRoute, 'page');
      checkProhibited(brief.prohibited_sections, pageRoute);
      for (const topic of brief.prohibited_topics) {
        if (topic.reason !== 'punished' || topic.borrowed === true) continue;
        if (topic.reads?.length !== 1 || !counts.has(`${topic.reads[0]}#${topic.topic}`))
          add('SOURCE_UNRESOLVED', pageRoute, 'prohibited_topics', `${topic.topic} names no counts.yaml row`);
        else if ((topic.rationale ?? '').trim() === '') add('SOURCE_UNRESOLVED', pageRoute, 'prohibited_topics', `${topic.topic} has a blank rationale`);
      }
      const page = factOf.get(pageRoute);
      if (page === undefined) {
        add('ROUTE_STEM_MISSING', pageRoute, 'routes', 'a page brief names a route route-facts.yaml does not hold');
        continue;
      }
      const read = readOf(page);
      for (const { key } of page.locks) {
        const lock = brief.locks.find((candidate: Lock) => candidate.key === key);
        if (lock === undefined) {
          add('UNADDRESSED_LOCK', pageRoute, 'locks', `${key} is not in the page brief locks`);
          continue;
        }
        if ('section_id' in lock) {
          const hosted = ids.includes(lock.section_id) && entry.sidecar.sections.some((section) => section.id === lock.section_id && section.topics.includes(key));
          if (!hosted) add('UNADDRESSED_LOCK', pageRoute, 'locks', `${key} is kept on ${lock.section_id}, which does not host it`);
          continue;
        }
        const backed =
          'section_id' in lock.dropped
            ? ov.prohibited_sections.some((section) => section.section_id === (lock.dropped as { section_id: string }).section_id)
            : lock.dropped.reason === 'punished'
              ? entry.sidecar.omission_waivers.some(
                    (waiver) =>
                      waiver.source_tier === 'lock' &&
                      waiver.source_name === key &&
                      waiver.read === read &&
                      waiver.counts !== undefined &&
                      waiver.reason.trim() !== ''
                )
              : !lockOffered(business, route, key) &&
                entry.sidecar.omission_waivers.some((waiver) => waiver.source_name === key && waiver.source_tier === 'client_fact' && waiver.ref !== undefined);
        if (!backed) add('UNADDRESSED_LOCK', pageRoute, 'locks', `${key} is dropped ${lock.dropped.reason} without backing`);
      }
    }
  }

  for (const key of staleOverrides(overrides, pages, sidecars)) add('OVERRIDE_STALE', key.split('.')[0]!, 'overrides', `${layout.overrides}: ${key} names no stem or section id`);

  return result(TRUST_KEYS.filter((key: TrustKey) => trustMissing(trust, key) && !cited.has(key)).map((key: TrustKey) => `TRUST_FACT_GAP ${key}`));
}

if (import.meta.main) {
  const json = process.argv.includes('--json');
  process.argv = process.argv.filter((arg: string) => arg !== '--json');
  runWireframeCli('verify-section-traceability', ['wireframes', 'evidence', 'business'], ['defaults'], (args) => {
    const gate = runGate(args.wireframes, args.evidence, args.business, args.defaults);
    console.log(json ? JSON.stringify(gate) : gate.verdict === 'PASS' ? ['PASS section traceability', ...gate.reports].join('\n') : gate.details.join('\n'));
    return gate.verdict === 'PASS' ? [] : process.exit(1);
  });
}
