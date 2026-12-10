#!/usr/bin/env bun

// dilutor-fit.ts: the research finalize fit producer (dilutor-fit plan D2).
// Three modes over one bound input: --preview runs the caller-stated page
// selection (--pages plan draws the pages network-plan will emit with its
// final titles; the default recorded keeps the recorded sitemaps —
// replan-fit-selection) and
// writes the pages, citations and binding the
// judgment reads; --freeze turns a fit-judgments.json into the schema-validated
// dilutor-eligibility.json bound to that input; --check names whether the
// artifact is absent, stale on one binding axis, or invalid. The script never
// judges: it validates exact page coverage and that every eligible URL is a
// frozen citation, and it writes nothing the binding does not cover.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import {
  selectFitSites,
  drawSeedHash,
  readPlanCitations,
  type DrawPreview,
  type FitPageSource
} from '../../_shared/scripts/site-draws';
import {
  assertFitCurrent,
  buildEligibilityFile,
  configHash,
  fitInput,
  loadDilutorEligibility,
  missingClientLinkWords,
  staleAxis,
  type ClientLinkWord,
  type EligibilityFile,
  type FitInput,
  type FitJudgments
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import type { NetworkLedger, SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { resolveRepoPathArg } from './path-args';

declare const Bun: { argv: string[] };

type Mode = 'preview' | 'freeze' | 'check';

interface CliArgs {
  mode: Mode;
  networkConfig: string;
  outputDir: string;
  pages: FitPageSource;
  out?: string;
  judgments?: string;
  now?: string;
}

const ARTIFACT_NAME = 'dilutor-eligibility.json';
const USAGE = 'usage: dilutor-fit.ts --preview|--freeze|--check --network-config <path> --output-dir <00-network path> '
  + '[--pages <plan|recorded>] [--out <fit-input path>] [--judgments <fit-judgments path>] [--now <iso>]\n';
const FLAGS = new Set(['--network-config', '--output-dir', '--pages', '--out', '--judgments', '--now']);
const PAGE_SOURCES: FitPageSource[] = ['plan', 'recorded'];
const MODES: Mode[] = ['preview', 'freeze', 'check'];

function parseArgs(argv: string[]): CliArgs {
  const flags = new Map<string, string>();
  const modes: Mode[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const mode = MODES.find((candidate) => arg === '--' + candidate);
    if (mode !== undefined) {
      modes.push(mode);
      continue;
    }
    if (!FLAGS.has(arg)) throw new Error('unknown argument ' + arg);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) throw new Error('missing value for ' + arg);
    flags.set(arg, value);
    index += 1;
  }
  if (modes.length !== 1) throw new Error('exactly one of --preview, --freeze or --check is required');
  for (const flag of ['--network-config', '--output-dir']) {
    if (!flags.has(flag)) throw new Error('missing required flag ' + flag);
  }
  const mode = modes[0];
  if (mode === 'preview' && !flags.has('--out')) throw new Error('missing required flag --out');
  if (mode === 'freeze' && !flags.has('--judgments')) throw new Error('missing required flag --judgments');
  const pages = flags.get('--pages') ?? 'recorded';
  if (!PAGE_SOURCES.includes(pages as FitPageSource)) {
    throw new Error('--pages must be one of ' + PAGE_SOURCES.join(', '));
  }
  // provider-path-resolve: every present path flag resolves once here, so
  // the script reads the same inputs from any working directory and a
  // leading '..' escape is refused at parse.
  for (const flag of ['--network-config', '--output-dir', '--out', '--judgments']) {
    const value = flags.get(flag);
    if (value !== undefined) flags.set(flag, resolveRepoPathArg(flag, value));
  }
  return {
    mode,
    networkConfig: flags.get('--network-config') ?? '',
    outputDir: flags.get('--output-dir') ?? '',
    pages: pages as FitPageSource,
    ...(flags.has('--out') ? { out: flags.get('--out') ?? '' } : {}),
    ...(flags.has('--judgments') ? { judgments: flags.get('--judgments') ?? '' } : {}),
    ...(flags.has('--now') ? { now: flags.get('--now') ?? '' } : {})
  };
}

export interface BoundFitInput {
  networkId: string;
  preview: DrawPreview;
  input: FitInput;
}

// The artifact root is the parent of the output directory; the ledger is read
// when the caller names an existing one, absent for a fresh network.
export async function boundFitInput(
  networkConfig: string,
  outputDir: string,
  ledgerPath: string,
  pages: FitPageSource
): Promise<BoundFitInput> {
  const configRaw: unknown = JSON.parse(readFileSync(networkConfig, 'utf8'));
  const raw = configRaw as SatelliteNetworkConfig & {
    dilutor_count_range?: { min: number; max: number };
    per_site_overrides?: SatelliteNetworkConfig['per_site_overrides'];
  };
  // Same D2 default build-pools' parity gate previews under: a config that never
  // provisioned dilutors or overrides draws zero counts and no overrides. The
  // binding still hashes the file's bytes.
  const config = {
    ...raw,
    dilutor_count_range: raw.dilutor_count_range ?? { min: 0, max: 0 },
    per_site_overrides: raw.per_site_overrides ?? []
  } as SatelliteNetworkConfig & { dilutor_count_range: { min: number; max: number } };
  const artifactRoot = dirname(outputDir);
  const ledger = existsSync(ledgerPath) ? (JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger) : null;
  const preview = await selectFitSites({
    config,
    // update-cycle-seed: the update preview draws under the ledger's recorded
    // config_hash once a ledger exists; only a ledger-less run seeds live.
    config_hash: drawSeedHash(ledger, configHash(configRaw), ledgerPath),
    artifact_root: artifactRoot,
    ledger
  }, pages);
  const citationsPath = join(artifactRoot, '00-network', 'citations.json');
  const citations = readPlanCitations(citationsPath);
  return {
    networkId: config.network_id,
    preview,
    input: fitInput(configRaw, preview, citations, readFileSync(citationsPath), pages)
  };
}

export function writeJsonFile(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmpPath = path + '.tmp-' + process.pid;
  writeFileSync(tmpPath, stableJsonForHash(value as never), 'utf8');
  renameSync(tmpPath, path);
}

function assertPreviewUsable(preview: DrawPreview): void {
  const undrawn = preview.sites.filter((site) => site.status === 'failed' || site.status === 'blocked');
  if (preview.status === 'certified' && preview.run_failures.length === 0 && undrawn.length === 0) return;
  const detail = [
    ...preview.missing_inputs,
    ...preview.run_failures.map((failure) => failure.code + ': ' + failure.detail),
    ...undrawn.map((site) => site.site_id + ': ' + (site.failure === undefined
      ? site.status
      : site.failure.code + ': ' + site.failure.detail))
  ].join('; ');
  throw new Error('HALT: DILUTOR_FIT_PREVIEW_FAILED: ' + (detail.length === 0 ? preview.status : detail));
}

function readJudgments(path: string): FitJudgments {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch (error) {
    throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + path + ': ' + (error as Error).message);
  }
  const pages = value !== null && typeof value === 'object' ? (value as { pages?: unknown }).pages : undefined;
  if (!Array.isArray(pages)) {
    throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + path + ': expected an object with a pages array');
  }
  const rawLinks = value !== null && typeof value === 'object' ? (value as { client_links?: unknown }).client_links : undefined;
  let clientLinks: ClientLinkWord[] | undefined;
  if (rawLinks !== undefined) {
    if (!Array.isArray(rawLinks)) {
      throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: ' + path + ': client_links must be an array');
    }
    clientLinks = rawLinks.map((entry, index) => {
      const record = entry as { site_id?: unknown; anchor_text?: unknown; reason?: unknown } | null;
      const text = (field: unknown): string => (typeof field === 'string' ? field : '');
      const siteId = record !== null && typeof record === 'object' ? text(record.site_id) : '';
      if (siteId.length === 0) {
        throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: client_links[' + index + '] needs site_id, anchor_text and reason');
      }
      return { site_id: siteId, anchor_text: text(record?.anchor_text), reason: text(record?.reason) };
    });
  }
  return {
    ...(clientLinks === undefined ? {} : { client_links: clientLinks }),
    pages: pages.map((entry, index) => {
      const record = entry as { site_id?: unknown; slug?: unknown; eligible?: unknown } | null;
      const siteId = record !== null && typeof record === 'object' && typeof record.site_id === 'string' ? record.site_id : '';
      const slug = record !== null && typeof record === 'object' && typeof record.slug === 'string' ? record.slug : '';
      const raw = record !== null && typeof record === 'object' && Array.isArray(record.eligible) ? record.eligible : [];
      const eligible = raw.filter((url): url is string => typeof url === 'string');
      if (siteId.length === 0 || slug.length === 0 || eligible.length !== raw.length) {
        throw new Error('HALT: DILUTOR_FIT_JUDGMENTS_INVALID: pages[' + index + '] needs site_id, slug and an eligible array of URLs');
      }
      return { site_id: siteId, slug, eligible };
    })
  };
}

