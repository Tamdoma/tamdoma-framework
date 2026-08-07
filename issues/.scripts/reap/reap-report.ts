#!/usr/bin/env bun

import {
  renderRecordArtifactCommand,
  type ArtifactRecord,
  type ArtifactRegistryDocument,
  type ArtifactTarget
} from '../lifecycle';
import type { ReapCandidate, ReapReport, ShellReport } from './reap-model';

export interface ReapReportRequest {
  mode: 'report' | 'execute';
  observation: 'complete' | 'failed';
  documents: ArtifactRegistryDocument[];
  candidates: ReapCandidate[];
  shellReport?: ShellReport;
  diagnosticError?: string;
}

export interface ReapObservationFailureRequest {
  mode: 'report' | 'execute';
  documents: ArtifactRegistryDocument[];
  candidates: ReapCandidate[];
  observationError: Error;
  readShellReport(): ShellReport | undefined;
}

export interface InitialGitObservationRequest<Result> {
  mode: 'report' | 'execute';
  documents: ArtifactRegistryDocument[];
  read(): Result;
  readShellReport(candidates: ReapCandidate[]): ShellReport | undefined;
}

export class ReapObservationError extends Error {
  constructor(
    readonly report: ReapReport,
    readonly observationError: Error
  ) {
    super(observationError.message, { cause: observationError });
  }
}

export function renderRecoveryCommand(target: ArtifactTarget, artifact: ArtifactRecord): string {
  return renderRecordArtifactCommand(target, artifact);
}

function reportEvidence(request: ReapReportRequest): Pick<ReapReport, 'shellReport' | 'diagnosticError'> {
  return {
    ...(request.shellReport === undefined ? {} : { shellReport: request.shellReport }),
    ...(request.diagnosticError === undefined ? {} : { diagnosticError: request.diagnosticError })
  };
}

function reportRegistryState(
  request: ReapReportRequest,
  artifactCount: number,
  shellResidue: boolean
): ReapReport['registryState'] {
  if (request.observation === 'failed' && artifactCount === 0) return 'unknown';
  if (request.candidates.length === 0 && !shellResidue) return 'no-residue';
  return artifactCount === 0 ? 'absent-or-empty' : 'present';
}

function reportMessage(
  request: ReapReportRequest,
  registryState: ReapReport['registryState'],
  shellResidue: boolean
): string {
  if (request.observation === 'failed') return 'observation failed; residue state is unknown';
  if (registryState === 'no-residue') return 'no residue found';
  if (request.candidates.length === 0 && shellResidue)
    return 'parked shell residue classified; lifecycle artifact registry is absent or empty';
  if (registryState === 'absent-or-empty')
    return 'registry absent or empty — run backfill using the reported record-artifact commands';
  return 'artifact registry records and live evidence classified';
}

export function buildReapReport(request: ReapReportRequest): ReapReport {
  const artifactCount = request.documents.reduce((count, document) => count + document.artifacts.length, 0);
  const shellResidue = request.shellReport !== undefined && request.shellReport.candidates.length !== 0;
  const registryState = reportRegistryState(request, artifactCount, shellResidue);
  return {
    mode: request.mode,
    registryState,
    message: reportMessage(request, registryState, shellResidue),
    candidates: request.candidates,
    ...reportEvidence(request)
  };
}

export function throwReapObservationError(request: ReapObservationFailureRequest): never {
  let shellReport: ShellReport | undefined;
  try {
    shellReport = request.readShellReport();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new ReapObservationError(
      buildReapReport({
        mode: request.mode,
        observation: 'failed',
        documents: request.documents,
        candidates: request.candidates,
        diagnosticError: error.message
      }),
      request.observationError
    );
  }
  throw new ReapObservationError(
    buildReapReport({
      mode: request.mode,
      observation: 'failed',
      documents: request.documents,
      candidates: request.candidates,
      ...(shellReport === undefined ? {} : { shellReport })
    }),
    request.observationError
  );
}

export function readInitialGitObservations<Result>(request: InitialGitObservationRequest<Result>): Result {
  try {
    return request.read();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const candidates = request.documents.flatMap((document) =>
      document.artifacts.map((artifact) => ({
        classification: 'UNKNOWN-UNREADABLE' as const,
        target: document.target,
        artifact,
        reason: 'initial Git observation failed; recorded identity was retained'
      }))
    );
    throwReapObservationError({
      mode: request.mode,
      documents: request.documents,
      candidates,
      observationError: error,
      readShellReport: () => request.readShellReport(candidates)
    });
  }
}

export function throwPostCloseObservationError(request: ReapObservationFailureRequest): never {
  throwReapObservationError({
    ...request,
    candidates: request.candidates.map((candidate) =>
      candidate.artifact.kind !== 'worktree' &&
      (candidate.classification === 'RECORDED-AND-PROVEN' || candidate.classification === 'RETIRED-RECONCILED')
        ? {
            ...candidate,
            classification: 'UNKNOWN-UNREADABLE',
            reason: 'fresh Herdr observation after tab close failed; recorded identity was retained'
          }
        : candidate
    )
  });
}

export function renderReapReport(report: ReapReport): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}
