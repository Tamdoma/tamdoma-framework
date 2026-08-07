#!/usr/bin/env bun

import { parse } from 'node-html-parser';
import {
  REVIEW_RUNTIME_URL,
  REVIEW_WIDGET_URL,
  ReviewCspSyntaxError,
  evaluatePolicyOccurrences,
  parsePolicyOccurrences,
  type ReviewCspObservedPolicy,
  type ReviewCspVerdict
} from '../../../../integrations/lens/review-csp-contract';

export type ReviewCspResponseInput = {
  headerPolicyList: string | null;
  html: string;
};

export type ReviewCspVerification = {
  allowed: boolean;
  policies: ReviewCspObservedPolicy[];
  verdicts: ReviewCspVerdict[];
};

export type ReviewScriptPlacement = {
  allowed: boolean;
  runtime_count: number;
  widget_count: number;
  runtime_in_head: boolean;
  widget_in_body: boolean;
};

const metaPolicyTexts = (html: string): string[] => parse(html)
  .querySelectorAll('meta[http-equiv]')
  .filter((element) => element.getAttribute('http-equiv')?.toLowerCase() === 'content-security-policy')
  .flatMap((element) => {
    const content = element.getAttribute('content');
    return content === undefined ? [] : [content];
  });

export function verifyReviewCsp(input: ReviewCspResponseInput): ReviewCspVerification {
  return evaluatePolicyOccurrences(parsePolicyOccurrences(input.headerPolicyList, metaPolicyTexts(input.html)));
}

export function verifyReviewPlacement(html: string): ReviewScriptPlacement {
  const document = parse(html);
  const runtimeSelector = `script[src="${REVIEW_RUNTIME_URL}"]`;
  const widgetSelector = `script[src="${REVIEW_WIDGET_URL}"]`;
  const runtimeCount = document.querySelectorAll(runtimeSelector).length;
  const widgetCount = document.querySelectorAll(widgetSelector).length;
  const runtimeInHead = document.querySelectorAll(`head ${runtimeSelector}`).length === 1;
  const widgetInBody = document.querySelectorAll(`body ${widgetSelector}`).length === 1;
  return {
    allowed: runtimeCount === 1 && widgetCount === 1 && runtimeInHead && widgetInBody,
    runtime_count: runtimeCount,
    widget_count: widgetCount,
    runtime_in_head: runtimeInHead,
    widget_in_body: widgetInBody
  };
}

export type ReviewSiteFetchFailureKind = 'transport' | 'unusable-http' | 'cross-origin-redirect';

export type ReviewSiteFetchFailure = {
  kind: ReviewSiteFetchFailureKind;
  requested_url: string;
  status_code: number | null;
  final_url: string | null;
  location: string | null;
  response_body: string | null;
  message: string;
};

export class ReviewSiteFetchError extends Error {
  readonly failure: ReviewSiteFetchFailure;

  constructor(failure: ReviewSiteFetchFailure, cause?: Error) {
    super(failure.message, cause === undefined ? undefined : { cause });
    this.name = 'ReviewSiteFetchError';
    this.failure = failure;
  }
}

export type ReviewSiteVerificationResult =
  | {
      ok: true;
      requested_url: string;
      final_url: string;
      status_code: number;
      placement: ReviewScriptPlacement;
      policies: ReviewCspObservedPolicy[];
      verdicts: ReviewCspVerdict[];
    }
  | {
      ok: false;
      halt_code: 'SITE_HOST_UNREACHABLE';
      failure: ReviewSiteFetchFailure;
    }
  | {
      ok: false;
      halt_code: 'WIDGET_CSP_REFUSED';
      failure: {
        kind: 'malformed-policy' | 'refused-policy';
        requested_url: string;
        final_url: string;
        status_code: number;
        message: string;
      };
      policies: ReviewCspObservedPolicy[];
      verdicts: ReviewCspVerdict[];
    }
  | {
      ok: false;
      halt_code: 'WIDGET_NOT_INJECTED';
      failure: {
        kind: 'script-placement';
        requested_url: string;
        final_url: string;
        status_code: number;
        message: string;
      };
      placement: ReviewScriptPlacement;
    };

export type ReviewFetch = (input: string, init: RequestInit) => Promise<Response>;

export type ReviewFetchOptions = {
  fetch: ReviewFetch;
  sleep: (milliseconds: number) => Promise<void>;
  warn: (fields: Record<string, string | number | boolean | null>) => void;
};

