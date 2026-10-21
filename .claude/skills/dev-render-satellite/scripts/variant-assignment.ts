#!/usr/bin/env bun
/**
 * Variant assignment for the satellite renderer (design.md "Variant assignment",
 * verbatim). Five fixed layout slots (header_nav, hero, hierarchy, columns,
 * footer) pick a seeded module id per site. An operator or satellite-review
 * written 07-build/variant-assignment.json is honoured verbatim when
 * structurally valid; anything else halts VARIANT_ASSIGNMENT_INVALID so drift
 * is loud rather than silently rendered.
 *
 * Slot lists validate against the frozen module table of the assignment's own
 * renderer_version (renderers/<version>/modules.json), never the running
 * renderer's table, so an old site's assignment is judged by its own version.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256 as sha256Hex } from '../../../hooks/infrastructure/hash-canonical';

export const VARIANT_SLOTS = ['header_nav', 'hero', 'hierarchy', 'columns', 'footer'] as const;
export type VariantSlot = typeof VARIANT_SLOTS[number];
export type VariantModuleTable = Record<VariantSlot, readonly string[]>;

export interface VariantAssignment {
  _schema_version: '1.0.0';
  site_id: string;
  renderer_version: string;
  source: 'seed' | 'fixture' | 'review';
  slots: Record<VariantSlot, string>;
}

export class VariantAssignmentHalt extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'VariantAssignmentHalt';
  }
}

const SCHEMA_VERSION = '1.0.0';
const SELF_DIR = path.dirname(fileURLToPath(import.meta.url));

function halt(code: string, message: string): never {
  throw new VariantAssignmentHalt(code, message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Locate renderers/<version>/modules.json for both layouts this file runs in:
 * the source tree (this file sits in scripts/, the skill root is one level up)
 * and the frozen bundle (this file's code sits at renderers/<version>/render.js
 * with modules.json beside it). Caller failures surface as RENDERER_VERSION_UNAVAILABLE.
 */
export function modulesPathFor(version: string): string {
  const sourceLayout = path.join(SELF_DIR, '..', 'renderers', version, 'modules.json');
  if (existsSync(sourceLayout)) return sourceLayout;
  const bundleLayout = path.join(SELF_DIR, '..', version, 'modules.json');
  if (existsSync(bundleLayout)) return bundleLayout;
  halt('RENDERER_VERSION_UNAVAILABLE', 'modules.json missing for renderer ' + version);
}

/**
 * modules.json of the renderer actually running: beside the bundle entry in a
 * frozen dir (SELF_DIR is renderers/<v>/), at the skill root in source
 * (SELF_DIR is scripts/). The frozen copy under renderers/<v>/ wins in source
 * when both exist because Bun's bundle of this file freezes the layout, not
 * the lookup order: SELF_DIR/modules.json only exists inside a frozen dir.
 */
export function ownModulesPath(): string {
  const adjacent = path.join(SELF_DIR, 'modules.json');
  if (existsSync(adjacent)) return adjacent;
  const sourceRoot = path.join(SELF_DIR, '..', 'modules.json');
  if (existsSync(sourceRoot)) {
    const frozen = path.join(SELF_DIR, '..', 'renderers', loadVariantModuleFile(sourceRoot).rendererVersion, 'modules.json');
    return existsSync(frozen) ? frozen : sourceRoot;
  }
  halt('RENDERER_VERSION_UNAVAILABLE', 'no modules.json found beside ' + SELF_DIR);
}

export interface VariantModuleFile {
  rendererVersion: string;
  moduleTable: VariantModuleTable;
}

