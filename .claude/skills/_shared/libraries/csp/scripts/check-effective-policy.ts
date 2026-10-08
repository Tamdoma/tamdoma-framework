#!/usr/bin/env bun
/**
 * check-effective-policy.ts (csp-effective-policy-check U1, plan D7/D8)
 *
 * Runs the shared effective-policy evaluator against a built dist tree or a
 * replayed capture file:
 *
 *   bun check-effective-policy.ts --built --dist-root <dir> --project-root <dir> --base-url <url>
 *   bun check-effective-policy.ts --served --capture <file.json>
 *                                   [--dist-root <dir> --project-root <dir>] [--base-url <url>]
 *
 * Prints {"findings": [...]} as JSON; exit 1 when any blocked/review_grant
 * finding exists, 0 when clean, 2 on usage/parse errors. --project-root is
 * required with --dist-root so the root is validated against the published
 * completed-build identity (missing, non-directory, empty and unpublished
 * or foreign roots are named errors, no fallback).
 */

import * as fs from 'fs';
import { parsePolicyList, type ReviewCspPolicyOccurrence } from '../../../../../../integrations/lens/review-csp-contract';
import { assertDistRoot } from '../../../../dev-build-astro/scripts/lib/dist-dir.js';
import {
  checkPoliciesForRequests,
  collectRequests,
  parseHtmlRequests,
  readHeaderPolicies,
  type CollectedRequest,
  type PolicyFinding,
} from '../effective-policy';

const USAGE = 'usage: check-effective-policy.ts --built --dist-root <dir> --project-root <dir> --base-url <url>\n'
  + '       check-effective-policy.ts --served --capture <file> [--dist-root <dir> --project-root <dir>] [--base-url <url>]';

class UsageError extends Error {}

interface Args {
  mode: 'built' | 'served';
  distRoot: string | null;
  projectRoot: string | null;
  baseUrl: string | null;
  capture: string | null;
}

const VALUE_FLAGS: Record<string, 'distRoot' | 'projectRoot' | 'baseUrl' | 'capture'> = {
  '--dist-root': 'distRoot',
  '--project-root': 'projectRoot',
  '--base-url': 'baseUrl',
  '--capture': 'capture',
};

function parseArgs(argv: string[]): Args {
  let mode: 'built' | 'served' | null = null;
  const args: Args = { mode: 'built', distRoot: null, projectRoot: null, baseUrl: null, capture: null };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--built' || flag === '--served') {
      if (mode !== null) throw new UsageError('duplicate mode flag ' + flag);
      mode = flag === '--built' ? 'built' : 'served';
      continue;
    }
    const key = VALUE_FLAGS[flag];
    if (key === undefined) throw new UsageError('unknown argument ' + flag);
    const value = argv[i + 1];
    if (value === undefined) throw new UsageError('missing value for ' + flag);
    if (args[key] !== null) throw new UsageError('duplicate flag ' + flag);
    args[key] = value;
    i++;
  }
  if (mode === null) throw new UsageError(USAGE);
  args.mode = mode;
  if (mode === 'built') {
    if (args.distRoot === null || args.baseUrl === null) throw new UsageError(USAGE);
    if (args.capture !== null) throw new UsageError('--capture is only valid with --served');
  } else if (args.capture === null) {
    throw new UsageError(USAGE);
  }
  if (args.distRoot !== null && args.projectRoot === null) {
    throw new UsageError('--project-root <dir> is required with --dist-root ' + args.distRoot);
  }
  if (args.distRoot === null && args.projectRoot !== null) {
    throw new UsageError('--project-root ' + args.projectRoot + ' needs --dist-root <dir>');
  }
  if (args.distRoot !== null && args.projectRoot !== null) {
    const checked = assertDistRoot(args.projectRoot, args.distRoot) as
      | { distRoot: string }
      | { error: { code: string; message: string } };
    if ('error' in checked) {
      throw new UsageError('--dist-root ' + args.distRoot + ': ' + checked.error.code + ': ' + checked.error.message);
    }
    args.distRoot = checked.distRoot;
  }
  return args;
}

function checkBuilt(distRoot: string, baseUrl: string): PolicyFinding[] {
  const headerPolicies = readHeaderPolicies(distRoot);
  const routes = collectRequests(distRoot, baseUrl).map((collected) => ({
    route: collected.route,
    requests: collected.requests,
    policies: [...(headerPolicies.get(collected.route) ?? []), ...collected.metaPolicies],
  }));
  return checkPoliciesForRequests(routes, baseUrl);
}

