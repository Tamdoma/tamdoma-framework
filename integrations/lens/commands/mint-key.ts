import type { IntegrationCommand } from '../../_internal/types';
import {
  buildLensKeyResult,
  exchangeLensPartnerSession,
  getLensProjectId,
  lensProjectRoute,
  lensRequestJson,
  printLensKeyReveal,
  type LensApiKeyReveal
} from '../shared';

const mintKey: IntegrationCommand = async (ctx) => {
  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const agentToken = await exchangeLensPartnerSession(ctx, ['projects.read', 'keys.read']);

  const reveal = await lensRequestJson<LensApiKeyReveal>(
    { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken },
    'GET',
    lensProjectRoute(projectId, '/api-key')
  );

  const storeAsEnvVar = ctx.apiKeyEnv!;
  if (reveal.oneTimeApiKey === null) {
    console.log(
      `Lens project key already active (${reveal.keyPrefix}...${reveal.keyLast4}); its plaintext is not retrievable. Run rotate-key to obtain a new key.`
    );
  } else {
    printLensKeyReveal(reveal.oneTimeApiKey, storeAsEnvVar);
  }

  return buildLensKeyResult('mint-key', reveal, storeAsEnvVar);
};

export default mintKey;
