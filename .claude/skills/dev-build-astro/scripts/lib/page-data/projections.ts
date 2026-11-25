/**
 * projections.ts — canonical list projections over the stamped page plan
 * (leaf canonical-list-binding, plan D2/D4/D5). A composition prop bound
 * { projection: '<name>' } builds its items from the plan instead of
 * writer units; PROJECTION_BUILDERS names the builders derive.ts calls.
 */

export interface PlanRouteEntry {
  route: string;
  name: string;
  page_role: string;
  office?: string;
  area?: string;
  [key: string]: unknown;
}

// Verbatim copy of extract-template-family.ts's normalizeRoute: lowercase,
// '#'-fragment stripped, leading slash enforced, trailing slashes stripped.
// The extractor's copy stays in place; U3 swaps its import to this one.
export function normalizeRoute(route: string): string {
  let normalized = route.toLowerCase().split('#')[0];
  if (!normalized.startsWith('/')) normalized = '/' + normalized;
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
  return normalized.length === 0 ? '/' : normalized;
}

// The office-towns list: same-office geo_area entries in plan order, minus
// every member sharing the page entry's office AND area (a member missing
// either key is never excluded). Null when the page's normalized route
// matches no plan entry or the matched entry is not geo_area/geo_service.
export function buildOfficeTownList(
  routes: PlanRouteEntry[],
  pageRoute: string
): { title: string; href: string }[] | null {
  const normalizedPage = normalizeRoute(pageRoute);
  const page = routes.find((entry) => normalizeRoute(entry.route) === normalizedPage);
  if (page === undefined) return null;
  if (page.page_role !== 'geo_area' && page.page_role !== 'geo_service') return null;
  return routes
    .filter((entry) => {
      if (entry.page_role !== 'geo_area' || entry.office !== page.office) return false;
      return entry.area === undefined || entry.area !== page.area;
    })
    .map((entry) => ({ title: entry.name, href: entry.route }));
}

export const PROJECTION_BUILDERS: Record<string, (routes: PlanRouteEntry[], pageRoute: string) => { title: string; href: string }[] | null> = {
  'office-towns': buildOfficeTownList,
};