/** Strict parse of a published modules.json: { renderer_version, variant_modules }. */
export function loadVariantModuleFile(modulesPath: string): VariantModuleFile {
  if (!existsSync(modulesPath)) {
    halt('RENDERER_VERSION_UNAVAILABLE', 'modules.json missing for renderer at ' + modulesPath);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(modulesPath, 'utf8'));
  } catch (error) {
    halt('RENDERER_MODULES_MALFORMED', 'modules.json parse failed: ' + (error as Error).message);
  }
  const file = parsed as Record<string, unknown>;
  const rendererVersion = file.renderer_version;
  if (typeof rendererVersion !== 'string' || rendererVersion.length === 0) {
    halt('RENDERER_MODULES_MALFORMED', 'modules.json missing renderer_version');
  }
  const table = file.variant_modules;
  if (!isRecord(table)) halt('RENDERER_MODULES_MALFORMED', 'modules.json missing variant_modules object');
  const resolved = {} as Record<VariantSlot, string[]>;
  for (const slot of VARIANT_SLOTS) {
    const ids = table[slot];
    if (!Array.isArray(ids) || ids.length === 0 || ids.some((id) => typeof id !== 'string')) {
      halt('RENDERER_MODULES_MALFORMED', 'modules.json slot ' + slot + ' needs a non-empty string array');
    }
    resolved[slot] = ids as string[];
  }
  return { rendererVersion, moduleTable: resolved };
}

/** Load the frozen module table published for renderer <version>. */
export function loadVariantModuleTable(version: string): VariantModuleTable {
  const { rendererVersion, moduleTable } = loadVariantModuleFile(modulesPathFor(version));
  if (rendererVersion !== version) {
    halt('RENDERER_MODULES_MALFORMED', 'modules.json renderer_version ' + rendererVersion + ' is not ' + version);
  }
  return moduleTable;
}

export const VARIANT_MODULES: VariantModuleTable = loadVariantModuleFile(ownModulesPath()).moduleTable;

export function variantAssignmentPath(siteRoot: string): string {
  return path.join(siteRoot, '07-build', 'variant-assignment.json');
}

/** Read the site seed the way the render surface does: sitemap seed else site id. */
export function readSiteSeed(siteRoot: string, siteId: string): string {
  const sitemapPath = path.join(siteRoot, '03-ia', 'sitemap.json');
  const raw = JSON.parse(readFileSync(sitemapPath, 'utf8')) as {
    seed?: unknown;
  };
  return typeof raw.seed === 'string' && raw.seed.length > 0
    ? raw.seed
    : siteId;
}

/** Deterministic per-slot pick: sha256(site_id|seed|slot|version) mod module count. */
export function seededAssignment(siteId: string, seed: string, rendererVersion: string): VariantAssignment {
  const moduleTable = loadVariantModuleTable(rendererVersion);
  const slots = {} as Record<VariantSlot, string>;
  for (const slot of VARIANT_SLOTS) {
    const modules = moduleTable[slot];
    const digest = sha256Hex(siteId + '|' + seed + '|' + slot + '|' + rendererVersion);
    slots[slot] = modules[Number.parseInt(digest.slice(0, 8), 16) % modules.length] as string;
  }
  return {
    _schema_version: SCHEMA_VERSION,
    site_id: siteId,
    renderer_version: rendererVersion,
    source: 'seed',
    slots
  };
}

/**
 * Strict parse of the site's 07-build/variant-assignment.json. site_id must match
 * the site root's directory name; every slot must be in the frozen module table
 * of the file's own renderer_version, never the running renderer's table.
 */
export async function parseVariantAssignment(siteRoot: string): Promise<VariantAssignment> {
  const filePath = variantAssignmentPath(siteRoot);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error) {
    halt('VARIANT_ASSIGNMENT_INVALID', filePath + ': ' + (error as Error).message);
  }
  if (!isRecord(raw)) halt('VARIANT_ASSIGNMENT_INVALID', filePath + ': assignment file is not a JSON object');
  const file = raw as Record<string, unknown>;
  if (file._schema_version !== SCHEMA_VERSION) halt('VARIANT_ASSIGNMENT_INVALID', '_schema_version must be ' + SCHEMA_VERSION);
  const siteName = path.basename(siteRoot);
  if (file.site_id !== siteName) halt('VARIANT_ASSIGNMENT_INVALID', 'site_id ' + String(file.site_id) + ' does not match site root ' + siteName);
  if (typeof file.renderer_version !== 'string' || file.renderer_version.length === 0) {
    halt('VARIANT_ASSIGNMENT_INVALID', 'renderer_version missing');
  }
  const rendererVersion = file.renderer_version;
  if (file.source !== 'seed' && file.source !== 'fixture' && file.source !== 'review') {
    halt('VARIANT_ASSIGNMENT_INVALID', 'source must be seed|fixture|review, got ' + String(file.source));
  }
  const slots = file.slots;
  if (!isRecord(slots)) halt('VARIANT_ASSIGNMENT_INVALID', 'slots missing');
  const keys = Object.keys(slots);
  if (keys.length !== VARIANT_SLOTS.length || !VARIANT_SLOTS.every((slot) => keys.includes(slot))) {
    halt('VARIANT_ASSIGNMENT_INVALID', 'slots must name exactly: ' + VARIANT_SLOTS.join(', '));
  }
  const table = loadVariantModuleTable(rendererVersion);
  for (const slot of VARIANT_SLOTS) {
    const picked = slots[slot];
    if (typeof picked !== 'string' || !(table[slot] as readonly string[]).includes(picked)) {
      halt('VARIANT_ASSIGNMENT_INVALID', 'slot ' + slot + ' module ' + String(picked) + ' is not in renderer ' + rendererVersion + ' modules.json');
    }
  }
  return file as unknown as VariantAssignment;
}

