/**
 * Worker-level redirect table matching (seo-surfaces 2a, S5).
 * Copied into consumer projects at src/emdash/worker-redirects.ts.
 * The kit worker checks this before the EmDash handler so file-like sources
 * and off-site targets, which EmDash redirects do not serve, resolve first.
 */

export interface WorkerRedirectRule {
  source: string;
  destination: string;
  status: 301 | 302 | 410;
}

export interface WorkerRedirectTable {
  version: 1;
  rules: WorkerRedirectRule[];
}

export interface WorkerRedirect {
  destination: string;
  status: 301 | 302 | 410;
}

/**
 * Match the request path against the table. One trailing slash is stripped
 * before lookup (except the root), so "/legacy-about/" hits the rule stored
 * as "/legacy-about". The returned destination is always absolute: it is
 * resolved against the request URL, then the request query params are
 * appended via URL ops (workerd Response.redirect rejects relative targets).
 * A malformed rule destination throws from the URL constructor.
 */
export function matchWorkerRedirect(url: URL, table: WorkerRedirectTable): WorkerRedirect | null {
  const path = url.pathname;
  const source = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  const rule = table.rules.find((candidate) => candidate.source === source);
  if (!rule) return null;
  const destination = new URL(rule.destination, url);
  for (const [name, value] of url.searchParams) {
    destination.searchParams.append(name, value);
  }
  return { destination: destination.href, status: rule.status };
}
