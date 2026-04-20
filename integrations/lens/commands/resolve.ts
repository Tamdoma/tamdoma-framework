import type { IntegrationCommand } from '../../_internal/types';
import { lensRequestJson } from '../shared';

const resolve: IntegrationCommand = async (ctx) => {
  const annotationId = typeof ctx.args.id === 'string' ? ctx.args.id.trim() : '';
  if (!annotationId) {
    throw new Error('Resolve requires --id <annotation-id>');
  }

  const payload = await lensRequestJson<{
    ok: boolean;
    annotationId: string;
    status: 'resolved';
    alreadyResolved?: boolean;
  }>(ctx, 'POST', `/annotations/${encodeURIComponent(annotationId)}/resolve`);

  return {
    ok: true,
    action: 'resolve',
    annotationId,
    response: payload
  };
};

export default resolve;
