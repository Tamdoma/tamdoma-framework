// Purpose: pure client-link payload rule for the satellite audit. The audit adapter
// reads link-plan.json, sitemap.json and the dist html, then hands all three here;
// this module owns the placement/violation decision and no I/O.

import { parse, type HTMLElement } from 'node-html-parser';
import { pageRoute } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { rankedListItems } from '../../_shared/libraries/ranked-list';

// 0.2.0 read shape: one site link placement plus optional per-page client_link.
export interface LinkPlan {
  site_placement: 'footer' | 'rank' | 'home';
  rank_topn_slug?: string;
  client_url: string;
  pages: Array<{
    slug: string;
    page_kind: string;
    client_link?: {
      url: string;
      anchor_type: string;
      anchor_text: string;
      position: 'footer' | 'body';
    };
  }>;
}

export type ClientLinkViolationReason =
  | 'planned_page_missing'
  | 'planned_link_missing'
  | 'planned_link_out_of_placement'
  | 'planned_position_mismatch'
  | 'route_page_missing'
  | 'link_missing'
  | 'anchor_text_mismatch'
  | 'link_target_mismatch'
  | 'position_mismatch'
  | 'extra_link';

export interface ClientLinkViolation {
  slug: string;
  route: string | null;
  reason: ClientLinkViolationReason;
  rendered?: number;
  expected?: string;
  actual?: string;
}

export interface ClientLinkSitemapPage {
  slug: string;
  url_path?: string;
  providers?: string[];
}

// I5: an anchor is a client link when its host equals the client host or is a
// subdomain of it; repeats count.
function isClientHost(hostname: string, clientHost: string): boolean {
  return hostname === clientHost || hostname.endsWith('.' + clientHost);
}

function isDescendant(node: HTMLElement, ancestor: HTMLElement): boolean {
  let current = node.parentNode;
  while (current !== undefined && current !== null) {
    if (current === ancestor) return true;
    current = current.parentNode;
  }
  return false;
}

// D10: per-route client-link counts for the site's 0.2.0 placement. Planned
// side: footer sites carry the link on every routed page; rank carries it on
// rank_topn_slug; home carries it on the homepage route. Rendered side: every
// sitemap route's anchors whose host matches I5 are counted; the planned route
// must hold exactly one at the placement (footer element, body, or the earned
// ranked-list item) with the planned text where the plan fixes it, every other
// route must hold zero, and extra links fail.
export function evaluateClientLinkPlan(input: {
  plan: LinkPlan;
  sitemap: { pages?: ClientLinkSitemapPage[] };
  htmlByRoute: ReadonlyMap<string, string>;
}): { routes: Array<{ route: string; slug: string }>; violations: ClientLinkViolation[] } {
  const { plan, sitemap, htmlByRoute } = input;
  const routeBySlug = new Map((sitemap.pages || []).flatMap((page) => page.url_path === undefined ? [] : [[page.slug, pageRoute({ url_path: page.url_path })]] as Array<[string, string]>));
  const linkBySlug = new Map((plan.pages || []).flatMap((page) => page.client_link === undefined ? [] : [[page.slug, page.client_link]] as Array<[string, NonNullable<LinkPlan['pages'][number]['client_link']>]>));
  const routes = [...new Map((sitemap.pages || []).flatMap((page) => page.url_path === undefined ? [] : [[pageRoute({ url_path: page.url_path }), page.slug]] as Array<[string, string]>)).entries()].map(([route, slug]) => ({ route, slug }));
  const clientHost = new URL(plan.client_url).hostname;
  const rankRoute = plan.site_placement === 'rank' && plan.rank_topn_slug !== undefined ? routeBySlug.get(plan.rank_topn_slug) : undefined;
  const rankRow = (sitemap.pages || []).find((page) => page.slug === plan.rank_topn_slug);

  const violations: ClientLinkViolation[] = [];
  for (const page of plan.pages || []) {
    const link = page.client_link;
    if (link === undefined) continue;
    const route = routeBySlug.get(page.slug);
    if (route === undefined) {
      violations.push({ slug: page.slug, route: null, reason: 'planned_page_missing' });
      continue;
    }
    const placementHolds =
      plan.site_placement === 'footer' ||
      (plan.site_placement === 'rank' && route === rankRoute) ||
      (plan.site_placement === 'home' && route === '/');
    if (!placementHolds) violations.push({ slug: page.slug, route, reason: 'planned_link_out_of_placement' });
    const plannedPosition = plan.site_placement === 'footer' ? 'footer' : 'body';
    if (link.position !== plannedPosition) {
      violations.push({ slug: page.slug, route, reason: 'planned_position_mismatch', expected: plannedPosition, actual: link.position });
    }
  }

  for (const entry of routes) {
    const html = htmlByRoute.get(entry.route);
    if (html === undefined) {
      violations.push({ slug: entry.slug, route: entry.route, reason: 'route_page_missing' });
      continue;
    }
    const expected = plan.site_placement === 'footer' || (plan.site_placement === 'rank' && entry.route === rankRoute) || (plan.site_placement === 'home' && entry.route === '/');
    const plannedLink = linkBySlug.get(entry.slug);
    if (expected && plannedLink === undefined) {
      violations.push({ slug: entry.slug, route: entry.route, reason: 'planned_link_missing' });
    }
    const root = parse(html);
    const anchors = root.querySelectorAll('a[href]').filter((anchor) => URL.canParse(anchor.attributes.href) && isClientHost(new URL(anchor.attributes.href).hostname, clientHost));
    if (!expected) {
      if (anchors.length > 0) violations.push({ slug: entry.slug, route: entry.route, reason: 'extra_link', rendered: anchors.length });
      continue;
    }
    if (anchors.length === 0) {
      violations.push({ slug: entry.slug, route: entry.route, reason: 'link_missing', rendered: 0 });
      continue;
    }
    if (anchors.length > 1) {
      violations.push({ slug: entry.slug, route: entry.route, reason: 'extra_link', rendered: anchors.length });
      continue;
    }
    const anchor = anchors[0] as HTMLElement;
    const placementHolds =
      plan.site_placement === 'footer' ? anchor.closest('footer') !== null
        : plan.site_placement === 'home' ? anchor.closest('footer') === null
          : (() => {
            const clientName: string = plannedLink?.anchor_text ?? '';
            const order: string[] = rankRow?.providers ?? [];
            const k: number = order.indexOf(clientName) + 1;
            if (k <= 0) return false;
            const ranked: ReturnType<typeof rankedListItems> = rankedListItems(root, order);
            if (ranked === null) return false;
            const item = ranked.items[k - ranked.start];
            return item !== undefined
              ? isDescendant(anchor, item.el)
              : anchor.closest('p') !== null
                && anchor.closest('ol, footer, header, nav') === null
                && !ranked.items.some((entry) => entry.el.text.includes(clientName));
          })();
    if (!placementHolds) violations.push({ slug: entry.slug, route: entry.route, reason: 'position_mismatch' });
    const plannedText = plan.site_placement === 'footer' || plan.site_placement === 'rank' ? plannedLink?.anchor_text : undefined;
    if (plannedText !== undefined && anchor.text.trim() !== plannedText) {
      violations.push({ slug: entry.slug, route: entry.route, reason: 'anchor_text_mismatch', expected: plannedText, actual: anchor.text.trim() });
    }
    const plannedUrl = plannedLink?.url ?? plan.client_url;
    if (new URL(anchor.attributes.href).href !== new URL(plannedUrl).href) {
      violations.push({ slug: entry.slug, route: entry.route, reason: 'link_target_mismatch', expected: new URL(plannedUrl).href, actual: new URL(anchor.attributes.href).href });
    }
  }

  return { routes, violations };
}

