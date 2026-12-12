#!/usr/bin/env bun
// network-plan.ts: satellite network plan loop (plan D3 + D12 integration).
// For every site in affectedSites (config order) it runs the producers:
// persona (generatePersona), sitemap (generateSitemap), schema (renderSiteSchema),
// link allocation (allocateSiteLinks) and image slots (planImageSlots).
// Every
// output is written to a <target>.plan-tmp file and renamed into place. One
// 'network-plan' phase_log entry is appended per run; a halt mid-loop appends a
// 'failed' entry naming the site and exits non-zero. A rerun re-derives
// everything, so resume is a rerun.
//
// Usage: bun network-plan.ts --config <path> --control-root <dir> --artifact-root <dir> [--now <iso>] [--preview]

import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import {
  assertValidSatelliteConfig,
  updateNetworkLedger,
  type NetworkLedger,
  type PhaseLogEntry,
  type PlanConfig
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { networkPoolPaths, effectiveSiteGeography, type SiteGeography } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import {
  affectedSites,
  effectiveIdeas,
  openCycleSite,
  type CycleIdea,
  type UpdateCycle
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { currentSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { networkLiveStatus } from '../../../workspaces/seo/satellite-network/lib/deployed-set';
import { loadTopicOwnership, TOPIC_OWNERSHIP_FILENAME } from '../../../workspaces/seo/satellite-network/lib/topic-ownership';
import { forecastContent } from '../../write-satellite-content/scripts/forecast-content';
import { bodyLinks, isClientDomain, parseMarkdownDocument, urlHost } from '../../write-satellite-content/scripts/content-weaver-contract';
import { canonicalHostname, effectiveSiteDomain, siteAddress } from '../../dev-cf-domain-purchase/libraries/domain-purchase-core';
import {
  assertIdentityPoolFits,
  generatePersona,
  type BlacklistCell,
  type EditorialIdentity,
  type Persona,
  type PersonaCell
} from '../../arch-define-entity/scripts/generate-persona';
import { assertPoolPathsExist } from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import {
  applyIdeaDecisions,
  drawSeedHash,
  isPlanRecorded,
  previewSiteDraws,
  projectEmittedTitles,
  readPlanCitations,
  type SiteDrawResult
} from '../../_shared/scripts/site-draws';
import { loadSitemap, parseSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { loadPersona, parsePersona } from '../../arch-define-entity/scripts/persona-contract';
import { loadDilutors, loadLinkPlan, parseDilutors, parseLinkPlan } from './link-plan-contract';
import {
  admitDilutorUrls,
  dilutorsUrlSet,
  eligibleBySlug,
  loadDilutorEligibility,
  maySiteTakeUrl,
  missingClientLinkWords,
  pagesHash,
  projectedDilutorTally,
  staleAxis,
  type EligibilityFile,
  type ExpectedFit
} from './dilutor-contract';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import {
  designPlanInputsDoc,
  hasSitePackage,
  isDesignRequestConsumed,
  planInputsDiffer,
  readDesignPlanInputsRecord,
  SITE_PACKAGE_DIR
} from '../../_shared/libraries/site-design';
import {
  renderSiteSchema,
  identityBindingHash,
  type EntityIntake,
  type Sitemap
} from './schema-mapper';
import {
  allocateDilutors,
  allocateEligibleDilutors,
  allocateSiteLinks,
  applyDilutorSwaps,
  assignSiteAnchors,
  hashOrder,
  listedClientLinkSites,
  placementInputs,
  planSitePlacements,
  readRecordedDilutorFits,
  type AnchorDistribution,
  type AnchorType,
  type DilutorSwap,
  type DilutorsFile,
  type FrozenCitation,
  type LinkPlanFile,
  type RecordedDilutorFit,
  type SitePlacement,
  type SitePlacementResult
} from './link-allocator';
import { planImageSlots } from './slot-planner';
import { assertControlRoot, siteSeed } from './init';
import { drawableContactPairs, type SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

export interface PlanCli {
  config: string;
  controlRoot: string;
  artifactRoot: string;
  now?: string;
  preview?: boolean;
}

const USAGE = 'bun network-plan.ts --config <path> --control-root <dir> --artifact-root <dir> [--now <iso>] [--preview]';
const TMP_SUFFIX = '.plan-tmp';

// predeploy-replan-route: a test hook that fires at one commit boundary
// ('cycle-drop', 'rename:<siteId>', 'rename-file:<siteId>:<relPath>',
// 'rename-tmp:<siteId>:<relPath>', 'choices-delete', 'phase-entries',
// 'ledger-write', 'ledger-mutation:<boundary>') so an interrupted-run
// recovery path is exercisable. Production never installs a probe.
let planKillProbe: ((point: string) => void) | null = null;
export function setPlanKillProbe(fn: ((point: string) => void) | null): void {
  planKillProbe = fn;
}
function planKillPoint(point: string): void {
  planKillProbe?.(point);
}

interface ProviderRecord {
  name: string;
  website: { value: string };
}

interface ProvidersFile {
  geographies: Array<{ target_city: string; providers: ProviderRecord[] }>;
}

// The landed config file carries these sections; the PlanConfig type predates
// them, so plan validates with assertValidSatelliteConfig then reads them here.
interface PlanConfigFull extends PlanConfig {
  client: PlanConfig['client'] & { name: string; primary_site: string; expert_name?: string; expert_title?: string };
  sites: Array<PlanConfig['sites'][number] & { entity_intake?: EntityIntake; business_name_override?: string }>;
  anchor_distribution: AnchorDistribution;
  dilutor_count_range: { min: number; max: number };
}

// Identity pool lives in the arch-define-entity skill data dir, resolved
// file-relative for the same reason as personaNamePoolDir.
const entitySkillData = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'arch-define-entity',
  'data'
);

// networkPoolPaths resolves the persona name pool through repoRoot(); plan is a
// repo script, so pin the same directory file-relative to keep test sandboxes
// and spawned runs identical to production.
const personaNamePoolDir = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'arch-define-entity',
  'data',
  'name-pools'
);

function planPoolPaths(artifactRoot: string, geography: SiteGeography) {
  return { ...networkPoolPaths(artifactRoot, geography), name_pool_dir: personaNamePoolDir };
}

function halt(code: string, detail: string): never {
  throw new Error('HALT: ' + code + ': ' + detail);
}

function readJsonFile<T>(path: string, code: string): T {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch (error) {
    halt(code, path + ': ' + (error as Error).message);
  }
}

// sha256 of every pool file's raw bytes, keyed on the path relative to 00-network/pools.
function poolHashes(poolsDir: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string): void => {
    if (!existsSync(dir)) return;
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (statSync(full).isFile()) out[relative(poolsDir, full).split(sep).join('/')] = sha256(readFileSync(full));
    }
  };
  walk(poolsDir);
  return out;
}

interface EffectiveSite {
  site_id: string;
  site_type: SiteType;
  target_city: string;
  region: string;
  entity_intake: EntityIntake | null;
  business_name_override: string | undefined;
  domain_name: string;
}

function effectiveSite(config: PlanConfigFull, ledger: NetworkLedger, siteId: string): EffectiveSite {
  const site = config.sites.find((entry) => entry.site_id === siteId);
  if (site === undefined) halt('PLAN_SITE_NOT_IN_CONFIG', siteId);
  const override = config.per_site_overrides.find((entry) => entry.site_id === siteId)?.overrides;
  const geography = effectiveSiteGeography(config, siteId);
  return {
    site_id: siteId,
    site_type: (override?.site_type ?? site.site_type) as SiteType,
    target_city: geography.city,
    region: geography.region,
    entity_intake: site.entity_intake ?? null,
    business_name_override: site.business_name_override,
    domain_name: siteAddress(config, ledger, siteId)
  };
}

// applied dilutor_refresh outcomes become in-memory swaps over the freshly built files.
function collectSwaps(ideas: CycleIdea[]): DilutorSwap[] {
  const swaps: DilutorSwap[] = [];
  for (const entry of ideas) {
    if (entry.idea.kind === 'dilutor_refresh' && entry.outcome.status === 'applied') {
      swaps.push({
        page_slugs: entry.outcome.slugs,
        replace_url: entry.idea.replace_url,
        dilutor_url: entry.outcome.dilutor_url
      });
    }
  }
  return swaps;
}

interface PeerPlanState {
  sitemap: Sitemap;
  personaCell: BlacklistCell;
  identityId: string | null;
}

// Peer personas may be schema 1.0.0, which has no editorial_identity.
interface PeerPersona {
  brand_archetype: Persona['brand_archetype'];
  temperament: Persona['temperament'];
  editorial_identity?: EditorialIdentity;
}

interface AffectedPlanState {
  site: EffectiveSite;
  geography: SiteGeography;
  seed: string;
  personaTmpPath: string;
  personaLogTmpPath: string;
  personaDoc: Persona;
  drawnSitemap: Sitemap;
  sitemap: Sitemap;
  aboutTitle?: string;
  emittedSlugs: Set<string>;
  fitBySlug: Map<string, RecordedDilutorFit[]>;
  swaps: DilutorSwap[];
  snapshot: { tree_root: string } | null;
}

function siteRoot(artifactRoot: string, siteId: string): string {
  return join(artifactRoot, siteId);
}

function peerState(ledger: NetworkLedger, artifactRoot: string, siteId: string): PeerPlanState {
  const root = siteRoot(artifactRoot, siteId);
  const personaPath = join(root, '01-persona', 'persona.json');
  const sitemapPath = join(root, '03-ia', 'sitemap.json');
  const missing = [personaPath, sitemapPath].filter((path) => !existsSync(path));
  if (missing.length > 0) halt('PLAN_PEER_INPUT_MISSING', siteId + ': ' + missing.join(', '));
  const persona = readJsonFile<PeerPersona>(personaPath, 'PLAN_PEER_INPUT_MISSING');
  const sitemap: Sitemap = loadSitemap(sitemapPath);
  return {
    sitemap,
    personaCell: { brand_archetype: persona.brand_archetype, temperament: persona.temperament },
    identityId: persona.editorial_identity?.identity_id ?? null
  };
}

interface StagedFile {
  relPath: string;
  absPath: string;
  bytes: Buffer;
}

function canonical(value: unknown): string {
  return stableJsonForHash(value as never);
}

// recorded-pair-rederive: the masked-compare strips generated_at and every
// verified_at at any depth, array order kept, so a rerun under a different
// --now compares semantic content only.
function maskPlanTimestamps(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(maskPlanTimestamps);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => key !== 'generated_at' && key !== 'verified_at')
        .map(([key, entry]) => [key, maskPlanTimestamps(entry)])
    );
  }
  return value;
}

