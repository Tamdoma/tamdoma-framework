import type { IntegrationCommand } from '../../_internal/types';
import { exchangePartnerSession, portalRequestJson } from '../shared';
import { readJsonInput } from './input';

const createInfoRequest: IntegrationCommand = async (ctx) => {
  const body = await readJsonInput(ctx.args);
  const exchange = await exchangePartnerSession(ctx, ['info-requests.write']);
  return portalRequestJson(
    { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken: exchange.token },
    'POST',
    '/info-requests',
    body as Record<string, unknown>
  );
};

export default createInfoRequest;
