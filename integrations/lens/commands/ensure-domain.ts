import type { IntegrationCommand, IntegrationContext } from '../../_internal/types';
import {
  LensHttpError,
  exchangeLensPartnerSession,
  getLensProjectId,
  lensProjectRoute,
  lensProvisioningRequestJson,
  parseLensDomain,
  parseLensPartner,
  writeLensCommandArtifact
} from '../shared';
import type { LensDomain, LensDomainResponse, LensPartnerResponse } from '../shared';

async function createOrFindDomain(
  session: Pick<IntegrationContext, 'baseUrl' | 'basePath' | 'agentToken'>,
  projectId: string,
  host: string
): Promise<{ created: boolean; domain: LensDomain }> {
  const route = lensProjectRoute(projectId, '/domains');
  try {
    const payload = await lensProvisioningRequestJson<{ domain: LensDomainResponse }>(session, 'POST', route, {
      host,
      mode: 'exact'
    });
    return { created: true, domain: parseLensDomain(payload.domain) };
  } catch (error) {
    if (!(error instanceof LensHttpError) || error.status !== 409 || error.code !== 'DOMAIN_EXISTS') {
      throw error;
    }
    const listed = await lensProvisioningRequestJson<{ domains: LensDomainResponse[] }>(session, 'GET', route);
    const existing = listed.domains
      .map(parseLensDomain)
      .find((candidate) => candidate.host === host && candidate.mode === 'exact');
    if (!existing) {
      throw new Error(
        `Lens reported DOMAIN_EXISTS for host "${host}" (mode exact) on project ${projectId}, but the domain list does not contain it`
      );
    }
    return { created: false, domain: existing };
  }
}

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
