#!/usr/bin/env bun

// The I-ready preflight (P6 D3): one scripted pass over the contradiction families that otherwise
// surface mid-`implementation.execute`, run at the dispatch point instead. A red finding opens its
// block immediately — the whole family parks in one pass, oldest-first in check order — so recovery
// starts before any implementer burns a 30-60 minute execute attempt discovering the same wall.
// Green writes nothing.

import * as path from 'node:path';
import { pathContentDigest } from '../task-recovery/recovery-fingerprint';
import { readConfig } from './config-state-codec';
import { ExecutionPacketError } from './execution-packet-codec';
import { reportExecutionPackets } from './execution-packet-store';
import { readGroundingManifest } from './grounding-manifest';
import { parseQualityGateHangLine } from '../quality/quality-command';
import type { RunStatusBlockEnvironmentalProbe, RunStatusBlockRoute } from './lifecycle-model';
import { asPresentRunStatusRead } from './merge-status-reconciliation';
import type { RunStatusTarget, RunStatusTargetRequest } from './repository-discovery';
import { adoptableMaintainerCertificate, replayFailingCheck } from './run-status-block-repository';
import { clipRunStatusDiagnosticText, openRunStatusBlock } from './run-status-blocks';
import { readRunStatusByTargetRequest, resolveRunStatusTarget, runStatusTargetKey } from './run-status-store';

export const PREFLIGHT_READY_CHECKS = ['packet-contract', 'plan-pins', 'acceptance-gate'] as const;

export type PreflightReadyCheckName = (typeof PREFLIGHT_READY_CHECKS)[number];

export interface PreflightReadyCheckReport {
  check: PreflightReadyCheckName;
  outcome: 'pass' | 'red';
  detail: string;
}

export interface PreflightReadyReport {
  targetKey: string;
  verdict: 'clear' | 'blocked';
  checks: readonly PreflightReadyCheckReport[];
  opened_blocks: number;
}

interface PreflightReadyPass {
  outcome: 'pass';
  check: PreflightReadyCheckName;
  detail: string;
}

interface PreflightReadyRed {
  outcome: 'red';
  check: PreflightReadyCheckName;
  detail: string;
  clause: string;
  evidence: string;
  route: RunStatusBlockRoute;
  // The measurement this pass already took, handed to the open so a skipped probe still records the
  // same two numbers. Only an environmental route carries one.
  probe?: RunStatusBlockEnvironmentalProbe;
}

type PreflightReadyResult = PreflightReadyPass | PreflightReadyRed;

const AMENDMENT_ROUTE: RunStatusBlockRoute = { kind: 'plan-amendment', route_target: 'implementation' };

// A refusal from the packets codec is a repair instruction for the plan author; before this verb it
// was discovered by the dispatched lane's entry read (`skills/implement-issue/SKILL.md`) at full
// session cost.
function packetContractCheck(request: RunStatusTargetRequest): PreflightReadyResult {
  try {
    const report = reportExecutionPackets(request);
    const warnings = report.warnings.length === 0 ? '' : `; warnings: ${report.warnings.join('; ')}`;
    return {
      outcome: 'pass',
      check: 'packet-contract',
      detail: report.present
        ? `${report.packets.length} packets parse${warnings}`
        : 'plan declares no execution packets'
    };
  } catch (error) {
    if (!(error instanceof ExecutionPacketError)) throw error;
    return {
      outcome: 'red',
      check: 'packet-contract',
      detail: error.message,
      clause: `Execution-packet contract refuses pre-dispatch: ${error.message}`,
      evidence: `preflight-ready ran the packets codec against ${error.label} before implementation.execute dispatch`,
      route: AMENDMENT_ROUTE
    };
  }
}

// The pins the implementation synthesis recorded are what the plan's contract was written against;
// a live file that moved out from under one is the repo-moved-under-the-plan contradiction class.
function planPinCheck(target: RunStatusTarget): PreflightReadyResult {
  const manifest = readGroundingManifest({
    controlRoot: target.controlRoot,
    targetKey: runStatusTargetKey(target),
    phaseFolder: 'implementation'
  });
  if (manifest === undefined)
    return { outcome: 'pass', check: 'plan-pins', detail: 'no implementation grounding baseline recorded' };
  const moved = manifest.anchors
    .filter((anchor) => pathContentDigest(path.join(target.controlRoot, anchor.path)) !== anchor.hash)
    .map((anchor) => anchor.path);
  if (moved.length === 0)
    return { outcome: 'pass', check: 'plan-pins', detail: `${manifest.anchors.length} recorded pins unchanged` };
  return {
    outcome: 'red',
    check: 'plan-pins',
    detail: `moved pins: ${moved.join(', ')}`,
    clause: `Recorded grounding pins moved since the implementation plan was synthesized: ${moved.join(', ')}`,
    evidence: `grounding-manifest implementation baseline recorded ${manifest.recordedAt} against ${manifest.planPath}`,
    route: AMENDMENT_ROUTE
  };
}