function planPairEquals(derived: LinkPlanFile, recorded: LinkPlanFile, derivedDilutors: DilutorsFile, recordedDilutors: DilutorsFile): boolean {
  return canonical(maskPlanTimestamps(derived)) === canonical(maskPlanTimestamps(recorded))
    && canonical(maskPlanTimestamps(derivedDilutors)) === canonical(maskPlanTimestamps(recordedDilutors));
}

function readJsonAt(root: string, relPath: string): unknown | null {
  const path = join(root, relPath);
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

// (G2) Drift halt: every file plan writes is compared with its snapshot copy.
// Snapshot-covered pages must be unchanged, apart from recorded dilutor swaps.
function checkDrift(
  siteId: string,
  treeRoot: string,
  staged: StagedFile[],
  drawnCount: number,
  emittedSlugs: Set<string>,
  swaps: DilutorSwap[]
): void {
  const drift = (relPath: string, page: string, why: string): never =>
    halt('PLAN_DRIFT', siteId + ': ' + relPath + ': ' + page + ': ' + why);
  for (const file of staged) {
    const previous = readJsonAt(treeRoot, file.relPath);
    if (previous === null) continue; // file not covered by this revision
    const current = JSON.parse(file.bytes.toString('utf8')) as Record<string, unknown>;
    if (file.relPath === '03-ia/sitemap.json') {
      const snapPages = parseSitemap(previous, join(treeRoot, file.relPath)).pages;
      const newPages = (current as unknown as Sitemap).pages;
      const snapDrawnCount = snapPages.filter((page) => !emittedSlugs.has(page.slug)).length;
      if (snapDrawnCount !== drawnCount) {
        drift(file.relPath, '(drawn set)', 'drawn page count ' + drawnCount + ' != snapshot ' + snapDrawnCount);
      }
      snapPages.forEach((page, index) => {
        const next = newPages[index];
        if (next === undefined || canonical(next) !== canonical(page)) {
          drift(file.relPath, page.slug, 'page entry changed or missing');
        }
      });
      newPages.slice(snapPages.length).forEach((page) => {
        if (!emittedSlugs.has(page.slug)) drift(file.relPath, page.slug, 'unrecorded page appended');
      });
      continue;
    }
    if (file.relPath === '04-content/link-plan.json') continue;
    if (file.relPath === '02-schema/schema.json' || file.relPath === '06-images/slot-plan.json') {
      const snapshot = previous;
      const snapPages = (snapshot as { pages: Record<string, unknown> | Array<{ slug: string }> }).pages;
      const newPages = current.pages as Record<string, unknown> | Array<{ slug: string }>;
      const snapEntries: Array<[string, unknown]> = Array.isArray(snapPages)
        ? snapPages.map((entry) => [entry.slug, entry])
        : Object.entries(snapPages);
      const newIndex = new Map<string, unknown>(Array.isArray(newPages)
        ? newPages.map((entry) => [entry.slug, entry])
        : Object.entries(newPages));
      for (const [slug, snapEntry] of snapEntries) {
        const next = newIndex.get(slug);
        if (next === undefined || canonical(next) !== canonical(snapEntry)) {
          drift(file.relPath, slug, 'page entry changed or missing');
        }
      }
      continue;
    }
    if (file.relPath === '04-content/dilutors.json') {
      const snapFile = parseDilutors(previous, join(treeRoot, file.relPath));
      // Normalise the snapshot copy through the same recorded swaps so a
      // re-applied dilutor_refresh compares equal; verified_at is excluded
      // because it is a stamping field.
      const snapNormalized = applyDilutorSwaps(
        { schema_version: '0.2.0', site_id: siteId, site_placement: 'home', mode: 'production', generated_at: '', client_url: '', total_pages: 1, anchor_summary: { branded: 0, partial_match: 0, naked: 0, exact_match: 0 }, pages: [] },
        snapFile,
        swaps
      ).dilutors;
      const strip = (entries: Array<{ url: string; title: string; source: string }>) =>
        entries.map((entry) => ({ url: entry.url, title: entry.title, source: entry.source }));
      const snapBySlug = new Map(snapNormalized.pages.map((page) => [page.slug, strip(page.dilutors)]));
      const newBySlug = new Map((current as unknown as DilutorsFile).pages.map((page) => [page.slug, strip(page.dilutors)]));
      for (const [slug, entries] of snapBySlug) {
        const next = newBySlug.get(slug);
        if (next === undefined || canonical(next) !== canonical(entries)) {
          drift(file.relPath, slug, 'dilutor entries changed beyond recorded swaps');
        }
      }
      continue;
    }
    if (canonical(current) !== canonical(previous)) {
      drift(file.relPath, siteId, 'file content changed');
    }
  }
}

// The fit artifact keyed by site, then by that site's slug; array order is the
// judged order. A fresh plan allocates each affected site from its own entry.
function eligibilityForSites(file: EligibilityFile, siteIds: string[]): Map<string, Map<string, string[]>> {
  const byKey = eligibleBySlug(file);
  return new Map(siteIds.map((siteId) => [
    siteId,
    new Map([...byKey.entries()]
      .filter(([key]) => key.startsWith(siteId + '/'))
      .map(([key, urls]) => [key.slice(siteId.length + 1), [...urls]]))
  ]));
}

// Update runs keep the live file verbatim: every drawn page retains the
// dilutors its first plan recorded. Absent or invalid halts with the stop code.
function preservedDilutors(root: string, siteId: string): DilutorsFile {
  const path = join(root, '04-content', 'dilutors.json');
  try {
    return loadDilutors(path);
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    halt(error.code, siteId + ': ' + error.message);
  }
}

// The top-level keys the evidence schema lists, resolved from the skills
// tree at runtime so the cleanup cannot drift from the schema it satisfies.
function evidenceSchemaKeys(): Set<string> {
  const schemaPath = join(
    dirname(fileURLToPath(import.meta.url)),
    '..', '..', 'write-satellite-content', 'data', 'page-evidence.schema.json'
  );
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8')) as { properties?: Record<string, unknown> };
  return new Set(Object.keys(schema.properties ?? {}));
}

// An update run's retained-evidence cleanup, staged in memory: every
// existing evidence file in the site root loses the top-level keys the
// schema does not list. A file that does not parse as a JSON object is
// left untouched for finalize to refuse as today.
function stagedEvidenceCleanups(root: string, keys: Set<string>): Array<{ absPath: string; bytes: Buffer }> {
  const dir = join(root, '04-content', 'evidence');
  if (!existsSync(dir)) return [];
  const cleanups: Array<{ absPath: string; bytes: Buffer }> = [];
  for (const name of readdirSync(dir).filter((entry) => entry.endsWith('.json')).sort()) {
    const absPath = join(dir, name);
    let doc: unknown;
    try {
      doc = JSON.parse(readFileSync(absPath, 'utf8')) as unknown;
    } catch {
      continue;
    }
    if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) continue;
    const cleaned = Object.fromEntries(Object.entries(doc as Record<string, unknown>).filter(([key]) => keys.has(key)));
    if (Object.keys(cleaned).length === Object.keys(doc as Record<string, unknown>).length) continue;
    cleanups.push({ absPath, bytes: Buffer.from(JSON.stringify(cleaned, null, 2) + '\n', 'utf8') });
  }
  return cleanups;
}

// The recorded link plan an update run keeps: the deployed snapshot's copy
// when the snapshot tree holds one, else the site root's saved file.
function keptLinkPlanPath(root: string, snapshotTreeRoot: string | null): string {
  const snapshotPath = snapshotTreeRoot === null ? null : join(snapshotTreeRoot, '04-content', 'link-plan.json');
  return snapshotPath !== null && existsSync(snapshotPath) ? snapshotPath : join(root, '04-content', 'link-plan.json');
}

async function appendPlanEntries(ledgerPath: string, entries: PhaseLogEntry[]): Promise<void> {
  // Kill points before and inside the ledger write: a writer killed between
  // the last artifact rename and this append, or holding the lock mid
  // mutation, both leave rerun-ready states (the second behind the stale
  // lock the skill documents).
  planKillPoint('ledger-write');
  await updateNetworkLedger(ledgerPath, (ledger) => {
    planKillPoint('ledger-mutation:phase-entries');
    return { ...ledger, phase_log: [...ledger.phase_log, ...entries] };
  });
}

interface PlanResult {
  // The calculated plan staged as byte lists; nothing renamed yet.
  stagedBySite: Array<{ siteId: string; staged: StagedFile[] }>;
  // Retained-evidence cleanups staged with the plan; the caller writes them
  // in the commit phase after the staged renames, update runs only.
  evidenceCleanups: Array<{ absPath: string; bytes: Buffer }>; 
  outputHash: string;
  // Sites whose refused working_title drew a name on a cycle-free ledger.
  nameDraws: Array<{ site_id: string; reason: string; name: string }>;
  // The eligibility binding axis that refuses the run; the preview reports
  // it as the waiting links instead of halting on it.
  fitStaleAxis: string | null;
}

