import type { IntegrationCommand } from '../../_internal/types';
import { getLensProjectId, lensProjectRoute, lensRequestJson } from '../shared';

const resolve: IntegrationCommand = async (ctx) => {
  const annotationId = typeof ctx.args.id === 'string' ? ctx.args.id.trim() : '';
  if (!annotationId) {
    throw new Error('Resolve requires --id <annotation-id>');
  }

  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const payload = await lensRequestJson<{ ok: true }>(
    ctx,
    'PATCH',
    lensProjectRoute(projectId, `/annotations/${encodeURIComponent(annotationId)}`),
    { status: 'resolved' }
  );

  return {
    ok: true,
    action: 'resolve',
    annotationId,
    response: payload
  };
};

export default resolve;
