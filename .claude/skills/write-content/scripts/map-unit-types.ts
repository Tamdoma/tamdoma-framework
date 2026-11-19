// Maps every stamped page-plan entry to its unit_type for the write-content prep Step 4.
// The mapping tables live in unit-type-rules.ts; extract-unit-specs.md Step 4 runs this script.
// Page identity (name, type, tree_parent) comes from the plan as arch-create-ia/scripts/stamp-page-plan.ts wrote it.
//
// Usage: bun map-unit-types.ts <page_plan_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]
// stdout: YAML `pages:` list, one entry per page-plan entry: unit_id, route, type,
// unit_type, output_relpath, page_title, has_child_pages. Unmatched entries keep the
// last four keys null; every entry prints on stdout either way.
// Exit 0 when every entry maps. Exit 1 with one stderr line per unmatched entry:
// `UNMAPPED_IA_PAGE <name> | <type> | <route> | <scope>`, or with `map-unit-types: <message>`
// when the plan is missing (PLAN_MISSING), invalid or unstamped. Exit 2 with usage.
import { existsSync } from 'fs';
import { CORE_SCHEMA, dump } from 'js-yaml';
import { IaPlanError, type StampedEntry, readStampedPlan } from '../../arch-create-ia/scripts/ia-plan';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { routeKey } from '../../_shared/scripts/route-key';
import { type ScopeLabel, type UnitType, TYPE_RULES, URL_RULES } from './unit-type-rules';

export { PAGE_TYPES } from './unit-type-rules';

type Scope = 'LOCAL' | 'NATIONAL' | 'ECOMMERCE';

export type MappedPage = {
  unit_id: string;
  route: string;
  type: string;
  unit_type: UnitType | null;
  output_relpath: string | null;
  page_title: string | null;
  has_child_pages: boolean | null;
};

type MapCode = 'PLAN_MISSING';
class MapError extends Error {
  constructor(code: MapCode, detail: string) {
    super(`${code}: ${detail}`);
  }
}

const OUTPUT_DIRS: Readonly<Record<UnitType, string>> = {
  'core-homepage': 'core-pages',
  'core-about': 'core-pages',
  'core-contact': 'core-pages',
  'legal-page': 'legal-pages',
  'service-page': 'service-pages',
  'location-page': 'location-pages',
  'solution-page': 'solution-pages',
  'industry-page': 'industry-pages',
  'resource-page': 'resource-pages',
  'case-study-page': 'case-study-pages',
  'core-pricing': 'pricing-pages',
  'product-page': 'product-pages',
  'category-page': 'category-pages',
  'buying-guide': 'buying-guides',
  'comparison-page': 'comparison-pages',
  'commerce-functional': 'commerce-functional',
  'custom-page': 'custom-pages',
};

const scopeApplies = (label: ScopeLabel, scope: Scope, hasEcommerce: boolean): boolean =>
  label === 'All'
  || (label === 'Local' && scope === 'LOCAL')
  || (label === 'National' && scope === 'NATIONAL')
  || (label === 'Ecommerce' && (scope === 'ECOMMERCE' || hasEcommerce));

const routeSegments = (route: string): string[] => route.split('/').filter((segment) => segment !== '');

const strictDescendant = (parent: string, child: string): boolean => {
  const parentSegments = routeSegments(parent);
  const childSegments = routeSegments(child);
  return childSegments.length > parentSegments.length
    && parentSegments.every((segment, index) => childSegments[index] === segment);
};

const unitId = (route: string): string => routeSegments(route).at(-1) ?? 'homepage';

export function classify(entry: { route: string; type: string }, scope: Scope, hasEcommerce: boolean): UnitType | null {
  const key: string = routeKey(entry.route);
  const url = URL_RULES.find((rule) => rule.routes.includes(key) && scopeApplies(rule.scope, scope, hasEcommerce));
  if (url !== undefined) return url.unitType;
  const typed = TYPE_RULES.find((rule) => rule.types.includes(entry.type)
    && (rule.routePrefix === undefined || strictDescendant(rule.routePrefix, entry.route))
    && scopeApplies(rule.scope, scope, hasEcommerce));
  return typed?.unitType ?? null;
}

export function mapEntries(entries: readonly StampedEntry[], scope: Scope, hasEcommerce: boolean): MappedPage[] {
  const ids: Map<string, string> = new Map();
  const used: Set<string> = new Set();
  const reserved: Set<string> = new Set(entries.map((entry) => unitId(entry.route)));
  const ordered: StampedEntry[] = [...entries].sort((left, right) => left.route.length - right.route.length || left.route.localeCompare(right.route));
  for (const entry of ordered) {
    const slug: string = unitId(entry.route);
    const stem: string = used.has(slug) ? routeSegments(entry.route).join('-') : slug;
    let id: string = stem;
    for (let suffix: number = 2; used.has(id) || (id !== slug && reserved.has(id)); suffix++) {
      id = `${stem}-${suffix}`;
    }
    ids.set(entry.route, id);
    used.add(id);
  }
  const parents: Set<string> = new Set(entries.flatMap((entry) => (entry.tree_parent === undefined ? [] : [routeKey(entry.tree_parent)])));
  return entries.map((entry): MappedPage => {
    const unitType = classify(entry, scope, hasEcommerce);
    const id: string = ids.get(entry.route)!;
    return {
      unit_id: id,
      route: entry.route,
      type: entry.type,
      unit_type: unitType,
      output_relpath: unitType === null ? null : `${OUTPUT_DIRS[unitType]}/${id}.md`,
      page_title: unitType === null ? null : entry.name,
      has_child_pages: unitType === null ? null : parents.has(routeKey(entry.route)),
    };
  });
}

const USAGE = 'usage: map-unit-types.ts <page_plan_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]';
const SCOPES: readonly Scope[] = ['LOCAL', 'NATIONAL', 'ECOMMERCE'];

if (import.meta.main) {
  const [planArg, scopeArg, ...flags] = process.argv.slice(2);
  if (planArg === undefined || scopeArg === undefined || !SCOPES.includes(scopeArg as Scope)) {
    console.error(`map-unit-types: ${USAGE}`);
    process.exit(2);
  }
  const scope = scopeArg as Scope;
  try {
    const planPath = resolveRepoPathField(planArg);
    if (!existsSync(planPath)) throw new MapError('PLAN_MISSING', `${planPath} does not exist`);
    const entries = readStampedPlan(planPath);
    const pages = mapEntries(entries, scope, flags.includes('--has-ecommerce'));
    const unmatched = pages.filter((page) => page.unit_type === null);
    process.stdout.write(dump({ pages }, { schema: CORE_SCHEMA, lineWidth: -1 }));
    entries.forEach((entry, index) => {
      if (pages[index].unit_type === null) console.error(`UNMAPPED_IA_PAGE ${entry.name} | ${entry.type} | ${entry.route} | ${scope}`);
    });
    process.exit(unmatched.length === 0 ? 0 : 1);
  } catch (error) {
    if (!(error instanceof MapError) && !(error instanceof IaPlanError)) throw error;
    console.error(`map-unit-types: ${error.message}`);
    process.exit(1);
  }
}
