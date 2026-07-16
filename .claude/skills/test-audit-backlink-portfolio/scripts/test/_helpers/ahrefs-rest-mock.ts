export type RecordedRequest = {
  url: string;
  authorization: string | null;
};

export type AhrefsMockRoute = (url: string) => Response | undefined;

export const jsonResponse = (body: object, cost?: string, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: cost === undefined ? {} : { "x-api-units-cost-total-actual": cost },
  });

const authorizationHeader = (headers: HeadersInit | undefined): string | null => {
  if (headers instanceof Headers) return headers.get("Authorization");
  if (Array.isArray(headers)) return headers.find(([key]) => key.toLowerCase() === "authorization")?.[1] ?? null;
  return headers?.Authorization ?? headers?.authorization ?? null;
};

export const installAhrefsFetchMock = (requests: RecordedRequest[], route?: AhrefsMockRoute): void => {
  const fetchMock = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    requests.push({ url, authorization: authorizationHeader(init?.headers) });
    const routed = route?.(url);
    if (routed !== undefined) return routed;
    if (url.includes("limits-and-usage")) return jsonResponse({ limits_and_usage: {
      units_limit_api_key: 100,
      units_usage_api_key: 0,
      units_limit_workspace: null,
      units_usage_workspace: null,
    } });
    if (url.includes("anchors")) return jsonResponse({ anchors: [{ anchor: "repair", links_to_target: 4, refdomains: 3, refpages: 2, dofollow_links: 1, top_domain_rating: 40, first_seen: "2026-01-01", last_seen: "2026-01-02", is_spam: false }] }, "3");
    if (url.includes("refdomains")) return jsonResponse({ refdomains: [{ domain: "source.test", domain_rating: 20, links_to_target: 2, first_seen: "2026-01-01", last_seen: "2026-01-02", traffic_domain: 10, is_spam: null }] }, "5");
    if (url.includes("all-backlinks")) return jsonResponse({ backlinks: [{ url_from: "https://source.test/a", url_to: "https://fixture.test/", anchor: "repair", link_type: "text", domain_rating_source: 20, url_rating_source: 10, first_seen_link: "2026-01-01", last_visited: "2026-01-02", is_dofollow: true, is_nofollow: false, is_ugc: false, is_sponsored: false, is_redirect: false, is_spam: false, traffic: 1, last_seen: "2026-01-03", snippet_left: "left", snippet_right: "right" }] }, "7");
    if (url.includes("serp-overview")) return jsonResponse({ positions: [
      { position: 1, url: "https://fixture.test/service", type: ["organic"] },
      { position: 2, url: "https://www.acme.test/service", type: ["organic"] },
      { position: 3, url: "https://news.acme.test/service", type: ["organic"] },
    ] }, "2");
    return jsonResponse({ error: "missing route ahrefs-secret" }, undefined, 500);
  };
  globalThis.fetch = Object.assign(fetchMock, { preconnect: globalThis.fetch.preconnect });
};
