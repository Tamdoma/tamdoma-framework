#!/usr/bin/env bun

import { parse } from 'node-html-parser';
import {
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

const metaPolicyTexts = (html: string): string[] => parse(html)
  .querySelectorAll('meta[http-equiv]')
  .filter((element) => element.getAttribute('http-equiv')?.toLowerCase() === 'content-security-policy')
  .map((element) => {
    const content = element.getAttribute('content');
    if (content === undefined) {
      throw new ReviewCspSyntaxError('Content-Security-Policy meta element is missing content', '');
    }
    return content;
  });

export function verifyReviewCsp(input: ReviewCspResponseInput): ReviewCspVerification {
  return evaluatePolicyOccurrences(parsePolicyOccurrences(input.headerPolicyList, metaPolicyTexts(input.html)));
}

class ReviewCspTransportError extends Error {
  constructor(url: string, attempts: number, lastError: Error) {
    super(`Review CSP fetch failed for ${url} after ${attempts} attempts: ${lastError.message}`, { cause: lastError });
    this.name = 'ReviewCspTransportError';
  }
}

const fetchAttempts = 3;

async function fetchReviewResponse(url: string): Promise<Response> {
  let lastError = new Error(`Review CSP fetch did not run for ${url}`);
  for (let attempt = 1; attempt <= fetchAttempts; attempt += 1) {
    try {
      return await fetch(url, { signal: AbortSignal.timeout(30_000) });
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.warn(JSON.stringify({ event: 'review_csp_fetch_retry', url, attempt, error: lastError.message }));
      if (attempt < fetchAttempts) await Bun.sleep(1000);
    }
  }
  throw new ReviewCspTransportError(url, fetchAttempts, lastError);
}

const cliUrl = (): string => {
  const args = process.argv.slice(2);
  const urlIndex = args.indexOf('--url');
  if (urlIndex < 0 || args[urlIndex + 1] === undefined) {
    throw new Error('Usage: bun verify-review-csp.ts --url <https-url>');
  }
  const url = new URL(args[urlIndex + 1]);
  if (url.protocol !== 'https:') throw new Error(`Review CSP URL must use https: ${url.href}`);
  return url.href;
};

async function main(): Promise<void> {
  const url = cliUrl();
  const response = await fetchReviewResponse(url);
  const verification = verifyReviewCsp({
    headerPolicyList: response.headers.get('content-security-policy'),
    html: await response.text()
  });
  console.log(JSON.stringify({
    ok: verification.allowed,
    url,
    status_code: response.status,
    ...verification
  }, null, 2));
  if (!verification.allowed) process.exitCode = 1;
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(JSON.stringify({
      ok: false,
      error: error instanceof Error ? error.message : String(error)
    }, null, 2));
    process.exitCode = 1;
  });
}
