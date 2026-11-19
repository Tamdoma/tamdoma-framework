// Maps every IA page row to its unit_type for the write-content prep Step 4.
// The mapping table lives here only; extract-unit-specs.md Step 4 runs this script.
//
// Usage: bun map-unit-types.ts <ia_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]
// stdout: YAML `pages:` list, one entry per parsed IA row: unit_id, route, type,
// unit_type, output_relpath, page_title, has_child_pages. Unmatched rows keep the
// last four keys null; every parsed row prints on stdout either way.
// Exit 0 when every row maps. Exit 1 with one stderr line per unmatched row:
// `UNMAPPED_IA_PAGE <page name> | <TYPE> | <route> | <scope>`. Exit 2 with usage.
import { existsSync, readFileSync } from 'fs';
import { CORE_SCHEMA, dump } from 'js-yaml';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';

type Scope = 'LOCAL' | 'NATIONAL' | 'ECOMMERCE';
type ScopeLabel = 'All' | 'Local' | 'National' | 'Ecommerce';
type UnitType =
  | 'core-homepage' | 'core-about' | 'core-contact' | 'legal-page' | 'core-pricing'
  | 'service-page' | 'location-page' | 'solution-page' | 'industry-page'
  | 'case-study-page' | 'resource-page' | 'product-page' | 'category-page'
  | 'buying-guide' | 'comparison-page' | 'commerce-functional' | 'custom-page';

export type IaRow = { name: string; route: string; type: string; keyword: string; prefix: string };
export type MappedPage = {
  unit_id: string;
  route: string;
  type: string;
  unit_type: UnitType | null;
  output_relpath: string | null;
  page_title: string | null;
  has_child_pages: boolean | null;
};

type UrlRule = { routes: readonly string[]; unitType: UnitType; scope: ScopeLabel };
type TypeRule = { types: readonly string[]; routePrefix?: string; unitType: UnitType; scope: ScopeLabel };

type MapCode = 'IA_MISSING';
class MapError extends Error {
  constructor(code: MapCode, detail: string) {
    super(`${code}: ${detail}`);
  }
}

// URL-keyed rows bind before TYPE-keyed rows. Routes match on the
// slash-free key so rows resolve under either producer route spelling.
const URL_RULES: readonly UrlRule[] = [
  { routes: ['/'], unitType: 'core-homepage', scope: 'All' },
  { routes: ['/about'], unitType: 'core-about', scope: 'All' },
  { routes: ['/contact'], unitType: 'core-contact', scope: 'All' },
  { routes: ['/privacy', '/terms'], unitType: 'legal-page', scope: 'All' },
  { routes: ['/pricing'], unitType: 'core-pricing', scope: 'National' },
];

// A routePrefix rule claims only strict descendants of that prefix (RESOURCE /case-studies/*).
const TYPE_RULES: readonly TypeRule[] = [
  { types: ['SERVICE', 'SERVICE-LOCATION', 'SERVICE-AREA-COMBO'], unitType: 'service-page', scope: 'Local' },
  { types: ['LOCATION', 'SERVICE-AREA'], unitType: 'location-page', scope: 'Local' },
  { types: ['SOLUTION'], unitType: 'solution-page', scope: 'National' },
  { types: ['INDUSTRY'], unitType: 'industry-page', scope: 'National' },
  { types: ['RESOURCE'], routePrefix: '/case-studies/', unitType: 'case-study-page', scope: 'National' },
  { types: ['RESOURCE'], unitType: 'resource-page', scope: 'National' },
  { types: ['PRODUCT'], unitType: 'product-page', scope: 'Ecommerce' },
  { types: ['CATEGORY', 'COLLECTION'], unitType: 'category-page', scope: 'Ecommerce' },
  { types: ['BUYING-GUIDE'], unitType: 'buying-guide', scope: 'Ecommerce' },
  { types: ['COMPARISON'], unitType: 'comparison-page', scope: 'Ecommerce' },
  { types: ['FUNCTIONAL'], unitType: 'commerce-functional', scope: 'Ecommerce' },
  { types: ['CUSTOM', 'SECONDARY'], unitType: 'custom-page', scope: 'All' },
];

// The IA pageType values (arch-create-ia/kit/contracts.md pageType Values).
export const PAGE_TYPES: readonly string[] = [...new Set(TYPE_RULES.flatMap((rule: TypeRule) => rule.types))];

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

