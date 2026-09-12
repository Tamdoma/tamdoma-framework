import type { IntegrationCommand } from '../../_internal/types';
import { assertKeyKind, exchangePortalSession, portalRequestJson } from '../shared';

export class PortalClientIdMissingError extends Error {
  readonly code = 'PORTAL_CLIENT_ID_MISSING';

  constructor() {
    super('Portal client session exchange returned no clientId; cannot resolve the vault path');
    this.name = 'PortalClientIdMissingError';
  }
}

interface VaultListResponse {
  credentials: Array<Record<string, unknown>>;
}

interface VaultRevealResponse {
  credential: { value: unknown };
}

const pullClientCredentials: IntegrationCommand = async (ctx) => {
  const exchange = await exchangePortalSession(ctx, ctx.apiKey!, ctx.requiredScopes!);
  assertKeyKind(exchange, 'client');
  if (exchange.clientId === null) {
    throw new PortalClientIdMissingError();
  }
  const clientId = exchange.clientId;
  const session = { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken: exchange.token };

  const vault = await portalRequestJson<VaultListResponse>(session, 'GET', `/clients/${clientId}/vault`);

  const credentialIds = typeof ctx.args['credential-id'] === 'string'
    ? ctx.args['credential-id'].split(',').map((id) => id.trim()).filter((id) => id !== '')
    : [];

  const revealed = new Map<string, unknown>();
  for (const credentialId of credentialIds) {
    const reveal = await portalRequestJson<VaultRevealResponse>(
      session,
      'POST',
      `/clients/${clientId}/vault/${credentialId}/reveal`
    );
    revealed.set(credentialId, reveal.credential.value);
  }

  return {
    credentials: vault.credentials.map((entry) =>
      revealed.has(entry.id as string) ? { ...entry, value: revealed.get(entry.id as string) } : entry
    )
  };
};

export default pullClientCredentials;
