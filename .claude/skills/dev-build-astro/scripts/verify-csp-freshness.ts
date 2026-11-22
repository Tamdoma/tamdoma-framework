#!/usr/bin/env bun
/**
 * verify-csp-freshness.ts — CSP build-evidence freshness check (plan D5,
 * csp-contribution-compiler leaf).
 *
 * Recomputes the contribution set from the site's current CSP inputs with the
 * same collectors write-policy.ts runs pre-build, then compares the resulting
 * contributions_sha256 and header against the `csp` block the build-origin
 * integration recorded in <dist-root>/.build-origin.json.
 *
 * It then renders the writer's marked _headers region and compares it
 * against the region between the '# tamdoma:headers:begin'/'# tamdoma:headers:end'
 * markers in <dist-root>/_headers; lines outside the markers are foreign and
 * run the writer's collision check against <project>/public. The shipped file
 * is never adopted and never rewritten.
 *
 * A mismatch means a contribution changed after the build: the built evidence
 * is stale and the site returns to the build owner. Exit 1 prints CSP_STALE
 * with recorded/current fingerprints, or HEADERS_STALE when the shipped
 * _headers is missing (reason=missing), carries no markers (reason=no_region),
 * carries malformed markers (reason=malformed_markers) or its region differs
 * from the render (reason=drift, naming the first differing header).
 * Exit 0 means the build still represents the current inputs.
 * Exit 2 is usage error; unreadable inputs exit 1 with the file named.
 *
 * Usage:
 *   bun verify-csp-freshness.ts --project <root> --dist-root <dist> \
 *     [--analytics <analytics-config.yaml>] [--forms <forms.yaml>] \
 *     [--embed <note.json>]...
 *
 * Font delivery notes are discovered by name exactly as write-policy.ts
 * discovers them (<project>/font-delivery.json and
 * <project>/src/offers/<slug>/font-delivery.json), so no flag exists for them.
 * Supply the same contribution inputs the pre-build write-policy.ts run used;
 * flags absent there stay absent here. The removed --font-delivery flag
 * exits 2 naming it.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { CspPolicyFile } from '../../_shared/libraries/csp/compile';
import { discoverFontDeliveryNotes } from '../../_shared/libraries/csp/discovery';
import {
  checkHeadersRegion,
  collectContributions,
  parseSecurityHeadersFromYaml,
  readHeadersRegion,
  REGION_BEGIN,
  REGION_END,
  renderHeaders,
  toPolicyFile,
  type ContributionInputs,
  type HeadersRegion,
} from '../../_shared/libraries/csp/scripts/write-policy';

interface Args {
  project: string | null;
  distRoot: string | null;
  analytics: string | null;
  forms: string | null;
  embeds: string[];
}

const FLAG_MAP: Record<string, 'analytics' | 'forms'> = {
  '--analytics': 'analytics',
  '--forms': 'forms',
};

const REMOVED_FLAGS: ReadonlySet<string> = new Set<string>(['--font-delivery']);

function parseArgs(argv: string[]): Args {
  const args: Args = {
    project: null,
    distRoot: null,
    analytics: null,
    forms: null,
    embeds: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (REMOVED_FLAGS.has(flag)) throw new Error('removed flag ' + flag + ' (font notes are discovered by name under --project)');
    const value = argv[i + 1];
    if (value === undefined) throw new Error('missing value for ' + flag);
    if (flag === '--project') {
      args.project = value;
    } else if (flag === '--dist-root') {
      args.distRoot = value;
    } else if (flag === '--embed') {
      args.embeds.push(value);
    } else if (flag in FLAG_MAP) {
      const key = FLAG_MAP[flag];
      if (args[key] !== null) throw new Error('duplicate flag ' + flag);
      args[key] = value;
    } else {
      throw new Error('unknown argument ' + flag);
    }
    i++;
  }
  if (args.project === null || args.distRoot === null) {
    throw new Error(
      'usage: verify-csp-freshness.ts --project <root> --dist-root <dist> [--analytics <path>] [--forms <path>] [--embed <path>]...',
    );
  }
  return args;
}

interface BuildOrigin {
  csp?: {
    header?: string | null;
    contributions_sha256?: string | null;
  } | null;
}

interface RecordedCsp {
  present: boolean;
  header: string | null;
  sha: string | null;
}

function readRecordedCsp(distRoot: string): RecordedCsp {
  const recordPath = path.join(distRoot, '.build-origin.json');
  if (!fs.existsSync(recordPath)) {
    return { present: false, header: null, sha: null };
  }
  const parsed = JSON.parse(fs.readFileSync(recordPath, 'utf8')) as BuildOrigin;
  const csp = parsed.csp;
  if (csp === undefined || csp === null) {
    return { present: false, header: null, sha: null };
  }
  return {
    present: true,
    header: typeof csp.header === 'string' ? csp.header : null,
    sha: typeof csp.contributions_sha256 === 'string' ? csp.contributions_sha256 : null,
  };
}

// ENOENT and ENOTDIR mean nothing was shipped; every other read error is real.
function readShippedHeaders(headersPath: string): string | null {
  try {
    return fs.readFileSync(headersPath, 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      return null;
    }
    throw error;
  }
}

// The header name on a region line: an indented "name: value" or "! name"
// detach line; path lines, comments and blanks carry no name.
function regionHeaderName(line: string): string | null {
  if (!/^\s/.test(line)) return null;
  const trimmed = line.trim().replace(/^!\s*/, '');
  const separator = trimmed.indexOf(':');
  return (separator === -1 ? trimmed : trimmed.slice(0, separator)).trim() || null;
}

