import fs from 'node:fs/promises';
import path from 'node:path';
import type { AppliedAnnotationsManifest } from '../closure-proof';
import { LensClosureProofError, parseAppliedAnnotationsManifest } from '../closure-proof';

export async function loadClosureProofInput(
  args: Record<string, string | boolean>,
  commandName: string
): Promise<{ appliedAnnotationsPath: string; manifest: AppliedAnnotationsManifest }> {
  const manifestArgument = typeof args['applied-annotations'] === 'string'
    ? args['applied-annotations'].trim()
    : '';
  if (!manifestArgument) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_REQUIRED',
      message: `${commandName} requires --applied-annotations <path> naming the supplied proof manifest.`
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
      appliedAnnotationsPath
    });
  }
  return {
    appliedAnnotationsPath,
    manifest: parseAppliedAnnotationsManifest(manifestText, appliedAnnotationsPath)
  };
}