/**
 * Resolve the effective assignment for a site render: use the written file when
 * one exists (it must target the running renderer version), otherwise derive
 * the seeded assignment and persist it for operator inspection.
 */
export async function resolveVariantAssignment(input: {
  siteId: string;
  siteRoot: string;
  seed: string;
}): Promise<{ assignment: Record<VariantSlot, string>; wroteAssignment: boolean }> {
  const { rendererVersion } = loadVariantModuleFile(ownModulesPath());
  const filePath = variantAssignmentPath(input.siteRoot);
  if (existsSync(filePath)) {
    const file = await parseVariantAssignment(input.siteRoot);
    if (file.site_id !== input.siteId) {
      halt('VARIANT_ASSIGNMENT_INVALID', 'site_id ' + file.site_id + ' does not match ' + input.siteId);
    }
    if (file.renderer_version !== rendererVersion) {
      halt(
        'VARIANT_ASSIGNMENT_INVALID',
        'variant-assignment.json renderer_version ' + file.renderer_version + ' does not match renderer ' + rendererVersion + ' for site ' + input.siteId + ' (pin the old renderer or request renderer_upgrade)'
      );
    }
    return { assignment: file.slots, wroteAssignment: false };
  }
  const seeded = seededAssignment(input.siteId, input.seed, rendererVersion);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(seeded, null, 2) + '\n');
  return { assignment: seeded.slots, wroteAssignment: true };
}

/**
 * Network spread: assign each site one of the firstIds x secondIds pairs; no
 * two sites share a pair within one call. Preferred index is the site's
 * position in the caller-sorted site list rotated by sha256(networkSeed)
 * (callers pass networkSeed as '<networkId>|<rendererVersion>' per version
 * group). Pairs the recorded occupancy set already holds are skipped by
 * probing forward; when the pool cannot give every site a distinct pair the
 * assignment halts VARIANT_SPREAD_EXHAUSTED naming the pool label, pool size
 * and site count —
 * reusing a pair renders two sites near-identically, so the failure is loud
 * at plan time instead of surfacing in the network comparison.
 */
export function assignNetworkPairs(
  sortedSiteIds: string[],
  networkSeed: string,
  firstIds: readonly string[],
  secondIds: readonly string[],
  occupied: ReadonlySet<string>,
  poolLabel: string
): Map<string, { first: string; second: string }> {
  const pairs = firstIds.flatMap((first) =>
    secondIds.map((second) => ({ key: first + '|' + second, first, second }))
  );
  const exhausted = (): never =>
    halt(
      'VARIANT_SPREAD_EXHAUSTED',
      'variant pool ' + String(pairs.length) + ' (' + poolLabel + ') pairs cannot cover ' + String(sortedSiteIds.length) + ' sites'
    );
  if (sortedSiteIds.length > pairs.length) exhausted();
  const rotation = Number.parseInt(sha256Hex(networkSeed).slice(0, 8), 16) % pairs.length;
  const usage = new Map<string, number>();
  for (const key of occupied) usage.set(key, (usage.get(key) ?? 0) + 1);
  const assigned = new Map<string, { first: string; second: string }>();
  for (const [position, siteId] of sortedSiteIds.entries()) {
    const preferred = (position + rotation) % pairs.length;
    let chosen = pairs[preferred] as { key: string; first: string; second: string };
    if ((usage.get(chosen.key) ?? 0) > 0) {
      let free: { key: string; first: string; second: string } | undefined;
      for (let step = 0; step < pairs.length; step += 1) {
        const candidate = pairs[(preferred + step) % pairs.length] as { key: string; first: string; second: string };
        if ((usage.get(candidate.key) ?? 0) === 0) {
          free = candidate;
          break;
        }
      }
      if (free !== undefined) {
        chosen = free;
      } else {
        exhausted();
      }
    }
    usage.set(chosen.key, (usage.get(chosen.key) ?? 0) + 1);
    assigned.set(siteId, { first: chosen.first, second: chosen.second });
  }
  return assigned;
}

