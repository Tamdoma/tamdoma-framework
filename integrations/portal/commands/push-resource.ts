import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { assertKeyKind, exchangePortalSession, portalRequestJson } from '../shared';
import { PortalPushInputError, resolvePushInput } from './push-input';

const pushResource: IntegrationCommand = async (ctx) => {
  const payload = (await resolvePushInput(ctx.args)) as Record<string, unknown> | null;
  if (payload?.kind !== 'link') {
    throw new PortalPushInputError(
      'PORTAL_RESOURCE_KIND_UNSUPPORTED',
      `push-resource accepts only link resources (LinkResourceInput); received kind "${String(payload?.kind ?? 'missing')}".`
    );
  }
  const exchange = await exchangePortalSession(ctx, ctx.apiKey!, ctx.requiredScopes!);
  assertKeyKind(exchange, 'client');
  return portalRequestJson<IntegrationCommandResult>(
    { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken: exchange.token },
    'POST',
    '/resources',
    payload
  );
};

export default pushResource;
