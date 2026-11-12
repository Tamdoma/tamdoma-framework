import * as fs from 'node:fs';
import * as path from 'node:path';
import { mkdirp, rmrf, walkFiles } from './util';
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

// Stage a check dir: html/css found anywhere in the build tree (dist output
// or, for minimal fixture builds, source pages) plus the shipped _headers at
// root, which is the shape readHeaderPolicies and collectRequests expect.
// This mirrors check-effective-policy.ts checkBuilt assembly.
export const stageCheckDir = (buildRoot: string, stageDir: string): void => {
  rmrf(stageDir);
  mkdirp(stageDir);
  for (const rel of walkFiles(buildRoot)) {
    const top = rel.split('/')[0];
    if (top === 'node_modules' || top === '.astro' || top === '.git') continue;
    if (!/\.(html|css)$/.test(rel)) continue;
    const source = path.join(buildRoot, rel);
    const dest = path.join(stageDir, rel);
    mkdirp(path.dirname(dest));
    fs.copyFileSync(source, dest);
  }
  for (const candidate of [path.join(buildRoot, 'dist', '_headers'), path.join(buildRoot, 'public', '_headers')]) {
    if (fs.existsSync(candidate)) {
      fs.copyFileSync(candidate, path.join(stageDir, '_headers'));
      break;
    }
  }
};

export const checkBuilt = (stageDir: string, baseUrl: string): PolicyFinding[] => {
  const headerPolicies = readHeaderPolicies(stageDir);
  const routes = collectRequests(stageDir, baseUrl).map((collected) => ({
    route: collected.route,
    requests: collected.requests,
    policies: [...(headerPolicies.get(collected.route) ?? []), ...collected.metaPolicies],
  }));
  return checkPoliciesForRequests(routes, baseUrl);
};

export const requestedOrigins = (stageDir: string, baseUrl: string): Set<string> => {
  const origins = new Set<string>();
  for (const collected of collectRequests(stageDir, baseUrl)) {
    for (const request of collected.requests) {
      try {
        origins.add(new URL(request.url).origin);
      } catch { /* inline kinds carry no url */ }
    }
  }
  return origins;
};
