import type { IntegrationCommand } from '../../_internal/types';
import {
  exchangeLensPartnerSession,
  lensProvisioningRequestJson,
  parseLensMockupHostname,
  writeLensCommandArtifact
} from '../shared';
import type { LensMockupHostnameResponse } from '../shared';

const route = '/partner/mockup-hostname';

const ensureMockupHost: IntegrationCommand = async (ctx) => {
  const host = typeof ctx.args.host === 'string' ? ctx.args.host.trim() : '';
  if (!host) {
    throw new Error('ensure-mockup-host requires --host <mockup-host>');
  }

  const agentToken = await exchangeLensPartnerSession(ctx, ['partner.read', 'partner.write']);
  const session = { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken };

  const current = parseLensMockupHostname(
    await lensProvisioningRequestJson<LensMockupHostnameResponse>(session, 'GET', route),
    route
  );

  if (current.mockupHost !== null) {
    console.log(
      `Lens partner mockup_host is already active at "${current.mockupHost}"; ensure-mockup-host never overwrites it. Correct a wrong value in the Lens dashboard.`
    );
    const result = {
      ok: true,
      action: 'ensure-mockup-host',
      updated: false,
      mockupHost: current.mockupHost,
      hostname: current.hostname,
      dnsTarget: current.dnsTarget,
      status: current.status,
      hostnameStatus: current.hostnameStatus,
      sslStatus: current.sslStatus
    };
    const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-mockup-host', result);
    return { ...result, artifact: jsonPath };
  }

  if (current.hostname !== null && current.hostname !== host) {
    throw new Error(
      `Lens mockup hostname is already pending for "${current.hostname}", but --host requested "${host}". Replace the pending hostname in the Lens dashboard before rerunning ensure-mockup-host.`
    );
  }

  const updated = parseLensMockupHostname(
    await lensProvisioningRequestJson<LensMockupHostnameResponse>(session, 'PUT', route, { hostname: host }),
    route
  );
  console.log(
    `Lens mockup hostname "${updated.hostname}" is ${updated.status}; add CNAME ${updated.hostname} -> ${updated.dnsTarget}.`
  );

  const result = {
    ok: true,
    action: 'ensure-mockup-host',
    updated: true,
    mockupHost: updated.mockupHost,
    hostname: updated.hostname,
    dnsTarget: updated.dnsTarget,
    status: updated.status,
    hostnameStatus: updated.hostnameStatus,
    sslStatus: updated.sslStatus
  };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-mockup-host', result);
  return { ...result, artifact: jsonPath };
};

export default ensureMockupHost;
