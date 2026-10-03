import { captureSite, type SiteCapture } from "../../../dev-cf-workers-deploy/scripts/libraries/unchanged-output";

/**
 * Captures each route in its own browser, so every route records its full set of loaded assets. One shared
 * browser records an asset only on the first route that loads it, and which route that is differs between
 * captures of an unchanged dev server.
 */
export async function captureRoutes(baseUrl: string, routes: readonly string[]): Promise<SiteCapture> {
  const captures: SiteCapture[] = [];
  for (const route of routes) captures.push(await captureSite({ baseUrl, routes: [route] }));
  return {
    routes: Object.assign({}, ...captures.map((capture) => capture.routes)),
    sitemaps: Object.assign({}, ...captures.map((capture) => capture.sitemaps)),
    closedRouteSet: false,
  };
}
