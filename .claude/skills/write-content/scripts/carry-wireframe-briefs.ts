#!/usr/bin/env bun
// Carries each unit spec's wireframe section list, section briefs, page brief and
// parent lock link into the spec. Prep runs it after Step 5b. The route's meta-mapping row must carry
// an H1 (H1_MISSING otherwise); the H1 stays in the SEO plan and is never written into the spec.
// A route whose sections hold child-links gets one inputs.internal_links row per page-plan entry whose tree_parent is the
// route, in plan order: {to_route, href, anchor_text: <name>, keyword, section: child-links}. A route with no children gets
// its tree parent's row instead, also tagged rel: parent, with the lock fragment when the lock parent is that route; a
// root with no children gets none. Rows to those targets or tagged section: child-links are dropped first.
// A local gbp_landing_page or home entry whose sections hold services-grid gets one
// inputs.internal_links row per distinct service route:
// {to_route, href: to_route, anchor_text: <target name>, keyword, section: services-grid, group?, featured?: true}.
// Services are the distinct services named by the wireframe page briefs, ordered by category heading order (the
// `## ` heading above each service bullet in the business services list files, read through the keyword-research
// offering parser) then record order, ungrouped last. The target is the page-plan entry holding
// city/<page city>/<service> for the route's own entry, else the entry holding service/<service>; a service with
// neither stops the carry with SERVICE_ROUTE_MISSING naming it. A route holding several services emits one row, at
// its first service in that order, with that service's group. featured: true holds when any service
// targeting the row is in the current page's landing_services. Earlier rows tagged services-grid and rows
// to a target a new row names are dropped first. The category read needs --business <business_data_path>.
// inputs.office_type is the office_type of the gbp_landing_page offices[] entry naming the page brief's office, absent
// when the page brief holds no office.
// inputs.sibling_place: {parent_route} marks a town page: a geo_area page's parent is its parent.route; a geo_service
// or city_service page's full page is the entry whose pages hold service/<services[0]>, else the one city_service entry
// listing that service when exactly one does. A page that is its own full page gets no mark. Other pages get no mark,
// and a stale mark on the incoming spec is dropped. A marked page without a row to its parent after the
// lock link gets an untagged {to_route: <parent>, anchor_text: <parent name>} row, kept beside any child-links rows.
//
// Usage: bun carry-wireframe-briefs.ts --wireframes <W> --meta-mapping <meta-mapping.md> --page-plan <page-plan.yaml> --specs <dir> [--business <dir>] [unit_id ...]
// With no unit ids it carries every <dir>/*.yaml except `_`-prefixed files and internal-links.yaml.
// Every spec is computed before any is written; one refusal writes nothing.
// Exit 1 printing `carry-wireframe-briefs: <CODE>: <detail>` on stderr. SIBLING_PARENT_MISSING: a town page whose parent
// the page plan does not name.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { BusinessFactsError, type YamlRecord, isRecord, readServicesFacts } from '../../admin-add-business-records/scripts/business-facts';
import { IaPlanError, type StampedEntry, readStampedPlan } from '../../arch-create-ia/scripts/ia-plan';
import { type Bad, type Offering, type Shape, list, offerings, readSettings, readYamlFile, text, toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { businessRoute } from '../../arch-create-wireframe/scripts/wireframe-scripts';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { type RouteView, type Wireframes, WireframeError, joinRoute, readWireframes, sectionBriefs } from '../../_shared/libraries/wireframe/wireframe';
import { routeKey } from '../../_shared/scripts/route-key';
import { type MappedPage, mapEntries } from './map-unit-types';

type CarryCode = 'SPEC_INVALID' | 'H1_MISSING' | 'LOCK_UNKNOWN' | 'TREE_PARENT_UNKNOWN' | 'OFFICE_UNKNOWN' | 'SIBLING_PARENT_MISSING' | 'SERVICE_ROUTE_MISSING' | 'BUSINESS_MISSING';
type ServiceCategory = { category?: string; order: number };
type MetaRecord = { route: string; h1: string };
type OfficeType = 'plb' | 'sab';
type Plan = {
  entries: Map<string, StampedEntry>;
  children: Map<string, StampedEntry[]>;
  officeTypes: Map<string, OfficeType>;
  productIds: Map<string, string>;
  offerings: ReadonlyMap<string, ServiceCategory> | null;
  localPlan: boolean;
};

const CHILD_LINKS = 'child-links';
const SERVICES_GRID = 'services-grid';

class CarryError extends Error {
  constructor(code: CarryCode, detail: string) {
    super(`${code} ${detail}`);
  }
}

const requireJs = createRequire(import.meta.url);
const metaMapping = requireJs('../../_shared/libraries/meta-slice/meta-mapping.js') as {
  parseMetaMapping: (markdown: string) => Map<string, MetaRecord>;
  normalizeRouteKey: (route: string) => string;
  MetaMappingError: abstract new (...args: never[]) => Error;
};

const mapping: Shape<YamlRecord> = (value, where, bad) => (isRecord(value) ? value : bad(where, 'must be a mapping'));

function serviceCategories(business: string): Map<string, ServiceCategory> {
  const chosen = new Map<string, ServiceCategory>();
  offerings(business, businessRoute(business), readSettings(), readServicesFacts(business), []).forEach((offering: Offering, index: number): void => {
    chosen.set(offering.service, { ...(offering.category === undefined ? {} : { category: offering.category }), order: index });
  });
  return chosen;
}

function siblingParent(route: string, entry: StampedEntry | undefined, plan: Plan): string | null {
  const missing = (detail: string): never => {
    throw new CarryError('SIBLING_PARENT_MISSING', `${route}: ${detail}; rerun arch-create-ia so the page plan names the parent`);
  };
  if (entry?.page_role === 'geo_area') return entry.parent?.route ?? missing('geo_area entry has no parent.route');
  if (entry?.page_role !== 'geo_service' && entry?.page_role !== 'city_service') return null;
  const service: string | undefined = entry.services?.[0];
  if (service === undefined) return missing('no page-plan entry holds service/');
  const key = `service/${service}`;
  const byKey: StampedEntry | undefined = [...plan.entries.values()].find((item: StampedEntry) => (item.pages ?? []).includes(key));
  const listing: StampedEntry[] =
    byKey === undefined
      ? [...plan.entries.values()].filter((item: StampedEntry) => item.page_role === 'city_service' && (item.services ?? []).includes(service))
      : [];
  const full: StampedEntry | undefined = byKey ?? (listing.length === 1 ? listing[0] : undefined);
  if (full === undefined) return missing(`no page-plan entry holds ${key}`);
  return full.route === route ? null : full.route;
}

function linkedProductRecordPaths(core: string, links: readonly YamlRecord[], productIds: ReadonlyMap<string, string>, bad: Bad): string[] {
  const productDir: string = join(dirname(dirname(core)), 'products', 'sample-products');
  const linkedPaths: Set<string> = new Set();
  for (const link of links) {
    const target: string = text(link.to_route, 'inputs.internal_links.to_route', bad);
    const id: string | undefined = productIds.get(routeKey(target));
    if (id !== undefined) linkedPaths.add(join(productDir, `${id}.md`));
  }
  return [core, ...[...linkedPaths].filter((file: string): boolean => statSync(resolveRepoPathField(file), { throwIfNoEntry: false })?.isFile() === true)];
}

function carrySpec(file: string, set: Wireframes, rows: Map<string, MetaRecord>, plan: Plan): YamlRecord {
  const bad: Bad = (where, detail) => {
    throw new CarryError('SPEC_INVALID', `${file}: ${where}: ${detail}`);
  };
  const spec = mapping(readYamlFile(file), '', bad);
  const route = text(spec.route, 'route', bad);
  const inputs = mapping(spec.inputs, 'inputs', bad);
  const { sibling_place: _staleSibling, seo: _staleSeo, ...ownInputs }: YamlRecord = inputs;
  const links: YamlRecord[] = list(mapping)(inputs.internal_links, 'inputs.internal_links', bad).filter((link: YamlRecord) => link.section !== CHILD_LINKS && link.section !== SERVICES_GRID);
  const framing: YamlRecord = spec.sections === undefined ? {} : mapping(spec.sections, 'sections', bad);
  const { [CHILD_LINKS]: _childLinksFraming, ...otherFraming }: YamlRecord = framing;

  const view: RouteView = joinRoute(set, route);
  const h1 = rows.get(metaMapping.normalizeRouteKey(route))?.h1 ?? '';
  if (h1.trim() === '') throw new CarryError('H1_MISSING', `${route}: meta-mapping has no H1 for the route`);

  const planEntry = plan.entries.get(route);
  const parent = planEntry?.parent;
  const lockLink = ((): { to_route: string; href: string; anchor_text: string } | null => {
    if (parent?.lock === undefined) return null;
    const lock = joinRoute(set, parent.route).locks.find((entry) => entry.key === parent.lock);
    if (lock === undefined) throw new CarryError('LOCK_UNKNOWN', `${route} ${parent.lock}: not a lock of ${parent.route}`);
    const old = links.find((link: YamlRecord) => link.to_route === parent.route);
    const anchor = old === undefined ? lock.key : text(old.anchor_text, 'inputs.internal_links.anchor_text', bad);
    return { to_route: parent.route, href: parent.route + (lock.fragment ?? ''), anchor_text: anchor };
  })();
  const lockLinks: YamlRecord[] = lockLink === null ? links : [...links.filter((link: YamlRecord) => link.to_route !== lockLink.to_route), lockLink];

  const parentRoute = siblingParent(route, planEntry, plan);
  const siblingLinks = ((): YamlRecord[] => {
    if (parentRoute === null || lockLinks.some((link: YamlRecord) => link.to_route === parentRoute)) return lockLinks;
    const target = plan.entries.get(parentRoute);
    if (target === undefined) throw new CarryError('SIBLING_PARENT_MISSING', `${route}: parent ${parentRoute} is not in the page plan; rerun arch-create-ia so the page plan names the parent`);
    return [...lockLinks, { to_route: parentRoute, anchor_text: target.name }];
  })();

  const childLinks = ((): YamlRecord[] => {
    if (!view.sections.includes(CHILD_LINKS)) return siblingLinks;
    const row = (target: StampedEntry, href: string): YamlRecord => ({ to_route: target.route, href, anchor_text: target.name, keyword: target.keyword, section: CHILD_LINKS });
    const treeParent = planEntry?.tree_parent;
    const parentRow = (parentRoute: string): YamlRecord => {
      const target = plan.entries.get(parentRoute);
      if (target === undefined) throw new CarryError('TREE_PARENT_UNKNOWN', `${route}: tree_parent ${parentRoute} is not in the page plan`);
      return { ...row(target, lockLink?.to_route === parentRoute ? lockLink.href : parentRoute), rel: 'parent' };
    };
    const children = plan.children.get(route) ?? [];
    const added = children.length > 0 ? children.map((child: StampedEntry) => row(child, child.route)) : treeParent === undefined ? [] : [parentRow(treeParent)];
    const targets = new Set(added.map((link: YamlRecord) => link.to_route));
    return [...siblingLinks.filter((link: YamlRecord) => link.to_route === parentRoute || !targets.has(link.to_route)), ...added];
  })();

  const withServices = ((): YamlRecord[] => {
    if (!plan.localPlan || (planEntry?.page_role !== 'gbp_landing_page' && planEntry?.page_role !== 'home') || !view.sections.includes(SERVICES_GRID)) return childLinks;
    if (plan.offerings === null) throw new CarryError('BUSINESS_MISSING', `${route}: services-grid rows need --business <business_data_path>`);
    const offerings = plan.offerings;
    const universe: string[] = [...new Set([...set.stems.values()].flatMap((stem) => [...stem.pages.values()].flatMap((page) => page.services ?? [])))];
    const headingRank = new Map<string, number>();
    for (const info of [...offerings.values()].sort((a: ServiceCategory, b: ServiceCategory) => a.order - b.order))
      if (info.category !== undefined && !headingRank.has(info.category)) headingRank.set(info.category, headingRank.size);
    const services = [...universe].sort((a: string, b: string) => {
      const rankOf = (service: string): number => {
        const category: string | undefined = offerings.get(service)?.category;
        return category === undefined ? headingRank.size + 1 : headingRank.get(category)!;
      };
      const orderOf = (service: string): number => offerings.get(service)?.order ?? offerings.size + 1;
      return rankOf(a) - rankOf(b) || orderOf(a) - orderOf(b) || universe.indexOf(a) - universe.indexOf(b);
    });
    const city: string | undefined = (planEntry.pages ?? []).find((page: string) => /^city\/[^/]+$/.test(page))?.slice('city/'.length);
    const byPage = (key: string): StampedEntry | undefined => [...plan.entries.values()].find((entry: StampedEntry) => (entry.pages ?? []).includes(key));
    const landing = new Set(planEntry.landing_services ?? []);
    const rows = new Map<string, YamlRecord>();
    for (const service of services) {
      const target: StampedEntry | undefined = (city === undefined ? undefined : byPage(`city/${city}/${service}`)) ?? byPage(`service/${service}`);
      if (target === undefined)
        throw new CarryError('SERVICE_ROUTE_MISSING', `${route}: no page-plan entry holds ${city === undefined ? `service/${service}` : `city/${city}/${service} or service/${service}`} for service ${service}`);
      const existing = rows.get(target.route);
      if (existing !== undefined) {
        if (landing.has(service)) rows.set(target.route, { ...existing, featured: true });
        continue;
      }
      const category: string | undefined = offerings.get(service)?.category;
      rows.set(target.route, {
        to_route: target.route,
        href: target.route,
        anchor_text: target.name,
        keyword: target.keyword,
        section: SERVICES_GRID,
        ...(category === undefined ? {} : { group: category }),
        ...(landing.has(service) ? { featured: true } : {})
      });
    }
    return [...childLinks.filter((link: YamlRecord) => String(link.to_route) === parentRoute || !rows.has(String(link.to_route))), ...rows.values()];
  })();

  const shoppingRecords = ((): { record_paths?: string[] } => {
    if (spec.unit_type !== 'buying-guide' && spec.unit_type !== 'comparison-page') return {};
    const paths: string[] = list(text)(inputs.record_paths, 'inputs.record_paths', bad);
    const core: string = text(paths[0], 'inputs.record_paths[0]', bad);
    return { record_paths: linkedProductRecordPaths(core, withServices, plan.productIds, bad) };
  })();

  const office = view.page_brief?.office;
  const officeType = ((): { office_type?: OfficeType } => {
    if (office === undefined) return {};
    const type = plan.officeTypes.get(office);
    if (type === undefined) throw new CarryError('OFFICE_UNKNOWN', `${route}: no gbp_landing_page offices[] entry in the page plan names office ${office}`);
    return { office_type: type };
  })();

  const briefs = sectionBriefs(view);
  return {
    ...spec,
    inputs: {
      ...ownInputs,
      sections: view.sections,
      target_word_count: null,
      page_brief: {
        stem: view.stem,
        blocks: view.stem_brief.blocks,
        prohibited_topics: view.page_brief?.prohibited_topics ?? [],
        prohibited_sections: (view.page_brief ?? view.stem_brief).prohibited_sections
      },
      internal_links: withServices,
      ...shoppingRecords,
      ...officeType,
      ...(parentRoute === null ? {} : { sibling_place: { parent_route: parentRoute } })
    },
    sections: {
      ...otherFraming,
      ...Object.fromEntries(view.sections.map((id: string): [string, YamlRecord] => [id, { ...(isRecord(framing[id]) ? framing[id] : {}), brief: briefs[id] }]))
    }
  };
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    options: { wireframes: { type: 'string' }, 'meta-mapping': { type: 'string' }, 'page-plan': { type: 'string' }, specs: { type: 'string' }, business: { type: 'string' } },
    allowPositionals: true,
    strict: true
  });
  const { wireframes, 'meta-mapping': meta, 'page-plan': plan, specs, business } = values;
  if (wireframes === undefined || meta === undefined || plan === undefined || specs === undefined) {
    console.error('carry-wireframe-briefs: usage: carry-wireframe-briefs.ts --wireframes <W> --meta-mapping <file> --page-plan <file> --specs <dir> [--business <dir>] [unit_id ...]');
    process.exit(2);
  }
  try {
    const set = readWireframes(wireframes);
    const rows = metaMapping.parseMetaMapping(readFileSync(meta, 'utf8'));
    const entries = readStampedPlan(plan);
    const pagePlan: Plan = {
      entries: new Map(entries.map((entry: StampedEntry): [string, StampedEntry] => [entry.route, entry])),
      productIds: new Map(
        mapEntries(entries, 'ECOMMERCE', false)
          .filter((page: MappedPage): boolean => page.unit_type === 'product-page')
          .map((page: MappedPage): [string, string] => [routeKey(page.route), page.unit_id])
      ),
      children: new Map(
        [...new Set(entries.flatMap((entry: StampedEntry) => (entry.tree_parent === undefined ? [] : [entry.tree_parent])))].map((route: string): [string, StampedEntry[]] => [
          route,
          entries.filter((entry: StampedEntry) => entry.tree_parent === route)
        ])
      ),
      officeTypes: new Map(
        entries
          .filter((entry: StampedEntry) => entry.page_role === 'gbp_landing_page')
          .flatMap((entry: StampedEntry) => (entry.offices ?? []).map((item): [string, OfficeType] => [item.office, item.office_type]))
      ),
      offerings:
        business === undefined || !entries.some((entry: StampedEntry) => entry.page_role === 'gbp_landing_page') || ![...set.stems.values()].some((stem) => stem.list.includes(SERVICES_GRID))
          ? null
          : serviceCategories(business),
      localPlan: entries.some((entry: StampedEntry) => entry.page_role === 'gbp_landing_page')
    };
    const files =
      positionals.length > 0
        ? positionals.map((unit: string) => join(specs, `${unit}.yaml`))
        : readdirSync(specs)
            .filter((name: string) => name.endsWith('.yaml') && !name.startsWith('_') && name !== 'internal-links.yaml')
            .map((name: string) => join(specs, name));
    const carried = files.map((file: string): [string, YamlRecord] => [file, carrySpec(file, set, rows, pagePlan)]);
    for (const [file, spec] of carried) writeAtomic(file, toYaml(spec));
    console.log(carried.map(([file]) => `CARRIED ${file}`).join('\n'));
  } catch (error) {
    if (!(error instanceof WireframeError || error instanceof CarryError || error instanceof IaPlanError || error instanceof BusinessFactsError || error instanceof metaMapping.MetaMappingError)) throw error;
    console.error(`carry-wireframe-briefs: ${error.message}`);
    process.exit(1);
  }
}
