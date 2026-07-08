import type { IntegrationCommand } from '../../_internal/types';
import {
  exchangeLensPartnerSession,
  lensProvisioningRequestJson,
  parseLensMockupHostname,
  writeLensCommandArtifact
} from '../shared';
import type { LensMockupHostnameResponse } from '../shared';

const route = '/partner/mockup-hostname/refresh';

const refreshMockupHost: IntegrationCommand = async (ctx) => {
  const agentToken = await exchangeLensPartnerSession(ctx, ['partner.write']);
  const session = { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken };
  const refreshed = parseLensMockupHostname(
    await lensProvisioningRequestJson<LensMockupHostnameResponse>(session, 'POST', route),
    route
  );

  if (refreshed.status === 'failed') {
    throw new Error(
      `Lens mockup hostname refresh failed: ${JSON.stringify({
        route,
        status: refreshed.status,
        hostname: refreshed.hostname,
        hostnameStatus: refreshed.hostnameStatus,
        sslStatus: refreshed.sslStatus,
        lastError: refreshed.lastError
      })}`
    );
  }

  const result = {
    ok: true,
    action: 'refresh-mockup-host',
    promoted: refreshed.status === 'active',
    mockupHost: refreshed.mockupHost,
    hostname: refreshed.hostname,
    dnsTarget: refreshed.dnsTarget,
    status: refreshed.status,
    hostnameStatus: refreshed.hostnameStatus,
    sslStatus: refreshed.sslStatus,
    lastCheckedAt: refreshed.lastCheckedAt,
    lastError: refreshed.lastError
  };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'refresh-mockup-host', result);
  return { ...result, artifact: jsonPath };
};

export default refreshMockupHost;
