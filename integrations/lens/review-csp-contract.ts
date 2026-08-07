export const REVIEW_RUNTIME_URL = 'https://lens.tamdoma.ai/widget-runtime.js';
export const REVIEW_WIDGET_URL = 'https://lens.tamdoma.ai/widget.js';

export const REVIEW_SCRIPT_ORIGIN = 'https://lens.tamdoma.ai';
export const REVIEW_STYLESHEET_ORIGIN = 'https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev';
export const REVIEW_API_ORIGIN = 'https://tamdoma-lens-api-production.withered-silence-050f.workers.dev';

export const REVIEW_REQUEST_KINDS = ['script-element', 'stylesheet-element', 'api-connection'] as const;

export type ReviewRequestKind = (typeof REVIEW_REQUEST_KINDS)[number];

export const REVIEW_CSP_REQUIREMENTS = {
  'script-element': {
    origin: REVIEW_SCRIPT_ORIGIN,
    directiveChain: ['script-src-elem', 'script-src', 'default-src']
  },
  'stylesheet-element': {
    origin: REVIEW_STYLESHEET_ORIGIN,
    directiveChain: ['style-src-elem', 'style-src', 'default-src']
  },
  'api-connection': {
    origin: REVIEW_API_ORIGIN,
    directiveChain: ['connect-src', 'default-src']
  }
} as const satisfies Record<ReviewRequestKind, { origin: string; directiveChain: readonly string[] }>;

export type ReviewCspDirective = {
  name: string;
  sources: readonly string[];
};

export type ReviewCspPolicy = {
  text: string;
  directives: readonly ReviewCspDirective[];
};

export type ReviewCspPolicyOccurrence = {
  source: 'header' | 'meta';
  index: number;
  policy: ReviewCspPolicy;
};

export type ReviewCspVerdict = {
  source: ReviewCspPolicyOccurrence['source'];
  index: number;
  request_kind: ReviewRequestKind;
  governing_directive: string | null;
  required_origin: string;
  allowed: boolean;
};

export type ReviewCspObservedPolicy = {
  source: ReviewCspPolicyOccurrence['source'];
  index: number;
  policy: string;
};

export class ReviewCspSyntaxError extends Error {
  constructor(message: string, policyText: string) {
    super(`${message}: ${JSON.stringify(policyText)}`);
    this.name = 'ReviewCspSyntaxError';
  }
}

const assertPolicyText = (policyText: string): void => {
  if (/[\u0000-\u0008\u000b-\u001f\u007f]/.test(policyText)) {
    throw new ReviewCspSyntaxError('CSP policy contains a control character', policyText);
  }
  if (policyText.includes(',')) {
    throw new ReviewCspSyntaxError('CSP policy contains a policy-list separator', policyText);
  }
};

export function parsePolicy(policyText: string): ReviewCspPolicy {
  assertPolicyText(policyText);
  const directives = policyText.split(';').flatMap((segment): ReviewCspDirective[] => {
    const tokens = segment.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return [];
    const [rawName, ...sources] = tokens;
    if (!/^[A-Za-z0-9-]+$/.test(rawName)) {
      throw new ReviewCspSyntaxError('CSP directive name is malformed', policyText);
    }
    return [{ name: rawName.toLowerCase(), sources }];
  });
  return { text: policyText.trim(), directives };
}

export function parsePolicyList(policyListText: string): readonly ReviewCspPolicy[] {
  if (policyListText.trim() === '') return [];
  return policyListText.split(',').map((policyText) => {
    if (policyText.trim() === '') {
      throw new ReviewCspSyntaxError('CSP policy list contains an empty policy', policyListText);
    }
    return parsePolicy(policyText.trim());
  });
}

