import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { assertKeyKind, exchangePortalSession, portalRequestJson } from '../shared';
import { resolvePushInput } from './push-input';

const pushUpdate: IntegrationCommand = async (ctx) => {
  const payload = (await resolvePushInput(ctx.args)) as Record<string, unknown>;
  const exchange = await exchangePortalSession(ctx, ctx.apiKey!, ctx.requiredScopes!);
  assertKeyKind(exchange, 'client');
  return portalRequestJson<IntegrationCommandResult>(
    { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken: exchange.token },
    'POST',
    '/updates',
    payload
  );
};

export default pushUpdate;
