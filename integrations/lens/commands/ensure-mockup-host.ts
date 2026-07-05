import type { IntegrationCommand } from '../../_internal/types';
import {
  exchangeLensPartnerSession,
  lensProvisioningRequestJson,
  parseLensPartner,
  writeLensCommandArtifact
} from '../shared';
import type { LensPartnerResponse } from '../shared';

const ensureMockupHost: IntegrationCommand = async (ctx) => {
  const host = typeof ctx.args.host === 'string' ? ctx.args.host.trim() : '';
  if (!host) {
    throw new Error('ensure-mockup-host requires --host <mockup-host>');
  }

  const agentToken = await exchangeLensPartnerSession(ctx, ['partner.read', 'partner.write']);
  const session = { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken };

  const currentPayload = await lensProvisioningRequestJson<{ partner: LensPartnerResponse }>(session, 'GET', '/partner');
  const current = parseLensPartner(currentPayload.partner);

  if (current.mockupHost !== null) {
    console.log(
      `Lens partner mockup_host is already set to "${current.mockupHost}"; ensure-mockup-host never overwrites it. Correct a wrong value in the Lens UI or via an authorized PATCH /v1/partner outside the runner.`
    );
    const result = { ok: true, action: 'ensure-mockup-host', updated: false, mockupHost: current.mockupHost };
    const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-mockup-host', result);
    return { ...result, artifact: jsonPath };
  }

  const updatedPayload = await lensProvisioningRequestJson<{ partner: LensPartnerResponse }>(
    session,
    'PATCH',
    '/partner',
    { mockup_host: host }
  );
  const updated = parseLensPartner(updatedPayload.partner);
  console.log(`Set Lens partner mockup_host to "${updated.mockupHost}".`);

  const result = { ok: true, action: 'ensure-mockup-host', updated: true, mockupHost: updated.mockupHost };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-mockup-host', result);
  return { ...result, artifact: jsonPath };
};

export default ensureMockupHost;
