import { mkdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { appendPhaseLog, readNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { rootSpecDir } from '../../../hooks/infrastructure/paths';

const allowedForceResetPhases = [
  'per-site-persona',
  'per-site-ia',
  'per-site-design-system',
  'per-site-schema-discovery',
  'per-site-authority-links',
  'per-site-image-bootstrap',
  'per-site-content-weave',
  'per-site-build',
  'per-site-audit',
  'per-site-domain-purchase',
  'per-site-deploy'
] as const;

const lockRetryMs = 25;
const lockTimeoutMs = 5000;
const inProcessTickets = new Map<string, number>();
const inProcessServing = new Map<string, number>();

function networkRoot(networkId: string): string {
  return join(rootSpecDir(), 'workspaces', 'seo', 'deliverables', 'seo', 'satellite-network', networkId);
}

function siteRoot(networkId: string, siteId: string): string {
  return join(networkRoot(networkId), siteId);
}

function lockPath(networkId: string): string {
  return join(networkRoot(networkId), '.force-reset.lock');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function claimForceResetTicket(networkId: string): number {
  const ticket = inProcessTickets.get(networkId) ?? 0;
  inProcessTickets.set(networkId, ticket + 1);
  if (!inProcessServing.has(networkId)) inProcessServing.set(networkId, ticket);
  return ticket;
}

async function waitForForceResetTicket(networkId: string, ticket: number): Promise<void> {
  while (inProcessServing.get(networkId) !== ticket) {
    await sleep(lockRetryMs);
  }
}

function releaseForceResetTicket(networkId: string, ticket: number): void {
  const nextTicket = ticket + 1;
  const nextUnclaimedTicket = inProcessTickets.get(networkId) ?? nextTicket;
  if (nextTicket >= nextUnclaimedTicket) {
    inProcessTickets.delete(networkId);
    inProcessServing.delete(networkId);
    return;
  }
  inProcessServing.set(networkId, nextTicket);
}

async function acquireForceResetLock(networkId: string): Promise<void> {
  const started = Date.now();
  const path = lockPath(networkId);
  while (true) {
    try {
      await mkdir(path);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'EEXIST') throw error;
      if (Date.now() - started > lockTimeoutMs) {
        throw new Error(`SATELLITE_FORCE_RESET_LOCK_TIMEOUT: network_id=${networkId} lock_path=${path}`);
      }
      await sleep(lockRetryMs);
    }
  }
}

async function forceResetSiteInner(networkId: string, siteId: string, phase: string, nowIso: string): Promise<string> {
  const ledger = await readNetworkLedger(networkId);
  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error(`SATELLITE_FORCE_RESET_SITE_UNKNOWN: network_id=${networkId} site_id=${siteId}`);
  if (site.current_state === 'live' || site.current_state === 'handed_off' || site.handed_off === true) {
    throw new Error(`SATELLITE_FORCE_RESET_REFUSED: network_id=${networkId} site_id=${siteId} state=${site.current_state} handed_off=${site.handed_off === true}`);
  }
  if (!allowedForceResetPhases.includes(phase as never)) {
    throw new Error(`SATELLITE_FORCE_RESET_PHASE_UNKNOWN: phase=${phase} allowed=${allowedForceResetPhases.join(',')}`);
  }

  const eventIndex = ledger.phase_log.length + 1;
  const archivePath = join(siteRoot(networkId, siteId), `08-audit.failed.event-${eventIndex}`);
  await rename(join(siteRoot(networkId, siteId), '08-audit'), archivePath);
  await appendPhaseLog(networkId, {
    phase,
    site_id: siteId,
    started_at: nowIso,
    completed_at: nowIso,
    status: 'completed',
    input_hash: `force-reset:event-${eventIndex}`,
    output_hash: '',
    deliverables: [archivePath.replace(/\\/g, '/')],
    error: null,
    event_type: 'force_reset'
  });
  return archivePath;
}

export async function forceResetSite(networkId: string, siteId: string, phase: string, nowIso = new Date().toISOString()): Promise<string> {
  const ticket = claimForceResetTicket(networkId);
  await waitForForceResetTicket(networkId, ticket);
  try {
    await acquireForceResetLock(networkId);
    try {
      return await forceResetSiteInner(networkId, siteId, phase, nowIso);
    } finally {
      await rm(lockPath(networkId), { recursive: true, force: true });
    }
  } finally {
    releaseForceResetTicket(networkId, ticket);
  }
}

if (require.main === module) {
  const [, , networkId, siteId, phase] = process.argv;
  if (!networkId) throw new Error('MISSING_INPUT: network_id');
  if (!siteId) throw new Error('MISSING_INPUT: site_id');
  if (!phase) throw new Error('MISSING_INPUT: phase');
  forceResetSite(networkId, siteId, phase).then((archivePath) => {
    process.stdout.write(`${archivePath}\n`);
  });
}