export async function runPlan(cli: PlanCli): Promise<string> {
  const now = cli.now ?? new Date().toISOString();
  const configRaw: unknown = JSON.parse(await readFile(cli.config, 'utf8'));
  assertValidSatelliteConfig(configRaw, cli.config);
  const config = configRaw as PlanConfigFull;
  const configHash = sha256(stableJsonForHash(configRaw as never));
  const networkId = config.network_id;
  assertControlRoot(cli.controlRoot, networkId);
  const ledgerPath = join(cli.controlRoot, 'ledger.json');
  if (!existsSync(ledgerPath)) halt('PLAN_LEDGER_MISSING', ledgerPath + ': run init first');
  const ledger = JSON.parse(await readFile(ledgerPath, 'utf8')) as NetworkLedger;
  const cycles = (ledger.update_cycles as UpdateCycle[] | undefined) ?? [];

  // predeploy-replan-route: one route on the existing run, decided by the
  // shared liveness test. A live network with no recorded cycles, or one
  // holding an unfinished deploy record, refuses before any write — no
  // scratch, no failed entry. Snapshot read errors propagate; an invalid
  // snapshot is never read as "not deployed". A live network with cycles
  // keeps today's update path; everything else replans fresh.
  const live = await networkLiveStatus(networkId, config, ledger, cli.artifactRoot);
  if (live.pendingDeploys.length > 0) {
    halt('PLAN_NETWORK_LIVE', networkId + ': ' + live.pendingDeploys.join(', ') + ' hold 09-deploy/deploy_pending.json; the next network deploy run\'s reconciliation clears this record, never replan');
  }
  if (live.live && cycles.length === 0) {
    halt('PLAN_NETWORK_LIVE', networkId + ': ' + [...live.deployed].join(', ') + ' deployed with no recorded cycle history');
  }

  // The fresh route's proposed ledger drops every early cycle record but
  // keeps withdrawn_dilutors verbatim so a withdrawn URL never returns to
  // the pick. All reads below bind the proposed ledger; the drop itself
  // commits as one ledger mutation after the calculation, before renames.
  const proposedLedger: NetworkLedger = live.live ? ledger : { ...ledger, update_cycles: [] };
  const recordedHash = typeof ledger.config_hash === 'string' ? ledger.config_hash : '<missing>';
  // Once cycle history exists the ledger hash is the seed of record and the
  // whole-config drift halt no longer applies; identity, domain and deployed
  // pages are refused where they are read. Before any cycle the ledger hash
  // still binds the live config — including a recorded plan whose early
  // cycle records the fresh route just dropped.
  const proposedCycles = (proposedLedger.update_cycles as UpdateCycle[] | undefined) ?? [];
  if (proposedCycles.length === 0 && recordedHash !== configHash) {
    halt('CONFIG_HASH_MISMATCH', ledgerPath + ': recorded ' + recordedHash + ' != config ' + configHash);
  }
  if (cycles.length > 0 && typeof ledger.config_hash !== 'string') {
    halt('LEDGER_CONFIG_HASH_INVALID', ledgerPath + ': config_hash');
  }
  const seedHash = drawSeedHash(ledger, configHash, ledgerPath);

  const affected = affectedSites(proposedLedger, config);

  const poolsDir = join(cli.artifactRoot, '00-network', 'pools');
  const pools = poolHashes(poolsDir);
  const providersPath = join(cli.artifactRoot, '00-network', 'providers.json');
  const citationsPath = join(cli.artifactRoot, '00-network', 'citations.json');
  const providers = readJsonFile<ProvidersFile>(providersPath, 'PLAN_PROVIDERS_INVALID');
  const citations = readPlanCitations(citationsPath);

  // Input hash per design: config, pool bytes, citations, providers, plus the
  // effective ideas of the planned sites. The run timestamp is a stamping
  // input and is excluded.
  const ideasInput: Record<string, CycleIdea[]> = {};
  for (const siteId of affected) ideasInput[siteId] = effectiveIdeas(proposedLedger, siteId);
  const fitPath: string = join(cli.artifactRoot, '00-network', 'dilutor-eligibility.json');
  const inputHash = sha256(stableJsonForHash({
    config: configRaw,
    pools,
    citations,
    providers,
    ideas: ideasInput,
    ...(proposedCycles.length === 0 ? {
      dilutor_eligibility_sha256: existsSync(fitPath) ? sha256(readFileSync(fitPath)) : null
    } : {})
  } as never));

  const entryFor = (status: 'completed' | 'failed', outputHash: string, deliverables: string[], error: string | null, siteId: string | null): PhaseLogEntry => ({
    phase: 'network-plan',
    site_id: siteId,
    started_at: now,
    completed_at: now,
    status,
    input_hash: inputHash,
    output_hash: outputHash,
    deliverables,
    error
  });

  // Stage dir: pass 1's personas and pass 2's in-memory stage live outside
  // the artifact tree until the commit, so a killed run leaves either the
  // old recorded files or the fully renamed new ones, never a partial set.
  const stageDir = mkdtempSync(join(tmpdir(), 'network-plan-'));
  // Idea decisions apply to the ledger the calculation saw: the real file
  // through one mutation on a run, the in-memory proposed copy on preview.
  const onLedger = cli.preview === true
    ? (mutate: (ledger: NetworkLedger) => NetworkLedger): Promise<NetworkLedger> => Promise.resolve(mutate(proposedLedger))
    : (mutate: (ledger: NetworkLedger) => NetworkLedger): Promise<NetworkLedger> => updateNetworkLedger(ledgerPath, mutate);

  try {
    const result = await planSites(
      cli,
      config,
      proposedLedger,
      affected,
      citations,
      providers,
      now,
      seedHash,
      { live: live.live, onLedger, stageDir, reportStaleAxis: cli.preview === true }
    );
    if (cli.preview === true) {
      return await planPreviewReport({
        cli,
        config,
        ledger,
        proposedLedger,
        cycles,
        live: live.live,
        affected,
        stageDir,
        result
      });
    }

    // Commit boundary 1: the fresh route's cycle drop lands before the
    // first rename so a kill between them reruns with the records already
    // gone — the same calculation, still safe to repeat.
    planKillPoint('cycle-drop');
    if (!live.live && cycles.length > 0) {
      await updateNetworkLedger(ledgerPath, (next) => {
        planKillPoint('ledger-mutation:cycle-drop');
        return { ...next, update_cycles: [] };
      });
    }

    // Commit boundary 2: staged files rename into place site by site.
    for (const { siteId, staged } of result.stagedBySite) {
      planKillPoint('rename:' + siteId);
      try {
        for (const file of staged) {
          // Kill point per staged file: a writer killed mid-set leaves some
          // files renamed and the rest recorded, the state a rerun must heal.
          planKillPoint('rename-file:' + siteId + ':' + file.relPath);
          const tmpPath = file.absPath + TMP_SUFFIX;
          await mkdir(dirname(file.absPath), { recursive: true });
          await writeFile(tmpPath, file.bytes);
          // A writer killed here leaves the written .plan-tmp beside the
          // recorded file; the rerun's fresh write overwrites it.
          planKillPoint('rename-tmp:' + siteId + ':' + file.relPath);
          await rename(tmpPath, file.absPath);
        }
      } catch (error) {
        (error as { planSiteId?: string }).planSiteId = siteId;
        throw error;
      }
    }

    // Commit boundary 2b: the staged retained-evidence cleanups land after
    // the renames. Preview and refused runs never reach here, so they
    // leave every evidence file byte-identical.
    for (const cleanup of result.evidenceCleanups) {
      const tmpPath = cleanup.absPath + TMP_SUFFIX;
      await writeFile(tmpPath, cleanup.bytes);
      await rename(tmpPath, cleanup.absPath);
    }

    // Commit boundary 3: the replan drops every planned site's recorded
    // update-choices directory with its cycle history.
    planKillPoint('choices-delete');
    if (!live.live) {
      for (const siteId of affected) {
        rmSync(join(cli.artifactRoot, siteId, '04-content', 'update-choices'), { recursive: true, force: true });
      }
    }

    // Commit boundary 4: a skipped name-draw entry per drawing site, then
    // one completed plan entry per covered site, which stays last. Per-site
    // entries mean a later subset run cannot clear an excluded site's
    // failure; an empty covered set appends only the name draws.
    planKillPoint('phase-entries');
    await appendPlanEntries(ledgerPath, [
      ...result.nameDraws.map((draw): PhaseLogEntry => ({
        phase: 'network-plan-name-draw',
        site_id: draw.site_id,
        started_at: now,
        completed_at: now,
        status: 'skipped',
        input_hash: inputHash,
        output_hash: '',
        deliverables: [],
        error: draw.reason + '; drew "' + draw.name + '"'
      })),
      ...result.stagedBySite.map(({ siteId, staged }) => entryFor('completed', result.outputHash, staged.map((file) => file.absPath), null, siteId))
    ]);
    return ledgerPath;
  } catch (error) {
    if (cli.preview === true) throw error;
    const siteId = (error as { planSiteId?: string }).planSiteId ?? null;
    const details = (error as { details?: unknown }).details;
    const errorText = (error as Error).message + (details === undefined ? '' : ' ' + JSON.stringify(details));
    try {
      await appendPlanEntries(ledgerPath, [entryFor('failed', '', [], errorText, siteId)]);
    } catch {
      // a ledger that cannot accept the failed entry still surfaces the original halt
    }
    throw error;
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }
}

// The preview report: plain text, no money. One site block per planned
// site — name, address and the page-set diff against the recorded sitemap
// — then the content redo forecast against the staged plan files, the
// links waiting on a stale eligibility binding, and the early update
// records the fresh run would drop. 'result: no change' when the staged
// bytes mask-compare equal to the recorded ones and nothing else differs.
interface PreviewReportArgs {
  cli: PlanCli;
  config: PlanConfigFull;
  ledger: NetworkLedger;
  proposedLedger: NetworkLedger;
  cycles: UpdateCycle[];
  live: boolean;
  affected: string[];
  stageDir: string;
  result: PlanResult;
}

function maskedBytesEqual(staged: Buffer, recorded: Buffer): boolean {
  const unmask = (bytes: Buffer): unknown => {
    try {
      return maskPlanTimestamps(JSON.parse(bytes.toString('utf8')));
    } catch {
      return bytes.toString('utf8');
    }
  };
  return canonical(unmask(staged)) === canonical(unmask(recorded));
}

