export const REVIEW_RUNTIME_URL = 'https://lens.tamdoma.ai/widget-runtime.js';
export const REVIEW_WIDGET_URL = 'https://lens.tamdoma.ai/widget.js';

export const REVIEW_SCRIPT_ORIGIN = 'https://lens.tamdoma.ai';
export const REVIEW_STYLESHEET_ORIGIN = 'https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev';
export const REVIEW_API_ORIGIN = 'https://tamdoma-lens-api-production.withered-silence-050f.workers.dev';

export const REVIEW_REQUEST_KINDS = ['script-element', 'stylesheet-element', 'api-connection', 'inline-style', 'image-element'] as const;

export type ReviewRequestKind = (typeof REVIEW_REQUEST_KINDS)[number];

export const REVIEW_CSP_REQUIREMENTS = {
  'script-element': {
    requiredSource: REVIEW_SCRIPT_ORIGIN,
    baseDirective: 'script-src',
    directiveChains: [['script-src-elem', 'script-src', 'default-src']]
  },
  'stylesheet-element': {
    requiredSource: REVIEW_STYLESHEET_ORIGIN,
    baseDirective: 'style-src',
    directiveChains: [['style-src-elem', 'style-src', 'default-src']]
  },
  'api-connection': {
    requiredSource: REVIEW_API_ORIGIN,
    baseDirective: 'connect-src',
    directiveChains: [['connect-src', 'default-src']]
  },
  'inline-style': {
    requiredSource: "'unsafe-inline'",
    baseDirective: 'style-src',
    directiveChains: [
      ['style-src-elem', 'style-src', 'default-src'],
      ['style-src-attr', 'style-src', 'default-src']
    ]
  },
  'image-element': {
    requiredSource: REVIEW_API_ORIGIN,
    baseDirective: 'img-src',
    directiveChains: [['img-src', 'default-src']]
  }
} as const satisfies Record<ReviewRequestKind, {
  requiredSource: string;
  baseDirective: string;
  directiveChains: readonly (readonly string[])[];
}>;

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

type ReviewCspVerdictBase = {
  source: ReviewCspPolicyOccurrence['source'];
  index: number;
  allowed: boolean;
};

type GoverningDirectives<K extends ReviewRequestKind> = {
  [I in keyof (typeof REVIEW_CSP_REQUIREMENTS)[K]['directiveChains']]:
    (typeof REVIEW_CSP_REQUIREMENTS)[K]['directiveChains'][I] extends readonly string[]
      ? (typeof REVIEW_CSP_REQUIREMENTS)[K]['directiveChains'][I][number] | null
      : never;
};

type ReviewCspVerdictFor<K extends ReviewRequestKind> = ReviewCspVerdictBase & {
  request_kind: K;
  governing_directives: GoverningDirectives<K>;
  required_source: (typeof REVIEW_CSP_REQUIREMENTS)[K]['requiredSource'];
};