type FetchedReviewResponse = {
  response: Response;
  finalUrl: string;
};

const fetchAttempts = 3;
const fetchRetryDelayMs = 1000;
const maxSameOriginRedirects = 5;
const responseBodyLimit = 2048;
const redirectStatuses = new Set([301, 302, 303, 307, 308]);

const defaultFetchOptions: ReviewFetchOptions = {
  fetch: (input, init) => fetch(input, init),
  sleep: (milliseconds) => Bun.sleep(milliseconds),
  warn: (fields) => console.warn(JSON.stringify(fields))
};

const transportError = (requestedUrl: string, finalUrl: string, error: Error): ReviewSiteFetchError =>
  new ReviewSiteFetchError({
    kind: 'transport',
    requested_url: requestedUrl,
    status_code: null,
    final_url: finalUrl,
    location: null,
    response_body: null,
    message: `Review CSP fetch failed: ${error.message}`
  }, error);

const boundedBody = async (response: Response): Promise<string> =>
  (await response.text()).slice(0, responseBodyLimit);

const unusableHttpError = async (
  requestedUrl: string,
  finalUrl: string,
  response: Response
): Promise<ReviewSiteFetchError> => new ReviewSiteFetchError({
  kind: 'unusable-http',
  requested_url: requestedUrl,
  status_code: response.status,
  final_url: finalUrl,
  location: response.headers.get('location'),
  response_body: await boundedBody(response),
  message: response.ok
    ? `Review CSP fetch returned non-HTML content type ${response.headers.get('content-type') ?? ''}`
    : `Review CSP fetch returned unusable HTTP status ${response.status}`
});

const isHtmlResponse = (response: Response): boolean =>
  (response.headers.get('content-type') ?? '').toLowerCase().includes('text/html');

const redirectUrl = (response: Response, finalUrl: string): URL | null => {
  const location = response.headers.get('location');
  return location === null ? null : new URL(location, finalUrl);
};

const crossOriginRedirectError = async (
  requestedUrl: string,
  finalUrl: string,
  response: Response,
  target: URL
): Promise<ReviewSiteFetchError> => new ReviewSiteFetchError({
  kind: 'cross-origin-redirect',
  requested_url: requestedUrl,
  status_code: response.status,
  final_url: finalUrl,
  location: target.href,
  response_body: await boundedBody(response),
  message: `Review CSP fetch refused cross-origin redirect to ${target.href}`
});

const fetchAttempt = async (requestedUrl: string, fetcher: ReviewFetch): Promise<FetchedReviewResponse> => {
  let finalUrl = requestedUrl;
  for (let redirectCount = 0; redirectCount <= maxSameOriginRedirects; redirectCount += 1) {
    let response: Response;
    try {
      response = await fetcher(finalUrl, { redirect: 'manual', signal: AbortSignal.timeout(30_000) });
    } catch (error) {
      throw transportError(requestedUrl, finalUrl, error instanceof Error ? error : new Error(String(error)));
    }
    if (!redirectStatuses.has(response.status)) {
      if (!response.ok) throw await unusableHttpError(requestedUrl, finalUrl, response);
      if (!isHtmlResponse(response)) throw await unusableHttpError(requestedUrl, finalUrl, response);
      return { response, finalUrl };
    }
    const target = redirectUrl(response, finalUrl);
    if (target === null) throw await unusableHttpError(requestedUrl, finalUrl, response);
    if (target.origin !== new URL(requestedUrl).origin) {
      throw await crossOriginRedirectError(requestedUrl, finalUrl, response, target);
    }
    finalUrl = target.href;
  }
  throw new ReviewSiteFetchError({
    kind: 'unusable-http',
    requested_url: requestedUrl,
    status_code: null,
    final_url: finalUrl,
    location: finalUrl,
    response_body: null,
    message: `Review CSP fetch exceeded ${maxSameOriginRedirects} same-origin redirects`
  });
};

export async function fetchReviewResponse(
  requestedUrl: string,
  options: ReviewFetchOptions = defaultFetchOptions
): Promise<FetchedReviewResponse> {
  for (let attempt = 1; attempt <= fetchAttempts; attempt += 1) {
    try {
      return await fetchAttempt(requestedUrl, options.fetch);
    } catch (error) {
      if (!(error instanceof ReviewSiteFetchError)) throw error;
      options.warn({ event: 'review_csp_fetch_retry', attempt, ...error.failure });
      if (attempt === fetchAttempts) throw error;
      await options.sleep(fetchRetryDelayMs);
    }
  }
  throw new Error('Review CSP fetch retry loop terminated without a result');
}

