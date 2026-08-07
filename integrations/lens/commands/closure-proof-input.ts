import fs from 'node:fs/promises';
import path from 'node:path';
import type { AppliedAnnotationsManifest, ClosureProofRemediation, ObservedFile } from '../closure-proof';
import { LensClosureProofError, observeFile, parseAppliedAnnotationsManifest, unreadableFile } from '../closure-proof';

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
 * gate, never a filter: an unreadable or undecodable file is recorded as unreadable with its reason,
 * so `verifyEditEvidence` refuses on it rather than silently checking a smaller candidate set. Only
 * a containment or symlink escape throws here, because that is a path-safety refusal rather than a
 * fact about the deliverable, and it must stop the read before it happens.
 */
export async function loadObservedContent(
  deliverableRoot: string,
  evidencePaths: readonly string[],
  context: ClosureProofInputContext
): Promise<ReadonlyMap<string, ObservedFile>> {
  const realRoot = await realDirectory(deliverableRoot, context);
  const observed = new Map<string, ObservedFile>();
  for (const evidencePath of new Set(evidencePaths)) {
    const realEvidencePath = await fs.realpath(path.resolve(realRoot, evidencePath)).catch(() => null);
    if (realEvidencePath === null) {
      observed.set(evidencePath, unreadableFile(`no file resolves under "${deliverableRoot}"`));
      continue;
    }
    assertContained(realEvidencePath, realRoot, evidencePath, context);
    const bytes = await fs.readFile(realEvidencePath).catch((error: unknown) => {
      return error instanceof Error ? error : new Error(String(error));
    });
    if (bytes instanceof Error) {
      observed.set(evidencePath, unreadableFile(bytes.message));
      continue;
    }
    observed.set(evidencePath, decodeEvidence(bytes));
  }
  return observed;
}

function decodeEvidence(bytes: Buffer): ObservedFile {
  try {
    return observeFile(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return unreadableFile('the file is not valid UTF-8, so its literals cannot be checked');
  }
}
