// The shared network-text gate (network-text-gates plan D3-D9): one call
// every refusal path runs — renderSites, prepareRenderedReview,
// check-site-design.ts --network and design-prep's G7 recompute.
// gateNetworkText collects through the merged collector with the gate's
// required set, adds the package-surface input checks and the CSS content
// rule, and returns the findings; gateReport renders the refusal text;
// writeDesignRequests is the only write, merging design-review-request.json
// on writable design-lane carriers and CSS violators (C6). Nothing else in
// this module writes.

import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  collectNetworkText,
  isCarrier,
  repeatGroups,
  siteModes,
  type ChromePairHit,
  type CollectedNetworkText,
  type InputFailure,
  type Lane,
  type RepeatGroup,
  type SiteMode,
  type TextEntry,
} from './index';
import {
  checkPackageCssContent,
  declaredFiles,
  hasSitePackage,
  parseSitePackage,
  SITE_PACKAGE_DIR,
  SitePackageViolation,
  type SitePackage,
} from '../site-design';
import { buildRecordPath, SITE_RENDER_PHASE } from '../build-record';
import {
  PACKAGE_MIN_RENDERER,
  resolveRendererVersion,
  versionLt,
} from '../../../dev-render-satellite/scripts/render-sites';
import {
  loadProvidersDossier,
  type ProvidersDossier,
} from '../../../write-satellite-content/scripts/content-weaver-contract';
import { writeJsonAtomic } from '../atomic-write';
import { mergeReviewRequest, REVIEW_REQUEST_SCHEMA, type ReviewRequest } from '../design-review-request';
import type { NetworkLedger, SatelliteNetworkConfig } from '../../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export interface NetworkTextGateResult {
  collected: CollectedNetworkText;
  inputFailures: InputFailure[];
  repeatGroups: RepeatGroup[];
  chromePairs: ChromePairHit[];
  packageViolations: { siteId: string; violation: SitePackageViolation }[];
}

// Sites that already produced a renderer surface and therefore owe every
// input their resolved renderer consumes (D3): compared ledger sites past
// the never-built states, plus any compared site holding a build record.
export function builtSiteIds(artifactRoot: string, ledger: NetworkLedger): Set<string> {
  const built = new Set<string>();
  const rendered: Set<string | null> = new Set(ledger.phase_log
    .filter((entry) => entry.phase === SITE_RENDER_PHASE && entry.status === 'completed')
    .map((entry) => entry.site_id));
  for (const row of ledger.sites) {
    if (row.current_state === 'archived' || row.current_state === 'aborted') continue;
    if (row.current_state !== 'planned' && row.current_state !== 'building' && row.current_state !== 'halted'
      || existsSync(buildRecordPath(join(artifactRoot, row.site_id))) || rendered.has(row.site_id)) {
      built.add(row.site_id);
    }
  }
  return built;
}

// The dossier is a marks input only (D4): absent means no exemptions, so an
// inactive stand-in collects; present-but-invalid is an input failure — a
// real network always ships providers.json, and dossier rows wrongly read as
// copy create false repeats. network_id resolves from network.json like the
// save check, else the artifact root name.
function gateDossier(artifactRoot: string): { dossier: ProvidersDossier; invalid: boolean } {
  const providersPath = join(artifactRoot, '00-network', 'providers.json');
  const networkJson = join(artifactRoot, 'network.json');
  let networkId = basename(artifactRoot);
  try {
    const parsed = JSON.parse(readFileSync(networkJson, 'utf8')) as { network_id?: unknown };
    if (typeof parsed.network_id === 'string' && parsed.network_id !== '') networkId = parsed.network_id;
  } catch {
    // Absent or unreadable network.json: the directory name keys the stand-in.
  }
  const standIn: ProvidersDossier = {
    _schema_version: '1.0.0',
    network_id: networkId,
    active: false,
    client: { name: '', website: '' },
    geographies: [],
  };
  if (!existsSync(providersPath)) return { dossier: standIn, invalid: false };
  try {
    return { dossier: loadProvidersDossier(providersPath), invalid: false };
  } catch {
    return { dossier: standIn, invalid: true };
  }
}