export function parsePolicyOccurrences(
  headerPolicyList: string | null,
  metaPolicyTexts: readonly string[]
): ReviewCspPolicyOccurrence[] {
  const headerPolicies = headerPolicyList === null ? [] : parsePolicyList(headerPolicyList);
  return [
    ...headerPolicies.map((policy, index) => ({ source: 'header' as const, index, policy })),
    ...metaPolicyTexts.map((policyText, index) => ({ source: 'meta' as const, index, policy: parsePolicy(policyText) }))
  ];
}

type ReviewCspHostSource = {
  scheme: string | null;
  host: string;
  port: string | null;
  path: string | null;
};

const hostSourcePattern = /^(?:([a-z][a-z0-9+.-]*:)\/\/)?(\*|(?:\*\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*)(?::(\*|[0-9]+))?(\/[^\s?#]*)?$/i;

const parseHostSource = (source: string, policyText: string): ReviewCspHostSource | null => {
  const match = hostSourcePattern.exec(source);
  if (match === null) {
    if (source.includes('://')) throw new ReviewCspSyntaxError('CSP host source is malformed', policyText);
    return null;
  }
  const port = match[3] ?? null;
  if (port !== null && port !== '*' && Number(port) > 65535) {
    throw new ReviewCspSyntaxError('CSP host source port is malformed', policyText);
  }
  return {
    scheme: match[1]?.toLowerCase() ?? null,
    host: match[2].toLowerCase(),
    port,
    path: match[4] ?? null
  };
};

const hostMatches = (sourceHost: string, requiredHost: string): boolean => sourceHost === '*'
  || sourceHost === requiredHost
  || (sourceHost.startsWith('*.')
    && requiredHost.endsWith(sourceHost.slice(1))
    && requiredHost !== sourceHost.slice(2));

const effectivePort = (url: URL): string => url.port || (url.protocol === 'https:' ? '443' : '80');

const sourceAllowsOrigin = (source: string, requiredOrigin: string, policyText: string): boolean => {
  const normalizedSource = source.toLowerCase();
  const required = new URL(requiredOrigin);
  if (normalizedSource === '*' || normalizedSource === required.protocol) return true;
  const hostSource = parseHostSource(normalizedSource, policyText);
  if (hostSource === null || (hostSource.path !== null && hostSource.path !== '/')) return false;
  return (hostSource.scheme === null || hostSource.scheme === required.protocol)
    && hostMatches(hostSource.host, required.hostname)
    && (hostSource.port === '*' || (hostSource.port === null ? required.port === '' : hostSource.port === effectivePort(required)));
};

export function evaluate(policy: ReviewCspPolicy, requestKind: ReviewRequestKind): Omit<ReviewCspVerdict, 'source' | 'index'> {
  const requirement = REVIEW_CSP_REQUIREMENTS[requestKind];
  const governing = requirement.directiveChain
    .map((name) => policy.directives.find((directive) => directive.name === name))
    .find((directive) => directive !== undefined);
  const strictDynamic = requestKind === 'script-element'
    && governing?.sources.some((source) => source.toLowerCase() === "'strict-dynamic'") === true;
  return {
    request_kind: requestKind,
    governing_directive: governing?.name ?? null,
    required_origin: requirement.origin,
    allowed: governing === undefined || (!strictDynamic
      && governing.sources.some((source) => sourceAllowsOrigin(source, requirement.origin, policy.text)))
  };
}

export function evaluatePolicyOccurrences(occurrences: readonly ReviewCspPolicyOccurrence[]): {
  policies: ReviewCspObservedPolicy[];
  verdicts: ReviewCspVerdict[];
  allowed: boolean;
} {
  const verdicts = occurrences.flatMap((occurrence) => REVIEW_REQUEST_KINDS.map((requestKind): ReviewCspVerdict => ({
    source: occurrence.source,
    index: occurrence.index,
    ...evaluate(occurrence.policy, requestKind)
  })));
  return {
    policies: occurrences.map((occurrence) => ({
      source: occurrence.source,
      index: occurrence.index,
      policy: occurrence.policy.text
    })),
    verdicts,
    allowed: verdicts.every((verdict) => verdict.allowed)
  };
}
