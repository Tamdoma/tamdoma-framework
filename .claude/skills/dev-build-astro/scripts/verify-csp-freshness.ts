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
 * A mismatch means a contribution changed after the build: the built evidence
 * is stale and the site returns to the build owner. Exit 1 prints CSP_STALE
 * with recorded/current fingerprints. Exit 0 means the build still represents
 * the current inputs (or the site carries neither inputs nor a recorded CSP
 * block). Exit 2 is usage error; unreadable inputs exit 1 with the file named.
 *
 * Usage:
 *   bun verify-csp-freshness.ts --project <root> --dist-root <dist> \
 *     [--analytics <analytics-config.yaml>] [--forms <forms.yaml>] \
 *     [--font-delivery <_font-delivery.json>] [--embed <note.json>]...
 *
 * Supply the same contribution inputs the pre-build write-policy.ts run used;
 * flags absent there stay absent here.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { CspPolicyFile } from '../../_shared/libraries/csp/compile';
import {
  collectContributions,
  toPolicyFile,
  type ContributionInputs,
} from '../../_shared/libraries/csp/scripts/write-policy';

interface Args {
  project: string | null;
  distRoot: string | null;
  analytics: string | null;
  forms: string | null;
  fontDelivery: string | null;
  embeds: string[];
}

const FLAG_MAP: Record<string, 'analytics' | 'forms' | 'fontDelivery'> = {
  '--analytics': 'analytics',
  '--forms': 'forms',
  '--font-delivery': 'fontDelivery',
};

function parseArgs(argv: string[]): Args {
  const args: Args = {
    project: null,
    distRoot: null,
    analytics: null,
    forms: null,
    fontDelivery: null,
    embeds: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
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
      'usage: verify-csp-freshness.ts --project <root> --dist-root <dist> [--analytics <path>] [--forms <path>] [--font-delivery <path>] [--embed <path>]...',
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
    fontDelivery: args.fontDelivery,
    embeds: args.embeds,
  };
  const hasInputs =
    inputs.analytics !== null || inputs.forms !== null ||
    inputs.fontDelivery !== null || inputs.embeds.length > 0;

  let recorded: RecordedCsp;
  try {
    recorded = readRecordedCsp(distRoot);
  } catch (error) {
    console.error('CSP_STALE reason=record_unreadable detail=' + (error as Error).message +
      ' owner=build-owner action=return_to_build_owner');
    return 1;
  }

  // No inputs and no recorded block: nothing was ever compiled — fresh.
  if (!hasInputs && !recorded.present) {
    return 0;
  }
  if (!recorded.present) {
    console.error('CSP_STALE reason=no_recorded_csp detail=inputs exist but ' +
      distRoot + '/.build-origin.json carries no csp block ' +
      'owner=build-owner action=return_to_build_owner');
    return 1;
  }

  let policy: CspPolicyFile;
  try {
    policy = toPolicyFile(collectContributions(inputs));
  } catch (error) {
    console.error('verify-csp-freshness: ' + (error as Error).message);
    return 1;
  }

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
  return 0;
}

if (import.meta.main) {
  process.exit(run(process.argv.slice(2)));
}
