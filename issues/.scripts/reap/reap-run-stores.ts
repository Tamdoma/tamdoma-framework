#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import {
  artifactTargetKey,
  groundingManifestDirectory,
  groundingManifestPhases,
  parseArtifactTargetKey,
  type ArtifactRegistryDocument,
  type ArtifactTarget,
  type IssuesConfig
} from '../lifecycle';
import {
  childRegistryDirectory,
  childRegistryRecordDigests,
  implementationFootprintDirectory,
  implementationFootprintEntries
} from '../pair-orchestrator';
import { taskRecoveryDirectory, taskRecoveryPacketSteps } from '../task-recovery';
import { verificationDirectory, verificationLedgerEntries } from '../verification';
import { drillDirectory, drillEntries } from '../drill/drill-store';
import { mergeReplayDirectory, mergeReplayEntries } from '../merge-replay-provenance';
import { mergeFinalizeReceiptDirectory, mergeFinalizeReceiptEntries } from '../merge-finalize';
import { targetArtifactEvidence } from './reap-evidence';
import type { ReapCandidate, RunStore, RunStoreResidue } from './reap-model';

export interface RunStoreResidueRequest {
  controlRoot: string;
  config: IssuesConfig;
  documents: ArtifactRegistryDocument[];
}

interface RunStoreContract {
  store: RunStore;
  label: string;
  directory(controlRoot: string): string;
  entries(directory: string): readonly string[];
}

// Every store reached through its owning capability's public entry module, so reap never learns a
// second layout for the same records and a store's clear stays the store's own contract.
const RUN_STORE_CONTRACTS: readonly RunStoreContract[] = [
  {
    store: 'recovery-packets',
    label: 'task recovery',
    directory: taskRecoveryDirectory,
    entries: taskRecoveryPacketSteps
  },
  {
    store: 'child-registry',
    label: 'child registry',
    directory: childRegistryDirectory,
    entries: childRegistryRecordDigests
  },
  {
    store: 'grounding-manifest',
    label: 'grounding manifest',
    directory: groundingManifestDirectory,
    entries: groundingManifestPhases
  },
  {
    store: 'implementation-footprint',
    label: 'implementation footprint',
    directory: implementationFootprintDirectory,
    entries: implementationFootprintEntries
  },
  {
    store: 'verification',
    label: 'verification ledger',
    directory: verificationDirectory,
    entries: verificationLedgerEntries
  },
  {
    store: 'drill',
    label: 'drill results',
    directory: drillDirectory,
    entries: drillEntries
  },
  {
    store: 'merge-replay',
    label: 'merge replay',
    directory: mergeReplayDirectory,
    entries: mergeReplayEntries
  },
  {
    store: 'merge-finalize',
    label: 'merge finalize receipt',
    directory: mergeFinalizeReceiptDirectory,
    entries: mergeFinalizeReceiptEntries
  }
];

// The inverse of the percent-encoded target segment every run store writes. A segment written by a
// foreign tool, a partial copy, or a hand edit may be neither percent-decodable nor a well-formed
// target key; either way it is residue that cannot be proven terminal, so it is reported instead of
// aborting the sweep.
function decodeTargetSegment(segment: string): ArtifactTarget | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(segment);
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return undefined;
  }
  return parseArtifactTargetKey(decoded);
}

// The residue is the thing under suspicion, so no part of this decision reads its contents: the
// segment names the target, and the artifact registry plus the target's own issue folder answer
// whether that target is still alive.
function classifySegment(
  request: RunStoreResidueRequest,
  contract: RunStoreContract,
  directory: string,
  segment: string
): ReapCandidate {
  const artifact: RunStoreResidue = {
    kind: 'run-store',
    store: contract.store,
    segment,
    entries: contract.entries(path.join(directory, segment))
  };
  const target = decodeTargetSegment(segment);
  if (target === undefined)
    return {
      classification: 'UNKNOWN-UNREADABLE',
      artifact,
      reason: `${contract.label} segment does not decode to a well-formed target key; the residue was retained`
    };
  if (request.documents.some((document) => document.targetKey === artifactTargetKey(target)))
    return {
      classification: 'LIVE-UNRECORDED',
      target,
      artifact,
      reason: 'the target still holds a live artifact registry record'
    };
  const evidence = targetArtifactEvidence({
    controlRoot: request.controlRoot,
    config: request.config,
    target
  });
  if (evidence.state === 'unknown')
    return {
      classification: 'UNKNOWN-UNREADABLE',
      target,
      artifact,
      reason: `terminal target proof is unreadable: ${evidence.reason}`
    };
  if (evidence.state === 'present')
    return { classification: 'LIVE-UNRECORDED', target, artifact, reason: 'the target issue artifact is present' };
  return {
    classification: 'ORPHANED-AND-PROVEN',
    target,
    artifact,
    reason: 'the target has no issue artifact and no live artifact registry record'
  };
}

function classifyStore(request: RunStoreResidueRequest, contract: RunStoreContract): ReapCandidate[] {
  const directory = contract.directory(request.controlRoot);
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((segment) => classifySegment(request, contract, directory, segment));
}

export function orphanRunStoreResidue(request: RunStoreResidueRequest): ReapCandidate[] {
  return RUN_STORE_CONTRACTS.flatMap((contract) => classifyStore(request, contract));
}