/**
 * Tolerant raw read of 07-build/variant-assignment.json for non-target config
 * sites: the pair slots needed for occupancy, or null when the file is
 * missing or broken. Never validated, never written.
 */
function rawAssignmentSlots(siteRoot: string): { rendererVersion: string; source: string; slots: Record<string, unknown> } | null {
  const filePath = variantAssignmentPath(siteRoot);
  if (!existsSync(filePath)) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
  if (!isRecord(raw) || typeof raw.renderer_version !== 'string' || !isRecord(raw.slots)) return null;
  return {
    rendererVersion: raw.renderer_version,
    source: typeof raw.source === 'string' ? raw.source : 'seed',
    slots: raw.slots as Record<string, unknown>
  };
}

/** (hero|columns) and (header_nav|footer) pair keys out of a slot record; null when a slot is absent. */
function pairKeys(slots: Record<string, unknown>): { main: string | null; chrome: string | null } {
  return {
    main:
      typeof slots.hero === 'string' && typeof slots.columns === 'string'
        ? slots.hero + '|' + slots.columns
        : null,
    chrome:
      typeof slots.header_nav === 'string' && typeof slots.footer === 'string'
        ? slots.header_nav + '|' + slots.footer
        : null
  };
}

/** renderer_version from 07-build/build-record.json, read raw; null when absent or broken. */
function buildRecordVersion(siteRoot: string): string | null {
  const recordPath = path.join(siteRoot, '07-build', 'build-record.json');
  if (!existsSync(recordPath)) return null;
  try {
    const raw = JSON.parse(readFileSync(recordPath, 'utf8')) as unknown;
    if (isRecord(raw) && typeof raw.renderer_version === 'string') return raw.renderer_version;
  } catch {
    // broken record resolves like a missing one; the site's own render path validates it
  }
  return null;
}

interface SitePlan {
  siteId: string;
  siteRoot: string;
  isTarget: boolean;
  built: boolean;
  upgradeListed: boolean;
  hasFile: boolean;
  plannedVersion: string | null;
  file: VariantAssignment | null;
  migrated: boolean;
  respread: boolean;
  releasedMain: boolean;
  releasedChrome: boolean;
}

/**
 * Network-wide pre-pass run by renderSites and the photo gate before any
 * bundle prepare. Plan-then-write: every decision computes in memory and no
 * file is created, rewritten or deleted before step 5.
 *
 * 1. Resolve and parse. "Built" means 07-build/build-record.json exists
 *    (D5). Targets parse strictly via parseVariantAssignment; non-target
 *    config sites get a tolerant raw read and are never written. Planned
 *    version: unbuilt -> the caller-resolved version; built non-upgrade ->
 *    file version must equal resolved (the bundle's pin check moved
 *    upstream); built upgrade-listed -> file at to_version or at the
 *    record's version migrates to to_version, anything else halts.
 * 2. Migrate and validate. A file whose planned version differs validates
 *    every slot against the planned version's frozen table. A dropped
 *    module: unbuilt seed target re-spreads; review/fixture or built halts
 *    VARIANT_ASSIGNMENT_INVALID. Non-target drops are tolerated.
 * 3. Duplicate release per (planned version, pair). >=2 protected holders
 *    halt naming two sites; protected holders win over unprotected;
 *    unprotected-only ties keep the lowest site id. Protected = built or
 *    source review|fixture; unprotected = unbuilt seed. Only a target loser
 *    is rewritten; a non-target loser keeps occupying its pair.
 * 4. Capacity and spread per planned-version group: occupancy is every
 *    surviving planned pair; uncovered is every config site holding no
 *    planned pair; assignNetworkPairs over sorted uncovered ids; the
 *    capacity check counts every uncovered config site (M10).
 * 5. Writes, targets only: migrated files, then uncovered or released
 *    targets get seededAssignment base + spread overrides, source 'seed'.
 *    Kept files and non-targets are never touched, so reruns write nothing.
 *
 * Returns the site ids written.
 */
