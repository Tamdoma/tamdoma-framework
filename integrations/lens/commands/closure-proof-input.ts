import fs from 'node:fs/promises';
import path from 'node:path';
import type { AppliedAnnotationsManifest, ClosureProofRemediation } from '../closure-proof';
import { LensClosureProofError, parseAppliedAnnotationsManifest } from '../closure-proof';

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