export async function gateNetworkText(args: {
  artifactRoot: string;
  ledger: NetworkLedger;
  config: SatelliteNetworkConfig;
  workedSiteIds: string[];
  rendererUpgrade?: { to_version: string; site_ids: string[] };
}): Promise<NetworkTextGateResult> {
  const { artifactRoot, ledger, config } = args;
  // D3/D10: required = the caller's worked set ∪ sites with build history —
  // the build and prep pass their targets, --network passes its writable set.
  const required = new Set<string>([...args.workedSiteIds, ...builtSiteIds(artifactRoot, ledger)]);

  const { dossier, invalid } = gateDossier(artifactRoot);
  const collected = collectNetworkText({ artifactRoot, ledger, config, dossier, requiredSiteIds: required });
  const inputFailures: InputFailure[] = [...collected.failures];
  if (invalid) {
    inputFailures.push({ siteId: '00-network', file: '00-network/providers.json', reason: 'unparseable' });
  }

  // The package-manifest clause of "every source the site's resolved
  // renderer consumes" (D3): a required site at PACKAGE_MIN_RENDERER or
  // newer owes a site-design package.
  for (const siteId of required) {
    if (!collected.modes.has(siteId)) continue;
    const siteRoot = join(artifactRoot, siteId);
    const version = await resolveRendererVersion({ siteRoot, siteId, upgrade: args.rendererUpgrade });
    if (!versionLt(version, PACKAGE_MIN_RENDERER) && !hasSitePackage(siteRoot)) {
      inputFailures.push({
        siteId,
        file: join(siteId, SITE_PACKAGE_DIR, 'manifest.json'),
        reason: 'missing',
      });
    }
  }

  const { groups, chromePairs } = repeatGroups(collected);
  const carrierChromePairs = chromePairs.filter((hit) => {
    const entry = collected.entries.find(
      (candidate) => candidate.role === 'chrome' && candidate.siteId === hit.siteId && candidate.field === hit.field,
    );
    return entry !== undefined && isCarrier(entry, collected);
  });

  const packageViolations: { siteId: string; violation: SitePackageViolation }[] = [];
  for (const siteId of collected.modes.keys()) {
    const siteRoot = join(artifactRoot, siteId);
    if (!hasSitePackage(siteRoot)) continue;
    const manifestPath = join(siteRoot, SITE_PACKAGE_DIR, 'manifest.json');
    let pkg: SitePackage;
    try {
      pkg = parseSitePackage(readFileSync(manifestPath, 'utf8'));
    } catch (error) {
      if (!(error instanceof SitePackageViolation)) throw error;
      // The collector already emitted this failure on a required site; a
      // non-required parse failure only reaches the report when required.
      const emitted = inputFailures.some(
        (failure) => failure.siteId === siteId && failure.file.endsWith(join(SITE_PACKAGE_DIR, 'manifest.json')),
      );
      if (!emitted && required.has(siteId)) {
        inputFailures.push({ siteId, file: join(siteId, SITE_PACKAGE_DIR, 'manifest.json'), reason: 'unparseable' });
      }
      continue;
    }
    if (required.has(siteId)) {
      for (const rel of declaredFiles(pkg)) {
        const file: string = join(siteId, SITE_PACKAGE_DIR, rel);
        if (!existsSync(join(artifactRoot, file))
          && !inputFailures.some((failure) => failure.file === file)) {
          inputFailures.push({ siteId, file, reason: 'missing' });
        }
      }
    }
    // Package-source violations refuse only on a required site: the same
    // read-only CSS that cannot block another site's build still carries a
    // design-review reason (F2/D8).
    if (!required.has(siteId)) continue;
    for (const violation of checkPackageCssContent(join(siteRoot, SITE_PACKAGE_DIR), pkg)) {
      packageViolations.push({ siteId, violation });
    }
  }

  return {
    collected,
    inputFailures,
    repeatGroups: groups,
    chromePairs: carrierChromePairs,
    packageViolations,
  };
}

// ---------- report ----------

const PHASE_BY_LANE: Record<Lane, string> = {
  content: 'content-review',
  photo: 'network-photo-gate',
  design: 'network-homepage-design',
};

const phaseFor = (lane: Lane | null): string => (lane === null ? PHASE_BY_LANE.content : PHASE_BY_LANE[lane]);

const entrySiteMode = (collected: CollectedNetworkText, siteId: string): SiteMode =>
  collected.modes.get(siteId) ?? 'read-only';

// A carrier line's repair route (D5): the lane's phase, cycle-pages sites
// re-enter through /satellite-republish, photo carriers through a corrected
// placements reply.
const carrierRoute = (carrier: TextEntry, collected: CollectedNetworkText): string => {
  let route = ' -> ' + phaseFor(carrier.lane);
  if (entrySiteMode(collected, carrier.siteId) === 'cycle-pages') route += ' via /satellite-republish';
  if (carrier.lane === 'photo') route += ' via corrected placements reply';
  return route;
};

const carrierLine = (carrier: TextEntry, collected: CollectedNetworkText): string =>
  '  carrier ' + carrier.siteId + ' ' + carrier.file + ' ' + carrier.field
  + ' owner=' + carrier.owner + ' lane=' + carrier.lane + carrierRoute(carrier, collected);

// Why a non-carrier entry is named but not asked (D5): plan- or
// renderer-owned text is nobody's repair, writer text on a non-writable
// surface waits for its own mode.
const otherWhy = (entry: TextEntry, collected: CollectedNetworkText): string =>
  entry.owner !== 'writer' ? 'owner=' + entry.owner : 'mode=' + entrySiteMode(collected, entry.siteId);

const otherLine = (entry: TextEntry, collected: CollectedNetworkText): string =>
  '  other  ' + entry.siteId + ' ' + entry.file + ' ' + entry.field
  + ' owner=' + entry.owner + ': ' + otherWhy(entry, collected);

