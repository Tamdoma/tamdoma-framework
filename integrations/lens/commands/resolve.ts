import fs from 'node:fs/promises';
import path from 'node:path';
import { annotationFingerprint } from '../../../shared/annotation-fingerprint';
import type { AuthorizedClosureProof, EditEvidence } from '../closure-proof';
import { LensClosureProofError, authorizeClosure, closureEvidencePaths, observeContent } from '../closure-proof';
import type { IntegrationCommand } from '../../_internal/types';
import { getLensProjectId, lensProjectRoute, lensProvisioningRequestJson } from '../shared';
import { loadClosureProofInput, loadObservedContent, requireDeliverableRoot } from './closure-proof-input';

const SERVED_SURFACE_TIMEOUT_MS = 5000;

interface ServedSurfaceReport {
  url: string;
  reachable: boolean;
  detail: string | null;
  presentMissing: string[];
  absentPresent: string[];
}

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
  const parsed = JSON.parse(text) as { annotations?: unknown };
  if (!Array.isArray(parsed.annotations)) {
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

/**
 * D13 — report-only literal presence on the fetched served body. No HTML parser and no `.claude/`
 * import; an unreachable host or a failing literal never converts a passing resolve into a failure.
 */
async function reportServedSurface(servedUrl: string, evidence: EditEvidence): Promise<ServedSurfaceReport> {
  let body: string;
  try {
    const response = await fetch(servedUrl, { signal: AbortSignal.timeout(SERVED_SURFACE_TIMEOUT_MS) });
    if (!response.ok) {
      return { url: servedUrl, reachable: false, detail: `HTTP ${response.status}`, presentMissing: [], absentPresent: [] };
    }
    body = await response.text();
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { url: servedUrl, reachable: false, detail, presentMissing: [], absentPresent: [] };
  }
  const observed = observeContent(body);
  const occurs = (literal: string): boolean => observed.raw.includes(literal) || observed.decoded.includes(literal);
  return {
    url: servedUrl,
    reachable: true,
    detail: null,
    presentMissing: evidence.present.filter((literal) => !occurs(literal)),
    absentPresent: evidence.absent.filter(occurs)
  };
}

const resolve: IntegrationCommand = async (ctx) => {
  const annotationId = typeof ctx.args.id === 'string' ? ctx.args.id.trim() : '';
  if (!annotationId) {
    throw new Error('Resolve requires --id <annotation-id>');
  }

  const inputContext = { commandName: 'Resolve', annotationId } as const;
  const { appliedAnnotationsPath, manifest } = await loadClosureProofInput(ctx.args, inputContext);
  const deliverableRoot = requireDeliverableRoot(ctx.args, inputContext);
  const observedContent = await loadObservedContent(
    deliverableRoot,
    closureEvidencePaths(manifest, annotationId),
    inputContext
  );
  const proofReference: AuthorizedClosureProof = authorizeClosure(manifest, annotationId, {
    appliedAnnotationsPath,
    observedContent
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
