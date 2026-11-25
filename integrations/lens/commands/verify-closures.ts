import type { IntegrationCommand } from '../../_internal/types';
import { buildAuditClosureProofIndex, locateEvidencePaths, verifyEditEvidence } from '../closure-proof';
import type { ClosureProofReference } from '../closure-proof';
import {
  getLensProjectId,
  lensProjectRoute,
  lensRequestJson,
  parseLensAnnotation,
  writeLensCommandArtifact
} from '../shared';
import type { LensAnnotation, LensAnnotationResponse } from '../shared';
import type { ServedSurfaceReport } from '../served-surface';
import { reportServedSurface } from '../served-surface';
import { loadClosureProofInput, loadObservedContent, optionalContentRoot, repoRootFromArgs, requireDeliverableRoot } from './closure-proof-input';

const PARTITION_MEANING = {
  resolvedWithSubstantiatedProof: 'Resolved in Lens, evidence supplied, and every assertion holds against the named local evidence files.',
  resolvedWithUnsubstantiatedProof: 'Resolved in Lens with supplied evidence, but an assertion fails against the named local evidence files.',
  resolvedWithUnverifiableProof: 'Resolved in Lens with proof that predates the evidence contract, so it cannot be substantiated.',
  resolvedWithoutSuppliedProof: 'Resolved in Lens but not proven by this supplied manifest.'
} as const;

interface SubstantiatedClosure {
  annotation: LensAnnotation;
  proofReference: ClosureProofReference;
}

interface UnsubstantiatedClosure extends SubstantiatedClosure {
  code: string;
  detail: string;
}

/**
 * D13 — the audit reports the same served-surface literal presence the resolve payload carries, for
 * every annotation whose proof supplies evidence. It is report-only: a served finding never moves an
 * annotation between partitions, which are decided using the named local evidence files.
 */
async function servedSurfaceReports(
  servedUrl: string,
  proofs: ReadonlyArray<{ annotation: LensAnnotation; proofReference: ClosureProofReference }>
): Promise<Array<{ annotationId: string; served: ServedSurfaceReport }>> {
  const reports: Array<{ annotationId: string; served: ServedSurfaceReport }> = [];
  for (const { annotation, proofReference } of proofs) {
    if (!proofReference.editEvidence) continue;
    reports.push({
      annotationId: annotation.id,
      served: await reportServedSurface(servedUrl, proofReference.editEvidence)
    });
  }
  return reports;
}

const verifyClosures: IntegrationCommand = async (ctx) => {
  const inputContext = { commandName: 'Verify-closures' } as const;
  const { appliedAnnotationsPath, manifest } = await loadClosureProofInput(ctx.args, inputContext);
  const roots = { deliverable: requireDeliverableRoot(ctx.args, inputContext), content: optionalContentRoot(ctx.args), repo: repoRootFromArgs(ctx.args) };
  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const params = new URLSearchParams({ status: 'resolved' });
  const response = await lensRequestJson<{ annotations: LensAnnotationResponse[] }>(
    ctx,
    'GET',
    lensProjectRoute(projectId, `/annotations?${params.toString()}`)
  );
  const annotations = response.annotations.map(parseLensAnnotation).sort((left, right) => left.id.localeCompare(right.id));
  const proofIndex = buildAuditClosureProofIndex(manifest, appliedAnnotationsPath);
  const evidenceToRead = annotations.flatMap((annotation) => {
    const proofReference = proofIndex.get(annotation.id);
    return proofReference?.editEvidence
      ? [{ annotationId: annotation.id, disposition: proofReference.disposition, evidence: proofReference.editEvidence }]
      : [];
  });
  const observedContent = await loadObservedContent(roots, evidenceToRead, inputContext);

  const resolvedWithSubstantiatedProof: SubstantiatedClosure[] = [];
  const resolvedWithUnsubstantiatedProof: UnsubstantiatedClosure[] = [];
  const resolvedWithUnverifiableProof: SubstantiatedClosure[] = [];
  const resolvedWithoutSuppliedProof: Array<{ annotation: LensAnnotation }> = [];
  for (const annotation of annotations) {
    const proofReference = proofIndex.get(annotation.id);
    if (!proofReference) {
      resolvedWithoutSuppliedProof.push({ annotation });
    } else if (!proofReference.editEvidence) {
      resolvedWithUnverifiableProof.push({ annotation, proofReference });
    } else {
      const verdict = verifyEditEvidence(
        proofReference.editEvidence,
        locateEvidencePaths(proofReference.disposition, proofReference.editEvidence, roots.content !== null),
        observedContent
      );
      if (verdict.ok) resolvedWithSubstantiatedProof.push({ annotation, proofReference });
      else resolvedWithUnsubstantiatedProof.push({ annotation, proofReference, code: verdict.code, detail: verdict.detail });
    }
  }

  const servedUrl = typeof ctx.args['served-url'] === 'string' ? ctx.args['served-url'].trim() : '';
  const servedSurface = servedUrl
    ? await servedSurfaceReports(servedUrl, [...resolvedWithSubstantiatedProof, ...resolvedWithUnsubstantiatedProof])
    : null;

  const payload = {
    action: 'verify-closures',
    appliedAnnotationsPath,
    meaning: PARTITION_MEANING,
    resolvedWithSubstantiatedProof,
    resolvedWithUnsubstantiatedProof,
    resolvedWithUnverifiableProof,
    resolvedWithoutSuppliedProof,
    servedSurface
  };
  const artifact = await writeLensCommandArtifact(ctx.artifactDir, 'verify-closures', payload);
  return {
    ok: true,
    ...payload,
    output: { json: artifact.jsonPath }
  };
};

export default verifyClosures;
