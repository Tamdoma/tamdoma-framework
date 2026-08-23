#!/usr/bin/env bun

import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import {
  activeIssuesRoot,
  readConfig,
  readRunStatus,
  type ArtifactTarget,
  type ModelEffort,
  type ModelRole,
  type RunStatusSlot
} from '../lifecycle';
import { parseActionTelemetryLines } from '../pair-orchestrator/action-telemetry-codec';
import { actionTelemetryPaths } from '../pair-orchestrator/action-telemetry-store';
import { IMPLEMENTATION_LANE_SLOT } from '../pair-orchestrator/reducer-stage-policy';
import { parseSlotFindings } from '../check-overlap/check-overlap';
import type { CheckOverlapAnchor } from '../check-overlap/check-overlap';
import { appendDrillResult, drillTargetDirectory, readDrillResults } from './drill-store';
import {
  DRILL_MANIFEST_FILE_NAME,
  parseDrillManifest,
  renderDrillManifest,
  type DrillManifest,
  type DrillMutationSite
} from './drill-manifest-codec';
import type { DrillResultEvent } from './drill-model';

const MODEL_EFFORTS: readonly ModelEffort[] = ['low', 'medium', 'high', 'xhigh', 'max'];
const MODEL_ROLES: readonly ModelRole[] = ['implementer', 'consultant', 'judge'];

function oneOf<Value extends string>(value: string, values: readonly Value[], field: string): Value {
  const match = values.find((candidate) => candidate === value);
  if (match === undefined) throw new Error(`Expected ${field} to be one of ${values.join(', ')}`);
  return match;
}

export function manifestFor(controlRoot: string, targetKey: string): DrillManifest {
  const filePath = path.join(drillTargetDirectory(controlRoot, targetKey), DRILL_MANIFEST_FILE_NAME);
  if (!fs.existsSync(filePath)) throw new Error(`Expected drill manifest ${filePath}`);
  const manifest = parseDrillManifest(fs.readFileSync(filePath, 'utf8'), filePath);
  if (manifest.targetKey !== targetKey) throw new Error(`Drill manifest target identity conflict ${filePath}`);
  return manifest;
}

function anchorCoversMutation(anchor: CheckOverlapAnchor, site: DrillMutationSite): boolean {
  if (anchor.path !== site.path) return false;
  if (anchor.kind === 'file' || anchor.kind === 'symbol') return true;
  const firstBand = Math.floor((site.startLine - 1) / 20);
  const lastBand = Math.floor((site.endLine - 1) / 20);
  return anchor.band >= firstBand - 1 && anchor.band <= lastBand + 1;
}

function reviewObservation(
  content: string,
  slot: RunStatusSlot,
  site: DrillMutationSite
): {
  findingCount: number;
  caught: boolean;
} {
  const findings = parseSlotFindings(content, slot);
  return {
    findingCount: findings.length,
    caught: findings.some((finding) => finding.anchors.some((anchor) => anchorCoversMutation(anchor, site)))
  };
}

function statusForTarget(
  controlRoot: string,
  target: ArtifactTarget
): { verdicts: Readonly<Record<RunStatusSlot, 'merge-ready' | 'not-yet-merge-ready' | undefined>> } | undefined {
  const read = readRunStatus(controlRoot, target.target === 'issue' ? target.slug : target.leaf);
  if (!('statusState' in read) || read.statusState !== 'present') return undefined;
  return { verdicts: { a: read.status.merge_verdicts?.a, b: read.status.merge_verdicts?.b } };
}

function reviewArtifactPath(controlRoot: string, target: ArtifactTarget): string {
  const config = readConfig(controlRoot);
  if (target.target !== 'issue') throw new Error('Drill result reduction requires an issue target');
  return path.join(controlRoot, activeIssuesRoot(config), target.slug, 'implementation', 'plan.md');
}

function telemetryRecords(controlRoot: string): readonly ReturnType<typeof parseActionTelemetryLines>[number][] {
  const paths = actionTelemetryPaths(controlRoot);
  return [paths.rolled, paths.current]
    .filter((filePath) => fs.existsSync(filePath))
    .flatMap((filePath) => parseActionTelemetryLines(fs.readFileSync(filePath, 'utf8'), filePath));
}

