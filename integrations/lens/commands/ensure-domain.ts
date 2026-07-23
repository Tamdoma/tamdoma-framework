import type { IntegrationCommand } from '../../_internal/types';
import {
  createOrFindDomain,
  exchangeLensPartnerSession,
  getLensProjectId,
  lensProvisioningRequestJson,
  parseLensPartner,
  writeLensCommandArtifact
} from '../shared';
import type { LensPartnerResponse } from '../shared';

const ensureDomain: IntegrationCommand = async (ctx) => {
  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const agentToken = await exchangeLensPartnerSession(ctx, ['partner.read', 'domains.read', 'domains.write']);
  const session = { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken };

  const partnerPayload = await lensProvisioningRequestJson<{ partner: LensPartnerResponse }>(session, 'GET', '/partner');
  const partner = parseLensPartner(partnerPayload.partner);
  if (!partner.mockupHost) {
    throw new Error(
      'Lens partner has no active mockup_host; run ensure-mockup-host, add the reported CNAME, then run refresh-mockup-host until it is active before re-running ensure-domain'
    );
  }

  const { created, domain } = await createOrFindDomain(session, projectId, partner.mockupHost);
  console.log(
    created
      ? `Registered partner mockup host "${domain.host}" (mode ${domain.mode}) on project ${projectId}.`
      : `Partner mockup host "${domain.host}" (mode ${domain.mode}) is already registered on project ${projectId}; nothing to do.`
  );

  const result = {
    ok: true,
    action: 'ensure-domain',
    created,
    projectId,
    domainId: domain.id,
    host: domain.host,
    mode: domain.mode
  };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-domain', result);
  return { ...result, artifact: jsonPath };
};

export default ensureDomain;
