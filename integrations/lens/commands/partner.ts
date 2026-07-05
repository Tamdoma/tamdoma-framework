import type { IntegrationCommand } from '../../_internal/types';
import {
  exchangeLensPartnerSession,
  lensProvisioningRequestJson,
  parseLensPartner,
  writeLensCommandArtifact
} from '../shared';
import type { LensPartnerResponse } from '../shared';

const partner: IntegrationCommand = async (ctx) => {
  const agentToken = await exchangeLensPartnerSession(ctx, ['partner.read']);
  const session = { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken };

  const payload = await lensProvisioningRequestJson<{ partner: LensPartnerResponse }>(session, 'GET', '/partner');
  const record = parseLensPartner(payload.partner);

  const result = { ok: true, action: 'partner', partner: record };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'partner', result);
  return { ...result, artifact: jsonPath };
};

export default partner;
