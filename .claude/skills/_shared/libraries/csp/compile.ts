/**
 * Pure CSP contribution compiler (csp-contribution-compiler brief-1, plan D3).
 *
 * compileCsp turns typed contributions into header text. It renders exactly
 * the production contributions plus posture flags; it invents no baseline
 * (scripts/write-policy.ts prepends the baseline contribution set) and emits
 * no review-applicability grant. No I/O, deterministic: directives follow
 * CSP_DIRECTIVES order, sources sort lexicographically after dedupe.
 */

import { CSP_DIRECTIVES, type CspDirective, type RequestKind } from './directive-model';

export type CspOrigin =
  | 'analytics-config'
  | 'forms.yaml'
  | 'font-delivery'
  | 'embed'
  | 'baseline';

export const CSP_ORIGINS: readonly CspOrigin[] = [
  'analytics-config',
  'forms.yaml',
  'font-delivery',
  'embed',
  'baseline',
];

export interface CspContribution {
  producer: string;
  origin: CspOrigin;
  directive: CspDirective;
  source: string;
  request_kind: RequestKind | 'none';
  applicability: 'production' | 'review';
}

export interface CspPosture {
  script_src_inline: boolean;
  style_src_inline: boolean;
}

export interface CspPolicyFile {
  contributions: CspContribution[];
  contributions_sha256: string;
  header: string;
}

// Bare keywords producers may write unquoted render as quoted CSP tokens.
const QUOTED_KEYWORDS: ReadonlySet<string> = new Set(['self', 'none']);

function renderSource(source: string): string {
  return QUOTED_KEYWORDS.has(source) ? "'" + source + "'" : source;
}

export function compileCsp(
  contributions: readonly CspContribution[],
  posture: CspPosture,
): { header: string; meta?: string } {
  const buckets = new Map<CspDirective, Set<string>>();
  const add = (directive: CspDirective, token: string): void => {
    let bucket = buckets.get(directive);
    if (bucket === undefined) {
      bucket = new Set<string>();
      buckets.set(directive, bucket);
    }
    bucket.add(token);
  };

  for (const contribution of contributions) {
    if (contribution.applicability !== 'production') continue;
    add(contribution.directive, renderSource(contribution.source));
  }

  // The inline posture grants 'self' alongside 'unsafe-inline': an emitted
  // script-src/style-src without 'self' would revoke the same-origin grant
  // that an absent directive inherits from default-src.
  if (posture.script_src_inline) {
    add('script-src', "'self'");
    add('script-src', "'unsafe-inline'");
  }
  if (posture.style_src_inline) {
    add('style-src', "'self'");
    add('style-src', "'unsafe-inline'");
  }

  const render = (omit: CspDirective | null): string =>
    CSP_DIRECTIVES.filter(
      (directive) => directive !== omit && buckets.has(directive),
    )
      .map(
        (directive) =>
          directive + ' ' + [...(buckets.get(directive) as Set<string>)].sort().join(' '),
      )
      .join('; ');

  return { header: render(null), meta: render('frame-ancestors') };
}
