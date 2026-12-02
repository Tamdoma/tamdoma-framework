import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getCheckpointGate, resolveCheckpointGate } from '../../../hooks/infrastructure/hook-state';
import type { CheckpointResolutionResult, GateApprovalProof, StampedCheckpointGate } from '../../../hooks/infrastructure/hook-state';
import { getStateMdPath } from '../../../hooks/infrastructure/hook-state-core';
import type { CheckpointGateState } from '../../../hooks/infrastructure/hook-state-core';
import { specPath } from '../../../hooks/infrastructure/paths';
import { formatInvalidSelection, parseEffectivePhases, parseWorkspaceStateSnapshot } from '../../../hooks/infrastructure/phase-actor';
import { assertBodyBindings } from '../../../workspaces/seo/satellite-network/lib/body-binding';
import { networkArtifactRoot, networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { setGateIntent, type UpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { auditEvidenceTtlDays, readDeployReadiness, readNetworkLedger, readSatelliteConfig, updateNetworkLedger, writeNetworkState, type NetworkLedger, type SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { DomainPurchaseHalt, assertPurchaseTotalsWithinCaps, purchaseTotalMatrices, sumPriorSpend, type PriorSpend, type PurchaseTotalSelection } from '../../dev-cf-domain-purchase/libraries/domain-purchase-core';
import { checkEarlyDomains, earlyCheckProblemLines, liveLogSiteIds, type EarlyCheckInput, type EarlyCheckResult } from '../../dev-cf-domain-purchase/libraries/early-check';
import { assignedHostingAccounts, purchaseApprovalFor, siteDomainReady, sitesNeedingPurchase, type SpendCaps } from '../../dev-cf-domain-purchase/libraries/purchase-approval';
import { BuildRecordHalt, buildFreshness, buildRecordFileHash, type BuildRecord, SITE_RENDER_PHASE } from '../../_shared/libraries/build-record';
import { parseReviewEnvelope, reviewFreshness, ReviewRecordHalt, type PairCoverage, type RenderedReviewEnvelope, type ReviewResult } from '../../_shared/libraries/satellite-review-records';
import { readSitemap } from '../../_shared/libraries/satellite-site-capture';
import { treeHash } from '../../_shared/libraries/tree-hash';

const REVIEW_REGIONS = ['chrome', 'main'] as const;

// Audited dist hash rides in the per-site comparison payload the audit phase
// writes; the approval's own readiness read stays the network deploy-readiness
// file.
interface AuditPayloadHashes {
  source_artifact_hashes?: { dist_tree_hash?: unknown };
}

const readAuditedDistHash = async (siteRoot: string, siteId: string): Promise<string> => {
  const payloadPath = path.join(siteRoot, '08-audit', 'per-site-comparison-payload.json');
  let value: AuditPayloadHashes;
  try {
    value = JSON.parse(await readFile(payloadPath, 'utf8')) as AuditPayloadHashes;
  } catch (error) {
    throw new Error(`SATELLITE_APPROVAL_AUDIT_PAYLOAD_INVALID: site=${siteId} ${payloadPath}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const audited = value.source_artifact_hashes?.dist_tree_hash;
  if (typeof audited !== 'string' || audited === '') {
    throw new Error(`SATELLITE_APPROVAL_AUDIT_PAYLOAD_INVALID: site=${siteId} source_artifact_hashes.dist_tree_hash missing`);
  }
  return audited;
};

const recordedRenderHash = (ledger: NetworkLedger, siteId: string): string => {
  const recorded = ledger.phase_log
    .filter((entry) => entry.site_id === siteId && entry.phase === SITE_RENDER_PHASE && entry.status === 'completed')
    .at(-1)?.output_hash;
  if (!recorded) {
    throw new Error(`SATELLITE_APPROVAL_RECORD_MISSING: site=${siteId} no completed site-render output_hash`);
  }
  return recorded;
};

// site_url mirrors the renderer writer: the ledger's planned domain name.
const rendererSiteUrl = (ledger: NetworkLedger, siteId: string): string => {
  const name = ledger.sites.find((site) => site.site_id === siteId)?.domain?.name;
  if (!name) {
    throw new Error(`SATELLITE_APPROVAL_DOMAIN_MISSING: site=${siteId} no ledger domain name`);
  }
  return 'https://' + name.replace(/^https?:\/\//, '').replace(/\/+$/, '');
};

const envelopeForApproval = async (networkId: string): Promise<RenderedReviewEnvelope> => {
  try {
    return await parseReviewEnvelope(networkArtifactRoot(networkId));
  } catch (error) {
    if (error instanceof ReviewRecordHalt) {
      throw new Error(`SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID: ${error.field}: ${error.message}`);
    }
    throw error;
  }
};

// D15 renderer branch: approval binds to the reviewed bytes. Every site needs
// audited == recorded == current dist hashes, a parsing build record with no
// stale inputs, a fresh passing review_results entry, an empty repairs list,
// and a p2_coverage entry for every pair sharing a sitemap page kind per
// region with the covering site's entry fresh.
// D6: reject --from-recorded-intent and the 0.4.0 reject rerun reuse this
// same check; onlySiteIds restricts the per-site loop and the P2 pair lattice
// to sites inside the filter (default: every config site, unchanged).
export const assertReviewedBuilds = async (networkId: string, ledger: NetworkLedger, config: SatelliteNetworkConfig, onlySiteIds?: readonly string[]): Promise<RenderedReviewEnvelope> => {
  const networkRoot = networkArtifactRoot(networkId);
  const envelope = await envelopeForApproval(networkId);
  if (envelope.repairs.length > 0) {
    throw new Error(`SATELLITE_APPROVAL_REPAIRS_PENDING: repairs=${envelope.repairs.map((repair) => repair.unit_id).join(',')}`);
  }
  const resultsBySite = new Map<string, ReviewResult>(envelope.review_results.map((result) => [result.site_id, result]));
  const freshnessBySite = new Map<string, string>();
  const sharedKinds = new Map<string, Set<string>>();
  const filter = onlySiteIds === undefined ? null : new Set<string>(onlySiteIds);
  const checkedSites = filter === null ? config.sites : config.sites.filter((site) => filter.has(site.site_id));
  await assertBodyBindings(networkId, checkedSites.map((site) => site.site_id));
  for (const site of checkedSites) {
    const siteId = site.site_id;
    const siteRoot = path.join(networkRoot, siteId);
    let record: BuildRecord;
    let distHash: string;
    let changedInputs: string[];
    try {
      ({ record, distHash, changedInputs } = await buildFreshness(siteRoot, rendererSiteUrl(ledger, siteId)));
    } catch (error) {
      if (error instanceof BuildRecordHalt) {
        throw new Error(`SATELLITE_APPROVAL_BUILD_RECORD_INVALID: site=${siteId} ${error.field}: ${error.message}`);
      }
      throw error;
    }
    const auditedHash = await readAuditedDistHash(siteRoot, siteId);
    const recordedHash = recordedRenderHash(ledger, siteId);
    if (auditedHash !== distHash || recordedHash !== distHash || record.dist_tree_hash !== distHash) {
      throw new Error(`SATELLITE_APPROVAL_DIST_STALE: site=${siteId} audited=${auditedHash} recorded=${recordedHash} record=${record.dist_tree_hash} current=${distHash}`);
    }
    if (changedInputs.length > 0) {
      throw new Error(`SATELLITE_APPROVAL_BUILD_INPUTS_STALE: site=${siteId} changed=${changedInputs.join(',')}`);
    }
    const result = resultsBySite.get(siteId);
    if (result === undefined) {
      throw new Error(`SATELLITE_APPROVAL_REVIEW_MISSING: site=${siteId} no review_results entry`);
    }
    if (result.result !== 'pass') {
      throw new Error(`SATELLITE_APPROVAL_REVIEW_FAILING: site=${siteId} result=${result.result}`);
    }
    const freshness = await reviewFreshness(siteRoot, result);
    if (freshness !== 'fresh') {
      throw new Error(`SATELLITE_APPROVAL_REVIEW_STALE: site=${siteId} review ${freshness}`);
    }
    freshnessBySite.set(siteId, freshness);
    const pages = await readSitemap(siteRoot, siteId);
    sharedKinds.set(siteId, new Set(pages.map((page) => page.page_kind)));
  }
  const siteIds = checkedSites.map((site) => site.site_id);
  const coversPair = (a: string, b: string, pageKind: string, region: string): PairCoverage | undefined =>
    envelope.p2_coverage.find((entry) => entry.page_kind === pageKind && entry.region === region && entry.sites.includes(a) && entry.sites.includes(b));
  for (let left = 0; left < siteIds.length; left += 1) {
    for (let right = left + 1; right < siteIds.length; right += 1) {
      const a = siteIds[left];
      const b = siteIds[right];
      for (const pageKind of [...(sharedKinds.get(a) ?? new Set<string>())].filter((kind) => sharedKinds.get(b)?.has(kind))) {
        for (const region of REVIEW_REGIONS) {
          const coverage = coversPair(a, b, pageKind, region);
          if (coverage === undefined) {
            throw new Error(`SATELLITE_APPROVAL_P2_COVERAGE_MISSING: sites=${a},${b} page_kind=${pageKind} region=${region}`);
          }
          if (freshnessBySite.get(coverage.covered_by) !== 'fresh') {
            throw new Error(`SATELLITE_APPROVAL_P2_COVERAGE_MISSING: sites=${a},${b} page_kind=${pageKind} region=${region} covered_by=${coverage.covered_by} not fresh`);
          }
        }
      }
    }
  }
  return envelope;
};

// Renderer contract (D4, G7): the approval is written whenever any affected
// site carrying a planned non-deferred domain still lacks a ready domain —
// new-mode sites that will POST and existing-mode sites that will adopt.
// Caps are required only when a pending site is 'new' (the only case where
// purchase can POST); they are validated whenever the approval is written so
// no NaN or partial pair reaches the ledger (exclusiveMinimum: 0). With every
// affected domain ready the approval records without caps and writes no
// purchase_approval.
const capsValid = (caps: SpendCaps): boolean =>
  Number.isFinite(caps.max_network_spend) && caps.max_network_spend > 0
  && Number.isFinite(caps.max_account_spend) && caps.max_account_spend > 0;

// renewal-at-approval D1: the injected quote read, the same seam shape
// init.ts carries. Tests inject it; production binds checkEarlyDomains.
export interface ApproveGateDeps {
  earlyCheck?: (input: EarlyCheckInput) => Promise<EarlyCheckResult>;
}

// The one pending-'new' derivation the gate and the intent path share
// (design: one local function returns the ids for both).
const pendingNewSiteIds = (ledger: NetworkLedger, config: SatelliteNetworkConfig): string[] =>
  sitesNeedingPurchase(ledger, config)
    .filter((site) => !siteDomainReady(site) && site.domain.mode === 'new')
    .map((site) => site.site_id);

export async function approveSatelliteGate(networkId: string, nowIso: string, caps: SpendCaps | undefined, proof: GateApprovalProof, deps?: ApproveGateDeps): Promise<void> {
  const ledger = await readNetworkLedger(networkId);
  if (ledger._schema_version === '0.3.0') {
    throw new Error(`SATELLITE_APPROVAL_REFUSED: network_id=${networkId} frozen 0.3.0 ledgers take no approval; only shutdown acts on them`);
  }

  const readiness = await readDeployReadiness(networkId);
  if (readiness.overall_status !== 'pass') {
    throw new Error(`SATELLITE_APPROVAL_BLOCKED: expected overall_status pass, got ${readiness.overall_status}${readiness.halt_code !== undefined ? ` (halt_code=${readiness.halt_code})` : ''}`);
  }

  const config = await readSatelliteConfig(networkId);
  const completedAt = Date.parse(readiness.network_audit_completed_at);
  const now = Date.parse(nowIso);
  // The reader resolves the schema default for configs omitting the TTL; the
  // comparison fails closed so an unparseable completed_at or nowIso (NaN)
  // refuses instead of passing (audit-ttl-default Q2a).
  const ttlDays = auditEvidenceTtlDays(config);
  const ttlMs = ttlDays * 24 * 60 * 60 * 1000;
  if (!(now - completedAt <= ttlMs)) {
    throw new Error(`SATELLITE_APPROVAL_STALE_AUDIT: network_id=${networkId} completed_at=${readiness.network_audit_completed_at} ttl_days=${ttlDays}`);
  }

  const envelope = await assertReviewedBuilds(networkId, ledger, config);
  const gateHandoffId = envelope.gate_handoff_id;

  const gate = getCheckpointGate();
  if (!gate || gate.phase !== 'network-human-gate') {
    throw new Error(`SATELLITE_APPROVAL_GATE_MISSING: network_id=${networkId}`);
  }

  // Purchase approval is renderer-contract only; frozen 0.3.0 ledgers are
  // refused above before this point (Q12). When a pending site is new the
  // gate first re-quotes today's registry figures and prints them — the
  // operator reads the yearly renewal before caps are typed — then caps,
  // when supplied, bind the registration total (prior spend included) and
  // the yearly renewal total through the unchanged cap helper.
  const pendingDomainSites = sitesNeedingPurchase(ledger, config).filter((site) => !siteDomainReady(site)).map((site) => site.site_id);
  const approval = pendingDomainSites.length === 0 ? null : await (async () => {
    if (caps !== undefined && !capsValid(caps)) {
      throw new Error(`PURCHASE_CAPS_MISSING: network_id=${networkId} sites=${pendingDomainSites.join(',')} need --max-network-spend and --max-account-spend as finite positive numbers`);
    }
    const pendingNewIds = pendingNewSiteIds(ledger, config);
    if (pendingNewIds.length > 0) {
      const earlyCheck = deps?.earlyCheck ?? ((input: EarlyCheckInput) => checkEarlyDomains(input));
      const early = await earlyCheck({ ledger, config, liveLogSiteIds: liveLogSiteIds(networkArtifactRoot(networkId), ledger, config) });
      if (!early.ok) {
        throw new Error('HALT: EARLY_CHECK_FAILED: ' + earlyCheckProblemLines(early.problems, 'manual').join(' '));
      }
      const networkRoot = networkArtifactRoot(networkId);
      const assignments = assignedHostingAccounts(config, ledger, pendingNewIds);
      const selections: PurchaseTotalSelection[] = early.verified.flatMap((row) =>
        row.site_ids.map((siteId) => {
          const account = assignments.get(siteId);
          if (account === undefined) {
            throw new DomainPurchaseHalt('PURCHASE_ACCOUNT_UNASSIGNED', 'No Cloudflare hosting pool entry can serve this verified site.', { site_id: siteId, network_id: networkId });
          }
          return { site_id: siteId, account_id: account.account_id, registration_cost: row.registration_cost, renewal_cost: row.renewal_cost, currency: row.currency };
        }));
      const prior: PriorSpend = sumPriorSpend(networkRoot, ledger.sites.map((site) => site.site_id), 'USD');
      const matrices = purchaseTotalMatrices(selections, prior);
      for (const row of early.verified) {
        for (const siteId of row.site_ids) {
          const account = assignments.get(siteId);
          process.stdout.write(`quote: site_id=${siteId} name=${row.name} account=${account?.cf_hosting_label ?? ''}/${account?.account_id ?? ''} registration ${row.registration_cost} renewal ${row.renewal_cost} ${row.currency}\n`);
        }
      }
      process.stdout.write(`prior registration spend: ${prior.total_cost} USD\n`);
      process.stdout.write(`registration total (prior spend included): ${matrices.registration.total_cost} ${matrices.registration.currency}\n`);
      process.stdout.write(`yearly renewal total: ${matrices.renewal.total_cost} ${matrices.renewal.currency}\n`);
      for (const [accountId, cost] of Object.entries(matrices.registration.per_account_cost)) {
        process.stdout.write(`account ${accountId}: registration ${cost} ${matrices.registration.currency}, yearly renewal ${matrices.renewal.per_account_cost[accountId] ?? 0} ${matrices.renewal.currency}\n`);
      }
      process.stdout.write('every domain is registered with auto-renew on; every figure is today\'s registry quote\n');
      if (caps === undefined) {
        throw new Error(`PURCHASE_CAPS_MISSING: network_id=${networkId} sites=${pendingDomainSites.join(',')} need --max-network-spend and --max-account-spend as finite positive numbers`);
      }
      const totals = assertPurchaseTotalsWithinCaps(selections, prior, caps);
      if (!totals.ok) throw totals.error;
    }
    return purchaseApprovalFor(ledger, config, gateHandoffId ?? gate.phase, caps);
  })();
  if (approval !== null) {
    process.stdout.write('purchase approval: ' + approval.sites.map((site) => site.site_id + '=' + site.name + '@' + site.account_id).join(' ') + ' caps network=' + (approval.max_network_spend ?? 'none') + ' account=' + (approval.max_account_spend ?? 'none') + '\n');
  }

  const resolution = resolveCheckpointGate({
    action: 'approve',
    phase: 'network-human-gate',
    owner: 'admin-satellite-approve',
    expectedBinding: { key: 'network_id', value: networkId },
    proof
  });
  if (resolution.status !== 'resolved') {
    throw new Error(`SATELLITE_APPROVAL_RESOLVE_REFUSED: network_id=${networkId} ${resolutionDetail(resolution)}`);
  }
  await updateNetworkLedger(networkLedgerPath(networkId), (current) => {
    if (!current.gate_opened_at) current.gate_opened_at = nowIso;
    if (approval !== null) current.purchase_approval = approval;
    return current;
  });
  await writeNetworkState(networkId, 'approved');
}

// Refusal detail for a non-resolved resolution; mirrors approve-checkpoint.ts.
export function resolutionDetail(resolution: CheckpointResolutionResult) {
  return resolution.status === 'invalid-selection'
    ? formatInvalidSelection(resolution)
    : resolution.status === 'invalid-gate'
      ? resolution.message
      : 'reason' in resolution
        ? resolution.reason
        : String(resolution.status);
}

// D6: a pending gate is present and not stopped (stopped keeps the file so
// the operator sees it; approve deletes it).
export function isCheckpointPending(gate: CheckpointGateState | null): boolean {
  return gate !== null && gate.status !== 'stopped';
}

function haltIntent(code: string, networkId: string, decidingPath: string, detail: string): never {
  throw new Error('HALT: ' + code + ': network_id=' + networkId + ' path=' + decidingPath + ' ' + detail);
}

const hookStatePath = (): string => specPath('orchestrator', '.hook-state.json');

// D7/N6 intent approval. Step 1 (prechecks plus the real approve) runs only
// while a gate is pending; step 2 (consume) runs only while the last cycle
// still carries gate_intent. Each step is a no-op once done, so crash reruns
// are safe in either order of prior completion.
export async function approveSatelliteGateFromIntent(networkId: string, nowIso: string = new Date().toISOString(), deps?: ApproveGateDeps): Promise<void> {
  const ledgerPath = networkLedgerPath(networkId);
  const gate = getCheckpointGate();
  if (isCheckpointPending(gate)) {
    const ledger = await readNetworkLedger(networkId);
    const cycles = (ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
    const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
    const intent = last === null ? null : last.gate_intent;
    if (intent === null) haltIntent('GATE_INTENT_MISSING', networkId, ledgerPath, 'a pending network-human-gate holds no recorded gate_intent on the last update cycle');
    const openIds = last!.sites.filter((site) => site.state === 'open').map((site) => site.site_id).sort();
    const intentIds = intent.sites.map((site) => site.site_id).sort();
    if (!(openIds.length === intentIds.length && openIds.every((id, at) => id === intentIds[at]))) {
      haltIntent('GATE_INTENT_MISMATCH', networkId, ledgerPath, 'open sites [' + openIds.join(',') + '] differ from intent sites [' + intentIds.join(',') + ']');
    }
    for (const recorded of intent.sites) {
      const siteRoot = path.join(networkArtifactRoot(networkId), recorded.site_id);
      const [recordHash, distHash] = await Promise.all([
        buildRecordFileHash(siteRoot),
        treeHash(path.join(siteRoot, '07-build', 'dist'), [])
      ]);
      if (recordHash !== recorded.build_record_hash || distHash !== recorded.dist_tree_hash) {
        haltIntent('GATE_INTENT_MISMATCH', networkId, path.join(siteRoot, '07-build'),
          'site_id=' + recorded.site_id + ' build_record_hash ' + recordHash + ' vs intent ' + recorded.build_record_hash + ' dist_tree_hash ' + distHash + ' vs intent ' + recorded.dist_tree_hash);
      }
    }
    // A pending 'new' site means a purchase POST waits on typed caps: the
    // intent path never makes the quote read or supplies caps, so it halts
    // here naming the normal run before approveSatelliteGate runs at all.
    const config = await readSatelliteConfig(networkId);
    const pendingNewIds = pendingNewSiteIds(ledger, config);
    if (pendingNewIds.length > 0) {
      haltIntent('PURCHASE_CAPS_MISSING', networkId, ledgerPath, 'sites=' + pendingNewIds.join(',') + ' carry pending new domains; approve through the normal run of scripts/resolve-gate.ts, which prints the registry quotes and takes --max-network-spend/--max-account-spend');
    }
    await approveSatelliteGate(networkId, nowIso, undefined, { kind: 'recorded_intent', recordedAt: intent.recorded_at }, deps);
  }

  // Step 2: consume the intent only once the gate is gone and the run moved
  // past network-human-gate; anything else refuses with the step named.
  const ledgerAfter = await readNetworkLedger(networkId);
  const cyclesAfter = (ledgerAfter.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const lastAfter = cyclesAfter.length === 0 ? null : cyclesAfter[cyclesAfter.length - 1];
  const intentAfter = lastAfter === null ? null : lastAfter.gate_intent;
  if (intentAfter === null) return;
  const gateAfter = getCheckpointGate();
  if (gateAfter !== null) {
    const code = gateAfter.status === 'stopped' ? 'INTENT_GATE_STOPPED' : 'INTENT_CONSUME_BLOCKED';
    haltIntent(code, networkId, hookStatePath(), 'checkpoint gate ' + gateAfter.phase + ' status=' + gateAfter.status + ' still present; the intent is consumed only after the gate clears');
  }
  const statePath = getStateMdPath();
  const snapshot = existsSync(statePath) ? parseWorkspaceStateSnapshot(readFileSync(statePath, 'utf8'), statePath) : null;
  const resolved = snapshot === null ? null : parseEffectivePhases(snapshot);
  const gateIndex = resolved !== null && resolved.status === 'resolved'
    ? resolved.phases.findIndex((phase) => phase.name === 'network-human-gate')
    : -1;
  const pastGate = snapshot !== null
    && snapshot.mode === 'blueprint'
    && snapshot.blueprint === 'satellite-network-v2'
    && snapshot.blueprintBindings.network_id === networkId
    && snapshot.currentPhaseIndex !== null
    && gateIndex >= 0
    && snapshot.currentPhaseIndex > gateIndex
    && snapshot.phaseEnteredAt !== null
    && snapshot.phaseEnteredAt > Date.parse(intentAfter.recorded_at);
  if (!pastGate) {
    haltIntent('INTENT_CONSUME_BLOCKED', networkId, statePath,
      'state.md must show satellite-network-v2 bound to this network past network-human-gate with phase_entered_at after recorded_at=' + intentAfter.recorded_at);
  }
  await updateNetworkLedger(ledgerPath, (current) => {
    const list = (current.update_cycles as UpdateCycle[] | null | undefined) ?? [];
    const currentLast = list.length === 0 ? null : list[list.length - 1];
    if (currentLast === null || currentLast.gate_intent === null) return current;
    return setGateIntent(current, currentLast.cycle_id, null);
  });
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const flagValue = (name: string): string | undefined => {
    const index = args.indexOf(name);
    return index === -1 ? undefined : args[index + 1];
  };
  const intentAt = args.indexOf('--from-recorded-intent');
  if (intentAt !== -1) {
    // N6: the intent path re-approves recorded evidence only; caps belong to
    // the normal gate call, so any caps flag halts before a write.
    const networkId = args[intentAt + 1];
    if (args.includes('--max-network-spend') || args.includes('--max-account-spend')) {
      throw new Error('HALT: FROM_RECORDED_INTENT_TAKES_NO_CAPS: network_id=' + String(networkId) + ' --from-recorded-intent takes no spend caps');
    }
    if (!networkId || networkId.startsWith('--')) throw new Error('MISSING_INPUT: network_id');
    approveSatelliteGateFromIntent(networkId, new Date().toISOString()).then(() => {
      process.stdout.write('DONE\n');
    });
  } else {
    const networkId = args[0];
    if (!networkId) throw new Error('MISSING_INPUT: network_id');
    // Presence, not value: a flag that arrives without a value still asks
    // for caps handling. Both flags must arrive together with finite positive
    // values; anything else (a lone flag, a trailing flag, a non-number, a
    // non-positive number) halts here instead of recording NaN/null into the
    // ledger (B-F1).
    const anyCapsFlag = args.includes('--max-network-spend') || args.includes('--max-account-spend');
    const caps = !anyCapsFlag
      ? undefined
      : (() => {
          const maxNetworkSpend = flagValue('--max-network-spend');
          const maxAccountSpend = flagValue('--max-account-spend');
          const parsed = { max_network_spend: Number(maxNetworkSpend), max_account_spend: Number(maxAccountSpend) };
          if (!capsValid(parsed)) {
            throw new Error(`PURCHASE_CAPS_MISSING: network_id=${networkId} --max-network-spend and --max-account-spend must be given together as finite positive numbers`);
          }
          return parsed;
        })();
    const gate = getCheckpointGate();
    if (!gate?.prompt_stamp) {
      throw new Error(`SATELLITE_APPROVAL_UNSTAMPED: network_id=${networkId}`);
    }
    approveSatelliteGate(networkId, new Date().toISOString(), caps, { kind: 'stamp', stampedGate: gate as StampedCheckpointGate }).then(() => {
      process.stdout.write('DONE\n');
    });
  }
}
