// Finalize: writes every stem list, stem brief and page brief from the sidecars, cards, counts and route facts, applying
// overrides (D20), lock outcomes (D7), word ceilings (D14), each card's evidence call (AM2) and the sidecar borrowed-ban
// and punished-ban picks (AM3). Every input is read, every override key and every pick checked before the first write.
// Prints CHANGED/NEW <route> per page brief, LOCK_NOT_OFFERED, FACTS_ONLY, BORROWED_BAN and PUNISHED_BAN.
// Usage: bun assemble-wireframes.ts --evidence <E> --wireframes <W> --business <dir> [--defaults <json>]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'fs';
import * as path from 'path';
import { toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import {
  type Card,
  type Evidence,
  type Lock,
  type PageBrief,
  type ProhibitedTopic,
  type RouteFactsPage,
  type SectionEntry,
  type Sidecar,
  type Source,
  type StemBrief,
  readOverrides,
  readRouteFacts,
  wireframeLayout
} from '../../_shared/libraries/wireframe/wireframe';
import { EVIDENCE_FILES, type TopicCounts, readCountsFile, readDefaults, readDigests } from './wireframe-evidence';
import {
  type BorrowCandidate,
  type StemOverrides,
  WireframeScriptError,
  borrowCandidates,
  businessRoute,
  hasBrief,
  offeringsFolder,
  operatorTopicsOf,
  readCards,
  readOf,
  readSidecars,
  runWireframeCli,
  sectionPatterns,
  staleOverrides,
  stemOverrides,
  unique,
  unresolvedPicks,
  unresolvedPunishedPicks
} from './wireframe-scripts';

type CardTopic = Card['topics'][number];
type SidecarSection = Sidecar['sections'][number];
type Required = SectionEntry['required_topics'][number];
// What one page brief may hold: its card topics, its kept locks and disclosures, and the topics it must not cover.
type PageView = { route: string; office?: string; read: string | null; card: Map<string, CardTopic>; hosts: (topic: string) => boolean; locks: Set<string>; disclosures: Set<string>; banned: Set<string> };

const SECTIONS_HEADING = ['##', 'Sections'].join(' ');
const DISCLOSURE_REF = 'facts/trust.yaml#disclosures';
const OFFICE_SEGMENT = /^locations\/[^/]+\//;
const LOCAL_AREA = 'local-area';

const stemList = (templateType: string, ids: readonly string[]): string =>
  ['---', `template-type: ${templateType}`, 'status: final', '---', '', `# ${templateType} Wireframe`, '', SECTIONS_HEADING, '', ...ids.map((id: string, index: number) => `${index + 1}. ${id}`), ''].join(
    '\n'
  );

const filesUnder = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .map((name: string) => path.join(dir, name))
        .filter((file: string) => file.endsWith('.md') || file.endsWith('.yaml'))
    : [];

runWireframeCli('assemble-wireframes', ['evidence', 'wireframes', 'business'], ['defaults'], (args) => {
  readDefaults(args.defaults);
  const layout = wireframeLayout(args.wireframes);
  const countsFile = path.join(args.evidence, EVIDENCE_FILES.counts);
  const pages = readRouteFacts(path.join(args.evidence, 'route-facts.yaml')).pages;
  const cards = readCards(args.evidence);
  const countsData = readCountsFile(countsFile);
  const counts = new Map(countsData.reads.flatMap((entry) => entry.topics.map((row: TopicCounts) => [`${entry.read}#${row.topic}`, row] as const)));
  const words = new Map(readDigests(path.join(args.evidence, EVIDENCE_FILES.digests)).flatMap((digest) => digest.headings.map((heading) => [heading.id, heading.words] as const)));
  const sidecars = readSidecars(args.wireframes);
  const overrides = readOverrides(layout.overrides);
  const patterns = sectionPatterns();
  const stale = staleOverrides(overrides, pages, sidecars);
  if (stale.length > 0) throw new WireframeScriptError('OVERRIDE_STALE', `${layout.overrides}: ${stale.join(', ')}`);
  const operatorTopicsByRoute = operatorTopicsOf(overrides, sidecars);
  const candidates = borrowCandidates(pages, countsData, operatorTopicsByRoute);
  for (const [stem, sidecar] of sidecars) {
    const bad = unresolvedPicks(sidecar, candidates).map((index: number) => `borrowed_bans[${index}]: ${sidecar.borrowed_bans[index]!.route} ${sidecar.borrowed_bans[index]!.topic}`);
    if (bad.length > 0) throw new WireframeScriptError('SOURCE_UNRESOLVED', `${layout.sidecar(stem)}: ${bad.join(', ')} is not a borrow candidate; run borrow-candidates.ts and pick from its lines`);
    const badPunished = unresolvedPunishedPicks(sidecar, countsData, pages, operatorTopicsByRoute).map(
      (index: number) => `punished_bans[${index}]: ${sidecar.punished_bans![index]!.route} ${sidecar.punished_bans![index]!.topic}`
    );
    if (badPunished.length > 0)
      throw new WireframeScriptError(
        'SOURCE_UNRESOLVED',
        `${layout.sidecar(stem)}: ${badPunished.join(', ')} is not a resolvable punished pick; the pick needs a route this sidecar holds, a page read, a counts.yaml row for that read, a non-lock non-operator topic and a non-blank rationale`
      );
  }
  const route = businessRoute(args.business);
  const folder = offeringsFolder(route);
  const factOf = new Map(pages.map((page: RouteFactsPage) => [page.route, page]));
  const lockKeys = new Set(pages.flatMap((page: RouteFactsPage) => page.locks.map((lock) => lock.key)));

  const row = (read: string, topic: string): TopicCounts | undefined => counts.get(`${read}#${topic}`);
  const staleEvidence = (detail: string): never => {
    throw new WireframeScriptError('EVIDENCE_STALE', `${detail}; rerun pool-cards.ts and count-topics.ts`);
  };
  const cardOf = (read: string): Card => cards.get(read) ?? staleEvidence(`no card for read ${read}`);
  const wordCeiling = (headingIds: readonly string[]): number | null => {
    const sorted = headingIds.map((id: string) => words.get(id) ?? staleEvidence(`heading ${id} is not in ${EVIDENCE_FILES.digests}`)).sort((a: number, b: number) => a - b);
    if (sorted.length === 0) return null;
    const middle = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
    return Math.ceil(median / 10) * 10;
  };

  const outputs = new Map<string, string>();
  const lines: string[] = pages.flatMap((page: RouteFactsPage) => page.locks.filter((lock) => !lock.offered).map((lock) => `LOCK_NOT_OFFERED ${page.route} ${lock.key}`));

  for (const [stem, sidecar] of sidecars) {
    const ov: StemOverrides = stemOverrides(overrides, stem, sidecar.base_stem ?? stem);
    const prohibited = new Set(ov.prohibited_sections.map((section) => section.section_id));
    const kept = sidecar.sections.filter((section: SidecarSection) => !prohibited.has(section.id));
    const added = ov.required_sections.filter((entry) => !prohibited.has(entry.section_id) && !sidecar.sections.some((section: SidecarSection) => section.id === entry.section_id));
    const operatorBanned = new Set(ov.prohibited_topics.map((entry) => entry.topic));
    const operatorRequired = new Set(ov.required_topics.map((entry) => entry.topic));
    const members = sidecar.routes.map((member: string) => factOf.get(member) ?? staleEvidence(`${layout.sidecar(stem)}: route ${member} is not in route-facts.yaml`));

    const operatorTopics = (sectionId: string): Required[] =>
      ov.required_topics.filter((entry) => entry.section_id === sectionId).map((entry) => ({ topic: entry.topic, source: { kind: 'operator', ref: entry.ref } }));
    const operatorSection = (entry: { section_id: string; ref: string }): SectionEntry => ({
      section_id: entry.section_id,
      source: { kind: 'operator', ref: entry.ref },
      required_topics: operatorTopics(entry.section_id),
      resolution_brief: patterns.get(entry.section_id)!,
      word_ceiling: null
    });
    const officeRef = (section: SidecarSection, view: PageView): string => {
      if (!section.source_name.startsWith('locations/')) return section.source_name;
      if (view.office === undefined)
        throw new WireframeScriptError(
          'EVIDENCE_STALE',
          `${layout.sidecar(stem)}: section ${section.id} client_fact ${section.source_name} on ${view.route} has no page office; rerun plan-units.ts`
        );
      return section.source_name.replace(OFFICE_SEGMENT, `locations/${view.office}/`);
    };
    // One page's entry for a sidecar section: hosted topics in sidecar order, each followed by its card required topics.
    const pageSection = (section: SidecarSection, view: PageView): SectionEntry => {
      const live = section.topics.filter((topic: string) => view.hosts(topic) && !view.banned.has(topic));
      const liveCards = live.flatMap((topic: string) => view.card.get(topic) ?? []);
      const tier: Source['kind'] = section.source_tier === 'consensus' || section.source_tier === 'rare' ? section.source_tier : 'consensus';
      const required = live
        .filter((topic: string) => !operatorRequired.has(topic))
        .flatMap((topic: string): Required[] => {
          if (view.disclosures.has(topic)) return [{ topic, source: { kind: 'client_fact', ref: DISCLOSURE_REF } }];
          const source: Source = view.locks.has(topic) ? { kind: 'lock', ref: topic } : { kind: tier, ref: `${view.read}#${topic}` };
          return [topic, ...(view.card.get(topic)?.required_topics ?? []).filter((text: string) => !view.banned.has(text) && !operatorRequired.has(text))].map((text: string) => ({ topic: text, source }));
        });
      const directive = liveCards.find((topic: CardTopic) => topic.heading_directive !== undefined)?.heading_directive;
      return {
        section_id: section.id,
        source:
          section.source_tier === 'client_fact'
            ? { kind: 'client_fact', ref: officeRef(section, view) }
            : section.source_tier === 'default'
              ? { kind: 'default', ref: section.source_name }
              : (required[0]?.source ?? { kind: 'default', ref: section.id }),
        required_topics: [...required, ...operatorTopics(section.id)],
        ...(directive === undefined ? {} : { heading_directive: directive }),
        resolution_brief: section.resolution_brief,
        word_ceiling: wordCeiling(liveCards.flatMap((topic: CardTopic) => topic.heading_ids))
      };
    };

    const stemBrief: StemBrief = {
      stem,
      template_type: sidecar.template_type,
      routes: sidecar.routes,
      blocks: sidecar.blocks,
      required_sections: [
        ...kept.map(
          (section: SidecarSection): SectionEntry => ({
            section_id: section.id,
            source: { kind: section.source_tier, ref: section.source_name },
            required_topics: operatorTopics(section.id),
            resolution_brief: section.resolution_brief,
            word_ceiling: null
          })
        ),
        ...added.map(operatorSection)
      ],
      prohibited_sections: ov.prohibited_sections
    };
    outputs.set(layout.stemBrief(stem), toYaml(stemBrief));
    outputs.set(layout.stemList(stem), stemList(sidecar.template_type, stemBrief.required_sections.map((section: SectionEntry) => section.section_id)));

    for (const page of members.filter(hasBrief)) {
      const read = readOf(page);
      const evidence: Evidence =
        page.evidence.kind === 'facts_only'
          ? page.evidence
          : { kind: 'read', read: page.evidence.read, call: cardOf(page.evidence.read.id).call, ...(page.evidence.borrowed_from === undefined ? {} : { borrowed_from: page.evidence.borrowed_from }) };
      // A facts_only call leaves the page locks and client facts only: no card topic reaches its sections (AM2).
      const card = new Map(evidence.kind === 'read' && evidence.call.use === 'sections' ? cardOf(evidence.read.id).topics.map((topic: CardTopic) => [topic.topic, topic]) : []);
      const hostOf = (key: string): SidecarSection | undefined => sidecar.sections.find((section: SidecarSection) => section.topics.includes(key));
      const locks = page.locks.map(({ key, offered }): Lock => {
        if (!offered) return { key, dropped: { reason: 'not_offered' } };
        const host = hostOf(key);
        if (host !== undefined && prohibited.has(host.id)) return { key, dropped: { reason: 'operator', section_id: host.id } };
        if (sidecar.omission_waivers.some((waiver) => waiver.source_tier === 'lock' && waiver.source_name === key && waiver.read === read)) return { key, dropped: { reason: 'punished' } };
        if (host === undefined) throw new WireframeScriptError('LOCK_UNHOSTED', `${layout.sidecar(stem)}: lock ${key} of ${page.route} is offered, unhosted and unwaivered; host or waive it`);
        return { key, section_id: host.id };
      });
      const keptLocks = new Set(locks.flatMap((lock: Lock) => ('section_id' in lock ? [lock.key] : [])));
      const disclosures = new Set(page.disclosures);
      const hosted = unique(kept.flatMap((section: SidecarSection) => section.topics)).filter((topic: string) => card.has(topic) && !lockKeys.has(topic));

      const evidenceBans: ProhibitedTopic[] =
        read === null
          ? []
          : hosted
              .filter((topic: string) => !operatorBanned.has(topic) && !operatorRequired.has(topic))
              .flatMap((topic: string): ProhibitedTopic[] => {
                const counted = row(read, topic) ?? staleEvidence(`${countsFile}: read ${read} has no row for topic ${topic}`);
                return counted.not_offered ? [{ topic, reason: 'not_offered', source: folder, reads: [read] }] : [];
              });
      const punishedBans: ProhibitedTopic[] =
        read === null
          ? []
          : (sidecar.punished_bans ?? [])
              .filter((pick) => pick.route === page.route)
              .map((pick): ProhibitedTopic => {
                const counted = row(read, pick.topic) ?? staleEvidence(`${countsFile}: read ${read} has no row for topic ${pick.topic}`);
                const { usable_page1, usable_page2, winners_with, page2_with } = counted;
                lines.push(`PUNISHED_BAN ${page.route} ${pick.topic}`);
                return {
                  topic: pick.topic,
                  reason: 'punished',
                  source: `counts.yaml#${read}`,
                  counts: { usable_page1, usable_page2, winners_with, page2_with },
                  reads: [read],
                  rationale: pick.rationale
                };
              });
      const borrowedBans: ProhibitedTopic[] = sidecar.borrowed_bans
        .filter((pick) => pick.route === page.route)
        .map((pick): ProhibitedTopic => {
          const found = candidates.find((entry: BorrowCandidate) => entry.route === pick.route && entry.topic === pick.topic)!;
          lines.push(`BORROWED_BAN ${page.route} ${pick.topic} ${found.banning_pages}/${found.read_pages}`);
          return {
            topic: pick.topic,
            reason: 'punished',
            source: `counts.yaml#${found.reads.join(',')}`,
            counts: { banning_pages: found.banning_pages, read_pages: found.read_pages },
            reads: found.reads,
            borrowed: true,
            rationale: pick.rationale
          };
        });
      const prohibitedTopics: ProhibitedTopic[] = [...ov.prohibited_topics, ...evidenceBans, ...punishedBans, ...borrowedBans];
      const view: PageView = {
        route: page.route,
        ...(page.office === undefined ? {} : { office: page.office }),
        read,
        card,
        hosts: (topic: string) => (card.has(topic) && !lockKeys.has(topic)) || keptLocks.has(topic) || disclosures.has(topic),
        locks: keptLocks,
        disclosures,
        banned: new Set(prohibitedTopics.map((entry: ProhibitedTopic) => entry.topic))
      };
      const brief: PageBrief = {
        route: page.route,
        stem,
        ...(page.office === undefined ? {} : { office: page.office }),
        page_role: page.page_role,
        services: page.services,
        ...(page.area === undefined ? {} : { area: page.area }),
        evidence,
        required_sections: [...kept.map((section: SidecarSection) => pageSection(section, view)), ...added.map(operatorSection)].map(
          (entry: SectionEntry): SectionEntry =>
            page.area === undefined || entry.section_id !== LOCAL_AREA
              ? entry
              : { ...entry, required_topics: [...entry.required_topics, { topic: `Local facts about ${page.area}, this page's own area`, source: entry.source }] }
        ),
        prohibited_topics: prohibitedTopics,
        prohibited_sections: ov.prohibited_sections,
        locks
      };
      const file = layout.pageBrief(stem, page.route);
      const content = toYaml(brief);
      if (!existsSync(file)) lines.push(`NEW ${page.route}`);
      else if (readFileSync(file, 'utf8') !== content) lines.push(`CHANGED ${page.route}`);
      if (page.evidence.kind === 'facts_only') lines.push(`FACTS_ONLY ${page.route} ${page.evidence.reason}`);
      outputs.set(file, content);
    }
  }

  const root = path.join(args.wireframes, 'wireframes');
  for (const file of filesUnder(root).filter((file: string) => !outputs.has(file))) rmSync(file);
  for (const [file, content] of outputs) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeAtomic(file, content);
  }
  return [...lines, `ASSEMBLED ${sidecars.size} stems: ${root}`];
});
