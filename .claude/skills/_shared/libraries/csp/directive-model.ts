/**
 * Shared CSP directive model (csp-contribution-compiler brief-1, plan D2).
 *
 * One module owns the directive list, the RequestKind mapping and the
 * fallback chains so the compiler (compile.ts) and the effective-policy
 * check (csp-effective-policy-check leaf) never disagree on vocabulary.
 */

export type CspDirective =
  | 'default-src'
  | 'script-src'
  | 'style-src'
  | 'img-src'
  | 'font-src'
  | 'connect-src'
  | 'frame-src'
  | 'form-action'
  | 'frame-ancestors'
  | 'object-src'
  | 'base-uri';

export type RequestKind =
  | 'script'
  | 'stylesheet'
  | 'image'
  | 'font'
  | 'fetch'
  | 'iframe'
  | 'form';

export const CSP_DIRECTIVES: readonly CspDirective[] = [
  'default-src',
  'script-src',
  'style-src',
  'img-src',
  'font-src',
  'connect-src',
  'frame-src',
  'form-action',
  'frame-ancestors',
  'object-src',
  'base-uri',
];

export const REQUEST_KINDS: readonly RequestKind[] = [
  'script',
  'stylesheet',
  'image',
  'font',
  'fetch',
  'iframe',
  'form',
];

const REQUEST_KIND_DIRECTIVES: Readonly<Record<RequestKind, CspDirective>> = {
  script: 'script-src',
  stylesheet: 'style-src',
  image: 'img-src',
  font: 'font-src',
  fetch: 'connect-src',
  iframe: 'frame-src',
  form: 'form-action',
};

export function requestKindToDirective(kind: RequestKind): CspDirective {
  return REQUEST_KIND_DIRECTIVES[kind];
}

// Fetch directives fall back to default-src per CSP3; form-action,
// frame-ancestors and base-uri have no fallback. The returned chain lists the
// directive first, then its ancestors, so the chain for a fetch directive
// ends at default-src.
const FETCH_DIRECTIVES: ReadonlySet<CspDirective> = new Set([
  'script-src',
  'style-src',
  'img-src',
  'font-src',
  'connect-src',
  'frame-src',
  'object-src',
]);

export function directiveFallback(directive: CspDirective): CspDirective[] {
  return FETCH_DIRECTIVES.has(directive) ? [directive, 'default-src'] : [directive];
}
