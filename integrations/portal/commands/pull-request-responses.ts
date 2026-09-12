import type { IntegrationCommand } from '../../_internal/types';
import { assertKeyKind, exchangePortalSession, portalRequestJson } from '../shared';
import { requireArg } from './input';

const pullRequestResponses: IntegrationCommand = async (ctx) => {
  const requestId = requireArg(ctx.args, 'request-id');
  const exchange = await exchangePortalSession(ctx, ctx.apiKey!, ctx.requiredScopes!);
  assertKeyKind(exchange, 'client');
  return portalRequestJson(
    { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken: exchange.token },
    'GET',
    `/info-requests/${requestId}`
  );
};

export default pullRequestResponses;