async function planPreviewReport(args: PreviewReportArgs): Promise<string> {
  const { cli, config, ledger, proposedLedger, cycles, live, affected, stageDir, result } = args;
  const lines: string[] = ['route: ' + (live ? 'update' : 'fresh')];
  let changed = false;

  const stagedBySiteId = new Map(result.stagedBySite.map((entry) => [entry.siteId, entry.staged]));
  for (const siteId of affected) {
    const staged = stagedBySiteId.get(siteId) ?? [];
    const root = siteRoot(cli.artifactRoot, siteId);
    const stagedFor = (relPath: string): Buffer | undefined => staged.find((file) => file.relPath === relPath)?.bytes;
    const recordedFor = (relPath: string): Buffer | null => {
      const abs = join(root, relPath);
      return existsSync(abs) ? readFileSync(abs) : null;
    };

    const personaBytes = stagedFor('01-persona/persona.json');
    const recordedPersonaBytes = recordedFor('01-persona/persona.json');
    const drawnName = personaBytes === undefined
      ? '<unknown>'
      : (JSON.parse(personaBytes.toString('utf8')) as { business_name?: string }).business_name ?? '<unknown>';
    const recordedName = recordedPersonaBytes === null
      ? null
      : (JSON.parse(recordedPersonaBytes.toString('utf8')) as { business_name?: string }).business_name ?? null;
    const nameLine: string = (recordedName ?? '<unplanned>') + ' -> ' + drawnName;

    const recordedAddress = (() => {
      try {
        return siteAddress(config, ledger, siteId);
      } catch {
        return '<invalid>';
      }
    })();
    const proposedAddress = (() => {
      try {
        return siteAddress(config, proposedLedger, siteId);
      } catch {
        return '<invalid>';
      }
    })();
    const addressLine: string = recordedAddress + ' -> ' + proposedAddress;

    const sitemapBytes = stagedFor('03-ia/sitemap.json');
    const recordedSitemapBytes = recordedFor('03-ia/sitemap.json');
    const pageLines: string[] = [];
    if (sitemapBytes !== undefined) {
      const stagedPages = (JSON.parse(sitemapBytes.toString('utf8')) as { pages: Array<Record<string, unknown> & { slug: string }> }).pages;
      const recordedPages = recordedSitemapBytes === null
        ? []
        : (JSON.parse(recordedSitemapBytes.toString('utf8')) as { pages: Array<Record<string, unknown> & { slug: string }> }).pages;
      const recordedBySlug = new Map(recordedPages.map((page) => [page.slug, page]));
      const stagedBySlug = new Map(stagedPages.map((page) => [page.slug, page]));
      for (const page of stagedPages) {
        const prior = recordedBySlug.get(page.slug);
        if (prior === undefined) pageLines.push('+' + page.slug);
        else if (canonical(maskPlanTimestamps(page)) !== canonical(maskPlanTimestamps(prior))) pageLines.push('~' + page.slug);
      }
      for (const page of recordedPages) {
        if (!stagedBySlug.has(page.slug)) pageLines.push('-' + page.slug);
      }
    }

    lines.push('site ' + siteId);
    lines.push('name: ' + nameLine);
    lines.push('address: ' + addressLine);
    lines.push('pages: ' + (pageLines.length === 0 ? 'unchanged' : pageLines.join(' ')));

    for (const file of staged) {
      const recorded = recordedFor(file.relPath);
      if (recorded === null || !maskedBytesEqual(file.bytes, recorded)) changed = true;
    }
  }

  // The content redo runs the same calculation as a real prepare-briefs
  // apply against the staged plan files and the proposed ledger; it writes
  // nothing. Its emitted unit count is the prep work the run makes
  // unfinished, not itself a plan change.
  for (const { siteId, staged } of result.stagedBySite) {
    for (const file of staged) {
      const stagedPath: string = join(stageDir, siteId, file.relPath);
      await mkdir(dirname(stagedPath), { recursive: true });
      await writeFile(stagedPath, file.bytes);
    }
  }
  if (result.fitStaleAxis === null) {
    const forecast = await forecastContent(config.network_id, { planRoot: stageDir, ledger: proposedLedger });
    const forecastBySiteId = new Map(forecast.sites.map((site) => [site.site_id, site]));
    for (const siteId of affected) {
      const site = forecastBySiteId.get(siteId);
      if (site === undefined || !site.covered || site.emit === null || site.delete === null) {
        lines.push('site ' + siteId);
        lines.push('content redo: ' + (forecast.refusal === undefined ? 'none' : 'refused (' + forecast.refusal.kind + ')'));
        continue;
      }
      lines.push('site ' + siteId);
      lines.push('content redo:');
      lines.push('emit: ' + site.emit.length + ' units');
      for (const unit of site.emit) lines.push('emit ' + unit.path);
      lines.push('delete: ' + site.delete.length + ' files');
      for (const path of site.delete) lines.push('delete ' + path);
    }
  } else {
    for (const siteId of affected) {
      lines.push('site ' + siteId);
      lines.push('content redo: awaiting fresh fit before link inputs are known');
    }
  }

  lines.push('copy review redo: ' + config.sites.length + ' sites');

  // The design redo names every affected site whose saved package would
  // fail admission after this plan — the same record compare design-prep
  // runs, evaluated against the proposed tree (staged or stageDir bytes,
  // the recorded file where neither exists).
  const designRequestPath = join(cli.artifactRoot, '00-network', 'homepage-design-request.json');
  type DesignRequest = { operator_named_sites?: unknown; consumed_at?: string; design_revisions?: Record<string, number> };
  let designRequest: DesignRequest | null = null;
  if (existsSync(designRequestPath)) {
    try {
      designRequest = JSON.parse(readFileSync(designRequestPath, 'utf8')) as DesignRequest;
    } catch {
      designRequest = null;
    }
  }
  const operatorNamedSites = new Set(
    Array.isArray(designRequest?.operator_named_sites)
      ? designRequest.operator_named_sites.filter((site): site is string => typeof site === 'string')
      : []
  );
  const designRedoLines: string[] = [];
  for (const siteId of affected) {
    const root = siteRoot(cli.artifactRoot, siteId);
    const staged = stagedBySiteId.get(siteId) ?? [];
    const stagedPersonaPath = join(stageDir, siteId, '01-persona', 'persona.json');
    const personaBytes = existsSync(stagedPersonaPath)
      ? readFileSync(stagedPersonaPath)
      : staged.find((file) => file.relPath === '01-persona/persona.json')?.bytes
        ?? (existsSync(join(root, '01-persona', 'persona.json')) ? readFileSync(join(root, '01-persona', 'persona.json')) : null);
    const sitemapBytes = staged.find((file) => file.relPath === '03-ia/sitemap.json')?.bytes
      ?? (existsSync(join(root, '03-ia', 'sitemap.json')) ? readFileSync(join(root, '03-ia', 'sitemap.json')) : null);
    const reasons: string[] = [];
    if (!hasSitePackage(root)) {
      reasons.push('no saved design');
    } else if (planInputsDiffer(readDesignPlanInputsRecord(root), designPlanInputsDoc(personaBytes, sitemapBytes))) {
      reasons.push('plan inputs changed');
    }
    if (operatorNamedSites.has(siteId)) {
      const revision: number = hasSitePackage(root)
        ? (JSON.parse(readFileSync(join(root, SITE_PACKAGE_DIR, 'manifest.json'), 'utf8')) as { revision: number }).revision
        : 0;
      if (!isDesignRequestConsumed(designRequest, siteId, revision)) reasons.push('operator request');
    }
    if (reasons.length > 0) designRedoLines.push('homepage design redo: ' + siteId + ' (' + reasons.join(', ') + ')');
  }
  lines.push(designRedoLines.length === 0 ? 'homepage design redo: none' : designRedoLines.join('\n'));
  lines.push('build redo: ' + config.sites.length + ' sites');
  lines.push('rendered review prep redo: ' + config.sites.length + ' sites');
  lines.push('variety review redo: whole network');

  const waiting = result.fitStaleAxis;
  if (waiting !== null) changed = true;
  lines.push('links waiting: ' + (waiting ?? 'none'));
  if (waiting !== null) {
    for (const { siteId, staged } of result.stagedBySite) {
      const sitemapFile: StagedFile = staged.find((file) => file.relPath === '03-ia/sitemap.json')!;
      const sitemap: Sitemap = JSON.parse(sitemapFile.bytes.toString('utf8')) as Sitemap;
      for (const page of sitemap.pages) lines.push('waiting fit ' + siteId + '/' + page.slug);
    }
  }

  // The early records the fresh run would drop: cycle ids, per-site idea
  // outcomes and leftover choice files. withdrawn_dilutors survives.
  if (!live) {
    const droppedLines: string[] = [];
    for (const cycle of cycles) {
      droppedLines.push('cycle ' + cycle.cycle_id);
      for (const site of cycle.sites) {
        droppedLines.push('site ' + site.site_id + ' ' + site.state + ', ' + site.ideas.length + ' ideas');
        for (const entry of site.ideas) {
          droppedLines.push(
            'idea ' + entry.idea.idea_id + ' ' + entry.idea.kind + ' ' + entry.outcome.status
            + (entry.outcome.status === 'rejected' ? ' ' + entry.outcome.reason : '')
          );
        }
      }
    }
    for (const siteId of affected) {
      const choiceRoot = join(cli.artifactRoot, siteId, '04-content', 'update-choices');
      if (!existsSync(choiceRoot)) continue;
      const walk = (dir: string): void => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const full = join(dir, entry.name);
          if (entry.isDirectory()) walk(full);
          else if (entry.isFile()) droppedLines.push('choice file ' + relative(cli.artifactRoot, full).split(sep).join('/'));
        }
      };
      walk(choiceRoot);
    }
    const withdrawn = proposedLedger.withdrawn_dilutors ?? [];
    if (droppedLines.length > 0) changed = true;
    lines.push('dropped records: ' + (droppedLines.length === 0 ? 'none' : ''));
    lines.push(...droppedLines);
    if (withdrawn.length > 0) lines.push('withdrawn_dilutors kept: ' + withdrawn.length);
  } else {
    lines.push('dropped records: none');
  }

  if (!changed) lines.push('result: no change');
  return lines.join('\n');
}