interface RegionDrift {
  header: string | null;
  line: number;
}

// First differing line between the render's region body and the shipped
// region, naming its header when either side carries one; the 1-based region
// line number is the fallback detail.
function firstRegionDrift(expected: string, shipped: string): RegionDrift | null {
  const expectedLines = expected.split('\n');
  const shippedLines = shipped.split('\n');
  const count = Math.max(expectedLines.length, shippedLines.length);
  for (let index = 0; index < count; index++) {
    if (expectedLines[index] === shippedLines[index]) continue;
    return {
      header: regionHeaderName(expectedLines[index] ?? '') ?? regionHeaderName(shippedLines[index] ?? ''),
      line: index + 1,
    };
  }
  return null;
}

function run(argv: string[]): number {
  let args: Args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    console.error('verify-csp-freshness: ' + (error as Error).message);
    return 2;
  }
  const project = path.resolve(args.project as string);
  const distRoot = path.isAbsolute(args.distRoot as string)
    ? (args.distRoot as string)
    : path.resolve(project, args.distRoot as string);

  const inputs: ContributionInputs = {
    project,
    analytics: args.analytics,
    forms: args.forms,
    embeds: args.embeds,
  };
  const hasInputs =
    inputs.analytics !== null || inputs.forms !== null ||
    inputs.embeds.length > 0 || discoverFontDeliveryNotes(project).length > 0;

  let recorded: RecordedCsp;
  try {
    recorded = readRecordedCsp(distRoot);
  } catch (error) {
    console.error('CSP_STALE reason=record_unreadable detail=' + (error as Error).message +
      ' owner=build-owner action=return_to_build_owner');
    return 1;
  }

  // No inputs and no recorded block: nothing was ever compiled, so the record
  // checks have nothing to compare — but the shipped _headers compare below
  // still runs.
  const hasCspRecord = hasInputs || recorded.present;
  if (hasCspRecord && !recorded.present) {
    console.error('CSP_STALE reason=no_recorded_csp detail=inputs exist but ' +
      distRoot + '/.build-origin.json carries no csp block ' +
      'owner=build-owner action=return_to_build_owner');
    return 1;
  }

  const headersPath = path.join(distRoot, '_headers');
  let policy: CspPolicyFile;
  let expectedRegion: string;
  let shipped: string | null;
  try {
    policy = toPolicyFile(collectContributions(inputs));
    const analyticsPath = args.analytics !== null ? path.resolve(project, args.analytics) : null;
    const securityHeaders = analyticsPath !== null ? parseSecurityHeadersFromYaml(analyticsPath) : null;
    expectedRegion = renderHeaders(policy, securityHeaders, analyticsPath);
    shipped = readShippedHeaders(headersPath);
  } catch (error) {
    console.error('verify-csp-freshness: ' + (error as Error).message);
    return 1;
  }

  if (hasCspRecord) {
    if (recorded.sha !== policy.contributions_sha256) {
      console.error('CSP_STALE reason=contributions_changed ' +
        'recorded=' + String(recorded.sha) + ' current=' + policy.contributions_sha256 +
        ' owner=build-owner action=return_to_build_owner');
      return 1;
    }
    if (recorded.header !== null && recorded.header !== policy.header) {
      console.error('CSP_STALE reason=header_drift recorded=' + JSON.stringify(recorded.header) +
        ' current=' + JSON.stringify(policy.header) +
        ' owner=build-owner action=return_to_build_owner');
      return 1;
    }
  }

  // The shipped file is never adopted: no markers is stale (no_region),
  // malformed markers are stale (malformed_markers), and only the text
  // between the marker lines is compared with the render.
  if (shipped === null) {
    console.error('HEADERS_STALE reason=missing ship=' + headersPath +
      ' owner=build-owner action=return_to_build_owner');
    return 1;
  }
  const marked: HeadersRegion | null | { malformed: string } = (() => {
    try {
      return readHeadersRegion(shipped, headersPath);
    } catch (error) {
      return { malformed: (error as Error).message };
    }
  })();
  if (marked === null) {
    console.error('HEADERS_STALE reason=no_region ship=' + headersPath +
      ' owner=build-owner action=return_to_build_owner');
    return 1;
  }
  if ('malformed' in marked) {
    console.error('HEADERS_STALE reason=malformed_markers detail=' + marked.malformed +
      ' ship=' + headersPath + ' owner=build-owner action=return_to_build_owner');
    return 1;
  }
  // renderHeaders wraps the region in the marker lines; the shipped region is
  // the text between them.
  const expectedInner = expectedRegion.slice(
    REGION_BEGIN.length + 1,
    expectedRegion.length - (REGION_END.length + 1),
  );
  const drift = firstRegionDrift(expectedInner, marked.region);
  if (drift !== null) {
    console.error('HEADERS_STALE reason=drift ' +
      (drift.header !== null ? 'header=' + drift.header : 'line=' + drift.line) +
      ' ship=' + headersPath + ' owner=build-owner action=return_to_build_owner');
    return 1;
  }
  try {
    checkHeadersRegion(shipped, expectedRegion, path.join(project, 'public'));
  } catch (error) {
    console.error('verify-csp-freshness: ' + (error as Error).message);
    return 1;
  }
  return 0;
}

if (import.meta.main) {
  process.exit(run(process.argv.slice(2)));
}