function targetTelemetry(controlRoot: string, targetKey: string, slot: RunStatusSlot) {
  const candidates = telemetryRecords(controlRoot)
    .filter((record) => record.targetKey === targetKey && record.semanticKey === 'check_review' && record.slot === slot)
    .filter((record) => record.outcome === 'success')
    .sort(
      (left, right) => left.completedAt.localeCompare(right.completedAt) || left.actionId.localeCompare(right.actionId)
    );
  const record = candidates[candidates.length - 1];
  if (record === undefined)
    throw new Error(
      `Drill check telemetry is missing successful action ${JSON.stringify({ targetKey, slot, semanticKey: 'check_review' })}`
    );
  const role = record.modelClass;
  const model = record.resolvedModel ?? record.boundModel;
  const boundModel = record.boundModel;
  const effort = record.effort;
  const dispatchContextTokens = record.dispatchContextTokens;
  if (
    role === undefined ||
    model === undefined ||
    boundModel === undefined ||
    effort === undefined ||
    dispatchContextTokens === undefined
  )
    throw new Error(
      `Drill check telemetry is missing observed role/model/effort/dispatch context tokens ${JSON.stringify({ targetKey, slot, actionId: record.actionId })}`
    );
  return {
    record,
    role: oneOf(role, MODEL_ROLES, 'telemetry role'),
    model,
    boundModel,
    effort: oneOf(effort, MODEL_EFFORTS, 'telemetry effort'),
    dispatchContextTokens
  };
}

function eventForSeat(
  controlRoot: string,
  manifest: DrillManifest,
  slot: RunStatusSlot,
  verdict: 'merge-ready' | 'not-yet-merge-ready'
): DrillResultEvent {
  const telemetry = targetTelemetry(controlRoot, manifest.targetKey, slot);
  const seat = slot === IMPLEMENTATION_LANE_SLOT ? 'inspector-2' : 'inspector-1';
  const observation = reviewObservation(
    fs.readFileSync(reviewArtifactPath(controlRoot, manifest.target), 'utf8'),
    slot,
    manifest.mutationSite
  );
  const caught = observation.caught;
  const resultClass = manifest.control ? 'designed-control' : caught ? 'catch' : 'miss';
  const eventId = createHash('sha256')
    .update(
      JSON.stringify({
        target: manifest.targetKey,
        action: telemetry.record.actionId,
        seat,
        resultClass,
        recordedAt: telemetry.record.completedAt
      })
    )
    .digest('hex');
  return {
    eventId,
    targetKey: manifest.targetKey,
    mutation: manifest.mutation,
    actionId: telemetry.record.actionId,
    slot,
    seat,
    role: telemetry.role,
    class: resultClass,
    model: telemetry.model,
    boundModel: telemetry.boundModel,
    effort: telemetry.effort,
    dispatchContextTokens: telemetry.dispatchContextTokens,
    verdict,
    findingCount: observation.findingCount,
    recordedAt: telemetry.record.completedAt
  };
}

function reduceTarget(controlRoot: string, targetKey: string): readonly DrillResultEvent[] {
  const manifest = manifestFor(controlRoot, targetKey);
  const status = statusForTarget(controlRoot, manifest.target);
  if (status === undefined || status.verdicts.a === undefined || status.verdicts.b === undefined) return [];
  const current = readDrillResults({ controlRoot, targetKey });
  const pending = (['a', 'b'] as const).flatMap((slot) => {
    if (current.events.some((event) => event.slot === slot)) return [];
    const verdict = status.verdicts[slot];
    if (verdict === undefined) throw new Error(`Drill target ${targetKey} has no verdict for slot ${slot}`);
    return [eventForSeat(controlRoot, manifest, slot, verdict)];
  });
  pending.forEach((event) => appendDrillResult({ controlRoot, target: manifest.target, event }));
  const completed = readDrillResults({ controlRoot, targetKey });
  if (
    completed.events.some((event) => event.seat === 'inspector-1') &&
    completed.events.some((event) => event.seat === 'inspector-2')
  )
    writeManifest(controlRoot, { ...manifest, reviewState: 'complete' });
  return pending;
}

export function writeManifest(controlRoot: string, manifest: DrillManifest): void {
  const directory = drillTargetDirectory(controlRoot, manifest.targetKey);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, DRILL_MANIFEST_FILE_NAME), renderDrillManifest(manifest), 'utf8');
}

export function reducePendingDrillResults(controlRoot: string): readonly DrillResultEvent[] {
  const directory = path.dirname(drillTargetDirectory(controlRoot, 'x'));
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap((entry) => reduceTarget(controlRoot, decodeURIComponent(entry.name)));
}