function writeJson(path: string, value: unknown, stdout: (chunk: string) => void): void {
  writeJsonFile(path, value);
  stdout('wrote ' + path + '\n');
}

async function runCheck(args: CliArgs, stdout: (chunk: string) => void): Promise<number> {
  const artifactPath = join(args.outputDir, ARTIFACT_NAME);
  if (!existsSync(artifactPath)) {
    stdout('MISSING ' + ARTIFACT_NAME + '\n');
    return 1;
  }
  let file: EligibilityFile;
  try {
    file = loadDilutorEligibility(artifactPath);
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    stdout('INVALID ' + error.message + '\n');
    return 1;
  }
  const bound = await boundFitInput(args.networkConfig, args.outputDir, join(dirname(args.networkConfig), 'ledger.json'), args.pages);
  // replan-fit-selection: a plan-selection check certifies the whole
  // prospective preview before hashing; a failed draw halts naming the site
  // instead of reporting STALE or OK on recorded bytes.
  if (args.pages === 'plan') assertPreviewUsable(bound.preview);
  const axis = staleAxis(file, {
    configHash: bound.input.binding.config_sha256,
    pagesHash: bound.input.binding.pages_sha256,
    citationsSha256: bound.input.binding.citations_sha256
  });
  if (axis !== null) {
    stdout('STALE ' + axis + '\n');
    return 1;
  }
  // A plan-source check also requires the chosen link words; redoing the fit
  // step (preview, judge, freeze) clears this.
  if (args.pages === 'plan') {
    const missingWords = missingClientLinkWords(bound.input.client_link_sites ?? [], file);
    if (missingWords.length > 0) {
      stdout('MISSING_WORDS ' + missingWords.join(' ') + '\n');
      return 1;
    }
  }
  stdout('OK ' + file.pages.length + ' pages\n');
  return 0;
}