const repeatBlock = (text: string, carriers: TextEntry[], others: TextEntry[], collected: CollectedNetworkText): string[] =>
  [
    'repeat ' + JSON.stringify(text),
    ...carriers.map((carrier) => carrierLine(carrier, collected)),
    ...others.map((entry) => otherLine(entry, collected)),
  ];

// One line per site per group: the carrier entries print first, then every
// non-carrier site holding the norm sorted by id. Groups print sorted by
// norm so the report is deterministic.
export function gateReport(result: NetworkTextGateResult): string {
  const { collected } = result;
  const lines: string[] = [];
  for (const group of result.repeatGroups.slice().sort((a, b) => a.norm.localeCompare(b.norm))) {
    const carrierSiteIds = new Set(group.carriers.map((carrier) => carrier.siteId));
    const seen = new Set<string>();
    const others: TextEntry[] = [];
    for (const entry of group.entries.slice().sort((a, b) => a.siteId.localeCompare(b.siteId))) {
      if (carrierSiteIds.has(entry.siteId) || seen.has(entry.siteId)) continue;
      seen.add(entry.siteId);
      others.push(entry);
    }
    lines.push(...repeatBlock(group.entries[0].text, group.carriers, others, collected));
  }
  for (const hit of result.chromePairs) {
    const own = collected.entries.find(
      (entry) => entry.role === 'chrome' && entry.siteId === hit.siteId && entry.field === hit.field,
    ) as TextEntry;
    const peer = collected.entries.find(
      (entry) => entry.role === 'chrome' && entry.siteId === hit.peerSiteId && entry.field === hit.peerField,
    );
    const peerIsCarrier = peer !== undefined && isCarrier(peer, collected);
    lines.push(
      ...repeatBlock(hit.value, [own], peer === undefined || peerIsCarrier ? [] : [peer], collected),
    );
    if (peer !== undefined && peerIsCarrier) lines.push(carrierLine(peer, collected));
  }
  for (const { siteId, violation } of result.packageViolations) {
    const route = entrySiteMode(collected, siteId) === 'writable'
      ? ' -> network-homepage-design'
      : ' -> mode=' + entrySiteMode(collected, siteId);
    lines.push('package-violation ' + siteId + ' ' + violation.rule + ': ' + violation.detail + route);
  }
  for (const failure of result.inputFailures) {
    lines.push('input-failure ' + failure.siteId + ' ' + failure.file + ': ' + failure.reason);
  }
  return lines.join('\n');
}

// ---------- design-review requests (D6) ----------

interface DesignFinding {
  reason: string;
  pair: string[];
}

// The site's design-lane findings in deterministic order: repeat groups
// sorted by norm, other site ids sorted inside each reason; package
// violations in collection order.
function designFindings(result: NetworkTextGateResult, siteId: string): DesignFinding[] {
  const findings: DesignFinding[] = [];
  for (const group of result.repeatGroups.slice().sort((a, b) => a.norm.localeCompare(b.norm))) {
    for (const carrier of group.carriers) {
      if (carrier.siteId !== siteId || carrier.lane !== 'design') continue;
      const others = [...new Set(group.entries.map((entry) => entry.siteId))]
        .filter((id) => id !== siteId)
        .sort();
      findings.push({
        // The reason's file segment is the collector's site-relative path —
        // design-prep's G7 recompare keeps a live reason only byte-equal.
        reason: 'SITE_PACKAGE_TEXT_REPEAT: ' + siteId + '/' + carrier.file
          + ': ' + JSON.stringify(carrier.text) + ' also on ' + others.join(', '),
        pair: [siteId, ...others],
      });
    }
  }
  for (const { siteId: violator, violation } of result.packageViolations) {
    if (violator !== siteId) continue;
    findings.push({ reason: 'SITE_PACKAGE_CSS_CONTENT: ' + siteId + '/' + violation.detail, pair: [siteId] });
  }
  return findings;
}

// The request reason strings without the write (G7 + --network callers).
export function designReasonsForSite(result: NetworkTextGateResult, siteId: string): string[] {
  return designFindings(result, siteId).map((finding) => finding.reason);
}

// The gate's only write (C6): one design-review-request.json per writable
// site carrying design reasons, merged through the shared request merge.
export async function writeDesignRequests(
  artifactRoot: string,
  result: NetworkTextGateResult,
): Promise<Map<string, string[]>> {
  const written = new Map<string, string[]>();
  for (const [siteId, mode] of result.collected.modes) {
    if (mode !== 'writable') continue;
    const findings = designFindings(result, siteId);
    if (findings.length === 0) continue;
    const requestPath = join(artifactRoot, siteId, '05-design-system', 'design-review-request.json');
    const existing: ReviewRequest | null = existsSync(requestPath)
      ? (JSON.parse(readFileSync(requestPath, 'utf8')) as ReviewRequest)
      : null;
    await writeJsonAtomic(
      requestPath,
      mergeReviewRequest(existing, findings.map((finding) => finding.reason), findings.map((finding) => finding.pair)),
      REVIEW_REQUEST_SCHEMA,
    );
    written.set(siteId, findings.map((finding) => finding.reason));
  }
  return written;
}
