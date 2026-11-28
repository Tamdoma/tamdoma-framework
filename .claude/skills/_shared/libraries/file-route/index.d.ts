// Type surface for index.js (sibling). TS consumers import this module with
// bundler resolution; runtime is CommonJS module.exports.

export interface UrlPolicy {
  site: string;
  base: string;
  trailing_slash: string;
  format: string;
}

export interface UrlPolicyError {
  code: 'SITEMAP_ORIGIN_MISSING' | 'SITEMAP_ORIGIN_MALFORMED';
  detail: string;
}

export type UrlPolicyResult = { policy: UrlPolicy } | { error: UrlPolicyError };

export function fileRoute(rel: string): string;
export function fileUrl(rel: string, policy: UrlPolicy): string;
export function canonicalRouteKey(pathname: string, policy: UrlPolicy): string;
export function emittedRouteKey(distPath: string, htmlFile: string, policy: UrlPolicy): string;
export function readUrlPolicy(distRoot: string): UrlPolicyResult;
export function formatPolicy(): { formats: readonly string[]; slashes: readonly string[] };
