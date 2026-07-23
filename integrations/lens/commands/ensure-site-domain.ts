import type { IntegrationCommand } from '../../_internal/types';
import {
  createOrFindDomain,
  exchangeLensPartnerSession,
  getLensProjectId,
  writeLensCommandArtifact
} from '../shared';

const ensureSiteDomain: IntegrationCommand = async (ctx) => {
  const host = typeof ctx.args.host === 'string' ? ctx.args.host.trim() : '';
  if (!host) {
    throw new Error('ensure-site-domain requires --host <host>');
  }

  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const agentToken = await exchangeLensPartnerSession(ctx, ['domains.read', 'domains.write']);
  const session = { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken };
  const { created, domain } = await createOrFindDomain(session, projectId, host);
  console.log(
    created
      ? `Registered site host "${domain.host}" (mode ${domain.mode}) on project ${projectId}.`
      : `Site host "${domain.host}" (mode ${domain.mode}) is already registered on project ${projectId}; nothing to do.`
  );

  const result = {
    ok: true,
    action: 'ensure-site-domain',
    created,
    projectId,
    domainId: domain.id,
    host: domain.host,
    mode: domain.mode
  };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-site-domain', result);
  return { ...result, artifact: jsonPath };
};

export default ensureSiteDomain;
