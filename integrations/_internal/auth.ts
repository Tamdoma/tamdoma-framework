import { describeHttpError } from './errors';
import type { ExchangePayloadBuilderInput, IntegrationAuthConfig, IntegrationConfig } from './types';

export function resolveAuthBaseUrl(auth: IntegrationAuthConfig, profileName: string): string {
  return auth.base_urls[profileName]!.replace(/\/+$/, '');
}

interface ExchangeSessionOptions {
  baseUrl: string;
  basePath: string;
  apiKey: string;
  scopes: string[];
  settings: Record<string, unknown>;
  profile: string;
  envValues: Record<string, string>;
  config: IntegrationConfig;
  buildExchangePayload: (input: ExchangePayloadBuilderInput) => Record<string, unknown>;
}

export async function exchangeAgentSession({
  baseUrl,
  basePath,
  apiKey,
  scopes,
  settings,
  profile,
  envValues,
  config,
  buildExchangePayload
}: ExchangeSessionOptions): Promise<{ agentToken: string; grantedScopes: string[]; payload: Record<string, unknown> }> {
  const payload = buildExchangePayload({
    apiKey,
    scopes,
    settings,
    profile,
    envValues,
    config
  });

  const response = await fetch(`${baseUrl}${basePath}/session/exchange`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Session exchange failed: ${await describeHttpError(response)}`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  if (typeof data.agentToken !== 'string' || data.agentToken.trim() === '') {
    throw new Error('Session exchange failed: missing agentToken in response');
  }

  const grantedScopes = Array.isArray(data.grantedScopes)
    ? data.grantedScopes.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '')
    : [];

  return {
    agentToken: data.agentToken,
    grantedScopes,
    payload
  };
}
