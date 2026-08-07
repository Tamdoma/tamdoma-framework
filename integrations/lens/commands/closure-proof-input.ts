import fs from 'node:fs/promises';
import path from 'node:path';
import type { AppliedAnnotationsManifest, ClosureProofRemediation, ObservedContent } from '../closure-proof';
import { LensClosureProofError, observeContent, parseAppliedAnnotationsManifest } from '../closure-proof';

interface ClosureProofInputContext {
  commandName: 'Resolve' | 'Verify-closures';
  annotationId?: string;
}

const REMEDIATION_BY_COMMAND: Readonly<Record<ClosureProofInputContext['commandName'], ClosureProofRemediation>> = {
  Resolve: 'connectors/resolve',
  'Verify-closures': 'connectors/verify-closures'
};

export async function loadClosureProofInput(
  args: Record<string, string | boolean>,
  context: ClosureProofInputContext
): Promise<{ appliedAnnotationsPath: string; manifest: AppliedAnnotationsManifest }> {
  const remediation = REMEDIATION_BY_COMMAND[context.commandName];
  const manifestArgument = typeof args['applied-annotations'] === 'string'
    ? args['applied-annotations'].trim()
    : '';
  if (!manifestArgument) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_REQUIRED',
      message: `${context.commandName} requires --applied-annotations <path> naming the supplied proof manifest.`,
      annotationId: context.annotationId,
      remediation
    });
  }
  const appliedAnnotationsPath = path.resolve(manifestArgument);
  let manifestText: string;
  try {
    manifestText = await fs.readFile(appliedAnnotationsPath, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_INVALID',
      message: `Cannot read applied-annotations manifest "${appliedAnnotationsPath}": ${message}`,
      appliedAnnotationsPath,
      annotationId: context.annotationId,
      remediation
    });
  }
  let manifest: AppliedAnnotationsManifest;
  try {
    manifest = parseAppliedAnnotationsManifest(manifestText, appliedAnnotationsPath);
  } catch (error) {
    if (!(error instanceof LensClosureProofError)) throw error;
    throw new LensClosureProofError({
      code: error.code,
      message: error.detail,
      appliedAnnotationsPath: error.appliedAnnotationsPath,
      annotationId: context.annotationId ?? error.annotationId,
      disposition: error.disposition,
      remediation
    });
  }
  return {
    appliedAnnotationsPath,
    manifest
  };
}

/** Same `win32` case normalization `comparablePath` applies in the connector-lane enforcement rule. */
function comparablePath(value: string): string {
  return process.platform === 'win32' ? value.toLowerCase() : value;
}

export function requireDeliverableRoot(
  args: Record<string, string | boolean>,
  context: ClosureProofInputContext
): string {
  const deliverableArgument = typeof args['deliverable-dir'] === 'string' ? args['deliverable-dir'].trim() : '';
  if (!deliverableArgument) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_REQUIRED',
      message: `${context.commandName} requires --deliverable-dir <path> naming the deliverable the evidence is checked against.`,
      annotationId: context.annotationId,
      remediation: REMEDIATION_BY_COMMAND[context.commandName]
    });
  }
  return path.resolve(deliverableArgument);
}

async function realDirectory(candidate: string, context: ClosureProofInputContext): Promise<string> {
  try {
    return await fs.realpath(candidate);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_EVIDENCE_UNREADABLE',
      message: `Cannot resolve deliverable directory "${candidate}": ${message}`,
      annotationId: context.annotationId,
      remediation: REMEDIATION_BY_COMMAND[context.commandName]
    });
  }
}

function assertContained(realEvidencePath: string, realRoot: string, evidencePath: string, context: ClosureProofInputContext): void {
  const containedPrefix = `${comparablePath(realRoot)}${path.sep}`;
  if (!comparablePath(realEvidencePath).startsWith(containedPrefix)) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_INVALID',
      message: `Evidence path "${evidencePath}" resolves to "${realEvidencePath}", outside the deliverable root "${realRoot}".`,
      annotationId: context.annotationId,
      remediation: REMEDIATION_BY_COMMAND[context.commandName]
    });
  }
}

/**
 * Reads each evidence file once and pairs it with its entity-decoded view. UTF-8 decodability is a
 * gate, never a filter: an undecodable evidence file fails the closure rather than silently
 * dropping out of the candidate set and letting an assertion pass vacuously.
 */
export async function loadObservedContent(
  deliverableRoot: string,
  evidencePaths: readonly string[],
  context: ClosureProofInputContext
): Promise<ReadonlyMap<string, ObservedContent>> {
  const remediation = REMEDIATION_BY_COMMAND[context.commandName];
  const realRoot = await realDirectory(deliverableRoot, context);
  const observed = new Map<string, ObservedContent>();
  for (const evidencePath of new Set(evidencePaths)) {
    const resolved = path.resolve(realRoot, evidencePath);
    let realEvidencePath: string;
    let bytes: Buffer;
    try {
      realEvidencePath = await fs.realpath(resolved);
      assertContained(realEvidencePath, realRoot, evidencePath, context);
      bytes = await fs.readFile(realEvidencePath);
    } catch (error) {
      if (error instanceof LensClosureProofError) throw error;
      const message = error instanceof Error ? error.message : String(error);
      throw new LensClosureProofError({
        code: 'LENS_CLOSURE_EVIDENCE_UNREADABLE',
        message: `Cannot read evidence file "${evidencePath}" under "${deliverableRoot}": ${message}`,
        annotationId: context.annotationId,
        remediation
      });
    }
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      throw new LensClosureProofError({
        code: 'LENS_CLOSURE_EVIDENCE_UNREADABLE',
        message: `Evidence file "${evidencePath}" under "${deliverableRoot}" is not valid UTF-8, so its literals cannot be checked.`,
        annotationId: context.annotationId,
        remediation
      });
    }
    observed.set(evidencePath, observeContent(text));
  }
  return observed;
}
