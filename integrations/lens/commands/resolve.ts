import fs from 'node:fs/promises';
import path from 'node:path';
import { annotationFingerprint } from '../../../shared/annotation-fingerprint';
import type { AuthorizedClosureProof } from '../closure-proof';
import { LensClosureProofError, authorizeClosure, closureEvidence } from '../closure-proof';
import type { IntegrationCommand } from '../../_internal/types';
import { reportServedSurface } from '../served-surface';
import { getLensProjectId, lensProjectRoute, lensProvisioningRequestJson } from '../shared';
import { loadClosureProofInput, loadObservedContent, optionalContentRoot, repoRootFromArgs, requireDeliverableRoot } from './closure-proof-input';

async function readAnnotationsSnapshot(
  snapshotArgument: string,
  annotationId: string
): Promise<{ comment: string; targetType: string; target: Record<string, unknown> }> {
  const snapshotPath = path.resolve(snapshotArgument);
  let text: string;
  try {
    text = await fs.readFile(snapshotPath, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_INVALID',
      message: `Cannot read annotations snapshot "${snapshotPath}": ${message}`,
      annotationId
    });
  }
  let parsed: { annotations?: unknown };
  try {
    parsed = JSON.parse(text) as { annotations?: unknown };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_INVALID',
      message: `Annotations snapshot "${snapshotPath}" is malformed JSON (${message}).`,
      annotationId
    });
  }
  if (parsed === null || typeof parsed !== 'object' || !Array.isArray(parsed.annotations)) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_INVALID',
      message: `Annotations snapshot "${snapshotPath}" must carry an annotations array.`,
      annotationId
    });
  }
  const annotation = (parsed.annotations as Array<Record<string, unknown>>)
    .find((candidate) => candidate.id === annotationId);
  if (!annotation) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_MISMATCH',
      message: `Annotation "${annotationId}" is absent from annotations snapshot "${snapshotPath}".`,
      annotationId
    });
  }
  return {
    comment: String(annotation.comment),
    targetType: String(annotation.targetType),
    target: annotation.target as Record<string, unknown>
  };
}

const resolve: IntegrationCommand = async (ctx) => {
  const annotationId = typeof ctx.args.id === 'string' ? ctx.args.id.trim() : '';
  if (!annotationId) {
    throw new Error('Resolve requires --id <annotation-id>');
  }

  const inputContext = { commandName: 'Resolve', annotationId } as const;
  const { appliedAnnotationsPath, manifest } = await loadClosureProofInput(ctx.args, inputContext);
  const roots = { deliverable: requireDeliverableRoot(ctx.args, inputContext), content: optionalContentRoot(ctx.args), repo: repoRootFromArgs(ctx.args) };
  const evidenceToRead = closureEvidence(manifest, annotationId);
  const observedContent = await loadObservedContent(
    roots,
    evidenceToRead === null ? [] : [{ annotationId, ...evidenceToRead }],
    inputContext
  );
  const proofReference: AuthorizedClosureProof = authorizeClosure(manifest, annotationId, {
    appliedAnnotationsPath,
    observedContent,
    contentRootSupplied: roots.content !== null
  });

  const snapshotArgument = typeof ctx.args['annotations-snapshot'] === 'string'
    ? ctx.args['annotations-snapshot'].trim()
    : '';
  if (!snapshotArgument) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_REQUIRED',
      message: 'Resolve requires --annotations-snapshot <path> naming the durable round-NNN/annotations.json copy-out.',
      appliedAnnotationsPath,
      annotationId
    });
  }
  const snapshotAnnotation = await readAnnotationsSnapshot(snapshotArgument, annotationId);
  const recomputedFingerprint = annotationFingerprint(snapshotAnnotation);
  if (recomputedFingerprint !== proofReference.fingerprint) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_MISMATCH',
      message: `Annotation "${annotationId}" fingerprint "${proofReference.fingerprint}" does not match the snapshot recomputation "${recomputedFingerprint}".`,
      appliedAnnotationsPath,
      annotationId,
      disposition: proofReference.disposition
    });
  }

  const servedUrl = typeof ctx.args['served-url'] === 'string' ? ctx.args['served-url'].trim() : '';
  const servedSurface = servedUrl ? await reportServedSurface(servedUrl, proofReference.editEvidence) : null;

  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const payload = await lensProvisioningRequestJson<{ ok: true }>(
    ctx,
    'PATCH',
    lensProjectRoute(projectId, `/annotations/${encodeURIComponent(annotationId)}`),
    { status: 'resolved' }
  );

  return {
    ok: true,
    action: 'resolve',
    annotationId,
    proofReference,
    servedSurface,
    response: payload
  };
};

export default resolve;