export type ReviewCspVerdict = {
  [K in ReviewRequestKind]: ReviewCspVerdictFor<K>
}[ReviewRequestKind];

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
  const controlChars = new RegExp('[\\u0000-\\u0008\\u000b-\\u001f\\u007f]');
  if (controlChars.test(policyText)) {
    throw new ReviewCspSyntaxError('CSP policy contains a control character', policyText);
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

export function reconcilePolicyList(policyListText: string): string {
  return policyListText.split(/(,\s*)/).map((part, index) =>
    index % 2 === 0 ? reconcilePolicy(part) : part
  ).join('');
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

const hostSourcePattern = /^(?:([a-z][a-z0-9+.-]*:)\/\/)?(\*|(?:\*\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*)(?::(\*|[0-9]+))?(\/[^\s?#]*)?$/i;

const looksLikeMalformedHostSource = (source: string): boolean => source.includes('://')
  || source.includes('*')
  || (!source.startsWith("'") && source.includes('.'));

const parseHostSource = (source: string, policyText: string): ReviewCspHostSource | null => {
  const match = hostSourcePattern.exec(source);
  if (match === null) {
    if (looksLikeMalformedHostSource(source)) {
      throw new ReviewCspSyntaxError('CSP host source is malformed', policyText);
    }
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

const portAllowsOrigin = (sourcePort: string | null, required: URL): boolean => {
  if (sourcePort === '*') return true;
  return sourcePort === null ? required.port === '' : sourcePort === effectivePort(required);
};

const parsedHostAllowsOrigin = (source: ReviewCspHostSource, required: URL): boolean => {
  if (source.path !== null && source.path !== '/') return false;
  return (source.scheme === null || source.scheme === required.protocol)
    && hostMatches(source.host, required.hostname)
    && portAllowsOrigin(source.port, required);
};

const sourceAllowsOrigin = (source: string, requiredOrigin: string, policyText: string): boolean => {
  const normalizedSource = source.toLowerCase();
  const required = new URL(requiredOrigin);
  if (normalizedSource === '*') return true;
  if (normalizedSource === required.protocol) return true;
  const hostSource = parseHostSource(normalizedSource, policyText);
  return hostSource !== null && parsedHostAllowsOrigin(hostSource, required);
};

const sourceAllowsRequirement = (source: string, requiredSource: string, policyText: string): boolean =>
  requiredSource.startsWith("'")
    ? source.toLowerCase() === requiredSource.toLowerCase()
    : sourceAllowsOrigin(source, requiredSource, policyText);

type ReviewCspEvaluation<K extends ReviewRequestKind> = Omit<ReviewCspVerdictFor<K>, 'source' | 'index'>;

export function evaluate<K extends ReviewRequestKind>(policy: ReviewCspPolicy, requestKind: K): ReviewCspEvaluation<K> {
  const requirement = REVIEW_CSP_REQUIREMENTS[requestKind];
  const governing = requirement.directiveChains.map((chain) => chain
    .map((name) => policy.directives.find((directive) => directive.name === name))
    .find((directive) => directive !== undefined));
  const sourceAllowances = governing.map((directive) => directive?.sources.map((source) =>
    sourceAllowsRequirement(source, requirement.requiredSource, policy.text)) ?? []);
  const strictDynamic = requestKind === 'script-element'
    && governing.some((directive) => directive?.sources.some((source) =>
      source.toLowerCase() === "'strict-dynamic'"));
  return {
    request_kind: requestKind,
    governing_directives: governing.map((directive) => directive?.name ?? null),
    required_source: requirement.requiredSource,
    allowed: !strictDynamic && governing.every((directive, index) =>
      directive === undefined || sourceAllowances[index].some((allowed) => allowed))
  } as ReviewCspEvaluation<K>;
}

type ReconciliationDirective = {
  index: number;
  name: string;
  sources: readonly string[];
};

const parseReconciliationDirectives = (policyText: string): Array<ReconciliationDirective | null> =>
  policyText.split(';').map((raw, index) => {
    const match = /^(\s*)([A-Za-z0-9-]+)([\s\S]*?)(\s*)$/.exec(raw);
    return match === null ? null : {
      index,
      name: match[2].toLowerCase(),
      sources: match[3].trim().split(/\s+/).filter(Boolean)
    };
  });

const widenedSources = (sources: readonly string[], requiredSource: string): readonly string[] => {
  const withoutNone = sources.filter((source) => source.toLowerCase() !== "'none'");
  return withoutNone.some((source) => source.toLowerCase() === requiredSource.toLowerCase())
    ? withoutNone
    : [...withoutNone, requiredSource];
};

const replaceDirectiveSources = (raw: string, sources: readonly string[]): string => {
  const match = /^(\s*)([A-Za-z0-9-]+)[\s\S]*?(\s*)$/.exec(raw)!;
  return `${match[1]}${match[2]}${sources.length === 0 ? '' : ` ${sources.join(' ')}`}${match[3]}`;
};

const appendDirective = (policyText: string, directive: string): string => policyText.trimEnd().endsWith(';')
  ? `${policyText} ${directive}`
  : `${policyText}; ${directive}`;

export function reconcilePolicy(policyText: string): string {
  return REVIEW_REQUEST_KINDS.flatMap((requestKind) => REVIEW_CSP_REQUIREMENTS[requestKind].directiveChains.map((chain) => ({
    chain,
    requirement: REVIEW_CSP_REQUIREMENTS[requestKind]
  }))).reduce((output, { chain, requirement }) => {
    const governing = chain
      .map((name) => parseReconciliationDirectives(output).find((directive) => directive?.name === name))
      .find((directive): directive is ReconciliationDirective => directive != null);
    if (governing === undefined) return output;
    const sources = widenedSources(governing.sources, requirement.requiredSource);
    if (governing.name === 'default-src') {
      return appendDirective(output, `${requirement.baseDirective} ${sources.join(' ')}`);
    }
    const segments = output.split(';');
    segments[governing.index] = replaceDirectiveSources(segments[governing.index], sources);
    return segments.join(';');
  }, policyText);
}

const headerSandboxAllowsScripts = (occurrence: ReviewCspPolicyOccurrence): boolean => {
  if (occurrence.source === 'meta') return true;
  const sandbox = occurrence.policy.directives.find((directive) => directive.name === 'sandbox');
  return sandbox === undefined || sandbox.sources.some((source) => source.toLowerCase() === 'allow-scripts');
};

const evaluateOccurrence = (
  occurrence: ReviewCspPolicyOccurrence,
  requestKind: ReviewRequestKind
): ReviewCspVerdict => {
  const verdict = evaluate(occurrence.policy, requestKind);
  return {
    source: occurrence.source,
    index: occurrence.index,
    ...verdict,
    allowed: verdict.allowed && (requestKind !== 'script-element' || headerSandboxAllowsScripts(occurrence))
  } as ReviewCspVerdict;
};

export function evaluatePolicyOccurrences(occurrences: readonly ReviewCspPolicyOccurrence[]): {
  policies: ReviewCspObservedPolicy[];
  verdicts: ReviewCspVerdict[];
  allowed: boolean;
} {
  const verdicts = occurrences.flatMap((occurrence) => REVIEW_REQUEST_KINDS.map((requestKind) =>
    evaluateOccurrence(occurrence, requestKind)));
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
