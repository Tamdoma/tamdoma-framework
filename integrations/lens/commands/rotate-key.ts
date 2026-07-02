import type { IntegrationCommand } from '../../_internal/types';
import {
  buildLensKeyResult,
  exchangeLensPartnerSession,
  getLensProjectId,
  lensProjectRoute,
  lensRequestJson,
  parseLensApiKeyReveal,
  printLensKeyReveal,
} from '../shared';

const rotateKey: IntegrationCommand = async (ctx) => {
  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const agentToken = await exchangeLensPartnerSession(ctx, ['projects.read', 'keys.read', 'keys.manage']);
  const route = lensProjectRoute(projectId, '/api-key/rotate');

  const reveal = parseLensApiKeyReveal(
    await lensRequestJson<unknown>({ baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken }, 'POST', route),
    route
  );

  const storeAsEnvVar = ctx.apiKeyEnv!;
  if (reveal.oneTimeApiKey !== null) {
    printLensKeyReveal(reveal.oneTimeApiKey, storeAsEnvVar);
  }

  return buildLensKeyResult('rotate-key', reveal, storeAsEnvVar);
};

export default rotateKey;
