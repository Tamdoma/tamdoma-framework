// Prep: writes route-facts.yaml (one entry per scope page), one unit input per saved read a scope page uses under units/,
// and the unit manifest and batch assignments batch-lane.ts create reads. Units are reads, thin or not (AM1); a geo page
// borrows its parent's read (D18). Prints READ_NOTE with the usable page-1 count for every page with its own saved read.
// Usage: bun plan-units.ts --plan <page-plan> --ia <ia.md> --competition <reads run dir> --business <dir> --deliverables <dir> --project <p> --specs <dir> [--defaults <json>]
import { mkdirSync, readFileSync, rmSync } from 'fs';
import * as path from 'path';
import { readPagePlan } from '../../arch-create-ia/scripts/ia-plan';
import { readReport, readSavedRead } from '../../arch-extract-competition-data/scripts/competition-reads';
import { type Route, compareText, toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { parseIaRows } from '../../write-content/scripts/map-unit-types';
import { type RouteEvidence, type RouteFactsPage, resolveStem } from '../../_shared/libraries/wireframe/wireframe';
import { EVIDENCE_FILES, type Digest, type ReadCounts, evidenceDir, readDefaults, readDigests, readParseList, readReadCounts } from './wireframe-evidence';
import { type Unit, WireframeScriptError, businessRoute, hasBrief, lockOffered, readTrust, runWireframeCli, unique } from './wireframe-scripts';

type PlanEntry = ReturnType<typeof readPagePlan>[number];
type ReadRef = { id: string; query: string; place: string };

const BLUEPRINTS: Record<Route, string> = { local: 'local-business-website', national: 'national-brand-website', ecommerce: 'ecommerce-website' };
const UNITS_PER_BATCH = 8;

runWireframeCli('plan-units', ['plan', 'ia', 'competition', 'business', 'deliverables', 'project', 'specs'], ['defaults'], (args) => {
  readDefaults(args.defaults);
  const refuse = (where: string, detail: string): never => {
    throw new WireframeScriptError('PLAN_INVALID', `${args.plan}: ${where}: ${detail}; rerun prep`);
  };
  const entries = readPagePlan(args.plan);
  const byRoute = new Map(entries.map((entry: PlanEntry) => [entry.route, entry]));
  const types = new Map(parseIaRows(readFileSync(args.ia, 'utf8')).map((row) => [row.route, row.type]));
  const report = readReport(args.competition);
  const evidence = evidenceDir(args.deliverables, args.project);
  const readCounts = new Map(readReadCounts(path.join(evidence, EVIDENCE_FILES.reads)).map((entry) => [entry.read, entry]));
  const parseList = readParseList(path.join(evidence, EVIDENCE_FILES.parseList));
  const digests = readDigests(path.join(evidence, EVIDENCE_FILES.digests));
  const route = businessRoute(args.business);
  const disclosures = readTrust(args.business).facts.disclosures;

  const entryOf = (pageRoute: string): PlanEntry => byRoute.get(pageRoute) ?? refuse(pageRoute, 'route is not in the page plan');
  const typeOf = (pageRoute: string): string => types.get(pageRoute) ?? refuse(pageRoute, `route is not in ${args.ia}`);
  const stemOf = (pageRoute: string): string => {
    const entry = entryOf(pageRoute);
    return resolveStem({ route: entry.route, page_role: entry.page_role, template_type: typeOf(entry.route), parent: entry.parent }, stemOf);
  };
  const reportRow = (id: string) => report.reads.find((entry) => entry.id === id) ?? refuse(id, `read is not in ${args.competition}/report.yaml`);
  const readRef = (id: string): ReadRef => {
    const saved = readSavedRead(path.join(args.competition, reportRow(id).file));
    return { id, query: saved.query, place: saved.place };
  };
  const countsOf = (id: string): ReadCounts => readCounts.get(id) ?? refuse(id, `read is not in ${EVIDENCE_FILES.reads}; rerun the evidence scripts`);
  const evidenceOf = (entry: PlanEntry): RouteEvidence => {
    if (entry.page_role === 'geo_area') {
      const parent = entry.parent ?? refuse(`${entry.route}.parent`, 'a geo_area page needs a parent route');
      const borrowed = evidenceOf(entryOf(parent.route));
      return borrowed.kind === 'read' ? { kind: 'read', read: borrowed.read, borrowed_from: parent.route } : borrowed;
    }
    const reads = entry.reads ?? [];
    if (reads.length > 1) refuse(`${entry.route}.reads`, 'holds more than one read');
    const id = reads[0];
    if (id !== undefined && reportRow(id).status === 'ok') return { kind: 'read', read: readRef(id) };
    const keys = entry.pages ?? [];
    if (keys.some((key: string) => key in report.skipped_pages)) return { kind: 'facts_only', reason: 'captcha_skipped' };
    if (keys.some((key: string) => key in report.unread_pages)) return { kind: 'facts_only', reason: 'unread' };
    return { kind: 'facts_only', reason: 'no_read' };
  };

  const pages: RouteFactsPage[] = entries
    .map((entry: PlanEntry): RouteFactsPage => {
      const templateType = typeOf(entry.route);
      return {
        route: entry.route,
        page_role: entry.page_role ?? refuse(`${entry.route}.page_role`, 'is missing'),
        template_type: templateType,
        stem: stemOf(entry.route),
        services: entry.services ?? [],
        locks: (entry.locks ?? []).map((key: string) => ({ key, offered: lockOffered(args.business, route, key) })),
        disclosures: disclosures.filter((disclosure) => disclosure.page_types.includes(templateType)).map((disclosure) => disclosure.text),
        ...(entry.office === undefined ? {} : { office: entry.office }),
        ...(entry.area === undefined ? {} : { area: entry.area }),
        evidence: evidenceOf(entry)
      };
    })
    .sort((a: RouteFactsPage, b: RouteFactsPage) => compareText(a.route, b.route));

  // A page's own saved read; a geo page's borrowed read is never a unit.
  const ownRead = (page: RouteFactsPage): ReadRef | null => (page.evidence.kind === 'read' && page.evidence.borrowed_from === undefined ? page.evidence.read : null);
  const units: Unit[] = unique(pages.flatMap((page: RouteFactsPage) => ownRead(page)?.id ?? []))
    .sort(compareText)
    .map((id: string): Unit => {
      const members = pages.filter((page: RouteFactsPage) => ownRead(page)?.id === id);
      const indexed = new Set(parseList.index.filter((entry) => entry.read === id).map((entry) => entry.id));
      const locks = members.flatMap((page: RouteFactsPage) => page.locks);
      return {
        read: ownRead(members[0]!)!,
        usable_page1: countsOf(id).usable_page1,
        routes: members.map((page: RouteFactsPage) => page.route),
        services: unique(members.flatMap((page: RouteFactsPage) => page.services)).sort(compareText),
        locks: unique(locks.map((lock) => lock.key))
          .sort(compareText)
          .map((key: string) => locks.find((lock) => lock.key === key)!),
        card: `cards/${id}.yaml`,
        digests: digests.filter((digest: Digest) => digest.usable && indexed.has(digest.id)).sort((a: Digest, b: Digest) => compareText(a.id, b.id))
      };
    });

  const unitsDir = path.join(evidence, 'units');
  rmSync(unitsDir, { recursive: true, force: true });
  mkdirSync(unitsDir, { recursive: true });
  writeAtomic(path.join(evidence, 'route-facts.yaml'), toYaml({ pages }));
  for (const unit of units) writeAtomic(path.join(unitsDir, `${unit.read.id}.yaml`), toYaml(unit));
  mkdirSync(args.specs, { recursive: true });
  const rows = units.map((unit: Unit) => {
    const card = `cards/${unit.read.id}.yaml`;
    return { unit_id: unit.read.id, unit_type: 'read-card', spec_path: path.join(unitsDir, `${unit.read.id}.yaml`), path: card, output_path: card, status: 'pending' };
  });
  writeAtomic(path.join(args.specs, 'manifest.yaml'), toYaml({ blueprint: BLUEPRINTS[route], output_dir: path.relative(args.specs, evidence), units: rows }));
  const batches = Array.from({ length: Math.ceil(units.length / UNITS_PER_BATCH) }, (_none, index: number) => ({
    batch_id: index + 1,
    unit_ids: units.slice(index * UNITS_PER_BATCH, (index + 1) * UNITS_PER_BATCH).map((unit: Unit) => unit.read.id)
  }));
  writeAtomic(path.join(args.specs, '_batch-assignments.yaml'), toYaml({ batches }));

  return [
    ...units.map((unit: Unit) => `UNIT ${unit.read.id} ${unit.routes.join(' ')}`),
    ...pages.flatMap((page: RouteFactsPage) => {
      const read = ownRead(page);
      return read === null ? [] : [`READ_NOTE ${page.route} ${read.id} usable_page1 ${countsOf(read.id).usable_page1}`];
    }),
    ...pages.flatMap((page: RouteFactsPage) => (page.evidence.kind === 'facts_only' && hasBrief(page) ? [`FACTS_ONLY ${page.route} ${page.evidence.reason}`] : [])),
    ...pages.flatMap((page: RouteFactsPage) => page.locks.filter((lock) => !lock.offered).map((lock) => `LOCK_NOT_OFFERED ${page.route} ${lock.key}`)),
    `ROUTE_FACTS ${pages.length} pages, ${units.length} units: ${evidence}`
  ];
});