const unreachableResult = (error: ReviewSiteFetchError): ReviewSiteVerificationResult => ({
  ok: false,
  halt_code: 'SITE_HOST_UNREACHABLE',
  failure: error.failure
});

const cspFailureResult = (
  kind: 'malformed-policy' | 'refused-policy',
  fetched: FetchedReviewResponse,
  requestedUrl: string,
  message: string,
  verification: ReviewCspVerification
): ReviewSiteVerificationResult => ({
  ok: false,
  halt_code: 'WIDGET_CSP_REFUSED',
  failure: {
    kind,
    requested_url: requestedUrl,
    final_url: fetched.finalUrl,
    status_code: fetched.response.status,
    message
  },
  policies: verification.policies,
  verdicts: verification.verdicts
});

const placementFailureResult = (
  fetched: FetchedReviewResponse,
  requestedUrl: string,
  placement: ReviewScriptPlacement
): ReviewSiteVerificationResult => ({
  ok: false,
  halt_code: 'WIDGET_NOT_INJECTED',
  failure: {
    kind: 'script-placement',
    requested_url: requestedUrl,
    final_url: fetched.finalUrl,
    status_code: fetched.response.status,
    message: 'Served HTML does not contain the canonical Lens scripts exactly once in head/body'
  },
  placement
});

const successfulSiteVerification = (
  fetched: FetchedReviewResponse,
  requestedUrl: string,
  placement: ReviewScriptPlacement,
  verification: ReviewCspVerification
): ReviewSiteVerificationResult => ({
  ok: true,
  requested_url: requestedUrl,
  final_url: fetched.finalUrl,
  status_code: fetched.response.status,
  placement,
  policies: verification.policies,
  verdicts: verification.verdicts
});

export async function runReviewSiteVerification(
  requestedUrl: string,
  options: ReviewFetchOptions = defaultFetchOptions
): Promise<ReviewSiteVerificationResult> {
  let fetched: FetchedReviewResponse;
  try {
    fetched = await fetchReviewResponse(requestedUrl, options);
  } catch (error) {
    if (!(error instanceof ReviewSiteFetchError)) throw error;
    return unreachableResult(error);
  }
  const html = await fetched.response.text();
  let verification: ReviewCspVerification;
  try {
    verification = verifyReviewCsp({
      headerPolicyList: fetched.response.headers.get('content-security-policy'),
      html
    });
  } catch (error) {
    if (!(error instanceof ReviewCspSyntaxError)) throw error;
    return cspFailureResult('malformed-policy', fetched, requestedUrl, error.message, {
      allowed: false,
      policies: [],
      verdicts: []
    });
  }
  if (!verification.allowed) {
    return cspFailureResult('refused-policy', fetched, requestedUrl, 'Served CSP refuses required Lens requests', verification);
  }
  const placement = verifyReviewPlacement(html);
  return placement.allowed
    ? successfulSiteVerification(fetched, requestedUrl, placement, verification)
    : placementFailureResult(fetched, requestedUrl, placement);
}

export class ReviewCliArgumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ReviewCliArgumentError';
  }
}

export const cliUrl = (args: readonly string[]): string => {
  const urlIndex = args.indexOf('--url');
  if (urlIndex < 0 || args[urlIndex + 1] === undefined) {
    throw new ReviewCliArgumentError('Usage: bun verify-review-csp.ts --url <https-url>');
  }
  if (!URL.canParse(args[urlIndex + 1])) {
    throw new ReviewCliArgumentError(`Review CSP URL is malformed: ${args[urlIndex + 1]}`);
  }
  const url = new URL(args[urlIndex + 1]);
  if (url.protocol !== 'https:') {
    throw new ReviewCliArgumentError(`Review CSP URL must use https: ${url.href}`);
  }
  return url.href;
};

async function main(): Promise<void> {
  const result = await runReviewSiteVerification(cliUrl(process.argv.slice(2)));
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

if (import.meta.main) {
  main().catch((error) => {
    if (!(error instanceof ReviewCliArgumentError)) throw error;
    console.error(JSON.stringify({ ok: false, kind: 'invalid-arguments', message: error.message }, null, 2));
    process.exitCode = 1;
  });
}
