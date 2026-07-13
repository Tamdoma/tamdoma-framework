import type { IntegrationCommand } from '../../_internal/types';
import { authorizeClosure } from '../closure-proof';
import { getLensProjectId, lensProjectRoute, lensProvisioningRequestJson } from '../shared';
import { loadClosureProofInput } from './closure-proof-input';

const resolve: IntegrationCommand = async (ctx) => {
  const annotationId = typeof ctx.args.id === 'string' ? ctx.args.id.trim() : '';
  if (!annotationId) {
    throw new Error('Resolve requires --id <annotation-id>');
  }

  const { appliedAnnotationsPath, manifest } = await loadClosureProofInput(ctx.args, {
    commandName: 'Resolve',
    annotationId
  });
  const proofReference = authorizeClosure(manifest, annotationId, appliedAnnotationsPath);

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
    response: payload
  };
};

export default resolve;