interface PlanSitesOpts {
  // The shared liveness test's answer; the preview's update mode binds it.
  live: boolean;
  // The only ledger writer: a real mutation on a run, the in-memory
  // proposed copy on a preview. Pass 1's idea decisions route through it.
  onLedger: (mutate: (ledger: NetworkLedger) => NetworkLedger) => Promise<NetworkLedger>;
  // Staging root outside the artifact tree (persona generator output).
  stageDir: string;
  // Preview mode: a stale eligibility binding is reported, never thrown.
  reportStaleAxis: boolean;
}

async function planSites(
  cli: PlanCli,
  config: PlanConfigFull,
  initialLedger: NetworkLedger,
  affected: string[],
  citations: FrozenCitation[],
  providers: ProvidersFile,
  now: string,
  seedHash: string,
  opts: PlanSitesOpts
): Promise<PlanResult> {
  let ledger = initialLedger;
  const networkId = config.network_id;
  const affectedSet = new Set(affected);
  const clientUrl = config.client.primary_site;
  const clientName = config.client.name;
  // The mapper renders a Person author only when expert_name is present;
  // empty strings are omitted so the Organization fallback stays intact.
  const schemaClient = {
    name: clientName,
    primary_site: clientUrl,
    ...(config.client.expert_name !== undefined && config.client.expert_name.length > 0
      ? { expert_name: config.client.expert_name }
      : {}),
    ...(config.client.expert_title !== undefined && config.client.expert_title.length > 0
      ? { expert_title: config.client.expert_title }
      : {})
  };

  // site-address-lookup D6: resolve and validate every config site's address
  // before any write — peers included, so an invalid recorded ledger name
  // halts before any plan file (persona .plan-tmp files included) exists.
  for (const site of config.sites) {
    siteAddress(config, ledger, site.site_id);
  }

  // Pre-scan every read-only peer: a 1.1.0 peer reserves its
  // editorial_identity.identity_id regardless of where it sits in config order.
  // 1.0.0 peers have no editorial_identity and contribute nothing.
  const peers = new Map<string, PeerPlanState>();
  const reservedIdentityIds = new Set<string>();
  for (const configSite of config.sites) {
    if (affectedSet.has(configSite.site_id)) continue;
    const peer = peerState(ledger, cli.artifactRoot, configSite.site_id);
    peers.set(configSite.site_id, peer);
    if (peer.identityId !== null) reservedIdentityIds.add(peer.identityId);
  }

  // A handed-off affected site halts before any write (G9).
  for (const siteId of affected) {
    const siteEntry = ledger.sites.find((site) => site.site_id === siteId);
    if (siteEntry?.current_state === 'handed_off') {
      const error = new Error('HALT: UPDATE_SITE_HANDED_OFF: ' + siteId + ': site is handed_off') as Error & { planSiteId?: string };
      error.planSiteId = siteId;
      throw error;
    }
  }

  // A network larger than the drawable contact pair count can never allocate;
  // refuse before any write naming both numbers.
  if (config.sites.length > drawableContactPairs().length) {
    halt('CONTACT_PAIRS_EXHAUSTED', networkId + ': ' + config.sites.length + ' sites > ' + drawableContactPairs().length + ' drawable contact pairs');
  }

  // Every config site draws an editorial identity; refuse to start when the
  // pool cannot cover the network (halt names pool size and site count).
  const identityPool = readJsonFile<{ records: EditorialIdentity[] }>(join(entitySkillData, 'editorial-identities.json'), 'PLAN_IDENTITY_POOL_MISSING');
  assertIdentityPoolFits(identityPool.records.length, config.sites.length);
  const identityPoolIds = new Set(identityPool.records.map((record) => record.identity_id));

  // deployed-persona-keep D2(i): an update run stages a snapshot-covered
  // affected site's persona from the recorded snapshot instead of redrawing,
  // so pool or naming-rule edits cannot move a deployed persona. The scan
  // runs before the preview so a bad recorded persona halts naming the site
  // even when the same run would die inside the draw.
  const updateRun = ((initialLedger.update_cycles as UpdateCycle[] | null | undefined) ?? []).length > 0;
  const keptPersonas = new Map<string, { doc: Persona; personaPath: string; personaLogPath: string }>();
  if (updateRun) {
    for (const configSite of config.sites) {
      const siteId = configSite.site_id;
      if (!affectedSet.has(siteId)) continue;
      try {
        const current = await currentSnapshot(networkId, siteId);
        if (current === null) continue;
        const personaPath = join(current.tree_root, '01-persona', 'persona.json');
        if (!existsSync(personaPath)) continue;
        let doc: Persona;
        try {
          doc = loadPersona(personaPath);
        } catch (error) {
          if (error instanceof ArtifactLoadStop) halt(error.code, siteId + ': ' + error.message);
          throw error;
        }
        const override = effectiveSite(config, ledger, siteId).business_name_override;
        if (override !== undefined && override !== doc.business_name) {
          halt('PLAN_KEPT_OVERRIDE_MISMATCH', siteId + ': configured business_name_override differs from the recorded persona business_name');
        }
        reservedIdentityIds.add(doc.editorial_identity.identity_id);
        keptPersonas.set(siteId, {
          doc,
          personaPath,
          personaLogPath: existsSync(join(current.tree_root, '01-persona', 'persona-log.json'))
            ? join(current.tree_root, '01-persona', 'persona-log.json')
            : join(siteRoot(cli.artifactRoot, siteId), '01-persona', 'persona-log.json')
        });
      } catch (error) {
        (error as { planSiteId?: string }).planSiteId = siteId;
        throw error;
      }
    }
  }

  // Site-cap tally (design K2): URLs each site already carries plus pending
  // refresh candidates in open cycles reserve their sites before any draw.
  // A fresh run seeds only unaffected peers (affected sites are admitted as
  // they draw); an update run seeds every configured site's saved file,
  // affected ones included. An absent file contributes nothing; an
  // unreadable one halts through the loader.
  const tallySeeds: Array<{ site_id: string; urls: ReadonlySet<string> }> = [];
  for (const configSite of config.sites) {
    if (!updateRun && affectedSet.has(configSite.site_id)) continue;
    const file = join(siteRoot(cli.artifactRoot, configSite.site_id), '04-content', 'dilutors.json');
    if (!existsSync(file)) continue;
    let doc: DilutorsFile;
    try {
      doc = loadDilutors(file);
    } catch (error) {
      if (!(error instanceof ArtifactLoadStop)) throw error;
      halt(error.code, configSite.site_id + ': ' + error.message);
    }
    tallySeeds.push({ site_id: configSite.site_id, urls: dilutorsUrlSet(doc) });
  }
  const dilutorTally = projectedDilutorTally({ savedFiles: tallySeeds, cycles: (initialLedger.update_cycles as UpdateCycle[] | null | undefined) ?? [] });

  // Pass 1: every pool-dependent draw (persona cell, contact pair,
  // sitemap group draw with config-order record exclusions, per-page dilutor
  // counts, new_article resolution) is computed by previewSiteDraws, the
  // shared read-only calculation. This pass consumes the draws and applies the
  // returned idea decisions for real; pass 2 does the artifact writes.
  const perSite = new Map<string, AffectedPlanState>();
  const blacklist: BlacklistCell[] = [];

  // Every affected site's sitemap pools exist before the first write.
  for (const siteId of affected) {
    const site = effectiveSite(config, ledger, siteId);
    try {
      assertPoolPathsExist(planPoolPaths(cli.artifactRoot, { city: site.target_city, region: site.region, country: config.geography.country }));
    } catch (error) {
      (error as { planSiteId?: string }).planSiteId = siteId;
      throw error;
    }
  }

  // plan D8: a present drip-proposal.json binds appended pages through each
  // open entry carrying a new_article idea; absent, the digest draw stays.
  const recordedFits = readRecordedDilutorFits(networkId, (siteId) => openCycleSite(ledger, siteId)?.site);

  // topic-stock-contract: the preview never reads the record on a live
  // network, so a live update passes a present record here, schema-checked
  // only: the plan froze the pools and PLAN_DRIFT refuses changed ones after
  // the preview. Absent, the live draw stays theme-blind.
  const ownershipPath = join(cli.artifactRoot, '00-network', 'pools', TOPIC_OWNERSHIP_FILENAME);
  const liveOwnership = opts.live && existsSync(ownershipPath) ? { ownership: loadTopicOwnership(ownershipPath) } : {};
  // planPoolsExist and peerState already ran, so the preview is certified and
  // its run_failures stay empty; checked anyway so a silent deviation fails.
  const preview = await previewSiteDraws({
    config: config as Parameters<typeof previewSiteDraws>[0]['config'],
    config_hash: seedHash,
    artifact_root: cli.artifactRoot,
    ledger,
    live: opts.live,
    ...liveOwnership
  });
  if (preview.missing_inputs.length > 0) halt('PLAN_PEER_INPUT_MISSING', preview.missing_inputs.join(', '));
  if (preview.run_failures.length > 0) throw preview.run_failures[0].error;
  const draws = new Map<string, SiteDrawResult>(preview.sites.map((entry) => [entry.site_id, entry]));

  // A failed draw names the pool or record set this run cannot satisfy, so it
  // precedes the fit gate below; the per-site check in pass 1 re-raises it.
  const failedDraw = preview.sites.find((entry) => entry.status === 'failed');
  if (failedDraw !== undefined) {
    const error = failedDraw.failure?.error ?? new Error('HALT: DRAW_FAILED: ' + failedDraw.site_id);
    // network-distinct-slugs: the preview failure detail names the pool file
    // the exclusion exhausted; surface it in the halt consumers print, and
    // keep the failure code visible since detail alone does not carry it.
    const failure = failedDraw.failure;
    const detail = failure?.detail ?? error.message;
    error.message = failure !== undefined && detail.startsWith(failure.code)
      ? failedDraw.site_id + ': ' + detail
      : failedDraw.site_id + ': ' + (failure?.code ?? 'DRAW_FAILED') + ': ' + detail;
    (error as { planSiteId?: string }).planSiteId = failedDraw.site_id;
    throw error;
  }

  // update-cycle-seed: with the whole-config drift halt gone, an update run
  // refuses the edits that would move a deployed identity before the first
  // mutation. Across every affected site it re-derives the recorded identity
  // binding, the used persona, the served domain (canonical hostnames) and
  // the recorded client link's origin; any drift halts naming the site and
  // its class (binding, persona, domain or client_link origin). A recorded
  // input a site lacks (no persona file, no schema binding) is a mismatch,
  // never a pass.
  if (updateRun) {
    function refuse(siteId: string, detail: string): never {
      const error = new Error('HALT: PLAN_UPDATE_INPUT_REFUSED: ' + siteId + ': ' + detail) as Error & { planSiteId?: string };
      error.planSiteId = siteId;
      throw error;
    }
    for (const siteId of affected) {
      try {
        const snapshot = await currentSnapshot(networkId, siteId);
        const recordRoot = snapshot?.tree_root ?? siteRoot(cli.artifactRoot, siteId);
        const personaPath = join(recordRoot, '01-persona', 'persona.json');
        let recordedPersonaId: string | null = null;
        if (existsSync(personaPath)) {
          try {
            recordedPersonaId = loadPersona(personaPath).persona_id;
          } catch (error) {
            if (!(error instanceof ArtifactLoadStop)) throw error;
          }
        }
        const usedPersonaId = keptPersonas.get(siteId)?.doc.persona_id ?? draws.get(siteId)?.persona_cell?.persona_id;
        if (recordedPersonaId === null || usedPersonaId === undefined || recordedPersonaId !== usedPersonaId) {
          refuse(siteId, 'persona: recorded ' + (recordedPersonaId ?? '<missing>') + ' != ' + (usedPersonaId ?? '<missing>'));
        }
        const schemaPath = join(recordRoot, '02-schema', 'schema.json');
        let recordedBinding: string | null = null;
        if (existsSync(schemaPath)) {
          const parsed = JSON.parse(readFileSync(schemaPath, 'utf8')) as { _identity_binding_hash?: unknown };
          recordedBinding = typeof parsed._identity_binding_hash === 'string' ? parsed._identity_binding_hash : null;
        }
        const site = effectiveSite(config, ledger, siteId);
        const derived = identityBindingHash(site.entity_intake, usedPersonaId, effectiveSiteGeography(config, siteId), siteSeed(seedHash, siteId));
        if (recordedBinding !== derived) refuse(siteId, 'binding');
        const ledgerDomain = ledger.sites.find((entry) => entry.site_id === siteId)?.domain?.name;
        if (typeof ledgerDomain === 'string') {
          const preferred = effectiveSiteDomain(config, siteId).preferred_name;
          if (canonicalHostname(preferred) !== canonicalHostname(ledgerDomain)) {
            refuse(siteId, 'domain: ' + preferred + ' != ' + ledgerDomain);
          }
        }
        const recordedLinkPlanPath = keptLinkPlanPath(siteRoot(cli.artifactRoot, siteId), snapshot?.tree_root ?? null);
        if (existsSync(recordedLinkPlanPath)) {
          let recordedClientUrl: string;
          try {
            recordedClientUrl = loadLinkPlan(recordedLinkPlanPath).client_url;
          } catch (error) {
            if (!(error instanceof ArtifactLoadStop)) throw error;
            halt(error.code, siteId + ': ' + error.message);
          }
          const rawSite = config.sites.find((entry) => entry.site_id === siteId)!;
          const target = (rawSite as { client_target_url?: string }).client_target_url ?? config.client.primary_site;
          if (new URL(target).origin !== new URL(recordedClientUrl).origin) {
            refuse(siteId, 'client_link origin: ' + target + ' != ' + recordedClientUrl);
          }
        }
      } catch (error) {
        (error as { planSiteId?: string }).planSiteId = (error as { planSiteId?: string }).planSiteId ?? siteId;
        throw error;
      }
    }
  }

  // D5/D7: a fresh plan allocates dilutors only from the fit evidence, and only
  // while that evidence still binds this config, these citations and these
  // drawn pages. An update run never reads it: its drawn pages keep the file.
  let fitStaleAxis: string | null = null;
  let eligibility: Map<string, Map<string, string[]>> = new Map();
  let clientWords = new Map<string, string>();
  if (!updateRun) {
    const fitPath = join(cli.artifactRoot, '00-network', 'dilutor-eligibility.json');
    if (!existsSync(fitPath)) {
      halt('PLAN_FIT_MISSING', fitPath + ': dilutor eligibility evidence is missing; run finalize/dilutor-fit');
    }
    let fitFile: EligibilityFile;
    try {
      fitFile = loadDilutorEligibility(fitPath);
    } catch (error) {
      if (!(error instanceof ArtifactLoadStop)) throw error;
      halt('PLAN_FIT_INVALID', fitPath + ': ' + error.message);
    }
    // replan-fit-selection: the fit binds the pages this run emits, projected
    // with the final titles planSites writes (one home-title form). A fit
    // frozen on the recorded sitemaps or the old drawn-title form reports
    // STALE pages — the producer refits through finalize/dilutor-fit
    // --pages plan.
    const expectedSites = preview.sites.map((site) => {
      const sitemap = projectEmittedTitles(site);
      return sitemap === undefined ? site : { ...site, sitemap };
    });
    const expectedFit = (sites: typeof expectedSites): ExpectedFit => ({
      configHash: seedHash,
      citationsSha256: sha256(readFileSync(join(cli.artifactRoot, '00-network', 'citations.json'))),
      pagesHash: pagesHash(sites)
    });
    const axis = staleAxis(fitFile, expectedFit(expectedSites));
    if (axis !== null && !opts.reportStaleAxis) {
      throw new Error('HALT: PLAN_FIT_STALE: ' + fitFile.network_id + '/dilutor-eligibility.json: ' + axis + ' differs');
    }
    // A stale preview reports the known draw and defers link allocation
    // until the fit binds those pages.
    fitStaleAxis = axis;
    if (axis === null) {
      eligibility = eligibilityForSites(fitFile, affected);
      // The fit file also carries the chosen client-link words for every
      // off-rank branded/partial_match site; a fresh plan refuses before
      // allocation when they are missing (redo the fit step to clear it).
      // An update run never reaches here, so a live network's pre-words fit
      // file only gates its recorded-source maintenance, never its update.
      const listed = listedClientLinkSites(
        placementInputs(
          config.sites.map((site) => ({ site_id: site.site_id, site_type: site.site_type as Sitemap['site_type'] })),
          expectedSites
        ),
        config.anchor_distribution,
        config.picker_seed ?? networkId
      );
      const missingWords = missingClientLinkWords(listed, fitFile);
      if (missingWords.length > 0) {
        halt('PLAN_FIT_MISSING_WORDS', missingWords[0] + ': dilutor-eligibility.json has no client link words for this site; redo the fit step (finalize/dilutor-fit)');
      }
      clientWords = new Map((fitFile.client_links ?? []).map((entry) => [entry.site_id, entry.anchor_text]));
    }
  }

  // Fed in config order like the persona blacklist so each site redraws under
  // the blacklist state its original draw saw; reservedIdentityIds still guards
  // picks against trailing peers through the retry below.
  const identityBlacklist: string[] = [];
  for (const configSite of config.sites) {
    const siteId = configSite.site_id;
    if (!affectedSet.has(siteId)) {
      const peer = peers.get(siteId)!;
      blacklist.push(peer.personaCell);
      if (peer.identityId !== null) identityBlacklist.push(peer.identityId);
      continue;
    }
    const site = effectiveSite(config, ledger, siteId);
    const draw = draws.get(siteId)!;
    const geography = draw.geography as SiteGeography;
    const seed = draw.seed as string;
    const root = siteRoot(cli.artifactRoot, siteId);
    try {
      if (draw.status === 'failed') throw draw.failure?.error ?? new Error('HALT: DRAW_FAILED: ' + siteId);
      // Personas stage outside the artifact tree: a killed or previewed
      // run never leaves half-renamed plan output in the site's tree.
      const personaTmpPath = join(opts.stageDir, siteId, '01-persona', 'persona.json');
      const personaLogTmpPath = join(opts.stageDir, siteId, '01-persona', 'persona-log.json');
      const drawPersona = (identityBlacklistInput: string[]): Persona => {
        generatePersona({
          $schema: 'handoff-v1',
          inputs: {
            niche: config.client.industry,
            geography: geography.city + ', ' + geography.region,
            site_type: site.site_type,
            seed,
            archetype_blacklist: blacklist,
            identity_blacklist: identityBlacklistInput,
            ...(site.business_name_override === undefined ? {} : { business_name_override: site.business_name_override }),
            // The shared preview allocated this name; the generator enforces
            // only its consistency with a configured override.
            ...(draw.business_name === undefined ? {} : { business_name: draw.business_name }),
            ...(draw.about_title === undefined ? {} : { about_title: draw.about_title }),
            pool_paths: planPoolPaths(cli.artifactRoot, geography)
          },
          outputs: { persona_path: personaTmpPath, log_path: personaLogTmpPath }
        });
        return loadPersona(personaTmpPath);
      };
      // Kept sites stage the recorded snapshot bytes; the fresh-draw path is
      // skipped entirely so nothing the pools changed can rewrite the persona.
      const kept = keptPersonas.get(siteId);
      let personaDoc = kept?.doc ?? drawPersona(identityBlacklist);
      if (kept === undefined && reservedIdentityIds.has(personaDoc.editorial_identity.identity_id)) {
        // Reachable only for a site with no prior pick: its original draw state
        // could not include trailing peers or kept sites. Redraw once with
        // every reserved id appended; after that no collision remains possible.
        personaDoc = drawPersona([...new Set([...identityBlacklist, ...reservedIdentityIds])].filter((identityId) => identityPoolIds.has(identityId)));
        if (reservedIdentityIds.has(personaDoc.editorial_identity.identity_id)) {
          halt('identity_pool_exhausted', siteId + ': identity draw still collides with a reserved id after retry');
        }
      }
      blacklist.push({ brand_archetype: personaDoc.brand_archetype, temperament: personaDoc.temperament });
      // A recorded kept id may predate the current pool; it stays reserved for
      // the retry above but never re-enters validateHandoff, which halts
      // invalid_identity_blacklist on non-pool ids.
      if (identityPoolIds.has(personaDoc.editorial_identity.identity_id)) {
        identityBlacklist.push(personaDoc.editorial_identity.identity_id);
      }
      // The shared preview drew the same cell; a silent divergence between the
      // staged persona and the preview would break write-free parity.
      const previewCell = draw.persona_cell as PersonaCell;
      if (personaDoc.persona_id !== previewCell.persona_id || personaDoc.brand_archetype !== previewCell.brand_archetype || personaDoc.temperament !== previewCell.temperament) {
        halt('PLAN_DRAW_MISMATCH', siteId + ': ' + (kept === undefined ? 'persona cell' : 'recorded persona cell') + ' disagrees with the shared draw preview');
      }
      // sibling-name-distinct: the preview owns name allocation, so the staged
      // persona's name must be the allocated one — for a kept site that is the
      // recorded name, covering kept-override drift with the same halt.
      if (personaDoc.business_name !== draw.business_name) {
        halt('PLAN_DRAW_MISMATCH', siteId + ': ' + (kept === undefined ? 'persona' : 'recorded persona') + ' business_name disagrees with the shared draw preview');
      }
      // A kept site's recorded identity id must equal the preview's shared
      // draw; a 1.0.0 persona carries no identity and skips the check.
      const recordedIdentityId = personaDoc.editorial_identity?.identity_id;
      if (recordedIdentityId !== undefined && draw.identity_id !== undefined && recordedIdentityId !== draw.identity_id) {
        halt('PLAN_DRAW_MISMATCH', siteId + ': ' + (kept === undefined ? 'persona' : 'recorded persona') + ' editorial identity disagrees with the shared draw preview');
      }

      // One title per page: snapshot pages carry their recorded titles,
      // home takes the business name, every other drawn page keeps
      // the draw-time value — the same projection the plan fit selection
      // hashes, so a pre-plan fit stays current (replan-fit-selection).
      const drawnSitemap: Sitemap = projectEmittedTitles(draw) as Sitemap;

      // Slug decisions were simulated on an in-memory ledger inside the
      // preview; apply them through the run's one ledger writer (a real
      // mutation on a run, the proposed in-memory copy on a preview).
      if (draw.idea_decisions !== undefined && draw.idea_decisions.length > 0) {
        const cycleId = draw.cycle_id as string;
        const decisions = draw.idea_decisions;
        ledger = await opts.onLedger((next) => applyIdeaDecisions(next, cycleId, siteId, decisions));
      }

      const ideasNow = effectiveIdeas(ledger, siteId);
      const recordedSiteFits = recordedFits?.get(siteId);
      const emittedSlugs = new Set<string>();
      const fitBySlug = new Map<string, RecordedDilutorFit[]>();
      for (const entry of ideasNow) {
        if (entry.idea.kind !== 'new_article' || entry.planned_slug === null || emittedSlugs.has(entry.planned_slug)) continue;
        emittedSlugs.add(entry.planned_slug);
        const fit = recordedSiteFits?.get(entry.idea.idea_id);
        if (fit !== undefined) fitBySlug.set(entry.planned_slug, fit);
      }
      const appended = (draw.appended ?? []) as Sitemap['pages'];
      const sitemap: Sitemap = { ...drawnSitemap, pages: [...drawnSitemap.pages, ...appended] };
      parseSitemap(sitemap, join(root, '03-ia', 'sitemap.json'));
      perSite.set(siteId, {
        site,
        geography,
        seed,
        personaTmpPath: kept?.personaPath ?? personaTmpPath,
        personaLogTmpPath: kept?.personaLogPath ?? personaLogTmpPath,
        personaDoc,
        drawnSitemap,
        sitemap,
        aboutTitle: draw.about_title,
        emittedSlugs,
        fitBySlug,
        swaps: collectSwaps(ideasNow),
        snapshot: draw.snapshot ?? null
      });
    } catch (error) {
      (error as { planSiteId?: string }).planSiteId = siteId;
      throw error;
    }
  }

  // anchor-allocation.md: fresh plans only. A fresh plan covers every site,
  // so placements assign over the affected set alone; an update run keeps
  // each site's recorded link plan in pass 2 and assigns nothing.
  const pickSeed = config.picker_seed ?? networkId;
  let placements = new Map<string, SitePlacementResult>();
  let anchorTypes = new Map<string, AnchorType>();
  if (!updateRun) {
    const specs = placementInputs(
      affected.map((siteId) => ({ site_id: siteId, site_type: perSite.get(siteId)!.site.site_type })),
      affected.map((siteId) => {
        const state = perSite.get(siteId)!;
        return { site_id: siteId, seed: state.seed, sitemap: state.drawnSitemap };
      })
    );
    placements = planSitePlacements(specs, pickSeed);
    anchorTypes = assignSiteAnchors(placements, affected, config.anchor_distribution, specs.length, pickSeed);
  }

  // Pass 2, phase A: schema, links, slots; stage temps; drift-check. Phase B
  // renames only after every affected site is staged and clean, so a drift
  // halt on a later site leaves earlier sites' final files untouched.
  const outputBySite: Record<string, Record<string, string>> = {};
  const stagedBySite: Array<{ siteId: string; staged: StagedFile[] }> = [];
  const evidenceCleanups: Array<{ absPath: string; bytes: Buffer }> = [];
  const evidenceKeys = updateRun ? evidenceSchemaKeys() : null;
  for (const configSite of config.sites) {
    const siteId = configSite.site_id;
    if (!affectedSet.has(siteId)) continue;
    const state = perSite.get(siteId)!;
    const { site, geography, seed } = state;
    const root = siteRoot(cli.artifactRoot, siteId);
    try {
      // AboutPage.name binds display_title: the schema is generated from
      // the sitemap the plan actually writes, so a kept site's recorded
      // about title stays the recorded one — never a fresh catalog draw.
      const schema = renderSiteSchema({
        siteType: site.site_type,
        sitemap: state.sitemap,
        persona: state.personaDoc,
        intake: site.entity_intake,
        geography,
        seedHex: seed,
        siteBaseUrl: 'https://' + site.domain_name,
        client: schemaClient,
        providers: providers.geographies.find((entry) => entry.target_city === site.target_city)?.providers ?? []
      });

      const slotPlan = planImageSlots({
        persona: state.personaDoc,
        pageSchema: schema,
        geography: geography.city + ', ' + geography.region
      });

      // persona-log records the .plan-tmp paths the generator saw; patch them to
      // the final paths so the committed bytes name real artifacts.
      const personaBytes = readFileSync(state.personaTmpPath);
      const personaLogBytes = Buffer.from(
        readFileSync(state.personaLogTmpPath, 'utf8')
          .split(state.personaTmpPath).join(join(root, '01-persona', 'persona.json'))
          .split(state.personaLogTmpPath).join(join(root, '01-persona', 'persona-log.json')),
        'utf8'
      );

      const staged: StagedFile[] = [
        { relPath: '01-persona/persona.json', absPath: join(root, '01-persona', 'persona.json'), bytes: personaBytes },
        { relPath: '01-persona/persona-log.json', absPath: join(root, '01-persona', 'persona-log.json'), bytes: personaLogBytes },
        { relPath: '03-ia/sitemap.json', absPath: join(root, '03-ia', 'sitemap.json'), bytes: Buffer.from(stableJsonForHash(state.sitemap as never), 'utf8') },
        { relPath: '02-schema/schema.json', absPath: join(root, '02-schema', 'schema.json'), bytes: Buffer.from(stableJsonForHash(schema as never), 'utf8') },
        { relPath: '06-images/slot-plan.json', absPath: join(root, '06-images', 'slot-plan.json'), bytes: Buffer.from(stableJsonForHash(slotPlan as never), 'utf8') }
      ];
      if (fitStaleAxis !== null) {
        stagedBySite.push({ siteId, staged });
        continue;
      }

      // Fresh: each drawn page draws from its judged eligible set. Update: the
      // recorded link plan is kept with its URLs retargeted and its body
      // words carried from the deployed snapshot pages, and the
      // live dilutors file is kept verbatim. A recorded-plan
      // cycle-free rerun re-derives the pair through the same fresh allocation
      // calls (never seeded from the recorded pair), then compares canonical
      // documents with generated_at and every verified_at masked: equal keeps
      // the recorded bytes so stamps do not drift; different replaces both
      // files together. An allocation refusal halts with its existing code
      // before any rename; the recorded pair is never a fallback.
      let linkPlan: LinkPlanFile;
      let dilutors: DilutorsFile;
      const derived = (): { linkPlan: LinkPlanFile; dilutors: DilutorsFile } => {
        const placement = placements.get(siteId)!;
        const fitted = eligibility.get(siteId);
        // predeploy-replan-route: a withdrawn URL is removed from every
        // slug's eligible set before allocation, so the fresh pick can
        // never take it back; the list itself survives the cycle drop.
        const withdrawn = new Set((ledger.withdrawn_dilutors ?? []).map((entry) => entry.url));
        const filtered = fitted === undefined
          ? undefined
          : new Map([...fitted.entries()].map(([slug, urls]) => [slug, urls.filter((url) => !withdrawn.has(url))]));
        const siteDilutors = filtered === undefined
          ? preservedDilutors(root, siteId)
          : allocateEligibleDilutors(
              state.drawnSitemap.pages,
              site.site_id,
              citations,
              config.dilutor_count_range,
              seed,
              now,
              filtered,
              (url) => maySiteTakeUrl(dilutorTally, siteId, url)
            );
        const effectiveTarget = (configSite as { client_target_url?: string }).client_target_url ?? clientUrl;
        return allocateSiteLinks({
          sitemap: state.drawnSitemap,
          siteId: site.site_id,
          citations,
          clientUrl: effectiveTarget,
          clientName,
          seed,
          dilutorRange: config.dilutor_count_range,
          placement: placement.placement,
          anchorType: anchorTypes.get(siteId)!,
          clientAnchorText: clientWords.get(siteId),
          rankSlug: placement.rankSlug,
          homeSlug: placement.homeSlug,
          dilutors: siteDilutors,
          now
        });
      };
      // A recorded pair that compares equal keeps its recorded bytes verbatim
      // in the stage, so a non-canonical on-disk serialization also survives.
      let stagedLinkPlanBytes: Buffer | null = null;
      let stagedDilutorsBytes: Buffer | null = null;
      if (updateRun) {
        const keptPath = keptLinkPlanPath(root, state.snapshot?.tree_root ?? null);
        let keptPlan: LinkPlanFile;
        try {
          keptPlan = loadLinkPlan(keptPath);
        } catch (error) {
          if (!(error instanceof ArtifactLoadStop)) throw error;
          halt(error.code, siteId + ': ' + error.message);
        }
        const target = (configSite as { client_target_url?: string }).client_target_url ?? clientUrl;
        // Each body-placed page takes the words the deployed snapshot's
        // page publishes for the client host (the kept plan's URL host or
        // the target's), so a retarget never puts the recorded plan words
        // back on a live page. No snapshot link keeps the plan words; more
        // than one refuses before any write. Footer links render from the
        // plan and keep its words.
        const clientHosts = [...new Set([keptPlan.client_url, target].map(urlHost).filter((host): host is string => host !== null))];
        const snapshotWords = new Map<string, string>();
        if (state.snapshot !== null) {
          for (const page of keptPlan.pages) {
            if (page.client_link?.position !== 'body') continue;
            const snapshotPage = join(state.snapshot.tree_root, '04-content', 'pages', page.slug + '.md');
            if (!existsSync(snapshotPage)) continue;
            const links = bodyLinks(parseMarkdownDocument(readFileSync(snapshotPage, 'utf8')).body)
              .filter((link) => clientHosts.some((host) => isClientDomain(link.target_url, host)));
            if (links.length > 1) {
              halt('PLAN_UPDATE_INPUT_REFUSED', siteId + ': ' + page.slug + ': snapshot page carries ' + String(links.length) + ' client-host links');
            }
            if (links.length === 1) snapshotWords.set(page.slug, links[0]!.anchor_text);
          }
        }
        linkPlan = {
          ...keptPlan,
          client_url: target,
          pages: keptPlan.pages.map((page) => {
            if (page.client_link === undefined) return page;
            const words = page.client_link.position === 'body' ? snapshotWords.get(page.slug) : undefined;
            return {
              ...page,
              client_link: {
                ...page.client_link,
                url: target,
                ...(words === undefined ? {} : {
                  anchor_text: words,
                  ...(page.client_link.body_link_planning === undefined ? {} : {
                    body_link_planning: { ...page.client_link.body_link_planning, suggested_anchor: words }
                  })
                })
              }
            };
          })
        };
        dilutors = preservedDilutors(root, siteId);
        evidenceCleanups.push(...stagedEvidenceCleanups(root, evidenceKeys!));
      } else if (isPlanRecorded(ledger)) {
        const derivedPair = derived();
        const linkPlanPath = join(root, '04-content', 'link-plan.json');
        const dilutorsPath = join(root, '04-content', 'dilutors.json');
        let recordedLinkPlan: LinkPlanFile;
        let recordedDilutors: DilutorsFile;
        try {
          recordedLinkPlan = loadLinkPlan(linkPlanPath);
          recordedDilutors = loadDilutors(dilutorsPath);
        } catch (error) {
          if (!(error instanceof ArtifactLoadStop)) throw error;
          halt(error.code, siteId + ': ' + error.message);
        }
        if (planPairEquals(derivedPair.linkPlan, recordedLinkPlan, derivedPair.dilutors, recordedDilutors)) {
          linkPlan = recordedLinkPlan;
          dilutors = recordedDilutors;
          stagedLinkPlanBytes = readFileSync(linkPlanPath);
          stagedDilutorsBytes = readFileSync(dilutorsPath);
        } else {
          linkPlan = derivedPair.linkPlan;
          dilutors = derivedPair.dilutors;
        }
      } else {
        const drawnLinks = derived();
        linkPlan = drawnLinks.linkPlan;
        dilutors = drawnLinks.dilutors;
      }
      const drawnPageCount = state.drawnSitemap.pages.length;
      const emittedPages = state.sitemap.pages.slice(drawnPageCount);
      if (emittedPages.length > 0) {
        // Appended pages get dilutors only: no client link, no anchor quota.
        // plan D8: an appended page whose idea carries a recorded fit takes it
        // verbatim; the rest draw from the citation pool as before.
        const usedUrls = new Set(dilutors.pages.flatMap((page) => page.dilutors.map((entry) => entry.url)));
        // A page the dilutors file already records keeps its entries verbatim;
        // only pages it does not hold yet draw.
        const unrecorded = emittedPages.filter((page) => !dilutors.pages.some((entry) => entry.slug === page.slug));
        const drawnPages = unrecorded.filter((page) => !state.fitBySlug.has(page.slug));
        // A recorded fit lands verbatim; cadence validated it when the
        // proposal was recorded. Its URLs admit before later draws.
        for (const page of unrecorded) {
          const fit = state.fitBySlug.get(page.slug);
          if (fit !== undefined) admitDilutorUrls(dilutorTally, siteId, fit.map((entry) => entry.url));
        }
        // Appended draws exclude the site's own drawn URLs plus every URL
        // the cap refuses this site.
        for (const citation of citations) {
          if (!maySiteTakeUrl(dilutorTally, siteId, citation.url)) usedUrls.add(citation.url);
        }
        const drawnBySlug = new Map<string, DilutorsFile['pages'][number]['dilutors']>(
          drawnPages.length === 0
            ? []
            : allocateDilutors(drawnPages, site.site_id, citations, config.dilutor_count_range, seed, now, usedUrls).pages
              .map((page): [string, DilutorsFile['pages'][number]['dilutors']] => [page.slug, page.dilutors])
        );
        const appendedDilutors = unrecorded.map((page): DilutorsFile['pages'][number] => {
          const fit = state.fitBySlug.get(page.slug);
          return {
            slug: page.slug,
            dilutors: fit === undefined
              ? drawnBySlug.get(page.slug)!
              : fit.map((entry) => ({ url: entry.url, title: entry.title, source: 'fresh' as const, verified_at: now }))
          };
        });
        linkPlan = {
          ...linkPlan,
          total_pages: state.sitemap.pages.length,
          pages: [...linkPlan.pages, ...emittedPages.filter((page) => !linkPlan.pages.some((entry) => entry.slug === page.slug)).map((page) => ({ slug: page.slug, page_kind: page.page_kind, cross_links: [] as never[] }))]
        };
        dilutors = { ...dilutors, pages: [...dilutors.pages, ...appendedDilutors] };
      }
      if (state.swaps.length > 0) {
        const swapped = applyDilutorSwaps(linkPlan, dilutors, state.swaps);
        linkPlan = swapped.linkPlan;
        dilutors = swapped.dilutors;
      }
      // K2: the site's final URLs reserve it before the next affected site
      // draws in config order.
      admitDilutorUrls(dilutorTally, siteId, dilutorsUrlSet(dilutors));
      parsePersona(state.personaDoc, join(root, '01-persona', 'persona.json'));
      parseLinkPlan(linkPlan, join(root, '04-content', 'link-plan.json'));
      parseDilutors(dilutors, join(root, '04-content', 'dilutors.json'));
      staged.splice(4, 0,
        { relPath: '04-content/link-plan.json', absPath: join(root, '04-content', 'link-plan.json'), bytes: stagedLinkPlanBytes ?? Buffer.from(stableJsonForHash(linkPlan as never), 'utf8') },
        { relPath: '04-content/dilutors.json', absPath: join(root, '04-content', 'dilutors.json'), bytes: stagedDilutorsBytes ?? Buffer.from(stableJsonForHash(dilutors as never), 'utf8') }
      );

      if (state.snapshot !== null) {
        checkDrift(siteId, state.snapshot.tree_root, staged, drawnPageCount, state.emittedSlugs, state.swaps);
      }

      stagedBySite.push({ siteId, staged });
    } catch (error) {
      (error as { planSiteId?: string }).planSiteId = siteId;
      throw error;
    }
  }

  // Record the staged hashes; the caller commits (cycle drop, renames,
  // choice-dir delete, entries) once the whole calculation has passed.
  for (const { siteId, staged } of stagedBySite) {
    const hashes: Record<string, string> = {};
    for (const file of staged) hashes[file.relPath] = sha256(file.bytes);
    outputBySite[siteId] = hashes;
  }

  return {
    stagedBySite,
    evidenceCleanups,
    outputHash: sha256(stableJsonForHash(outputBySite as never)),
    nameDraws: preview.sites.flatMap((draw) => draw.name_reason === undefined
      ? []
      : [{ site_id: draw.site_id, reason: draw.name_reason, name: draw.business_name as string }]),
    fitStaleAxis
  };
}