// The same certificate-adoption contract as `preflight-block`: a tree already gated green passes in
// seconds, and the recorded failing check is the exact adoptable maintainer invocation so the later
// clear costs one certificate lookup rather than a full gate replay.
function acceptanceGateCheck(execRoot: string): PreflightReadyResult {
  const check = `cd ${readConfig(execRoot).scripts_dir} && bun --no-install run quality:maintainer`;
  const certificate = adoptableMaintainerCertificate(execRoot, check);
  if (certificate !== undefined) {
    return {
      outcome: 'pass',
      check: 'acceptance-gate',
      detail: `adopted green maintainer certificate recorded ${certificate.recordedAt} (inputs unchanged)`
    };
  }
  const startedAt = performance.now();
  const run = replayFailingCheck(check, execRoot);
  if (run.error !== undefined) throw run.error;
  if (run.status === 0) return { outcome: 'pass', check: 'acceptance-gate', detail: 'maintainer gate ran green live' };
  const durationSeconds = Math.round((performance.now() - startedAt) / 1000);
  const evidence = clipRunStatusDiagnosticText(`stdout: ${run.stdout} stderr: ${run.stderr}`);
  const hang = parseQualityGateHangLine(run.stdout);
  // Nonzero alone says nothing about which of the two walls this is. A gate that ran to a verdict
  // found a red that lives in the tree, and nothing environmental will ever clear it — routing that
  // as environmental parks the lane forever. A gate killed by its own ceiling produced no verdict at
  // all, and a harness ceiling-kill is not the tree's own answer, so that one stays environmental.
  if (hang === undefined) {
    return {
      outcome: 'red',
      check: 'acceptance-gate',
      detail: `maintainer gate red (exit ${run.status})`,
      clause: `Required maintainer gate is red before implementation.execute dispatch (exit ${run.status})`,
      evidence,
      route: { kind: 'pre-existing-quality-failure' }
    };
  }
  return {
    outcome: 'red',
    check: 'acceptance-gate',
    detail: `maintainer gate killed at its ${hang.ceilingMs}ms ceiling without a verdict (${hang.label})`,
    clause: `Maintainer gate hit its own ceiling before implementation.execute dispatch (${hang.label})`,
    evidence,
    route: {
      kind: 'environmental',
      wall: 'quality:maintainer is killed by its own ceiling at the control root without producing a verdict',
      failing_check: check
    },
    probe: { duration_seconds: durationSeconds, cutoff_seconds: Math.round(hang.ceilingMs / 1000) }
  };
}

export function preflightReady(request: RunStatusTargetRequest): PreflightReadyReport {
  const target = resolveRunStatusTarget(request);
  const current = asPresentRunStatusRead(readRunStatusByTargetRequest(request, true));
  if (current.status.next_step !== 'implementation.execute')
    throw new Error(
      `preflight-ready requires next_step implementation.execute for ${target.repoPath}, got ${current.status.next_step}`
    );
  const results: readonly PreflightReadyResult[] = [
    packetContractCheck(request),
    planPinCheck(target),
    acceptanceGateCheck(request.execRoot)
  ];
  const reds = results.filter((result): result is PreflightReadyRed => result.outcome === 'red');
  reds.forEach((red) =>
    openRunStatusBlock({
      execRoot: request.execRoot,
      locator: request.locator,
      // Every red here was produced by this pass running the check itself moments ago, so the
      // open-time probe would re-run a full maintainer gate to learn what `acceptanceGateCheck`
      // already returned. It hands over that run's own measurement in place of the probe's.
      ...(red.probe === undefined ? {} : { routeEvidence: { kind: 'measured' as const, probe: red.probe } }),
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: red.clause,
        evidence: red.evidence,
        route: red.route
      })
    })
  );
  return {
    targetKey: runStatusTargetKey(target),
    verdict: reds.length === 0 ? 'clear' : 'blocked',
    checks: results.map(({ check, outcome, detail }) => ({ check, outcome, detail })),
    opened_blocks: reds.length
  };
}