// Rows are '[tree-chars][emoji] Name | /url/ | TYPE | pageType | "kw"' inside the
// '## Page Hierarchy' code block or a flat '## Page Inventory' list.
export function parseIaRows(text: string): IaRow[] {
  const rows: IaRow[] = [];
  const seen = new Set<string>();
  const lines = (section: string | undefined): string[] => (section ?? '').split('\n');
  const hierarchy = text.split(/^## Page Hierarchy\s*$/m)[1]?.split(/^## /m)[0];
  const inventory = text.split(/^## Page Inventory\s*$/m)[1]?.split(/^## /m)[0];
  let candidates = [...lines(hierarchy), ...lines(inventory)];
  if (hierarchy === undefined && inventory === undefined) {
    const firstHeading = text.search(/^#{1,6} /m);
    candidates = (firstHeading === -1 ? text : text.slice(firstHeading)).split('\n');
  }
  for (const line of candidates) {
    if (!line.includes('|')) continue;
    const prefix = line.match(/^[\s│├└─-]*/)![0];
    const body = line.slice(prefix.length);
    const fields = body.split('|').map((field) => field.trim());
    if (fields.length < 4 || !fields[1].startsWith('/')) continue;
    // Legend/format rows repeat the column syntax (e.g. 'Line format: Page Name | /url/ | TYPE | ...').
    if (fields[1] === '/url/') continue;
    const name = fields[0].replace(/^\p{Extended_Pictographic}\s*/u, '').trim();
    const key = `${fields[1]} ${fields[2]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ name, route: fields[1], type: fields[2], keyword: fields[4] ?? '', prefix });
  }
  return rows;
}

const routeSegments = (route: string): string[] => route.split('/').filter((segment) => segment !== '');

const strictDescendant = (parent: string, child: string): boolean => {
  const parentSegments = routeSegments(parent);
  const childSegments = routeSegments(child);
  return childSegments.length > parentSegments.length
    && parentSegments.every((segment, index) => childSegments[index] === segment);
};

const unitId = (route: string): string => routeSegments(route).at(-1) ?? 'homepage';

const routeKey = (route: string): string => {
  const key = route.replace(/\/+$/, '');
  return key === '' ? '/' : key;
};

export function classify(row: IaRow, scope: Scope, hasEcommerce: boolean): UnitType | null {
  const key: string = routeKey(row.route);
  const url = URL_RULES.find((rule) => rule.routes.includes(key) && scopeApplies(rule.scope, scope, hasEcommerce));
  if (url !== undefined) return url.unitType;
  const typed = TYPE_RULES.find((rule) => rule.types.includes(row.type)
    && (rule.routePrefix === undefined || strictDescendant(rule.routePrefix, row.route))
    && scopeApplies(rule.scope, scope, hasEcommerce));
  return typed?.unitType ?? null;
}

const TREE_MARK = /[│├└─]/;

const childFlags = (rows: readonly IaRow[]): boolean[] => rows.some((row) => TREE_MARK.test(row.prefix))
  ? rows.map((row, index) => index + 1 < rows.length && rows[index + 1].prefix.length > row.prefix.length)
  : rows.map((row) => rows.some((other) => other !== row && strictDescendant(row.route, other.route)));

export function mapRows(rows: readonly IaRow[], scope: Scope, hasEcommerce: boolean): MappedPage[] {
  const ids: Map<string, string> = new Map();
  const used: Set<string> = new Set();
  const reserved: Set<string> = new Set(rows.map((row) => unitId(row.route)));
  const ordered: IaRow[] = [...rows].sort((left, right) => left.route.length - right.route.length || left.route.localeCompare(right.route));
  for (const row of ordered) {
    const slug: string = unitId(row.route);
    const stem: string = used.has(slug) ? routeSegments(row.route).join('-') : slug;
    let id: string = stem;
    for (let suffix: number = 2; used.has(id) || (id !== slug && reserved.has(id)); suffix++) {
      id = `${stem}-${suffix}`;
    }
    ids.set(row.route, id);
    used.add(id);
  }
  const children: boolean[] = childFlags(rows);
  return rows.map((row, index): MappedPage => {
    const unitType = classify(row, scope, hasEcommerce);
    const id: string = ids.get(row.route)!;
    return {
      unit_id: id,
      route: row.route,
      type: row.type,
      unit_type: unitType,
      output_relpath: unitType === null ? null : `${OUTPUT_DIRS[unitType]}/${id}.md`,
      page_title: unitType === null ? null : row.name,
      has_child_pages: unitType === null ? null : children[index],
    };
  });
}

const USAGE = 'usage: map-unit-types.ts <ia_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]';
const SCOPES: readonly Scope[] = ['LOCAL', 'NATIONAL', 'ECOMMERCE'];

if (import.meta.main) {
  const [iaArg, scopeArg, ...flags] = process.argv.slice(2);
  if (iaArg === undefined || scopeArg === undefined || !SCOPES.includes(scopeArg as Scope)) {
    console.error(`map-unit-types: ${USAGE}`);
    process.exit(2);
  }
  const scope = scopeArg as Scope;
  try {
    const iaPath = resolveRepoPathField(iaArg);
    if (!existsSync(iaPath)) throw new MapError('IA_MISSING', `${iaPath} does not exist`);
    const rows = parseIaRows(readFileSync(iaPath, 'utf8'));
    const pages = mapRows(rows, scope, flags.includes('--has-ecommerce'));
    const unmatched = pages.filter((page) => page.unit_type === null);
    process.stdout.write(dump({ pages }, { schema: CORE_SCHEMA, lineWidth: -1 }));
    for (const page of unmatched) {
      const row = rows.find((candidate) => candidate.route === page.route && candidate.type === page.type);
      console.error(`UNMAPPED_IA_PAGE ${row?.name ?? page.unit_id} | ${page.type} | ${page.route} | ${scope}`);
    }
    process.exit(unmatched.length === 0 ? 0 : 1);
  } catch (error) {
    if (!(error instanceof MapError)) throw error;
    console.error(`map-unit-types: ${error.message}`);
    process.exit(1);
  }
}