function parseFlags(args: string[]): Record<string, string> {
  const flags: Record<string, string> = {};
  for (let i = 0; i < args.length; i += 1) {
    const flag = args[i];
    if (!flag.startsWith('--')) {
      throw new Error('HALT: PLAN_CLI_USAGE: ' + USAGE);
    }
    const next = args[i + 1];
    if (next === undefined || next.startsWith('--')) {
      // A flag with no value is a boolean switch (--preview).
      flags[flag.slice(2)] = 'true';
      continue;
    }
    flags[flag.slice(2)] = next;
    i += 1;
  }
  return flags;
}

function required(flags: Record<string, string>, name: string): string {
  const value = flags[name];
  if (value === undefined) throw new Error('HALT: PLAN_CLI_MISSING_FLAG: --' + name);
  return value;
}

async function main(): Promise<void> {
  try {
    const flags = parseFlags(process.argv.slice(2));
    const output = await runPlan({
      config: required(flags, 'config'),
      controlRoot: required(flags, 'control-root'),
      artifactRoot: required(flags, 'artifact-root'),
      now: flags['now'],
      preview: flags['preview'] === 'true'
    });
    process.stdout.write(output + '\n');
  } catch (error) {
    process.stderr.write(((error as Error).message ?? String(error)) + '\nargs: ' + process.argv.slice(2).join(' ') + '\n');
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  await main();
}
