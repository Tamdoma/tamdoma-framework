import * as fs from 'node:fs';
import * as path from 'node:path';
import { checkPoliciesForRequests, collectRequests, readHeaderPolicies, type PolicyFinding } from '../../../_shared/libraries/csp/effective-policy';

// Remove CSP source tokens from every Content-Security-Policy line of
// <root>/public/_headers. Only source tokens are touched: directive names,
// keywords, punctuation and all other lines stay byte-identical.
// A token matches when it is a literal in literals ('*.workers.dev') or its
// host equals a member of hosts.
export const removeCspTokens = (headersFile: string, hosts: ReadonlySet<string>, literals: ReadonlySet<string>): string[] => {
  if (!fs.existsSync(headersFile)) return [];
  const removed: string[] = [];
  const lines = fs.readFileSync(headersFile, 'utf8').split('\n').map((line) => {
    if (!line.includes('Content-Security-Policy')) return line;
    const colon = line.indexOf(':');
    if (colon === -1) return line;
    const prefix = line.slice(0, colon + 1);
    const directives = line.slice(colon + 1).split(';').map((directive) => {
      const tokens = directive.trim().split(/\s+/).filter(Boolean);
      if (tokens.length <= 1) return directive;
      const kept = tokens.filter((token, index) => {
        if (index === 0) return true;
        if (literals.has(token)) {
          removed.push(token);
          return false;
        }
        try {
          const url = new URL(token);
          if (hosts.has(url.hostname) || hosts.has(url.origin)) {
            removed.push(token);
            return false;
          }
        } catch {
          // keyword sources and wildcards stay unless literal-listed
        }
        return true;
      });
      if (kept.length === tokens.length) return directive;
      const indent = directive.match(/^\s*/)?.[0] ?? '';
      return indent + kept.join(' ') + (directive.trimEnd().endsWith(';') ? '' : '');
    });
    return prefix + directives.join(';');
  });
  const next = lines.join('\n');
  fs.writeFileSync(headersFile, next);
  return [...new Set(removed)];
};

// Policies and requests read the built dist root directly, exactly like
// check-effective-policy.ts checkBuilt: routes are the served paths, so a
// route-scoped _headers block applies to the page it names.
export const checkBuilt = (distRoot: string, baseUrl: string): PolicyFinding[] => {
  const headerPolicies = readHeaderPolicies(distRoot);
  const routes = collectRequests(distRoot, baseUrl).map((collected) => ({
    route: collected.route,
    requests: collected.requests,
    policies: [...(headerPolicies.get(collected.route) ?? []), ...collected.metaPolicies],
  }));
  return checkPoliciesForRequests(routes, baseUrl);
};

export const requestedOrigins = (distRoot: string, baseUrl: string): Set<string> => {
  const origins = new Set<string>();
  for (const collected of collectRequests(distRoot, baseUrl)) {
    for (const request of collected.requests) {
      try {
        origins.add(new URL(request.url).origin);
      } catch { /* inline kinds carry no url */ }
    }
  }
  return origins;
};
