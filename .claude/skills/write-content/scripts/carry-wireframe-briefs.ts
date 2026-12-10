#!/usr/bin/env bun
// Carries each unit spec's wireframe section list, section briefs, page brief and
// parent lock link into the spec. Prep runs it after Step 5b. The route's meta-mapping row must carry
// an H1 (H1_MISSING otherwise); the H1 stays in the SEO plan and is never written into the spec.
// A route whose sections hold child-links gets one inputs.internal_links row per page-plan entry whose tree_parent is the
// route, in plan order: {to_route, href, anchor_text: <name>, keyword, section: child-links}. A route with no children gets
// its tree parent's row instead, also tagged rel: parent, with the lock fragment when the lock parent is that route; a
// root with no children gets none. Rows to those targets or tagged section: child-links are dropped first.
// inputs.office_type is the office_type of the gbp_landing_page offices[] entry naming the page brief's office, absent
// when the page brief holds no office.
// inputs.sibling_place: {parent_route} marks a town page: a geo_area page's parent is its parent.route; a geo_service
// or city_service page's full page is the entry whose pages hold service/<services[0]>, else the one city_service entry
// listing that service when exactly one does. A page that is its own full page gets no mark. Other pages get no mark,
// and a stale mark on the incoming spec is dropped. A marked page without a row to its parent after the
// lock link gets an untagged {to_route: <parent>, anchor_text: <parent name>} row, kept beside any child-links rows.
//
// Usage: bun carry-wireframe-briefs.ts --wireframes <W> --meta-mapping <meta-mapping.md> --page-plan <page-plan.yaml> --specs <dir> [unit_id ...]
// With no unit ids it carries every <dir>/*.yaml except `_`-prefixed files and internal-links.yaml.
// Every spec is computed before any is written; one refusal writes nothing.
// Exit 1 printing `carry-wireframe-briefs: <CODE>: <detail>` on stderr. SIBLING_PARENT_MISSING: a town page whose parent
// the page plan does not name.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { type YamlRecord, isRecord } from '../../admin-add-business-records/scripts/business-facts';
import { IaPlanError, type StampedEntry, readStampedPlan } from '../../arch-create-ia/scripts/ia-plan';
import { type Bad, type Shape, list, readYamlFile, text, toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { type RouteView, type Wireframes, WireframeError, joinRoute, readWireframes, sectionBriefs } from '../../_shared/libraries/wireframe/wireframe';
import { routeKey } from '../../_shared/scripts/route-key';
import { type MappedPage, mapEntries } from './map-unit-types';

type CarryCode = 'SPEC_INVALID' | 'H1_MISSING' | 'LOCK_UNKNOWN' | 'TREE_PARENT_UNKNOWN' | 'OFFICE_UNKNOWN' | 'SIBLING_PARENT_MISSING';
type MetaRecord = { route: string; h1: string };
type OfficeType = 'plb' | 'sab';
type Plan = {
  entries: Map<string, StampedEntry>;
  children: Map<string, StampedEntry[]>;
  officeTypes: Map<string, OfficeType>;
  productIds: Map<string, string>;
};

const CHILD_LINKS = 'child-links';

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
  const links: YamlRecord[] = list(mapping)(inputs.internal_links, 'inputs.internal_links', bad).filter((link: YamlRecord) => link.section !== CHILD_LINKS);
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

  const shoppingRecords = ((): { record_paths?: string[] } => {
    if (spec.unit_type !== 'buying-guide' && spec.unit_type !== 'comparison-page') return {};
    const paths: string[] = list(text)(inputs.record_paths, 'inputs.record_paths', bad);
    const core: string = text(paths[0], 'inputs.record_paths[0]', bad);
    return { record_paths: linkedProductRecordPaths(core, childLinks, plan.productIds, bad) };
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
      internal_links: childLinks,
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
    options: { wireframes: { type: 'string' }, 'meta-mapping': { type: 'string' }, 'page-plan': { type: 'string' }, specs: { type: 'string' } },
    allowPositionals: true,
    strict: true
  });
  const { wireframes, 'meta-mapping': meta, 'page-plan': plan, specs } = values;
  if (wireframes === undefined || meta === undefined || plan === undefined || specs === undefined) {
    console.error('carry-wireframe-briefs: usage: carry-wireframe-briefs.ts --wireframes <W> --meta-mapping <file> --page-plan <file> --specs <dir> [unit_id ...]');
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
      )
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
    if (!(error instanceof WireframeError || error instanceof CarryError || error instanceof IaPlanError || error instanceof metaMapping.MetaMappingError)) throw error;
    console.error(`carry-wireframe-briefs: ${error.message}`);
    process.exit(1);
  }
}
