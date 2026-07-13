import type { IntegrationCommand } from '../../_internal/types';
import { buildAuditClosureProofIndex } from '../closure-proof';
import type { ClosureProofReference } from '../closure-proof';
import {
  getLensProjectId,
  lensProjectRoute,
  lensRequestJson,
  parseLensAnnotation,
  writeLensCommandArtifact
} from '../shared';
import type { LensAnnotation, LensAnnotationResponse } from '../shared';
import { loadClosureProofInput } from './closure-proof-input';

const verifyClosures: IntegrationCommand = async (ctx) => {
  const { appliedAnnotationsPath, manifest } = await loadClosureProofInput(ctx.args, {
    commandName: 'Verify-closures'
  });
  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const params = new URLSearchParams({ status: 'resolved' });
  const response = await lensRequestJson<{ annotations: LensAnnotationResponse[] }>(
    ctx,
    'GET',
    lensProjectRoute(projectId, `/annotations?${params.toString()}`)
  );
  const annotations = response.annotations.map(parseLensAnnotation).sort((left, right) => left.id.localeCompare(right.id));
  const proofIndex = buildAuditClosureProofIndex(manifest, appliedAnnotationsPath);
  const resolvedWithProof: Array<{ annotation: LensAnnotation; proofReference: ClosureProofReference }> = [];
  const resolvedWithoutSuppliedProof: Array<{ annotation: LensAnnotation }> = [];
  for (const annotation of annotations) {
    const proofReference = proofIndex.get(annotation.id);
    if (proofReference) resolvedWithProof.push({ annotation, proofReference });
    else resolvedWithoutSuppliedProof.push({ annotation });
  }
  const payload = {
    action: 'verify-closures',
    appliedAnnotationsPath,
    meaning: {
      resolvedWithoutSuppliedProof: 'Resolved in Lens but not proven by this supplied manifest.'
    },
    resolvedWithProof,
    resolvedWithoutSuppliedProof
  };
  const artifact = await writeLensCommandArtifact(ctx.artifactDir, 'verify-closures', payload);
  return {
    ok: true,
    ...payload,
    output: { json: artifact.jsonPath }
  };
};

export default verifyClosures;