export async function main(
  argv: string[],
  stdout: (chunk: string) => void,
  stderr: (chunk: string) => void
): Promise<number> {
  let args: CliArgs;
  try {
    args = parseArgs(argv);
  } catch (error) {
    if ((error as Error).message.startsWith('HALT: ')) {
      stderr((error as Error).message + '\n');
      return 1;
    }
    stderr(USAGE);
    stderr('error: ' + (error as Error).message + '\n');
    return 2;
  }
  try {
    if (args.mode === 'check') return await runCheck(args, stdout);
    const bound = await boundFitInput(args.networkConfig, args.outputDir, join(dirname(args.networkConfig), 'ledger.json'), args.pages);
    assertPreviewUsable(bound.preview);
    if (args.mode === 'preview') {
      writeJson(args.out as string, bound.input, stdout);
      return 0;
    }
    const file = buildEligibilityFile(
      readJudgments(args.judgments as string),
      bound.input,
      args.now ?? new Date().toISOString(),
      bound.networkId
    );
    writeJson(join(args.outputDir, ARTIFACT_NAME), file, stdout);
    return 0;
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('HALT: ')) throw error;
    stderr(error.message + '\n');
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main(
    Bun.argv.slice(2),
    (chunk) => process.stdout.write(chunk),
    (chunk) => process.stderr.write(chunk)
  ));
}
