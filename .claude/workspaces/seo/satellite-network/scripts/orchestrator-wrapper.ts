import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { evaluatePhaseInputs } from '../../../../hooks/infrastructure/phase-precondition';
import { appendPhaseLog, readLatestLedgerPhaseHash, readPbnConfig } from './pbn-ledger';

interface PhaseInputMap {
  [phase: string]: string[];
}

export interface PhaseDecision {
  phase: string;
  shouldRun: boolean;
  reason: string;
  inputHash: string;
}

export interface DevBuildAstroHandoffInputs {
  output_path: string;
  project_name: string;
  writer_content_path: string;
  design_system_path: string;
  image_slots_path: string;
}

export type StatusReportRunner = (networkId: string) => Promise<void>;

export class StatusDebouncer {
  private firstTransitionAt = 0;
  private lastTransitionAt = 0;

  constructor(
    private readonly stableWindowMs = 2000,
    private readonly hardCapMs = 30000,
  ) {}

  recordTransition(now: number): void {
    if (this.firstTransitionAt === 0) this.firstTransitionAt = now;
    this.lastTransitionAt = now;
  }

  shouldFlush(now: number): boolean {
    if (this.firstTransitionAt === 0) return false;
    return now - this.lastTransitionAt >= this.stableWindowMs || now - this.firstTransitionAt >= this.hardCapMs;
  }

  flush(): void {
    this.firstTransitionAt = 0;
    this.lastTransitionAt = 0;
  }
}

async function loadPhaseInputMap(): Promise<PhaseInputMap> {
  const content = await readFile(join('.claude', 'workspaces', 'seo', 'satellite-network', 'phase-input-map.json'), 'utf8');
  return JSON.parse(content) as PhaseInputMap;
}

async function phaseInputPaths(phase: string, siteRoot: string): Promise<string[]> {
  const inputMap = await loadPhaseInputMap();
  return inputMap[phase].map((input) => join(siteRoot, input));
}

export async function decidePhaseRun(networkId: string, siteId: string, phase: string, siteRoot: string): Promise<PhaseDecision> {
  const phaseInputs = await phaseInputPaths(phase, siteRoot);
  const lastInputHash = await readLatestLedgerPhaseHash(networkId, siteId, phase);
  const evaluation = await evaluatePhaseInputs(phaseInputs, lastInputHash);
  return {
    phase,
    shouldRun: evaluation.shouldRun,
    reason: evaluation.shouldRun ? 'input changed' : 'skipped: already complete',
    inputHash: evaluation.inputHash
  };
}

export function buildDevBuildAstroHandoffInputs(siteId: string, siteRoot: string): DevBuildAstroHandoffInputs {
  return {
    output_path: join(siteRoot, '07-build'),
    project_name: siteId,
    writer_content_path: join(siteRoot, '04-content', 'pages'),
    design_system_path: join(siteRoot, '05-design-system', 'tokens.yaml'),
    image_slots_path: join(siteRoot, '06-images')
  };
}

export class SatelliteNetworkOrchestratorWrapper {
  constructor(
    private readonly statusReportRunner: StatusReportRunner,
    private readonly debouncer = new StatusDebouncer(),
  ) {}

  recordLedgerTransition(now: number): void {
    this.debouncer.recordTransition(now);
  }

  async decideAndRecordPhaseRun(
    networkId: string,
    siteId: string,
    phase: string,
    siteRoot: string,
    nowIso = new Date().toISOString(),
  ): Promise<PhaseDecision> {
    const decision = await decidePhaseRun(networkId, siteId, phase, siteRoot);
    if (!decision.shouldRun) {
      await appendPhaseLog(networkId, {
        phase,
        site_id: siteId,
        started_at: nowIso,
        completed_at: nowIso,
        status: 'skipped',
        input_hash: decision.inputHash,
        output_hash: '',
        deliverables: [],
        error: null
      });
      this.recordLedgerTransition(Date.parse(nowIso));
    }
    return decision;
  }

  async flushStatusReportIfDue(networkId: string, now: number): Promise<boolean> {
    if (!this.debouncer.shouldFlush(now)) return false;
    await this.statusReportRunner(networkId);
    this.debouncer.flush();
    return true;
  }
}

export async function readNetworkConcurrencyCap(networkId: string): Promise<number> {
  const config = await readPbnConfig(networkId);
  return config.network_concurrency_cap ?? 4;
}