// Served mode: capture schema per plan D8 — routes carry status, headers,
// optional body html and optional expected_csp. Route paths normalize to the
// built-route form (/index.html -> /, /about.html -> /about).
function normalizeRoute(path: string): string {
  const clean = (path.split(/[?#]/)[0] || '/');
  if (!clean.startsWith('/')) return normalizeRoute('/' + clean);
  if (clean.endsWith('index.html')) return clean.slice(0, -'index.html'.length) || '/';
  return clean.endsWith('.html') ? clean.slice(0, -'.html'.length) : clean;
}

function normalizeWhitespace(text: string): string {
  return text.trim().split(/\s+/).join(' ');
}

type CaptureRoute = {
  path: string;
  status: number;
  headers?: Record<string, string>;
  body?: string;
  expected_csp?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseCapture(file: string): CaptureRoute[] {
  let raw: string;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    throw new UsageError('--capture ' + file + ' is not a readable file');
  }
  let doc: unknown;
  try {
    doc = JSON.parse(raw);
  } catch (error) {
    throw new UsageError('--capture ' + file + ' is not valid JSON: ' + (error as Error).message);
  }
  if (!isRecord(doc) || !Array.isArray(doc.routes)) {
    throw new UsageError('--capture ' + file + ' needs { routes: [...] }');
  }
  return doc.routes.map((route: unknown, index: number): CaptureRoute => {
    const where = 'routes[' + index + ']';
    if (!isRecord(route) || typeof route.path !== 'string' || route.path === '') {
      throw new UsageError('--capture ' + file + ': ' + where + ' needs a non-empty string path');
    }
    if (route.headers !== undefined && (!isRecord(route.headers)
      || Object.values(route.headers).some((value) => typeof value !== 'string'))) {
      throw new UsageError('--capture ' + file + ': ' + where + '.headers must be a string map');
    }
    for (const field of ['body', 'expected_csp'] as const) {
      if (route[field] !== undefined && typeof route[field] !== 'string') {
        throw new UsageError('--capture ' + file + ': ' + where + '.' + field + ' must be a string');
      }
    }
    return route as CaptureRoute;
  });
}

function headerOccurrencesOf(headers: Record<string, string> | undefined, file: string): ReviewCspPolicyOccurrence[] {
  const value = headers === undefined ? undefined
    : Object.entries(headers).find(([name]) => name.toLowerCase() === 'content-security-policy')?.[1];
  return value === undefined
    ? []
    : parsePolicyList(value).map((policy, index) => ({ source: 'header' as const, index, policy }));
}

function checkServed(args: Args): PolicyFinding[] {
  const routes = parseCapture(args.capture as string);
  // Served captures rarely carry the origin; capture.invalid keeps 'self'
  // matching consistent when --base-url is not supplied.
  const baseUrl = args.baseUrl ?? 'https://capture.invalid';
  const collected = args.distRoot === null ? [] : collectRequests(args.distRoot, baseUrl);
  const findings: PolicyFinding[] = [];
  for (const route of routes) {
    const normalized = normalizeRoute(route.path);
    const headerPolicies = headerOccurrencesOf(route.headers, args.capture as string);
    let requests: CollectedRequest[] = [];
    let policies: ReviewCspPolicyOccurrence[] = [...headerPolicies];
    if (route.body !== undefined) {
      const parsed = parseHtmlRequests(route.body, normalized, baseUrl);
      requests = parsed.requests;
      policies = [...policies, ...parsed.metaPolicies];
    } else if (args.distRoot !== null) {
      const built = collected.find((entry) => entry.route === normalized);
      if (built !== undefined) {
        requests = built.requests;
        policies = [...policies, ...built.metaPolicies];
      }
    }
    findings.push(...checkPoliciesForRequests([{ route: normalized, requests, policies }], baseUrl));
    if (route.expected_csp !== undefined) {
      const served = route.headers === undefined ? undefined
        : Object.entries(route.headers).find(([name]) =>
          name.toLowerCase() === 'content-security-policy')?.[1];
      if (served === undefined || normalizeWhitespace(served) !== normalizeWhitespace(route.expected_csp)) {
        findings.push({
          route: normalized,
          request_url: '',
          request_kind: 'policy',
          directive: 'content-security-policy',
          policy_source: 'header',
          verdict: 'blocked',
          detail: 'served CSP does not match expected_csp: served '
            + JSON.stringify(served ?? '(absent)') + ', expected '
            + JSON.stringify(route.expected_csp),
        });
      }
    }
  }
  return findings;
}

function run(argv: string[]): number {
  let args: Args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    console.error('check-effective-policy: ' + (error as Error).message);
    return 2;
  }
  try {
    const findings = args.mode === 'built'
      ? checkBuilt(args.distRoot as string, args.baseUrl as string)
      : checkServed(args);
    console.log(JSON.stringify({ findings }, null, 2));
    return findings.length === 0 ? 0 : 1;
  } catch (error) {
    if (error instanceof UsageError) {
      console.error('check-effective-policy: ' + error.message);
      return 2;
    }
    console.error('check-effective-policy: ' + (error as Error).message);
    return 1;
  }
}

if (import.meta.main) {
  process.exit(run(process.argv.slice(2)));
}