export async function ensureNetworkAssignments(input: {
  networkId: string;
  configSiteIds: string[];
  targets: Array<{ siteId: string; siteRoot: string; rendererVersion: string }>;
  siteRootFor: (siteId: string) => string;
  upgrade?: { to_version: string; site_ids: string[] };
  currentVersion?: string;
}): Promise<string[]> {
  const targetBySiteId = new Map(input.targets.map((target) => [target.siteId, target]));
  const scannedSiteIds = [
    ...new Set([...input.configSiteIds, ...input.targets.map((target) => target.siteId)])
  ];
  const configSiteIds = new Set(input.configSiteIds);
  const upgradeList = new Set(input.upgrade?.site_ids ?? []);

  // Step 1: resolve and parse.
  const sites = new Map<string, SitePlan>();
  for (const siteId of scannedSiteIds) {
    const target = targetBySiteId.get(siteId);
    const isTarget = target !== undefined;
    const siteRoot = isTarget ? target.siteRoot : input.siteRootFor(siteId);
    const built = existsSync(path.join(siteRoot, '07-build', 'build-record.json'));
    const upgradeListed = upgradeList.has(siteId);
    const hasFile = existsSync(variantAssignmentPath(siteRoot));
    const plan: SitePlan = {
      siteId,
      siteRoot,
      isTarget,
      built,
      upgradeListed,
      hasFile,
      plannedVersion: null,
      file: null,
      migrated: false,
      respread: false,
      releasedMain: false,
      releasedChrome: false
    };
    if (!isTarget) {
      const raw = rawAssignmentSlots(siteRoot);
      if (raw !== null) {
        const recordVersion = upgradeListed ? buildRecordVersion(siteRoot) : null;
        const toVersion = input.upgrade?.to_version;
        plan.plannedVersion =
          upgradeListed && toVersion !== undefined && (raw.rendererVersion === toVersion || raw.rendererVersion === recordVersion)
            ? toVersion
            : raw.rendererVersion;
        plan.file = {
          _schema_version: SCHEMA_VERSION,
          site_id: siteId,
          renderer_version: raw.rendererVersion,
          source: raw.source === 'fixture' || raw.source === 'review' ? raw.source : 'seed',
          slots: raw.slots as Record<VariantSlot, string>
        };
      }
      sites.set(siteId, plan);
      continue;
    }
    const resolvedVersion = target.rendererVersion;
    if (!hasFile) {
      plan.plannedVersion = resolvedVersion;
      sites.set(siteId, plan);
      continue;
    }
    const file = await parseVariantAssignment(siteRoot);
    plan.file = file;
    const toVersion = input.upgrade?.to_version;
    if (!built) {
      plan.plannedVersion = upgradeListed && toVersion !== undefined ? toVersion : resolvedVersion;
    } else if (!upgradeListed) {
      if (file.renderer_version !== resolvedVersion) {
        halt(
          'VARIANT_ASSIGNMENT_INVALID',
          'variant-assignment.json renderer_version ' + file.renderer_version +
            ' does not match resolved renderer ' + resolvedVersion + ' for built site ' + siteId +
            ' (pin the old renderer or request renderer_upgrade)'
        );
      }
      plan.plannedVersion = resolvedVersion;
    } else {
      const recordVersion = buildRecordVersion(siteRoot);
      if (file.renderer_version === toVersion) {
        plan.plannedVersion = toVersion as string;
      } else if (file.renderer_version === recordVersion) {
        plan.plannedVersion = toVersion as string;
      } else {
        halt(
          'VARIANT_ASSIGNMENT_INVALID',
          'variant-assignment.json renderer_version ' + file.renderer_version +
            ' matches neither upgrade target ' + String(toVersion) + ' nor build record version ' +
            String(recordVersion) + ' for site ' + siteId
        );
      }
    }
    sites.set(siteId, plan);
  }

  // Step 2: migrate and validate against the planned version's frozen table.
  for (const plan of sites.values()) {
    if (!plan.isTarget || plan.file === null || plan.plannedVersion === null) continue;
    if (plan.file.renderer_version === plan.plannedVersion) continue;
    const table = loadVariantModuleTable(plan.plannedVersion);
    const dropped = VARIANT_SLOTS.filter(
      (slot) => !(table[slot] as readonly string[]).includes(plan.file?.slots[slot] as string)
    );
    if (dropped.length === 0) {
      plan.migrated = true;
      continue;
    }
    const slot = dropped[0] as VariantSlot;
    const module = plan.file.slots[slot];
    if (!plan.built && plan.file.source === 'seed') {
      plan.respread = true;
      continue;
    }
    halt(
      'VARIANT_ASSIGNMENT_INVALID',
      'site ' + plan.siteId + ' slot ' + slot + ' module ' + module +
        ' is not in renderer ' + plan.plannedVersion + ' modules.json (upgrade cannot migrate)'
    );
  }

  // Step 3+4: duplicate release, then capacity and spread per planned-version group.
  const plannedVersions = [...new Set(
    [...sites.values()]
      .map((plan) => plan.plannedVersion)
      .filter((version): version is string => version !== null)
  )];
  const spreadDraws = new Map<string, { version: string; main: { first: string; second: string } | null; chrome: { first: string; second: string } | null }>();
  for (const version of plannedVersions) {
    const group = [...sites.values()].filter((plan) => plan.plannedVersion === version);
    for (const dimension of ['main', 'chrome'] as const) {
      const pairOf = (plan: SitePlan): string | null => {
        if (plan.file === null || plan.respread) return null;
        const keys = pairKeys(plan.file.slots);
        return dimension === 'main' ? keys.main : keys.chrome;
      };
      const protectedFlag = (plan: SitePlan): boolean =>
        plan.built || plan.file?.source === 'review' || plan.file?.source === 'fixture';
      const holders = new Map<string, SitePlan[]>();
      for (const plan of group) {
        const pair = pairOf(plan);
        if (pair === null) continue;
        const list = holders.get(pair) ?? [];
        list.push(plan);
        holders.set(pair, list);
      }
      const occupied = new Set<string>();
      const uncovered: string[] = [];
      for (const [pair, list] of holders) {
        const protectedHolders = list.filter(protectedFlag);
        if (protectedHolders.length >= 2) {
          halt(
            'VARIANT_ASSIGNMENT_INVALID',
            'protected sites ' + protectedHolders[0]!.siteId + ' and ' + protectedHolders[1]!.siteId +
              ' share the ' + (dimension === 'main' ? 'hero x columns' : 'header_nav x footer') +
              ' pair ' + pair + ' on renderer ' + version
          );
        }
        if (list.length === 1) {
          occupied.add(pair);
          continue;
        }
        const keeper = protectedHolders[0] ?? list.slice().sort((a, b) => (a.siteId < b.siteId ? -1 : 1))[0];
        occupied.add(pair);
        for (const plan of list) {
          if (plan !== keeper && plan.isTarget) {
            if (dimension === 'main') plan.releasedMain = true;
            else plan.releasedChrome = true;
          }
        }
      }
      // Occupancy is the surviving planned pairs; a released or respread
      // target surrenders its old pair before draws.
      for (const plan of group) {
        const pair = pairOf(plan);
        if (pair === null) continue;
        const released = dimension === 'main' ? plan.releasedMain : plan.releasedChrome;
        if (!released && !plan.respread) occupied.add(pair);
      }
      for (const plan of group) {
        const pair = pairOf(plan);
        const released = dimension === 'main' ? plan.releasedMain : plan.releasedChrome;
        if ((pair === null || released || plan.respread) && configSiteIds.has(plan.siteId)) {
          uncovered.push(plan.siteId);
        }
      }
      // A config site with no planned pair anywhere (missing or broken
      // non-target file) stays uncovered on every dimension and counts
      // against every pool, matching the subset-build accounting.
      for (const plan of sites.values()) {
        if (plan.plannedVersion === null && configSiteIds.has(plan.siteId)) {
          uncovered.push(plan.siteId);
        }
      }
      if (uncovered.length === 0) continue;
      // A stale non-target version with no frozen dir never entered a group
      // before, so capacity stays tolerated there; a target that must draw
      // on the version still needs the table and halts without it.
      const targetNeedsDraw = uncovered.some((siteId) => targetBySiteId.has(siteId));
      let table: VariantModuleTable;
      try {
        table = loadVariantModuleTable(version);
      } catch (error) {
        if (
          error instanceof VariantAssignmentHalt &&
          error.code === 'RENDERER_VERSION_UNAVAILABLE' &&
          !targetNeedsDraw
        ) {
          continue;
        }
        throw error;
      }
      const pool = dimension === 'main' ? table.hero.length * table.columns.length : table.header_nav.length * table.footer.length;
      const poolLabel = dimension === 'main' ? 'hero x columns' : 'header_nav x footer';
      if (uncovered.length > pool - occupied.size) {
        halt(
          'VARIANT_SPREAD_EXHAUSTED',
          'variant pool ' + String(pool) + ' (' + poolLabel + ') pairs cannot cover ' +
            String(uncovered.length) + ' sites on renderer ' + version + ' (' + String(occupied.size) + ' pair(s) already recorded)'
        );
      }
      const draws = assignNetworkPairs(
        uncovered.sort(),
        input.networkId + '|' + version + (dimension === 'chrome' ? '|chrome' : ''),
        dimension === 'main' ? table.hero : table.header_nav,
        dimension === 'main' ? table.columns : table.footer,
        occupied,
        poolLabel
      );
      for (const plan of group) {
        if (!plan.isTarget) continue;
        const entry = spreadDraws.get(plan.siteId) ?? { version, main: null, chrome: null };
        entry.version = version;
        const draw = draws.get(plan.siteId);
        if (draw !== undefined) {
          if (dimension === 'main') entry.main = draw;
          else entry.chrome = draw;
        }
        spreadDraws.set(plan.siteId, entry);
      }
    }
  }

  // Step 5: writes, targets only. Migrated files first, then uncovered or
  // released targets get the seeded base with spread overrides.
  const written: string[] = [];
  const writeAssignment = (plan: SitePlan, file: VariantAssignment): void => {
    const filePath = variantAssignmentPath(plan.siteRoot);
    mkdirSync(path.dirname(filePath), { recursive: true });
    writeFileSync(filePath, JSON.stringify(file, null, 2) + '\n');
    written.push(plan.siteId);
  };
  const pending = [...sites.values()].filter((plan) => plan.isTarget);
  for (const plan of pending) {
    if (!plan.migrated) continue;
    if (plan.releasedMain || plan.releasedChrome) continue;
    writeAssignment(plan, { ...plan.file as VariantAssignment, renderer_version: plan.plannedVersion as string });
  }
  for (const plan of pending) {
    const draws = spreadDraws.get(plan.siteId);
    const needsMain = plan.file === null || plan.respread || plan.releasedMain;
    const needsChrome = plan.file === null || plan.respread || plan.releasedChrome;
    const needsWrite = plan.file === null || plan.respread || plan.migrated || plan.releasedMain || plan.releasedChrome;
    if (!needsWrite || (plan.migrated && !plan.releasedMain && !plan.releasedChrome)) continue;
    const version = plan.plannedVersion as string;
    const seeded = seededAssignment(plan.siteId, readSiteSeed(plan.siteRoot, plan.siteId), version);
    const base = plan.file === null || plan.respread
      ? seeded.slots
      : { ...plan.file.slots };
    const main = needsMain ? draws?.main ?? null : null;
    const chrome = needsChrome ? draws?.chrome ?? null : null;
    if ((needsMain && main === null) || (needsChrome && chrome === null)) {
      halt('VARIANT_ASSIGNMENT_INVALID', 'no network pair for site ' + plan.siteId + ' (not in config site list)');
    }
    const file: VariantAssignment = {
      _schema_version: SCHEMA_VERSION,
      site_id: plan.siteId,
      renderer_version: version,
      source: 'seed',
      slots: {
        ...base,
        ...(main !== null ? { hero: main.first, columns: main.second } : {}),
        ...(chrome !== null ? { header_nav: chrome.first, footer: chrome.second } : {})
      } as Record<VariantSlot, string>
    };
    writeAssignment(plan, file);
  }
  return written;
}