export interface ReachabilitySitemapPage {
  slug: string;
  url_path?: string;
  page_kind?: string;
  kind?: string;
  pageKind?: string;
  noindex?: boolean;
}

// D1: pathnames normalize identically for sitemap routes, htmlByRoute keys and
// link targets — '/' kept, a terminal /index.html removed, a non-root trailing
// '/' removed, query and fragment ignored.
function normalizedRoutePath(pathname: string): string {
  const stripped = pathname.endsWith('/index.html') ? pathname.slice(0, -'/index.html'.length) || '/' : pathname;
  return stripped.length > 1 && stripped.endsWith('/') ? stripped.slice(0, -1) : stripped;
}

// rendered-reachability D1: BFS from '/' over same-origin anchors parsed from
// every dist route's rendered HTML; a sitemap url_path is unreached when it is
// indexable, neither home nor the generated 404, and never in the reached set.
export function evaluateSiteReachability(input: {
  baseUrl: string;
  sitemap: { pages?: ReachabilitySitemapPage[] };
  htmlByRoute: ReadonlyMap<string, string>;
}): { unreached: string[] } {
  const siteOrigin = new URL(input.baseUrl).origin;
  const htmlByRoute = new Map([...input.htmlByRoute].map(([route, html]) => [normalizedRoutePath(route), html] as [string, string]));
  const reached = new Set<string>(['/']);
  const queue = ['/'];
  while (queue.length > 0) {
    const route = queue.shift() as string;
    const html = htmlByRoute.get(normalizedRoutePath(route));
    if (html === undefined) continue;
    for (const anchor of parse(html).querySelectorAll('a[href]')) {
      const href = anchor.attributes.href;
      if (!URL.canParse(href, input.baseUrl + route)) continue;
      const target = new URL(href, input.baseUrl + route);
      if ((target.protocol !== 'http:' && target.protocol !== 'https:') || target.origin !== siteOrigin) continue;
      const targetRoute = target.pathname;
      if (!reached.has(targetRoute)) {
        reached.add(targetRoute);
        queue.push(targetRoute);
      }
    }
  }
  const reachedRoutes: Set<string> = new Set([...reached].map(normalizedRoutePath));
  const unreached = (input.sitemap.pages || []).flatMap((page) => {
    if (page.url_path === undefined || page.noindex === true) return [];
    if (page.page_kind === 'not_found' || page.kind === 'not_found' || page.pageKind === 'not_found') return [];
    const route = normalizedRoutePath(page.url_path);
    return route === '/' || route === '/404' || reachedRoutes.has(route) ? [] : [page.url_path];
  });
  return { unreached };
}
